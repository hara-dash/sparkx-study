import { useState, useEffect } from "react";
import { ShieldCheck, HeartHandshake, BookOpen, Lock, AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

const RULES_KEY = "spark_chat_rules_accepted_v1";

export function hasAcceptedChatRules(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(RULES_KEY) === "true";
  } catch {
    return false;
  }
}

export function acceptChatRules(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RULES_KEY, "true");
  } catch {}
}

const RULES = [
  {
    icon: HeartHandshake,
    color: "text-brand bg-brand/10",
    title: "Respect and Kindness First",
    desc: "Zero tolerance for bullying, personal insults, harassment, hate speech, or offensive language. Treat every peer with empathy.",
  },
  {
    icon: BookOpen,
    color: "text-accent bg-accent/20",
    title: "Academic and High-Focus Discussions",
    desc: "Keep chats constructive: ask doubts, discuss concepts, share exam strategies, and celebrate study wins. No spam, link dumping, or flood messages.",
  },
  {
    icon: Lock,
    color: "text-emerald-500 bg-emerald-500/10",
    title: "Protect Student Privacy and Safety",
    desc: "Never post phone numbers, personal addresses, passwords, social media handles, or sensitive personal details in public rooms.",
  },
  {
    icon: CheckCircle2,
    color: "text-blue-500 bg-blue-500/10",
    title: "Academic Honesty and Integrity",
    desc: "Share study notes and explanations ethically. Do not facilitate live exam cheating, paper leaks, or unfair assessment practices.",
  },
  {
    icon: AlertTriangle,
    color: "text-amber-500 bg-amber-500/10",
    title: "Moderator Oversight and Enforcement",
    desc: "Active moderators and automated safety filters protect all study spaces. Violations lead to immediate chat mutes or permanent account bans.",
  },
];

export function ChatRulesDialog({
  open,
  onOpenChange,
  onAgree,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree?: () => void;
}) {
  const handleAgree = () => {
    acceptChatRules();
    onOpenChange(false);
    onAgree?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl bg-card p-6 shadow-2xl sm:max-w-lg">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 place-items-center rounded-2xl bg-brand text-brand-foreground shadow-sm">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-xl font-bold text-ink">
                Community and Chat Rules
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-muted-foreground">
                Study Spark code of conduct for respectful and motivating study rooms
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="mt-3 max-h-[60vh] space-y-2.5 overflow-y-auto pr-1 text-ink">
          <div className="rounded-2xl bg-ink/5 p-3 text-xs font-semibold text-muted-foreground">
            Study Spark is a community dedicated to serious exam preparation. By chatting, commenting, or posting, you agree to uphold these standards:
          </div>

          <div className="space-y-2">
            {RULES.map((r, idx) => {
              const Icon = r.icon;
              return (
                <div
                  key={r.title}
                  className="flex items-start gap-3 rounded-2xl border border-border/70 bg-background/50 p-3 transition hover:bg-background"
                >
                  <div className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl ${r.color}`}>
                    <Icon className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink">
                      {idx + 1}. {r.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                      {r.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border/60 bg-cream/40 p-3 text-[11px] text-muted-foreground">
            Need to report an issue or review our policies? Read our{" "}
            <Link to="/terms" target="_blank" className="font-bold text-brand hover:underline inline-flex items-center gap-0.5">
              Terms of Service <ExternalLink className="size-2.5" />
            </Link>{" "}
            or contact us at{" "}
            <a href="mailto:studysparkx@yahoo.com" className="font-bold text-brand hover:underline">
              studysparkx@yahoo.com
            </a>.
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            onClick={handleAgree}
            className="w-full rounded-2xl bg-brand py-3 text-sm font-extrabold text-brand-foreground shadow-sm transition active:scale-[0.98] sm:w-auto sm:px-6"
          >
            I Agree and Promise to Keep It Respectful
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ChatRulesBadge({
  onClick,
  className = "",
}: {
  onClick?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (onClick) onClick();
          else setOpen(true);
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/10 px-3 py-1 text-xs font-extrabold text-brand transition active:scale-95 hover:bg-brand/20 ${className}`}
        title="Read chat and community guidelines"
      >
        <ShieldCheck className="size-3.5" />
        <span>Chat Rules</span>
      </button>

      <ChatRulesDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
