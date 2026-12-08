import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { APP_KNOWLEDGE_BASE } from "@/lib/notification-intelligence";

const DEFAULT_GEMINI_KEY = "AQ.Ab8RN6JxyAPkL7aq1STbwBdWP6Dq3V96wUYJY2Q_I_lYzf8wjw";

async function resolveGeminiConfig(supabase: any) {
  let configuredKey = "";
  let configuredModel = "";

  try {
    const { data: rows } = await supabase
      .from("app_config")
      .select("key, value")
      .in("key", ["gemini_api_key", "gemini_model"]);

    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (row.key === "gemini_api_key" && typeof row.value === "string") {
          configuredKey = row.value.trim();
        }
        if (row.key === "gemini_model" && typeof row.value === "string") {
          configuredModel = row.value.trim();
        }
      }
    }
  } catch {
    // ignore app_config lookup errors
  }

  const envKey =
    process.env["GEMINI_API_KEY"] ||
    process.env["GOOGLE_AI_KEY"] ||
    process.env["GOOGLE_API_KEY"] ||
    (globalThis as unknown as { __env__?: { GEMINI_API_KEY?: string } }).__env__?.GEMINI_API_KEY ||
    "";

  const apiKey = configuredKey || envKey || DEFAULT_GEMINI_KEY;
  const preferredModel = configuredModel || "gemini-3.5-flash-lite";
  const candidateModels = Array.from(
    new Set([preferredModel, "gemini-flash-lite-latest", "gemini-3.8-flash"]),
  );

  return { apiKey, candidateModels };
}

async function callGeminiJson<T = Record<string, unknown>>(
  supabase: any,
  systemInstruction: string,
  userPrompt: string,
): Promise<T | null> {
  const { apiKey, candidateModels } = await resolveGeminiConfig(supabase);
  if (!apiKey) return null;

  for (const modelName of candidateModels) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }],
            },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.55,
              maxOutputTokens: 512,
              responseMimeType: "application/json",
            },
          }),
        },
      );

      if (!res.ok) continue;

      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      if (!rawText) continue;

      const cleaned = rawText.replace(/^```(?:json)?|```$/gi, "").trim();
      return JSON.parse(cleaned) as T;
    } catch {
      // try next candidate model
    }
  }

  return null;
}

/** Owner-only: turn rough change notes into a friendly "What's new" summary. */
export const writeUpdateSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ notes: z.string().trim().min(3).max(3000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only the app owner can do this");

    const systemPrompt =
      'You write emotionally engaging, clear, concise notifications for Study SparkX, India\'s leading competitive exam prep app (JEE, NEET, BITSAT, GATE, UPSC). Use 1-2 relevant emojis. Reply ONLY with JSON: {"title": string (max 45 chars), "body": string (max 180 chars, plain text, crisp sentence)}. No markdown.';

    const parsed = await callGeminiJson<{ title?: string; body?: string }>(
      context.supabase,
      systemPrompt,
      `Today is ${new Date().toISOString().slice(0, 10)}. App v${APP_KNOWLEDGE_BASE.version}.\nChanges in this update:\n${data.notes}`,
    );

    if (parsed && (parsed.title || parsed.body)) {
      return {
        title: (parsed.title ?? "✨ What's new").slice(0, 45),
        body: (parsed.body ?? "").slice(0, 180),
      };
    }

    const firstLine = data.notes.split("\n")[0] || "New updates available";
    return {
      title: `✨ ${firstLine.slice(0, 40)}`.slice(0, 45),
      body: data.notes.slice(0, 180),
    };
  });

/**
 * Advanced Owner Tool: Multi-perspective Smart Notification & Exam Bulletin Generator
 * Forecasts what matters right now using recent app releases, live notification history, and today's date.
 */
export const generateSmartNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      mode: z.enum(["changelog_scan", "exam_radar", "onboarding", "custom"]),
      targetAudience: z.string().default("all"),
      urgency: z.enum(["normal", "important", "urgent"]).default("normal"),
      tone: z.enum(["empathetic", "motivational", "official"]).default("motivational"),
      notes: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only the app owner can do this");

    const today = new Date().toISOString().slice(0, 10);
    const audienceTag = data.targetAudience !== "all" ? `[${data.targetAudience.toUpperCase()}]` : "";
    const urgencyTag = data.urgency === "urgent" ? "[URGENT]" : "";

    // Fetch recent sent notifications so AI avoids repeating stale broadcasts
    let recentBroadcastsSummary = "None recorded yet.";
    try {
      const { data: recentRows } = await context.supabase
        .from("notifications")
        .select("title, body, kind, created_at")
        .order("created_at", { ascending: false })
        .limit(8);

      if (Array.isArray(recentRows) && recentRows.length > 0) {
        recentBroadcastsSummary = recentRows
          .map((r: { title: string; created_at: string }) => `- ${r.created_at.slice(0, 10)}: ${r.title}`)
          .join("\n");
      }
    } catch {
      // ignore if notifications query fails
    }

    const recentReleasesText = APP_KNOWLEDGE_BASE.recentReleases
      .map((rel) => `${rel.version} (${rel.date}):\n${rel.highlights.map((h) => `  * ${h}`).join("\n")}`)
      .join("\n\n");

    const allFeaturesText = APP_KNOWLEDGE_BASE.features
      .map((f) => `- ${f.title} [${f.addedIn}, ${f.tag}, route ${f.url}]: ${f.desc}`)
      .join("\n");

    let modeGuidance = data.notes || "";
    if (data.mode === "changelog_scan") {
      modeGuidance = `Highlight the newest Study SparkX v${APP_KNOWLEDGE_BASE.version} capabilities (especially recent Dec 2026 drops like Background Web Push Alerts, Mimo AI Companion & Exam Hub Auditor, Wall-Clock Timer + Idle Guard, or Mobile CBT) that haven't been over-announced recently.${data.notes ? ` Owner focus notes: ${data.notes}` : ""}`;
    } else if (data.mode === "exam_radar") {
      modeGuidance = `Forecast timely exam prep guidance for ${data.targetAudience.toUpperCase()} as of ${today} (e.g. peak mock season, admit cards, syllabus mastery, NCERT/PYQ sprints).${data.notes ? ` Owner notes: ${data.notes}` : ""}`;
    } else if (data.mode === "onboarding") {
      modeGuidance = `Welcome a new student starting on ${today} (Target: ${data.targetAudience.toUpperCase()}). Encourage them to enable background alerts, meet Mimo AI, and start a wall-clock tracked focus session.`;
    }

    const systemInstruction = `You are the lead student communication & product strategist for Study SparkX.
Today's date is ${today}. Current App Version: v${APP_KNOWLEDGE_BASE.version} (Updated ${APP_KNOWLEDGE_BASE.lastUpdated}).
Your job is to craft a fresh, timely, high-impact push & in-app notification that reflects what is happening RIGHT NOW and what was recently shipped in the app — NEVER repeat stale announcements if already sent recently.

Reply ONLY with valid JSON:
{
  "title": "string (max 45 chars, starts with 1 emoji)",
  "body": "string (max 180 chars, plain text, 1-2 crisp sentences, no markdown)",
  "actionLabel": "string (max 20 chars)",
  "actionUrl": "string (one of: /focus, /hub, /hub?tab=mocks, /hub?tab=chapterwise, /materials, /vault, /you)"
}`;

    const userPrompt = `Parameters:
- Mode: ${data.mode}
- Target Audience: ${data.targetAudience}
- Urgency: ${data.urgency}
- Tone: ${data.tone}
- Mode Guidance: ${modeGuidance}
- Tags to include seamlessly if non-empty: audience="${audienceTag}" urgency="${urgencyTag}"

Recent App Releases (Newest First):
${recentReleasesText}

Full App Capabilities:
${allFeaturesText}

Recently Sent Notifications (avoid duplicating these):
${recentBroadcastsSummary}`;

    const parsed = await callGeminiJson<{
      title?: string;
      body?: string;
      actionLabel?: string;
      actionUrl?: string;
    }>(context.supabase, systemInstruction, userPrompt);

    if (parsed && parsed.title && parsed.body) {
      return {
        title: parsed.title.slice(0, 45),
        body: parsed.body.slice(0, 180),
        actionLabel: (parsed.actionLabel || "Open App").slice(0, 20),
        actionUrl: parsed.actionUrl || "/focus",
        tag: audienceTag,
      };
    }

    // Dynamic fallback grounded in latest v3.2 release (never stale Nov 18 copy)
    const latestFeature = APP_KNOWLEDGE_BASE.features[0];
    if (data.mode === "exam_radar") {
      return {
        title: `🔴 ${data.targetAudience === "all" ? "Exam" : data.targetAudience.toUpperCase()} Sprint Alert`.slice(0, 45),
        body: `${audienceTag} ${urgencyTag} Peak prep season is live. Run timed CBT mocks with Mimo AI Auditor ready in Exam Hub.`.trim().slice(0, 180),
        actionLabel: "Open Exam Hub",
        actionUrl: "/hub",
        tag: audienceTag,
      };
    }
    if (data.mode === "onboarding") {
      return {
        title: `🐾 Welcome to Study SparkX!`.slice(0, 45),
        body: `${audienceTag} Enable background alerts, meet Mimo AI, and track every minute with our zero-drift Focus Timer.`.trim().slice(0, 180),
        actionLabel: "Start Focus",
        actionUrl: "/focus",
        tag: audienceTag,
      };
    }
    return {
      title: `✨ ${latestFeature?.title || "Mimo AI & Push Alerts Live"}`.slice(0, 45),
      body: `${audienceTag} ${urgencyTag} ${latestFeature?.desc || "Background push alerts, Mimo AI Exam Auditor, and wall-clock focus tracking are now live!"}`.trim().slice(0, 180),
      actionLabel: "Check It Out",
      actionUrl: latestFeature?.url || "/hub",
      tag: audienceTag,
    };
  });
