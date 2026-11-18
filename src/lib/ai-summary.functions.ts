import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { APP_KNOWLEDGE_BASE } from "@/lib/notification-intelligence";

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

    const key = process.env["LOVABLE_API_KEY"];
    if (!key) {
      // Fallback generator when AI key is absent
      const firstLine = data.notes.split("\n")[0] || "New updates available";
      return {
        title: `✨ ${firstLine.slice(0, 40)}`,
        body: `We just shipped improvements to boost your focus and exam prep. Check it out now!`.slice(0, 180),
      };
    }

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content:
                "You write emotionally engaging, clear, concise notifications for Study Spark, India's leading competitive exam prep app (JEE, NEET, BITSAT, GATE, UPSC). Use 1-2 relevant emojis. Reply ONLY with JSON: {\"title\": string (max 45 chars, e.g. '✨ 71 JEEPrep Mocks Now Live!'), \"body\": string (max 180 chars, plain text, exactly one crisp sentence mentioning what students can now do and why it matters)}. No markdown.",
            },
            { role: "user", content: `Changes in this update:\n${data.notes}` },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (res.status === 429) throw new Error("Too many AI requests — try again in a minute");
      if (res.status === 402) throw new Error("AI credits used up — add credits in workspace settings");
      if (!res.ok) throw new Error("AI could not write the summary");

      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = json.choices?.[0]?.message?.content ?? "";
      const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim()) as { title?: string; body?: string };
      return {
        title: (parsed.title ?? "✨ What's new").slice(0, 45),
        body: (parsed.body ?? "").slice(0, 180),
      };
    } catch {
      return {
        title: "✨ What's new in Study Spark",
        body: data.notes.slice(0, 180),
      };
    }
  });

/**
 * Advanced Owner Tool: Multi-perspective Smart Notification & Exam Bulletin Generator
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

    const key = process.env["LOVABLE_API_KEY"];
    const audienceTag = data.targetAudience !== "all" ? `[${data.targetAudience.toUpperCase()}]` : "";
    const urgencyTag = data.urgency === "urgent" ? "[URGENT]" : "";

    // If changelog_scan mode, assemble latest app knowledge
    let contextData = data.notes || "";
    if (data.mode === "changelog_scan") {
      const topFeatures = APP_KNOWLEDGE_BASE.features.slice(0, 4).map(f => `- ${f.title} (${f.tag}): ${f.desc}`).join("\n");
      contextData = `Latest app capabilities in v${APP_KNOWLEDGE_BASE.version}:\n${topFeatures}\nTarget audience: ${data.targetAudience}`;
    } else if (data.mode === "exam_radar") {
      contextData = `Official Exam News for ${data.targetAudience.toUpperCase()}: ${data.notes || "Admit cards, exam dates, or syllabus updates"}`;
    } else if (data.mode === "onboarding") {
      contextData = `Welcoming a new student on Day 1. Target exam: ${data.targetAudience.toUpperCase()}. Help them pick a timer theme and start their first study session.`;
    }

    if (!key) {
      // High-quality local rule-based generation
      if (data.mode === "exam_radar") {
        return {
          title: `🔴 ${data.targetAudience.toUpperCase()} Exam Alert`.slice(0, 45),
          body: `${audienceTag} ${urgencyTag} Official announcement updated. Review syllabus & test schedule in Exam Hub.`.slice(0, 180),
          actionLabel: "Open Exam Hub",
          actionUrl: "/hub",
          tag: audienceTag,
        };
      }
      if (data.mode === "onboarding") {
        return {
          title: `👋 Welcome to Study Spark!`.slice(0, 45),
          body: `${audienceTag} Ready to conquer ${data.targetAudience.toUpperCase()}? Set your daily study goal and kickstart your first focus sprint.`.slice(0, 180),
          actionLabel: "Start Focus Session",
          actionUrl: "/focus",
          tag: audienceTag,
        };
      }
      return {
        title: `✨ 71 New Mocks & Topic PYQs`.slice(0, 45),
        body: `${audienceTag} ${urgencyTag} 71 authentic CBT Mocks and 113 Chapter-Wise practice sets are now ready to attempt in SparkPrep.`.slice(0, 180),
        actionLabel: "Try Mocks Now",
        actionUrl: "/hub?tab=mocks",
        tag: audienceTag,
      };
    }

    try {
      const prompt = `You are the lead student communication strategist for Study Spark.
Generate a high-impact in-app notification.
Parameters:
- Mode: ${data.mode}
- Target Audience: ${data.targetAudience}
- Urgency: ${data.urgency}
- Tone: ${data.tone}
- Context/Notes: ${contextData}

Requirements:
1. Title: Max 45 chars, punchy, starts with an emoji (e.g. 🔴 for urgent, ✨ for new feature, 👋 for welcome, 🎯 for exam radar).
2. Body: Max 180 chars, plain text, exactly one or two crisp sentences with emotional resonance. Embed audience tag "${audienceTag}" and urgency tag "${urgencyTag}" seamlessly if provided.
3. ActionLabel: Max 20 chars (e.g., 'Practice Mocks →', 'Set Daily Goal →').
4. ActionUrl: The most relevant app route (/focus, /hub, /hub?tab=mocks, /materials, /vault).

Reply ONLY with JSON:
{
  "title": string,
  "body": string,
  "actionLabel": string,
  "actionUrl": string
}`;

      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        }),
      });

      if (!res.ok) throw new Error("AI request failed");
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = json.choices?.[0]?.message?.content ?? "";
      const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());

      return {
        title: (parsed.title || "✨ New Study Spark Update").slice(0, 45),
        body: (parsed.body || "").slice(0, 180),
        actionLabel: (parsed.actionLabel || "View Details").slice(0, 20),
        actionUrl: parsed.actionUrl || "/hub",
        tag: audienceTag,
      };
    } catch {
      return {
        title: `✨ Study Spark Update`.slice(0, 45),
        body: `${audienceTag} ${urgencyTag} ${contextData.slice(0, 140)}`.slice(0, 180),
        actionLabel: "Open Hub",
        actionUrl: "/hub",
        tag: audienceTag,
      };
    }
  });
