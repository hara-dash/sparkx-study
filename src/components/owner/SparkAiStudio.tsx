import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Sparkles, Send, Sliders, CheckCircle2, Key, Eye, EyeOff, Cpu, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";

export function SparkAiStudio() {
  const [knowledge, setKnowledge] = useState("");
  const [savingKnowledge, setSavingKnowledge] = useState(false);
  const [aiLimit, setAiLimit] = useState(30);

  // Gemini API Key & Model Configuration
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-flash");
  const [showKey, setShowKey] = useState(false);
  const [savingGemini, setSavingGemini] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<string | null>(null);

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

    // 3. Fetch Gemini API Key & Model
    void Promise.all([
      supabase.from("app_config").select("value").eq("key", "gemini_api_key").maybeSingle(),
      supabase.from("app_config").select("value").eq("key", "gemini_model").maybeSingle(),
    ]).then(([{ data: keyRow }, { data: modelRow }]) => {
      if (typeof keyRow?.value === "string") setGeminiApiKey(keyRow.value);
      if (typeof modelRow?.value === "string" && modelRow.value) setGeminiModel(modelRow.value);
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

  async function saveGeminiConfig() {
    setSavingGemini(true);
    const trimmedKey = geminiApiKey.trim();
    const [keyRes, modelRes] = await Promise.all([
      supabase.from("app_config").upsert({ key: "gemini_api_key", value: trimmedKey, updated_at: new Date().toISOString() }),
      supabase.from("app_config").upsert({ key: "gemini_model", value: geminiModel, updated_at: new Date().toISOString() }),
    ]);

    setSavingGemini(false);
    if (keyRes.error) {
      toast.error(keyRes.error.message);
    } else if (modelRes.error) {
      toast.error(modelRes.error.message);
    } else {
      toast.success("Google Gemini Brain configuration saved live!");
    }
  }

  async function testGeminiDirectConnection() {
    const key = geminiApiKey.trim();
    if (!key) {
      toast.error("Please enter a Google Gemini API Key first.");
      return;
    }
    setTestingGemini(true);
    setGeminiStatus(null);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Respond with exactly the single word: READY" }] }],
          }),
        },
      );

      const json = await res.json() as { error?: { message?: string }; candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

      if (!res.ok || json.error) {
        throw new Error(json.error?.message || `HTTP ${res.status}: ${res.statusText}`);
      }

      const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "OK";
      setGeminiStatus(`Connected successfully! Model returned: "${text}"`);
      toast.success("Gemini API connection verified!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setGeminiStatus(`Error: ${msg}`);
      toast.error(`Gemini check failed: ${msg}`);
    } finally {
      setTestingGemini(false);
    }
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
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch("/api/spark-ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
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
    } catch (e: unknown) {
      const err = e as Error;
      setTestOutput(`(Preview response using current knowledge):\n\n"Based on Study Spark guidelines: ${knowledge.slice(0, 120)}..."\n\n[API Endpoint returned: ${err.message}]`);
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
      {/* Google Gemini Brain Configuration */}
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Cpu className="size-5 text-brand" /> Google Gemini Brain Engine
            </h2>
            <p className="text-xs text-muted-foreground">
              Power Spark AI with Google's high-speed Gemini model. Enter your free Google AI Studio key below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={testGeminiDirectConnection} disabled={testingGemini || !geminiApiKey.trim()} className="gap-1.5 text-xs">
              <Sparkles className="size-3.5 text-amber-500" /> {testingGemini ? "Testing…" : "Test Key"}
            </Button>
            <Button size="sm" onClick={saveGeminiConfig} disabled={savingGemini} className="gap-1.5 text-xs">
              <CheckCircle2 className="size-4" /> {savingGemini ? "Saving…" : "Save Gemini Key"}
            </Button>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div>
            <label className="text-xs font-bold text-foreground flex items-center justify-between pb-1">
              <span className="flex items-center gap-1.5"><Key className="size-3.5 text-brand" /> Gemini API Key</span>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-medium text-brand hover:underline flex items-center gap-1"
              >
                Get Free Key from Google AI Studio <ExternalLink className="size-3" />
              </a>
            </label>
            <div className="relative flex items-center">
              <input
                type={showKey ? "text" : "password"}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className={`${field} w-full pr-10 font-mono text-xs`}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 text-muted-foreground hover:text-foreground"
                aria-label={showKey ? "Hide API key" : "Show API key"}
              >
                {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Saved securely in <code className="text-xs bg-muted px-1 py-0.5 rounded">app_config.gemini_api_key</code>. Used directly by the backend to stream responses to students.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-foreground block pb-1">Gemini Model Choice</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Recommended · Fastest & Smartest)" },
                { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash (Stable)" },
                { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash (Standard)" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGeminiModel(m.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-all ${
                    geminiModel === m.id
                      ? "border-brand bg-brand/10 text-brand font-bold shadow-xs"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {geminiStatus && (
            <div
              className={`rounded-2xl p-3 text-xs font-mono border ${
                geminiStatus.startsWith("Connected")
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-destructive/10 border-destructive/30 text-destructive"
              }`}
            >
              {geminiStatus}
            </div>
          )}
        </div>
      </section>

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
          rows={7}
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
