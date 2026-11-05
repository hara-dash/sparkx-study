import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Send, X } from "lucide-react";
import { SparkLogo } from "@/components/SparkLogo";
import { MessageResponse } from "@/components/ai-elements/message";
import { askSparkAI } from "@/lib/spark-ai.functions";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth";

const CHAT_KEY = "study-spark-ai-chat";
const HIDDEN_KEY = "spark-ai-hidden";
const POS_KEY = "spark-ai-pos";
const EVT = "spark-ai-change";

function readHidden() {
  return typeof window !== "undefined" && localStorage.getItem(HIDDEN_KEY) === "1";
}
function setHidden(v: boolean) {
  localStorage.setItem(HIDDEN_KEY, v ? "1" : "0");
  window.dispatchEvent(new Event(EVT));
}
function openChat() {
  window.dispatchEvent(new Event("spark-ai-open"));
}

function useHidden() {
  const [hidden, set] = useState(true);
  useEffect(() => {
    const sync = () => set(readHidden());
    sync();
    window.addEventListener(EVT, sync);
    return () => window.removeEventListener(EVT, sync);
  }, []);
  return hidden;
}

type Msg = { role: "user" | "assistant"; content: string };
const SUBJECTS = ["Any", "Physics", "Chemistry", "Maths", "Biology"] as const;
const MODES = ["Explain", "Summarize", "Solve", "Study plan"] as const;

function SparkChat({ onClose }: { onClose: () => void }) {
  const ask = useServerFn(askSparkAI);
  const { user } = useUser();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const chatKey = user ? `${CHAT_KEY}:${user.id}` : null;
  useEffect(() => {
    let restored: Msg[] = [];
    try {
      const saved: unknown = chatKey ? JSON.parse(localStorage.getItem(chatKey) ?? "[]") : [];
      if (Array.isArray(saved)) restored = saved.filter((m): m is Msg =>
        !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-20);
    } catch { /* unavailable storage */ }
    setMessages(restored);
    setLoadedKey(chatKey);
  }, [chatKey]);
  useEffect(() => {
    if (!chatKey || loadedKey !== chatKey) return;
    try { localStorage.setItem(chatKey, JSON.stringify(messages.slice(-20))); } catch { /* storage full */ }
  }, [chatKey, loadedKey, messages]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]>("Any");
  const [mode, setMode] = useState<(typeof MODES)[number]>("Explain");
  const endRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }].slice(-20);
    setMessages(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const { reply } = await ask({ data: { messages: next, subject, mode } });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Spark AI could not answer");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Spark AI"
      className="fixed inset-x-3 bottom-24 z-[120] flex max-h-[70dvh] flex-col overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-border md:inset-x-auto md:bottom-6 md:right-6 md:w-96"
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-brand to-accent px-4 py-3 text-brand-foreground">
        <p className="flex items-center gap-2 font-display font-bold">
          <SparkLogo className="size-5" /> Spark AI
        </p>
        <div className="flex items-center gap-2">
        <Button variant="ghost" disabled={busy} onClick={() => { setMessages([]); setError(""); }} className="rounded-full bg-brand-foreground/15 px-2.5 py-1 text-[11px] font-extrabold">New chat</Button>
        <button aria-label="Close Spark AI" onClick={onClose} className="rounded-full p-1">
          <X className="size-4" />
        </button>
        </div>
      </div>
      <div className="space-y-1.5 border-b border-border p-2">
        <div className="flex gap-1 overflow-x-auto">
          {SUBJECTS.map((s) => (
            <button key={s} onClick={() => setSubject(s)} className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${subject === s ? "bg-brand text-brand-foreground" : "bg-cream"}`}>{s}</button>
          ))}
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {MODES.map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${mode === m ? "bg-ink text-cream" : "bg-muted"}`}>{m}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="rounded-2xl bg-cream p-3 text-muted-foreground">
              Pick a subject and mode, then ask anything 📚
            </p>
            {["Explain Newton's 3rd law simply", "Summarize Chemical Bonding", "Make a 7-day revision plan"].map((s) => (
              <button
                key={s}
                onClick={() => setInput(s)}
                className="block w-full rounded-2xl border border-border px-3 py-2 text-left text-xs font-bold hover:bg-cream"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="ml-8 whitespace-pre-wrap rounded-2xl bg-ink px-3 py-2 text-cream">
              {m.content}
            </p>
          ) : (
            <div key={i} className="mr-2 flex gap-2">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-brand-foreground">
                <SparkLogo className="size-4" />
              </span>
              <div className="prose prose-sm min-w-0 max-w-none text-ink dark:prose-invert">
                <MessageResponse>{m.content}</MessageResponse>
              </div>
            </div>
          ),
        )}
        {busy && <p className="mr-8 animate-pulse rounded-2xl bg-cream px-3 py-2">Thinking…</p>}
        {error && (
          <p role="alert" className="text-xs font-bold text-destructive">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="flex gap-2 border-t border-border p-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={4000}
          placeholder="Ask Spark AI…"
          className="min-w-0 flex-1 rounded-2xl bg-cream px-3 py-2 text-sm outline-none"
        />
        <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send">
          <Send />
        </Button>
      </form>
    </div>
  );
}

/** Movable floating button; drag it onto the "Move to You" zone to tuck it away. */
export function SparkAIFloating() {
  const hidden = useHidden();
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
    return () => window.removeEventListener("spark-ai-open", onOpen);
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
          aria-label="Open Spark AI (drag to move)"
          className={`fixed z-[90] grid size-14 touch-none place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-brand-foreground shadow-xl ring-4 ring-card transition-transform ${dragging ? "scale-110" : "active:scale-95"} ${pos ? "" : "bottom-24 right-4 md:bottom-8 md:right-8"}`}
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
          <SparkLogo className="size-7" />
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
        <span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-brand-foreground">
          <SparkLogo className="size-6" />
        </span>
        <div>
          <p className="font-display text-base">Spark AI</p>
          <p className="text-xs text-muted-foreground">
            {hidden ? "Tucked away here. Bring it back anytime." : "Drag the floating button here to tuck it away."}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
        <Button size="sm" onClick={openChat}>
          Ask AI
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
