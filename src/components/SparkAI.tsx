import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Send,
  X,
  Trash2,
  Calendar,
  Clock,
  Navigation,
  CheckCircle2,
  XCircle,
  ThumbsUp,
  ThumbsDown,
  Mail,
  Headphones,
  ExternalLink,
  Sparkles,
  Volume2,
  Palette,
} from "lucide-react";
import { toast } from "sonner";
import { SparkLogo } from "@/components/SparkLogo";
import { MessageResponse } from "@/components/ai-elements/message";
import { SPARK_MODES } from "@/lib/spark-ai.functions";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth";
import {
  extractSparkActions,
  executeSparkAction,
  type SparkAppAction,
} from "@/lib/spark-app-actions";
import { createSupportTicket } from "@/lib/support-ticket";
import { useExamMimoContext } from "@/lib/exam-mimo-context";

const CHAT_KEY = "study-spark-ai-chat";
const HIDDEN_KEY = "mimo-ai-hidden-v1";
const POS_KEY = "spark-ai-pos";
const EVT = "spark-ai-change";

function normalizeAiText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => `$$${inner}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => `$${inner}$`)
    .replace(/(\d)\\%/g, "$1%")
    .replace(/(^|\s)\\%/g, "$1%");
}

function readHidden() {
  return typeof window !== "undefined" && localStorage.getItem(HIDDEN_KEY) === "1";
}
function setHidden(v: boolean) {
  localStorage.setItem(HIDDEN_KEY, v ? "1" : "0");
  window.dispatchEvent(new Event(EVT));
}
export function openChat() {
  window.dispatchEvent(new Event("spark-ai-open"));
}

export function useHidden() {
  const [hidden, set] = useState(false);
  useEffect(() => {
    const sync = () => set(readHidden());
    sync();
    window.addEventListener(EVT, sync);
    return () => window.removeEventListener(EVT, sync);
  }, []);
  return hidden;
}

type Msg = { role: "user" | "assistant"; content: string };
const MODES = SPARK_MODES;

function SparkChat({ onClose }: { onClose: () => void }) {
  const { user } = useUser();
  const { lang } = useLang();
  const examCtx = useExamMimoContext();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    setExpanded(localStorage.getItem("spark-ai-expanded") === "1");
  }, []);
  function toggleExpanded() {
    setExpanded((v) => {
      localStorage.setItem("spark-ai-expanded", v ? "0" : "1");
      return !v;
    });
  }

  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [actionStatuses, setActionStatuses] = useState<Record<string, "pending" | "applied" | "cancelled">>({});
  const [feedbackStatuses, setFeedbackStatuses] = useState<Record<number, "helpful" | "unhelpful">>({});

  const chatKey = user ? `${CHAT_KEY}:${user.id}` : null;
  useEffect(() => {
    let restored: Msg[] = [];
    try {
      const saved: unknown = chatKey ? JSON.parse(localStorage.getItem(chatKey) ?? "[]") : [];
      if (Array.isArray(saved))
        restored = saved
          .filter(
            (m): m is Msg =>
              !!m &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string",
          )
          .slice(-20);
    } catch {}
    setMessages(restored);
    setLoadedKey(chatKey);
  }, [chatKey]);

  useEffect(() => {
    if (!chatKey || loadedKey !== chatKey) return;
    try {
      localStorage.setItem(chatKey, JSON.stringify(messages.slice(-20)));
    } catch {}
  }, [chatKey, loadedKey, messages]);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState<string>("Any");
  const [mode, setMode] = useState<(typeof MODES)[number]>("Explain");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function handleApplyAction(action: SparkAppAction) {
    if (!user?.id) {
      toast.error("Please sign in to apply app changes.");
      return;
    }
    try {
      const resultMessage = await executeSparkAction(action, user.id);
      setActionStatuses((prev) => ({ ...prev, [action.id]: "applied" }));
      toast.success(resultMessage);
    } catch (err: any) {
      toast.error(err instanceof Error ? err.message : "Failed to apply action.");
    }
  }

  function handleCancelAction(action: SparkAppAction) {
    setActionStatuses((prev) => ({ ...prev, [action.id]: "cancelled" }));
    toast.info("Action cancelled.");
  }

  async function send(overrideText?: string) {
    const text = (overrideText !== undefined ? overrideText : input).trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }].slice(-20);
    setMessages(next);
    if (overrideText === undefined) setInput("");
    setError("");
    setBusy(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch("/api/spark-ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          messages: next,
          subject: (examCtx?.enabled && examCtx.subject ? examCtx.subject : subject).trim().slice(0, 40) || "Any",
          mode,
          lang,
          ...(examCtx?.enabled
            ? {
                examContext: {
                  source: String(examCtx.source || "Exam").slice(0, 60),
                  ...(examCtx.examName ? { examName: String(examCtx.examName).slice(0, 80) } : {}),
                  ...(examCtx.paperTitle ? { paperTitle: String(examCtx.paperTitle).slice(0, 160) } : {}),
                  questionNumber: Math.max(1, Number(examCtx.questionNumber) || 1),
                  ...(examCtx.totalQuestions ? { totalQuestions: Math.max(1, Number(examCtx.totalQuestions)) } : {}),
                  ...(examCtx.subject ? { subject: String(examCtx.subject).slice(0, 80) } : {}),
                  ...(examCtx.chapter ? { chapter: String(examCtx.chapter).slice(0, 120) } : {}),
                  ...(examCtx.questionType ? { questionType: String(examCtx.questionType).slice(0, 40) } : {}),
                  questionText: String(examCtx.questionText || "").slice(0, 3900),
                  ...(Array.isArray(examCtx.options) && examCtx.options.length
                    ? { options: examCtx.options.slice(0, 8).map((o) => String(o ?? "").slice(0, 750)) }
                    : {}),
                  ...(examCtx.correctAnswer ? { correctAnswer: String(examCtx.correctAnswer).slice(0, 180) } : {}),
                  ...(examCtx.officialSolution ? { officialSolution: String(examCtx.officialSolution).slice(0, 3800) } : {}),
                },
              }
            : {}),
        }),
      });
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? "Mimo AI could not answer");
      }
      setMessages((m) => [...m, { role: "assistant", content: "" }]);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          const lastMsg = copy[copy.length - 1];
          if (lastMsg?.role === "assistant")
            copy[copy.length - 1] = { ...lastMsg, content: lastMsg.content + chunk };
          return copy;
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mimo AI could not answer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Mimo AI"
      className={`fixed ${examCtx?.enabled ? "z-[10050]" : "z-[120]"} flex flex-col overflow-hidden bg-card shadow-2xl ring-1 ring-border ${
        expanded
          ? "inset-0 md:inset-6 md:mx-auto md:max-w-4xl md:rounded-3xl"
          : "inset-x-3 bottom-24 max-h-[75dvh] rounded-3xl md:inset-x-auto md:bottom-6 md:right-6 md:w-[420px]"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-r from-[#FC9256] via-[#FC6C36] to-[#E5613A] px-4 py-3 text-white shadow-md">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/mascot/mimo_chai.jpg"
            alt="Mimo AI"
            className="size-9 rounded-xl object-cover border-2 border-white/60 shadow-sm shrink-0 bg-cream"
          />
          <div>
            <p className="flex items-center gap-1.5 font-display font-black text-sm sm:text-base leading-tight">
              Mimo AI
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider backdrop-blur-xs">
                Study Buddy 🐾
              </span>
            </p>
            <p className="text-[10px] text-white/85 font-medium">Your Study SparkX Cat & Academic Brain</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setMessages([]);
              setError("");
              setActionStatuses({});
              setFeedbackStatuses({});
            }}
            className="rounded-full bg-white/20 hover:bg-white/30 text-white px-2.5 py-1 text-[11px] font-extrabold h-auto cursor-pointer"
          >
            New chat
          </Button>
          <button
            aria-label={expanded ? "Shrink Spark AI" : "Expand Spark AI"}
            onClick={toggleExpanded}
            className="rounded-full p-1 hover:bg-white/20 transition-colors cursor-pointer"
          >
            {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
          <button
            aria-label="Close Spark AI"
            onClick={onClose}
            className="rounded-full p-1 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Single Sleek Control Bar: Dynamic Custom Subject + Mode Pills */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5 bg-muted/20">
        {/* Dynamic Custom Focus Pill */}
        <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-1 text-xs shadow-2xs shrink-0 max-w-[55%]">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#E5613A]">Focus:</span>
          <input
            value={subject === "Any" ? "" : subject}
            onChange={(e) => setSubject(e.target.value.trimStart() || "Any")}
            placeholder="Any Subject (e.g. Coding, UPSC, Law...)"
            className="w-24 sm:w-40 bg-transparent text-xs font-bold text-foreground placeholder:text-muted-foreground/60 outline-none"
          />
          {subject && subject !== "Any" && (
            <button
              type="button"
              onClick={() => setSubject("Any")}
              className="text-muted-foreground hover:text-foreground text-[10px] font-bold px-0.5 cursor-pointer"
              title="Reset to Any"
            >
              ✕
            </button>
          )}
        </div>

        {/* Scrollable Mode Selector */}
        <div className="flex gap-1 overflow-x-auto scrollbar-none py-0.5">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-all cursor-pointer ${
                mode === m
                  ? "bg-[#0B1E46] text-white dark:bg-white dark:text-[#0B1E46] shadow-xs"
                  : "bg-card text-muted-foreground hover:text-foreground border border-border/60"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Exam Question Context Banner (Only when user toggled Mimo AI ON in an exam) */}
      {examCtx?.enabled && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 truncate">
              🐾 Reading {examCtx.source} · Q#{examCtx.questionNumber}
              {examCtx.subject ? ` (${examCtx.subject})` : ""}
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-black uppercase text-amber-700 dark:text-amber-300 shrink-0">
              Auto-Context ON
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void send(
                  "Give me a conceptual hint for this question without spoiling the final answer.",
                )
              }
              className="rounded-full border border-amber-500/35 bg-card px-2.5 py-0.5 text-[10px] font-bold text-foreground hover:bg-amber-500/15 transition cursor-pointer"
            >
              💡 Hint (No Spoiler)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void send(
                  "I'm stuck on this question. Give me a detailed, full step-by-step analysis and solution.",
                )
              }
              className="rounded-full border border-brand/40 bg-brand/10 px-2.5 py-0.5 text-[10px] font-extrabold text-brand hover:bg-brand/20 transition cursor-pointer"
            >
              🧠 Full Analysis
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void send("What core concept and common exam trap is tested in this question?")
              }
              className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground hover:text-foreground transition cursor-pointer"
            >
              ⚠️ Exam Trap
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void send(
                  "Audit this question: fix any broken LaTeX/formatting so it's easy to read, verify if the question/options/answer key have any errors, and give the verified solution.",
                )
              }
              className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
            >
              🔍 Audit Qn / Fix LaTeX
            </button>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 text-sm">
        {messages.length === 0 && (
          <div className="py-5 px-2 text-center space-y-4">
            <div className="space-y-2">
              <div className="flex justify-center">
                <div className="relative">
                  <img
                    src="/assets/mascot/mimo_excited.jpg"
                    alt="Mimo AI"
                    className="size-20 rounded-3xl object-cover border-4 border-card ring-2 ring-[#FC6C36]/40 shadow-lg bg-cream"
                  />
                  <span className="absolute -bottom-1.5 -right-2 rounded-full bg-gradient-to-r from-[#FC9256] to-[#E5613A] px-2 py-0.5 text-[9px] font-black text-white shadow">
                    AI 🐾
                  </span>
                </div>
              </div>
              <h3 className="font-display font-black text-sm sm:text-base text-foreground">
                Hey! I'm Mimo AI 🐾
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Your cute study companion across school, college, tech & competitive exams — ask doubts or let me organize your daily routine!
              </p>
            </div>

            {/* Smart High-Value Prompt Starters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left max-w-md mx-auto">
              {[
                { title: "Explain a Complex Concept", desc: "Break down any theory, algorithm, or law with clear intuition", prompt: "Explain a difficult concept in my focus subject with clear intuition and real-world examples" },
                { title: "Rapid 5-Question Concept Drill", desc: "Test understanding and reveal hidden traps before exams", prompt: "Quiz me on 5 high-yield conceptual questions in my subject and check my answers" },
                { title: "Build 4-Hour Daily Timetable", desc: "Auto-generate focused study slots tailored for today", prompt: "Make a high-yield 4-hour study schedule for today with deep work and breaks" },
                { title: "Fix Weak Areas & Exam Traps", desc: "Identify common pitfalls and high-weightage topics", prompt: "What are the most common exam traps and high-yield topics I must master?" },
              ].map((p) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => setInput(p.prompt)}
                  className="rounded-2xl border border-border/80 bg-card p-2.5 hover:border-[#E5613A]/50 hover:bg-[#E5613A]/5 transition-all text-foreground cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                  <p className="text-xs font-bold text-foreground group-hover:text-[#E5613A] transition-colors">{p.title}</p>
                  <p className="text-[11px] text-muted-foreground leading-snug pt-0.5">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => {
          if (m.role === "user") {
            return (
              <p key={i} className="ml-8 whitespace-pre-wrap rounded-2xl bg-[#0B1E46] dark:bg-muted text-white dark:text-foreground px-3.5 py-2.5 text-xs sm:text-sm">
                {m.content}
              </p>
            );
          }

          const { cleanText, actions } = extractSparkActions(m.content);
          const feedback = feedbackStatuses[i];

          return (
            <div key={i} className="mr-2 flex flex-col gap-2">
              <div className="flex gap-2">
                <img
                  src="/assets/mascot/mimo_chai.jpg"
                  alt="Mimo AI"
                  className="mt-0.5 size-7 shrink-0 rounded-full object-cover border border-[#FC6C36]/40 shadow-xs bg-cream"
                />
                <div className="prose prose-sm min-w-0 max-w-none text-foreground dark:prose-invert">
                  <MessageResponse>{normalizeAiText(cleanText || m.content)}</MessageResponse>
                </div>
              </div>

              {/* Embedded In-App Action Confirmation Cards */}
              {actions.map((act) => {
                const currentStatus = actionStatuses[act.id] || act.status;
                const isPending = currentStatus === "pending";
                const isApplied = currentStatus === "applied";
                const isCancelled = currentStatus === "cancelled";

                return (
                  <div
                    key={act.id}
                    className="ml-8 rounded-2xl border-2 border-[#E5613A]/40 bg-card p-3.5 shadow-md space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-black text-[#E5613A]">
                        {act.kind === "manage_tasks" && <Trash2 className="size-3.5" />}
                        {(act.kind === "create_schedule" || act.kind === "clear_schedule") && <Calendar className="size-3.5" />}
                        {act.kind === "timer_settings" && <Clock className="size-3.5" />}
                        {act.kind === "app_preferences" && <Palette className="size-3.5" />}
                        {act.kind === "exam_target" && <Sparkles className="size-3.5" />}
                        {act.kind === "navigate" && <Navigation className="size-3.5" />}
                        <span className="uppercase tracking-wider">In-App Action Request</span>
                      </div>
                      {isApplied && (
                        <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-black flex items-center gap-1">
                          <CheckCircle2 className="size-3" /> Applied
                        </span>
                      )}
                      {isCancelled && (
                        <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[10px] font-black flex items-center gap-1">
                          <XCircle className="size-3" /> Cancelled
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-bold text-foreground">{act.summary}</p>

                    {/* Specific Payload Details */}
                    {act.kind === "manage_tasks" && Array.isArray(act.payload.tasks) && (
                      <ul className="text-[11px] text-muted-foreground list-disc pl-4 space-y-0.5">
                        {act.payload.tasks.map((t: string, idx: number) => (
                          <li key={idx}>{t}</li>
                        ))}
                      </ul>
                    )}

                    {act.kind === "create_schedule" && Array.isArray(act.payload.blocks) && (
                      <div className="space-y-1">
                        {act.payload.blocks.slice(0, 4).map((b: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-[11px] bg-muted/40 px-2 py-1 rounded-lg">
                            <span className="font-semibold text-foreground truncate max-w-[180px]">{b.title}</span>
                            <span className="font-mono text-muted-foreground text-[10px]">{b.startTime} - {b.endTime}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {isPending && (
                      <div className="flex items-center gap-2 pt-1 border-t border-border/60">
                        <Button
                          size="sm"
                          onClick={() => void handleApplyAction(act)}
                          className="flex-1 rounded-xl bg-gradient-to-r from-[#FC9256] to-[#E5613A] text-white font-black text-xs shadow-sm hover:brightness-110 active:scale-95"
                        >
                          Apply Changes Directly
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCancelAction(act)}
                          className="rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground"
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Satisfaction & Support Escalation Bar */}
              {!busy && (
                <div className="ml-8 mt-1 pt-1.5 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>Helpful?</span>
                    <button
                      onClick={() => setFeedbackStatuses((prev) => ({ ...prev, [i]: "helpful" }))}
                      className={`p-1 rounded-lg hover:bg-muted transition-colors ${feedback === "helpful" ? "text-emerald-500 font-bold" : ""}`}
                      title="Yes, this was helpful"
                    >
                      <ThumbsUp className="size-3" />
                    </button>
                    <button
                      onClick={() => setFeedbackStatuses((prev) => ({ ...prev, [i]: "unhelpful" }))}
                      className={`p-1 rounded-lg hover:bg-muted transition-colors ${feedback === "unhelpful" ? "text-rose-500 font-bold" : ""}`}
                      title="No, I need more help"
                    >
                      <ThumbsDown className="size-3" />
                    </button>
                  </div>

                  {feedback === "helpful" && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Glad to help! Keep sparking! 🔥
                    </p>
                  )}

                  {feedback === "unhelpful" && (
                    <div className="rounded-2xl border border-border/80 bg-muted/40 p-3 space-y-2 text-xs">
                      <p className="font-bold text-foreground flex items-center gap-1.5">
                        <Headphones className="size-3.5 text-[#E5613A]" />
                        Didn't resolve your issue?
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Our creator and support desk are ready to assist you directly.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            const prevMsg = messages[i - 1]?.content || "";
                            const ticket = createSupportTicket({
                              category: "Spark AI Help",
                              title: prevMsg.slice(0, 40) || "AI Assistance",
                              description: `I need help with this question:\n"${prevMsg}"`,
                              userEmail: user?.email,
                              userId: user?.id,
                            });
                            toast.success(`Ticket #${ticket.ticketId} created!`);
                            window.location.href = ticket.mailtoUrl;
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#E5613A] px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs hover:brightness-110 transition active:scale-95"
                        >
                          <Mail className="size-3" />
                          <span>Email Support Ticket</span>
                        </button>
                        <a
                          href={`/support?tab=help&category=${encodeURIComponent("Bug / Error Report")}&message=${encodeURIComponent(
                            messages[i - 1]?.content
                              ? `I asked Spark AI the following question, but the response was unhelpful or incorrect:\n\n"${messages[i - 1].content}"\n\nPlease help me with this.`
                              : "I need assistance with an AI response."
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-card border border-border/80 px-2.5 py-1.5 text-[11px] font-bold text-foreground hover:bg-muted transition active:scale-95"
                        >
                          <ExternalLink className="size-3" />
                          <span>Open Support Desk</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {busy && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="mr-8 flex items-center gap-2 rounded-2xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground animate-pulse">
            <img
              src="/assets/mascot/mimo_welcome.jpg"
              alt="Mimo"
              className="size-5 rounded-full object-cover shrink-0"
            />
            <span>Mimo is thinking &amp; checking your study plan…</span>
          </div>
        )}
        {error && (
          <p role="alert" className="text-xs font-bold text-destructive">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Form */}
      <form
        className="flex gap-2 border-t border-border p-2 bg-card"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={4000}
          placeholder="Ask a question or manage your app…"
          className="min-w-0 flex-1 rounded-2xl bg-muted/40 px-3.5 py-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#E5613A]"
        />
        <Button
          type="submit"
          size="icon"
          disabled={busy || !input.trim()}
          aria-label="Send"
          className="rounded-xl bg-gradient-to-r from-[#FC9256] to-[#E5613A] text-white hover:brightness-110 active:scale-95 cursor-pointer shadow-xs"
        >
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}

/** Movable floating button with drag-to-remove bottom zone */
export function SparkAIFloating() {
  const hidden = useHidden();
  const examCtx = useExamMimoContext();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [overZone, setOverZone] = useState(false);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("spark-ai-open", onOpen);
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) ?? "null") as { x: number; y: number } | null;
      if (saved) setPos(clamp(saved));
    } catch {
      /* ignore */
    }
    const onResize = () => {
      setPos((prev) => (prev ? clamp(prev) : null));
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("spark-ai-open", onOpen);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  function clamp(p: { x: number; y: number }) {
    return {
      x: Math.min(Math.max(8, p.x), window.innerWidth - 64),
      y: Math.min(Math.max(8, p.y), window.innerHeight - 64),
    };
  }
  const inZone = (x: number, y: number) =>
    Math.hypot(x - window.innerWidth / 2, y - (window.innerHeight - 56)) < 56;

  return (
    <>
      {open && <SparkChat onClose={() => setOpen(false)} />}
      {!hidden && (
        <button
          aria-label="Open Mimo AI (drag to move)"
          className={`fixed ${examCtx?.enabled ? "z-[10040]" : "z-[90]"} size-14 touch-none rounded-full bg-cream shadow-[0_0_24px_rgba(252,108,54,0.55)] ring-4 ring-card border-2 border-[#FC6C36] transition-transform cursor-pointer ${dragging ? "scale-110" : "hover:scale-105 active:scale-95"} ${pos ? "" : "bottom-24 right-4 md:bottom-8 md:right-8"}`}
          style={pos ? { left: pos.x, top: pos.y } : undefined}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const next = { x: e.clientX - d.dx, y: e.clientY - d.dy };
            if (!d.moved && pos && Math.hypot(next.x - pos.x, next.y - pos.y) < 6) return;
            d.moved = true;
            setDragging(true);
            setOverZone(inZone(e.clientX, e.clientY));
            setPos(clamp(next));
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            setDragging(false);
            setOverZone(false);
            if (!d?.moved) return setOpen((o) => !o);
            if (inZone(e.clientX, e.clientY)) {
              setHidden(true);
              localStorage.removeItem(POS_KEY);
              setPos(null);
              return;
            }
            if (pos) localStorage.setItem(POS_KEY, JSON.stringify(pos));
          }}
        >
          <img
            src="/assets/mascot/mimo_welcome.jpg"
            alt="Mimo AI"
            draggable={false}
            className="h-full w-full rounded-full object-cover pointer-events-none select-none"
          />
          <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-full bg-gradient-to-r from-[#FC9256] to-[#E5613A] px-1.5 py-0.5 text-[9px] font-black text-white shadow ring-2 ring-card">
            AI 🐾
          </span>
        </button>
      )}
      {dragging && (
        <div
          className={`pointer-events-none fixed bottom-6 left-1/2 z-[85] grid size-16 -translate-x-1/2 place-items-center rounded-full border-2 border-dashed text-xl transition ${overZone ? "scale-125 border-brand bg-brand text-brand-foreground" : "border-cream bg-ink/80 text-cream"}`}
          aria-hidden
        >
          ✕
        </div>
      )}
    </>
  );
}

/** You page card: open Spark AI, or bring the floating button back. */
export function SparkAIRestore() {
  const hidden = useHidden();
  return (
    <section className="flex items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-brand/15 to-accent/20 p-4 ring-1 ring-border/60">
      <div className="flex items-center gap-3">
        <img
          src="/assets/mascot/mimo_chai.jpg"
          alt="Mimo AI"
          className="size-12 rounded-2xl object-cover border-2 border-brand/40 shadow-xs bg-cream shrink-0"
        />
        <div>
          <p className="font-display text-base font-bold">Mimo AI 🐾</p>
          <p className="text-xs text-muted-foreground">
            {hidden ? "Tucked away here. Bring Mimo back anytime." : "Drag the floating Mimo button here to tuck it away."}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
        <Button size="sm" onClick={openChat}>
          Ask Mimo
        </Button>
        {hidden && (
          <Button size="sm" variant="secondary" onClick={() => setHidden(false)}>
            Show button
          </Button>
        )}
      </div>
    </section>
  );
}
