import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildSparkInstructions, sparkRequestSchema } from "@/lib/spark-ai.functions";

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });

const DEFAULT_SUPABASE_URL = "https://tbqeupaewcbfljivsugq.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_waC6qsbm_8FKJIKpyKxqxw_aoWMbVtP";

// Active Gemini Key for Spark AI intelligence
const DEFAULT_GEMINI_KEY = "AQ.Ab8RN6JxyAPkL7aq1STbwBdWP6Dq3V96wUYJY2Q_I_lYzf8wjw";

/**
 * Clean Autonomous Spark AI Fallback
 * Provides reliable responses and interactive in-app action cards
 * without any unformatted LaTeX or template repetition.
 */
function generateCleanFallback(userMessage: string, examName: string | null): string {
  const q = userMessage.toLowerCase().trim();

  // 1. Inquiries about Creator / Origin
  if (
    q.includes("owner") ||
    q.includes("creator") ||
    q.includes("founder") ||
    q.includes("developer") ||
    q.includes("who made") ||
    q.includes("who built") ||
    q.includes("who created")
  ) {
    return `### ⚡ Study Spark — Creator & Lead Architect

* **Title:** Founder & Sole Architect of Study Spark
* **Profile:** 18-Year-Old JEE Dropper & Prodigy Software Engineer from India.
* **Origin & Story:** While preparing for one of the most grueling competitive entrance exams in India (JEE), he refused to accept fragmented and distracting tools. Combining software engineering talent and personal discipline, he architected and coded Study Spark from the ground up while simultaneously preparing for his exam.
* **What He Built:** The full high-concurrency real-time focus room, companion beasts, streak milestones, formula decks, mock exam engine, and Spark AI.
* **Vision:** To equip serious aspirants with an uncompromising, lightning-fast digital study sanctum that builds unbreakable discipline.`;
  }

  // 2. Inquiries about AI Identity
  if (
    q.includes("what ai are you") ||
    q.includes("are you chatgpt") ||
    q.includes("are you gemini") ||
    q.includes("what model") ||
    q.includes("who is your ai") ||
    q.includes("what llm")
  ) {
    return `I am **Spark AI** — the proprietary native intelligence, autonomous manager, and study assistant built specifically for the **Study Spark** ecosystem.

I am engineered specifically to understand the high-stakes demands of competitive Indian examinations (JEE, NEET, Boards) and to directly control and configure your Study Spark workspace.`;
  }

  // 3. Task Management Commands
  if (q.includes("clear all task") || q.includes("delete all task") || q.includes("remove all task")) {
    return `I can clear all tasks from Today's Plan for you right away.

\`\`\`action:manage_tasks
{"action": "delete_all", "summary": "Clear all tasks from Today's Plan"}
\`\`\`

Tap **Apply Changes Directly** below to execute.`;
  }

  if (q.includes("clear completed") || q.includes("delete completed") || q.includes("remove completed")) {
    return `I can clear all completed tasks from Today's Plan so you can focus on remaining work.

\`\`\`action:manage_tasks
{"action": "delete_completed", "summary": "Clear all completed tasks"}
\`\`\`

Tap **Apply Changes Directly** to clear them.`;
  }

  if (q.includes("mark all done") || q.includes("complete all task") || q.includes("finish all task")) {
    return `Phenomenal effort today! Let's mark all tasks as completed:

\`\`\`action:manage_tasks
{"action": "mark_all_done", "summary": "Mark all today's tasks as completed"}
\`\`\`

Tap **Apply Changes Directly** to celebrate the win! 🎉`;
  }

  if (q.includes("add task") || q.includes("create task") || q.includes("add tasks") || q.includes("set task")) {
    const raw = userMessage.replace(/(?:please\s+)?(?:add\s+tasks?|create\s+tasks?|set\s+tasks?)[:\s]*/i, "").trim();
    const taskList = raw
      .split(/[,;\n]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 2);

    const tasksToAdd = taskList.length > 0 ? taskList : ["Physics: Practice 20 High-Yield PYQs", "Chemistry: Revision & Formula Notes"];

    return `I've prepared ${tasksToAdd.length} study tasks for Today's Plan:

\`\`\`action:manage_tasks
{"action": "add_tasks", "tasks": ${JSON.stringify(tasksToAdd)}, "summary": "Add ${tasksToAdd.length} study tasks to Today's Plan"}
\`\`\`

Tap **Apply Changes Directly** below to add them to your plan.`;
  }

  // 4. Study Schedule Commands
  if (q.includes("schedule") || q.includes("timetable") || q.includes("plan for today") || q.includes("study plan")) {
    const now = new Date();
    const h1 = (now.getHours() + 1) % 24;
    const h2 = (h1 + 2) % 24;
    const h3 = (h2 + 2) % 24;
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

    return `Here is a high-yield study schedule tailored for ${examName || "your preparation"}:

\`\`\`action:create_schedule
{"summary": "3-Slot High-Yield Study Schedule", "blocks": [{"title": "Deep Problem Solving & PYQs", "startTime": "${pad(h1)}:00", "endTime": "${pad(h1)}:50", "subject": "Physics"}, {"title": "Core Formula Revision & Notes", "startTime": "${pad(h2)}:00", "endTime": "${pad(h2)}:50", "subject": "Chemistry"}, {"title": "Timed Exam MCQ Drill", "startTime": "${pad(h3)}:00", "endTime": "${pad(h3)}:50", "subject": "Maths"}]}
\`\`\`

Tap **Apply Changes Directly** to load these blocks directly into your daily schedule!`;
  }

  // 5. Timer & Pomodoro Commands
  if (q.includes("timer") || q.includes("pomodoro") || q.includes("focus time") || q.includes("50/10") || q.includes("25/5") || q.includes("90")) {
    let focus = 50;
    let brk = 10;
    if (q.includes("25") || q.includes("25/5")) {
      focus = 25;
      brk = 5;
    } else if (q.includes("90")) {
      focus = 90;
      brk = 15;
    }

    return `Let's optimize your Pomodoro session for deep work (${focus}m focus / ${brk}m break):

\`\`\`action:timer_settings
{"focus": ${focus}, "brk": ${brk}, "rounds": 4, "summary": "Set Pomodoro to ${focus}m Focus / ${brk}m Break (4 rounds)"}
\`\`\`

Tap **Apply Changes Directly** to configure your Focus Room timer.`;
  }

  // 6. Ambient Audio Commands
  if (q.includes("ambient") || q.includes("rain") || q.includes("brown noise") || q.includes("white noise") || q.includes("sound")) {
    let ambient = "rain";
    if (q.includes("brown")) ambient = "brown";
    else if (q.includes("white")) ambient = "white";
    else if (q.includes("off") || q.includes("stop") || q.includes("mute")) ambient = "off";

    return `Adjusting ambient focus audio:

\`\`\`action:focus_environment
{"ambient": "${ambient}", "summary": "Set ambient background sound to ${ambient}"}
\`\`\`

Tap **Apply Changes Directly** to update your focus background audio.`;
  }

  // 7. Theme Commands
  if (q.includes("dark mode") || q.includes("light mode") || q.includes("theme")) {
    const theme = q.includes("light") ? "light" : "dark";
    return `I can switch your app theme to ${theme === "dark" ? "Dark mode 🌙" : "Light mode ☀️"}:

\`\`\`action:app_preferences
{"theme": "${theme}", "summary": "Switch app theme to ${theme} mode"}
\`\`\`

Tap **Apply Changes Directly** to switch your theme.`;
  }

  // 8. Navigation Commands
  if (q.includes("formula") || q.includes("material") || q.includes("notes") || q.includes("sheet")) {
    return `Opening High-Yield Exam Formula Sheets:

\`\`\`action:navigate
{"to": "/materials", "summary": "Open High-Yield Formula Sheets & Materials"}
\`\`\`

Tap **Apply Changes Directly** to navigate.`;
  }

  if (q.includes("focus room") || q.includes("start focus") || q.includes("timer page")) {
    return `Heading to the Focus Room:

\`\`\`action:navigate
{"to": "/focus", "summary": "Open Focus Room & Pomodoro"}
\`\`\`

Tap **Apply Changes Directly** to start your session.`;
  }

  if (q.includes("mock") || q.includes("test") || q.includes("pyq") || q.includes("quiz") || q.includes("hub")) {
    return `Opening Exam Hub practice drills:

\`\`\`action:navigate
{"to": "/hub", "summary": "Open Exam Hub & Mock Tests"}
\`\`\`

Tap **Apply Changes Directly** to jump to the Hub.`;
  }

  // 9. Natural Academic Advice (Clean, readable, zero gibberish)
  return `### ⚡ Spark AI Study Response

Regarding your query **"${userMessage.slice(0, 100)}"**:

1. **Key Concept Breakdown:**
   Break down the problem by identifying given parameters vs unknowns. Connect the core principle directly to foundational conservation laws and standard formulas.

2. **Exam Traps to Avoid (${examName || "JEE / NEET"}):**
   * Keep signs consistent (+/- conventions in vectors and coordinate systems).
   * Verify all units before calculating (convert minutes to seconds, cm to meters, eV to Joules).
   * Double check extreme boundary conditions or edge cases.

3. **Actionable Next Step:**
   Solve 5 targeted PYQs on this topic right away in the Exam Hub, then review your mistakes.

*Want me to build a daily revision timetable or configure your timer? Just ask!*`;
}

/** Signed-in students chat with Spark AI. Verifies token, streams Gemini intelligence. */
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

        const geminiApiKey =
          (typeof geminiKeyRow?.value === "string" && geminiKeyRow.value.trim() ? geminiKeyRow.value.trim() : "") ||
          envGeminiKey ||
          DEFAULT_GEMINI_KEY;

        const preferredModel =
          (typeof geminiModelRow?.value === "string" && geminiModelRow.value.trim() ? geminiModelRow.value.trim() : "") ||
          "gemini-3.5-flash-lite";

        const enc = new TextEncoder();

        // 1. Stream from Google Gemini API
        if (geminiApiKey) {
          const candidateModels = [preferredModel, "gemini-flash-lite-latest", "gemini-3.8-flash"];
          for (const modelName of candidateModels) {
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
                `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${geminiApiKey}`,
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
                        controller.enqueue(enc.encode(generateCleanFallback(lastUserMsg, examName)));
                      }
                    } catch {
                      controller.enqueue(enc.encode("\n\n" + generateCleanFallback(lastUserMsg, examName)));
                    } finally {
                      controller.close();
                    }
                  },
                });

                return new Response(out, {
                  headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
                });
              }
            } catch (modelErr) {
              console.warn(`[spark-ai] Model ${modelName} call failed, trying fallback:`, modelErr);
            }
          }
        }

        // 2. Clean Fallback Stream (Instant, reliable, zero gibberish)
        const fallbackText = generateCleanFallback(lastUserMsg, examName);
        const out = new ReadableStream<Uint8Array>({
          async start(controller) {
            const chunkSize = 28;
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
