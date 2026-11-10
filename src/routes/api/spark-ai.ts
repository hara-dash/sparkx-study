import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildSparkInstructions, sparkQuestionLimit, sparkRequestSchema } from "@/lib/spark-ai.functions";

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });

/** Signed-in students chat with Spark AI. Verifies the bearer token, enforces the daily limit, streams plain text. */
export const Route = createFileRoute("/api/spark-ai")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env["SUPABASE_URL"];
        const anon = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !anon) return json(500, "Spark AI is not configured yet");
        const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
        if (token.split(".").length !== 3) return json(401, "Please sign in again to use Spark AI");

        const supabase = createClient<Database>(url, anon, {
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (h.get("Authorization") === `Bearer ${anon}`) h.delete("Authorization");
              h.set("apikey", anon);
              return fetch(input, { ...init, headers: h });
            },
          },
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
        const { data: claims, error: claimsError } = await supabase.auth.getClaims(token);
        const userId = claims?.claims?.sub;
        if (claimsError || !userId) return json(401, "Please sign in again to use Spark AI");

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json(400, "Invalid request");
        }
        const parsed = sparkRequestSchema.safeParse(body);
        if (!parsed.success) return json(400, "That message or photo can't be sent (too long or unsupported).");
        const data = parsed.data;

        const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
        const { data: isOwner } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
        const { data: limitRow, error: configError } = await supabase.from("app_config").select("value").eq("key", "ai_limit").maybeSingle();
        if (configError) return json(503, "Spark AI could not check its settings. Try again shortly.");
        const LIMIT = sparkQuestionLimit(!!isOwner, limitRow?.value);
        const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { count, error: usageError } = await admin
          .from("ai_usage")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .gte("created_at", since);
        if (usageError) return json(503, "Spark AI could not check your daily limit. Try again shortly.");
        if ((count ?? 0) >= LIMIT) return json(429, `Spark AI daily limit reached (${LIMIT} questions). Try again tomorrow.`);
        const { error: recordError } = await admin.from("ai_usage").insert({ user_id: userId });
        if (recordError) return json(503, "Spark AI could not record this question. Try again shortly.");

        // Personal context (all optional)
        const [{ data: profile }, { data: weak }, settings] = await Promise.all([
          supabase.from("profiles").select("display_name, exam_choice, custom_exam_name, custom_exam_date").eq("id", userId).maybeSingle(),
          supabase.from("syllabus_progress").select("chapter_key").eq("user_id", userId).eq("stars", 1).limit(8),
          admin.from("app_settings").select("value").eq("key", "spark_ai_knowledge").maybeSingle(),
        ]);
        const { SYLLABUS } = await import("@/lib/syllabus");
        const titleOf = new Map(
          Object.values(SYLLABUS).flatMap((e) => e.subjects.flatMap((s) => [...s.classes[11], ...s.classes[12]])).map((c) => [c.key, c.title] as const),
        );
        const weakTitles = (weak ?? []).map((w) => titleOf.get(w.chapter_key) ?? w.chapter_key.split(/[-_:]/).pop()?.replace(/\b\w/g, (m) => m.toUpperCase()) ?? "").filter(Boolean);
        let examName: string | null = null;
        let examDate: string | null = profile?.custom_exam_date ?? null;
        if (profile?.exam_choice) {
          const { data: exam } = await supabase.from("exams").select("name, default_date").eq("id", profile.exam_choice).maybeSingle();
          examName = profile.custom_exam_name || exam?.name || profile.exam_choice;
          examDate = examDate ?? exam?.default_date ?? null;
        }
        const daysLeft = examDate ? Math.ceil((new Date(examDate).getTime() - Date.now()) / 86_400_000) : null;

        const instructions = buildSparkInstructions({
          data,
          isOwner: !!isOwner,
          knowledge: (settings.data?.value ?? "").slice(0, 6000),
          weakTitles,
          examName,
          daysLeft,
          firstName: profile?.display_name?.split(" ")[0] ?? null,
        });

        const last = data.messages.length - 1;
        const input = data.messages.map((m, i) =>
          i === last && m.role === "user" && data.image
            ? {
                role: "user" as const,
                content: [
                  { type: "input_text" as const, text: m.content },
                  { type: "input_image" as const, image_url: data.image, detail: "auto" as const },
                ],
              }
            : { role: m.role, content: m.content },
        );

        const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
        let stream;
        try {
          stream = await streamResponse(
            {
              model: "openai/gpt-6-astra",
              instructions,
              input,
              reasoning: { effort: data.depth === "deep" ? "medium" : "low" },
            },
            { signal: request.signal },
          );
        } catch (e) {
          if (e instanceof GatewayError) {
            if (e.httpStatus === 429) return json(429, "Spark AI is busy — try again in a minute");
            if (e.httpStatus === 402 || e.httpStatus === 403) return json(503, "Spark AI is unavailable right now (AI credits or limit reached)");
          }
          console.error("[spark-ai] start failed", e);
          return json(502, "Spark AI could not answer. Please try again.");
        }

        const enc = new TextEncoder();
        const out = new ReadableStream<Uint8Array>({
          async start(controller) {
            let wrote = false;
            try {
              for await (const evt of stream) {
                const ev = evt as { type?: string; delta?: unknown };
                if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") {
                  wrote = true;
                  controller.enqueue(enc.encode(ev.delta));
                }
              }
              if (!wrote) controller.enqueue(enc.encode("I couldn't come up with an answer. Try rephrasing your question."));
            } catch (e) {
              if (!request.signal.aborted) {
                console.error("[spark-ai] stream failed", e);
                controller.enqueue(enc.encode("\n\n⚠️ Spark AI was interrupted. Tap regenerate to try again."));
              }
            } finally {
              controller.close();
            }
          },
        });
        return new Response(out, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      },
    },
  },
});
