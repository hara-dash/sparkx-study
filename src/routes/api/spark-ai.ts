import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildSparkInstructions, sparkRequestSchema } from "@/lib/spark-ai.functions";
import { generateSuperchargedAutonomousResponse } from "@/lib/spark-autonomous-brain";

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });

const DEFAULT_SUPABASE_URL = "https://tbqeupaewcbfljivsugq.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_waC6qsbm_8FKJIKpyKxqxw_aoWMbVtP";

/** Signed-in students chat with Spark AI. Verifies the bearer token, streams intelligence. */
export const Route = createFileRoute("/api/spark-ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env["SUPABASE_URL"] || DEFAULT_SUPABASE_URL;
        const anon = process.env["SUPABASE_PUBLISHABLE_KEY"] || DEFAULT_SUPABASE_KEY;

        const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
        if (!token || token.split(".").length !== 3) {
          return json(401, "Please sign in to Study Spark to chat with Spark AI.");
        }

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
        if (claimsError || !userId) {
          return json(401, "Please sign in again to use Spark AI.");
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return json(400, "Invalid request format.");
        }

        const parsed = sparkRequestSchema.safeParse(body);
        if (!parsed.success) {
          return json(400, "Message or image is too long or unsupported.");
        }
        const data = parsed.data;

        // Fetch user profile and weak chapters safely
        let isOwner = false;
        try {
          const { data: roleData } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          isOwner = !!roleData;
        } catch {}

        const [
          { data: profile },
          { data: weak },
          { data: knowledgeRow },
          { data: geminiKeyRow },
          { data: geminiModelRow },
        ] = await Promise.all([
          supabase.from("profiles").select("display_name, exam_choice, custom_exam_name, custom_exam_date").eq("id", userId).maybeSingle(),
          supabase.from("syllabus_progress").select("chapter_key").eq("user_id", userId).eq("stars", 1).limit(8),
          supabase.from("app_settings").select("value").eq("key", "spark_ai_knowledge").maybeSingle(),
          supabase.from("app_config").select("value").eq("key", "gemini_api_key").maybeSingle(),
          supabase.from("app_config").select("value").eq("key", "gemini_model").maybeSingle(),
        ]);

        let examName: string | null = profile?.custom_exam_name || profile?.exam_choice || "JEE";
        let examDate: string | null = profile?.custom_exam_date ?? null;
        if (profile?.exam_choice && !profile?.custom_exam_name) {
          const { data: exam } = await supabase.from("exams").select("name, default_date").eq("id", profile.exam_choice).maybeSingle();
          if (exam?.name) examName = exam.name;
          if (exam?.default_date) examDate = exam.default_date;
        }
        const daysLeft = examDate ? Math.ceil((new Date(examDate).getTime() - Date.now()) / 86_400_000) : null;
        const weakTitles = (weak ?? []).map((w) => w.chapter_key.split(/[-_:]/).pop()?.replace(/\b\w/g, (m) => m.toUpperCase()) ?? "").filter(Boolean);

        const masterKnowledge = (typeof knowledgeRow?.value === "string" ? knowledgeRow.value : "") || "";
        const instructions = buildSparkInstructions({
          data,
          isOwner,
          knowledge: masterKnowledge,
          weakTitles,
          examName,
          daysLeft,
          firstName: profile?.display_name?.split(" ")[0] ?? null,
        });

        const lastUserMsg = data.messages.filter((m) => m.role === "user").pop()?.content || "";

        // Record usage in ai_usage if admin client is available
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (supabaseAdmin) {
            await supabaseAdmin.from("ai_usage").insert({ user_id: userId });
          }
        } catch {}

        // Resolve Gemini credentials
        const envGeminiKey =
          process.env["GEMINI_API_KEY"] ||
          process.env["GOOGLE_AI_KEY"] ||
          process.env["GOOGLE_API_KEY"] ||
          (globalThis as unknown as { __env__?: { GEMINI_API_KEY?: string } }).__env__?.GEMINI_API_KEY;
        const geminiApiKey = envGeminiKey || (typeof geminiKeyRow?.value === "string" ? geminiKeyRow.value.trim() : "");
        const geminiModel = (typeof geminiModelRow?.value === "string" ? geminiModelRow.value.trim() : "") || "gemini-2.5-flash";

        const enc = new TextEncoder();

        // 1. Direct Google Gemini Stream if Gemini API key is configured
        if (geminiApiKey) {
          try {
            const contents = data.messages.map((m, i) => {
              const isLastUser = i === data.messages.length - 1 && m.role === "user";
              const parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }> = [{ text: m.content }];
              if (isLastUser && data.image) {
                const commaIdx = data.image.indexOf(",");
                const mime = data.image.substring(5, data.image.indexOf(";"));
                const b64 = commaIdx > 0 ? data.image.substring(commaIdx + 1) : "";
                if (b64) {
                  parts.push({
                    inline_data: {
                      mime_type: mime || "image/png",
                      data: b64,
                    },
                  });
                }
              }
              return {
                role: m.role === "assistant" ? "model" : "user",
                parts,
              };
            });

            const geminiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:streamGenerateContent?alt=sse&key=${geminiApiKey}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  system_instruction: {
                    parts: [{ text: instructions }],
                  },
                  contents,
                  generationConfig: {
                    temperature: data.mode === "Quiz me" || data.mode === "Solve" ? 0.3 : 0.6,
                    maxOutputTokens: 4096,
                  },
                }),
                signal: request.signal,
              },
            );

            if (geminiRes.ok && geminiRes.body) {
              const reader = geminiRes.body.getReader();
              const dec = new TextDecoder();
              const out = new ReadableStream<Uint8Array>({
                async start(controller) {
                  let buffer = "";
                  let streamed = false;
                  try {
                    while (true) {
                      const { done, value } = await reader.read();
                      if (done) break;
                      buffer += dec.decode(value, { stream: true });
                      const lines = buffer.split("\n");
                      buffer = lines.pop() || "";
                      for (const line of lines) {
                        const trimmed = line.trim();
                        if (trimmed.startsWith("data: ")) {
                          const jsonStr = trimmed.slice(6);
                          if (jsonStr === "[DONE]") continue;
                          try {
                            const parsedData = JSON.parse(jsonStr) as {
                              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
                            };
                            const text = parsedData.candidates?.[0]?.content?.parts?.[0]?.text;
                            if (text) {
                              streamed = true;
                              controller.enqueue(enc.encode(text));
                            }
                          } catch {}
                        }
                      }
                    }
                    if (!streamed) {
                      const fallback = generateSuperchargedAutonomousResponse({
                        userMessage: lastUserMsg,
                        examName,
                        subject: data.subject,
                        mode: data.mode,
                        weakChapters: weakTitles,
                        daysLeft,
                        firstName: profile?.display_name?.split(" ")[0] ?? null,
                      });
                      controller.enqueue(enc.encode(fallback));
                    }
                  } catch (streamErr) {
                    controller.enqueue(
                      enc.encode(
                        "\n\n" +
                          generateSuperchargedAutonomousResponse({
                            userMessage: lastUserMsg,
                            examName,
                            subject: data.subject,
                            mode: data.mode,
                            weakChapters: weakTitles,
                            daysLeft,
                            firstName: profile?.display_name?.split(" ")[0] ?? null,
                          }),
                      ),
                    );
                  } finally {
                    controller.close();
                  }
                },
              });

              return new Response(out, {
                headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
              });
            } else {
              console.warn("[spark-ai] Gemini API returned status:", geminiRes.status);
            }
          } catch (geminiErr) {
            console.warn("[spark-ai] Gemini API stream failed:", geminiErr);
          }
        }

        // 2. Lovable Gateway Stream if LOVABLE_API_KEY is available
        const lovableKey = process.env["LOVABLE_API_KEY"];
        if (lovableKey) {
          try {
            const { streamResponse } = await import("@lovable.dev/ai-gateway");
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

            const stream = await streamResponse(
              {
                model: "openai/gpt-6-astra",
                instructions,
                input,
                reasoning: { effort: data.depth === "deep" ? "medium" : "low" },
              },
              { signal: request.signal },
            );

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
                  if (!wrote) {
                    controller.enqueue(
                      enc.encode(
                        generateSuperchargedAutonomousResponse({
                          userMessage: lastUserMsg,
                          examName,
                          subject: data.subject,
                          mode: data.mode,
                          weakChapters: weakTitles,
                          daysLeft,
                          firstName: profile?.display_name?.split(" ")[0] ?? null,
                        }),
                      ),
                    );
                  }
                } catch {
                  controller.enqueue(
                    enc.encode(
                      "\n\n" +
                        generateSuperchargedAutonomousResponse({
                          userMessage: lastUserMsg,
                          examName,
                          subject: data.subject,
                          mode: data.mode,
                          weakChapters: weakTitles,
                          daysLeft,
                          firstName: profile?.display_name?.split(" ")[0] ?? null,
                        }),
                    ),
                  );
                } finally {
                  controller.close();
                }
              },
            });

            return new Response(out, {
              headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
            });
          } catch (gatewayErr) {
            console.warn("[spark-ai] Lovable Gateway unavailable, falling back to autonomous engine:", gatewayErr);
          }
        }

        // 3. Supercharged Autonomous Spark Brain (Instant, High-Precision Streaming)
        const fallbackText = generateSuperchargedAutonomousResponse({
          userMessage: lastUserMsg,
          examName,
          subject: data.subject,
          mode: data.mode,
          weakChapters: weakTitles,
          daysLeft,
          firstName: profile?.display_name?.split(" ")[0] ?? null,
        });

        const out = new ReadableStream<Uint8Array>({
          async start(controller) {
            const chunkSize = 32;
            for (let i = 0; i < fallbackText.length; i += chunkSize) {
              controller.enqueue(enc.encode(fallbackText.slice(i, i + chunkSize)));
              await new Promise((r) => setTimeout(r, 16));
            }
            controller.close();
          },
        });

        return new Response(out, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
