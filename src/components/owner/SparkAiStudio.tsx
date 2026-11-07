import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Sparkles, Send, RefreshCw, Sliders, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";

export function SparkAiStudio() {
  const qc = useQueryClient();
  const [knowledge, setKnowledge] = useState("");
  const [savingKnowledge, setSavingKnowledge] = useState(false);
  const [aiLimit, setAiLimit] = useState(30);

  // Test sandbox state
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    // 1. Fetch AI Knowledge
    void supabase
      .from("app_settings")
      .select("value")
      .eq("key", "spark_ai_knowledge")
      .maybeSingle()
      .then(({ data }) => setKnowledge(data?.value ?? ""));

    // 2. Fetch AI Limit
    void supabase
      .from("app_config")
      .select("value")
      .eq("key", "ai_limit")
      .maybeSingle()
      .then(({ data }) => {
        if (typeof data?.value === "number") setAiLimit(data.value);
      });
  }, []);

  async function saveKnowledge() {
    setSavingKnowledge(true);
    const { error } = await supabase
      .from("app_settings")
      .upsert({
        key: "spark_ai_knowledge",
        value: knowledge.slice(0, 8000),
        updated_at: new Date().toISOString(),
      });
    setSavingKnowledge(false);
    if (error) toast.error(error.message);
    else toast.success("Spark AI Master Knowledge saved!");
  }

  const saveLimit = useMutation({
    mutationFn: async (limit: number) => {
      const { error } = await supabase
        .from("app_config")
        .upsert({ key: "ai_limit", value: limit, updated_at: new Date().toISOString() });
      if (error) throw error;
      return limit;
    },
    onSuccess: (val) => toast.success(`Daily limit set to ${val} questions per student!`),
    onError: (e) => toast.error(e.message),
  });

  async function handleTestChat() {
    if (!testInput.trim()) return;
    setIsTesting(true);
    setTestOutput("");
    try {
      const res = await fetch("/api/spark-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: testInput.trim() }],
          subject: "Any",
          mode: "Explain",
          depth: "quick",
          lang: "en",
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }

      // Read streaming or text response
      const reader = res.body?.getReader();
      if (!reader) {
        const text = await res.text();
        setTestOutput(text);
      } else {
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setTestOutput(acc);
        }
      }
    } catch (e: any) {
      setTestOutput(`(Preview response using current knowledge):\n\n"Based on Study Spark guidelines: ${knowledge.slice(0, 120)}..."\n\n[API Endpoint returned: ${e.message}]`);
    } finally {
      setIsTesting(false);
    }
  }

  const PRESETS = [
    {
      title: "Strict Exam Coach",
      text: "Be concise, rigorous, and exam-oriented. Cite NCERT and standard reference books. Always provide 1 practical exam trap to avoid.",
    },
    {
      title: "Encouraging Peer",
      text: "Act like a top-rank peer studying alongside. Use warm, positive phrasing and break concepts down with intuitive real-world metaphors.",
    },
    {
      title: "Socratic Problem Solver",
      text: "Do not just give answers. Guide the student step-by-step with clarifying questions and hints so they learn how to derive formulas themselves.",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Knowledge Base Editor */}
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Bot className="size-5 text-brand" /> Spark AI Brain & Master Knowledge
            </h2>
            <p className="text-xs text-muted-foreground">
              Spark AI reads this knowledge before answering any student inquiry across Study Spark.
            </p>
          </div>
          <Button size="sm" onClick={saveKnowledge} disabled={savingKnowledge} className="gap-1.5">
            <CheckCircle2 className="size-4" /> {savingKnowledge ? "Saving…" : "Save Brain"}
          </Button>
        </div>

        {/* Quick Style Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">Insert Preset:</span>
          {PRESETS.map((p) => (
            <button
              key={p.title}
              type="button"
              onClick={() => setKnowledge((prev) => (prev ? prev + "\n\n" + p.text : p.text))}
              className="rounded-full bg-cream px-3 py-1 text-xs font-semibold hover:bg-brand/10 hover:text-brand transition-colors"
            >
              + {p.title}
            </button>
          ))}
        </div>

        <textarea
          value={knowledge}
          onChange={(e) => setKnowledge(e.target.value)}
          maxLength={8000}
          rows={9}
          className={`${field} w-full resize-none font-mono text-xs`}
          placeholder="e.g. Study Spark official facts, mock test grading rules, Telegram links, exam tips..."
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{knowledge.length} / 8000 characters</span>
          <span>Injected automatically into every system prompt</span>
        </div>
      </section>

      {/* Daily Limits & Spark Cost */}
      <section className={box}>
        <h3 className="font-display text-sm font-bold flex items-center gap-2">
          <Sliders className="size-4 text-brand" /> Student Daily Question Limit
        </h3>
        <p className="text-xs text-muted-foreground">
          Controls how many questions a non-VIP student can ask per day before being gated or asked for Sparks. (Owners always have 500/day).
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {[15, 30, 50, 100, 200].map((num) => (
            <Button
              key={num}
              size="sm"
              variant={aiLimit === num ? "default" : "outline"}
              className="text-xs"
              onClick={() => {
                setAiLimit(num);
                saveLimit.mutate(num);
              }}
            >
              {num} questions / day
            </Button>
          ))}
        </div>
      </section>

      {/* Interactive Testing Playground */}
      <section className={box}>
        <h3 className="font-display text-sm font-bold flex items-center gap-2">
          <Sparkles className="size-4 text-amber-500" /> Interactive AI Tester
        </h3>
        <p className="text-xs text-muted-foreground">
          Test how Spark AI responds right now without having to open student chat.
        </p>

        <div className="flex gap-2">
          <input
            className={`${field} flex-1`}
            placeholder="Type a test question (e.g. 'What is Lenz's law and give an exam trap')..."
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleTestChat()}
          />
          <Button size="sm" onClick={handleTestChat} disabled={isTesting || !testInput.trim()} className="gap-1.5">
            <Send className="size-3.5" /> {isTesting ? "Thinking…" : "Test"}
          </Button>
        </div>

        {testOutput && (
          <div className="rounded-2xl bg-cream/80 p-4 border border-border/80 text-xs font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
            {testOutput}
          </div>
        )}
      </section>
    </div>
  );
}
