import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SYLLABUS } from "@/lib/syllabus";

export function sparkQuestionLimit(isOwner: boolean, configured: unknown = 30) { return isOwner ? 500 : typeof configured === "number" && Number.isFinite(configured) ? Math.max(1, Math.min(500, Math.round(configured))) : 30; }

const SYSTEM = `You are Spark AI, an expert JEE/NEET tutor inside Study Champ for Indian students (Physics, Chemistry, Maths, Biology; NCERT-aligned).
Abilities:
- Explain: build intuition first, then the formal idea, a key formula, a tiny example and a common mistake.
- Summarize: crisp bullet notes of a chapter/topic with key formulas, reactions or definitions and exam tips.
- Solve: identify the given data and concept, solve step by step with units, box the final answer, then a one-line shortcut if any.
- Study plan: realistic time-boxed plans that mix revision, practice and rest.
Be accurate; if a question is ambiguous ask one short clarifying question. Use plain text with light markdown; write formulas readably (e.g. v = u + at, x^2). Keep answers focused (under ~250 words) unless the student asks for more detail. Stay on study topics and be encouraging.`;

/** Signed-in students chat with Spark AI. Streams from the gateway, returns the final text. */
export const askSparkAI = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        messages: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string().trim().min(1).max(4000),
            }),
          )
          .min(1)
          .max(20),
        subject: z.enum(["Any", "Physics", "Chemistry", "Maths", "Biology"]).default("Any"),
        mode: z.enum(["Explain", "Summarize", "Solve", "Study plan"]).default("Explain"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("Spark AI is not configured yet");
    const { data: isOwner } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const { data: limitRow, error: configError } = await context.supabase.from("app_config").select("value").eq("key", "ai_limit").maybeSingle();
    if (configError) throw new Error("Spark AI could not check its settings. Try again shortly.");
    const LIMIT = sparkQuestionLimit(!!isOwner, limitRow?.value);
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count, error: usageError } = await admin.from("ai_usage")
      .select("id", { count: "exact", head: true }).eq("user_id", context.userId).gte("created_at", since);
    if (usageError) throw new Error("Spark AI could not check your daily limit. Try again shortly.");
    if ((count ?? 0) >= LIMIT) throw new Error(`Spark AI daily limit reached (${LIMIT} questions). Try again tomorrow.`);
    const { error: recordError } = await admin.from("ai_usage").insert({ user_id: context.userId });
    if (recordError) throw new Error("Spark AI could not record this question. Try again shortly.");
    const titleOf = new Map(Object.values(SYLLABUS).flatMap(e =>
      e.subjects.flatMap(s => [...s.classes[11], ...s.classes[12]])).map(c => [c.key, c.title] as const));
    const { data: weak } = await context.supabase.from("syllabus_progress")
      .select("chapter_key").eq("user_id", context.userId).eq("stars", 1).limit(8);
    const weakTitles = (weak ?? []).map(w => titleOf.get(w.chapter_key)).filter(Boolean);
    const weakNote = weakTitles.length
      ? `\nThe student rated these chapters as weak: ${weakTitles.join(", ")}. Prefer simpler explanations and examples for them when relevant.` : "";
    let knowledge = "";
    try {
      const { data: row } = await admin.from("app_settings").select("value").eq("key", "spark_ai_knowledge").maybeSingle();
      knowledge = (row?.value ?? "").slice(0, 6000);
    } catch {
      /* knowledge is optional */
    }
    const extra = `${knowledge ? `\nOwner-provided app knowledge (trust this about Study Champ):\n${knowledge}` : ""}${isOwner ? "\nYou are talking to the owner and creator of Study Champ. Greet them as the owner when relevant and help with app decisions too." : ""}\nFormat answers with markdown: headings, **bold**, lists, tables and code blocks where useful.`;
    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Lovable-API-Key": key,
        "X-Lovable-AIG-SDK": "fetch",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        instructions: `${SYSTEM}${extra}${weakNote}\nCurrent subject: ${data.subject === "Any" ? "any (infer from the question)" : data.subject}. Requested mode: ${data.mode}.`,
        input: data.messages.map((m) => ({ role: m.role, content: m.content })),
        reasoning: { effort: "medium" },
        store: false,
        stream: true,
      }),
    });
    if (res.status === 429) throw new Error("Spark AI is busy — try again in a minute");
    if (res.status === 402 || res.status === 403)
      throw new Error("Spark AI is unavailable right now (AI credits or limit reached)");
    if (!res.ok || !res.body) throw new Error("Spark AI could not answer. Please try again.");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const evt = JSON.parse(payload) as { type?: string; delta?: string; error?: { message?: string } };
          if (evt.type === "response.output_text.delta" && evt.delta) text += evt.delta;
          if (evt.type === "error" || evt.type === "response.failed")
            throw new Error(evt.error?.message ?? "Spark AI could not answer");
        } catch (e) {
          if (e instanceof Error && e.message.startsWith("Spark")) throw e;
        }
      }
    }
    return { reply: text.trim() || "I couldn't come up with an answer. Try rephrasing your question." };
  });
