import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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
    if (!key) throw new Error("AI is not configured");
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content:
              "You write extremely brief 'What's new' notices for Study Spark, a study app for competitive exam rankers in India. Reply ONLY with JSON: {\"title\": string (max 45 chars), \"body\": string (max 180 chars, plain text, exactly one short sentence, no markdown)}. Mention only the new feature and what the student can now do. Do not explain how it works; students will discover that themselves.",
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
    try {
      const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim()) as { title?: string; body?: string };
      return {
        title: (parsed.title ?? "What's new").slice(0, 45),
        body: (parsed.body ?? "").slice(0, 180),
      };
    } catch {
      return { title: "What's new", body: text.slice(0, 180) };
    }
  });
