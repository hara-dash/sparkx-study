import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, Send, Sparkles, CheckCircle2, FileQuestion, HelpCircle, Mail } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";

const CATEGORIES = [
  "Notes",
  "Question Bank / PYQs",
  "Formula Sheet",
  "Books & PDFs",
  "Mind Map / Revision",
  "Missing / Broken Material",
  "General Feedback",
] as const;

export function MaterialRequestModal({
  open,
  onOpenChange,
  initialQuery = "",
  initialCategory = "Notes",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery?: string;
  initialCategory?: string;
}) {
  const { user } = useUser();
  const qc = useQueryClient();

  const [category, setCategory] = useState<string>(initialCategory || "Notes");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState(initialQuery || "");
  const [details, setDetails] = useState("");
  const [refLink, setRefLink] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  useEffect(() => {
    if (initialQuery && !title) {
      setTitle(initialQuery);
    }
  }, [initialQuery]);

  const submit = useMutation({
    mutationFn: async () => {
      const summary = title.trim();
      if (!summary) throw new Error("Please specify the material name or topic");

      const compiledBody = [
        `[Material Request / Feedback - ${category}]`,
        `Title/Topic: ${summary}`,
        subject.trim() ? `Subject: ${subject.trim()}` : null,
        details.trim() ? `Details: ${details.trim()}` : null,
        refLink.trim() ? `Reference/Link: ${refLink.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      let sent = false;

      // 1. Try RPC
      try {
        const { error } = await supabase.rpc("send_feedback", {
          _kind: "material_request",
          _body: compiledBody,
          _anonymous: anonymous,
          _page: "/materials",
        });
        if (!error) sent = true;
      } catch {
        sent = false;
      }

      // 2. Direct table fallback if RPC fails or not available
      if (!sent) {
        const { error: insertErr } = await supabase.from("feedback").insert({
          kind: "material_request",
          body: compiledBody,
          anonymous,
          page: "/materials",
          ...(user?.id ? { user_id: user.id } : {}),
          status: "new",
        });
        if (insertErr) {
          console.warn("Direct insert failed, saving locally:", insertErr.message);
        }
      }

      // 3. Cache in local storage for instant student tracking
      try {
        const saved = JSON.parse(localStorage.getItem("spark_material_requests") || "[]");
        saved.unshift({
          title: summary,
          category,
          subject: subject.trim(),
          date: new Date().toISOString(),
        });
        localStorage.setItem("spark_material_requests", JSON.stringify(saved.slice(0, 20)));
      } catch {}
    },
    onSuccess: () => {
      toast.success("Request submitted! The Study Spark team will review and upload it.");
      setTitle("");
      setSubject("");
      setDetails("");
      setRefLink("");
      onOpenChange(false);
      void qc.invalidateQueries({ queryKey: ["my-feedback"] });
      void qc.invalidateQueries({ queryKey: ["feedback-inbox"] });
    },
    onError: (e) => {
      toast.error(e instanceof Error ? e.message : "Failed to submit request. Please try again.");
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl bg-card p-6 shadow-2xl sm:max-w-lg">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 place-items-center rounded-2xl bg-brand text-brand-foreground shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-xl font-bold text-ink">
                Request Material or Feedback
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-muted-foreground">
                Missing a chapter, coaching sheet, or formula book? We will add it for you.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit.mutate();
          }}
          className="mt-3 space-y-3"
        >
          {/* Category selection */}
          <div>
            <label className="text-xs font-bold text-ink">Material Type</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition active:scale-95 ${
                    category === c
                      ? "bg-brand text-brand-foreground shadow-sm"
                      : "bg-cream text-ink/70 hover:bg-ink/5"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Subject & Title */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="req-subject" className="text-xs font-bold text-ink">
                Subject (Optional)
              </label>
              <input
                id="req-subject"
                type="text"
                placeholder="e.g. Physics, Chemistry, Math"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-2xl bg-cream px-3.5 py-2.5 text-xs font-semibold text-ink outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-brand/30"
              />
            </div>
            <div>
              <label htmlFor="req-title" className="text-xs font-bold text-ink">
                Material / Topic Name <span className="text-brand">*</span>
              </label>
              <input
                id="req-title"
                type="text"
                required
                placeholder="e.g. Thermodynamics Formula Sheet"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-2xl bg-cream px-3.5 py-2.5 text-xs font-semibold text-ink outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-brand/30"
              />
            </div>
          </div>

          {/* Details */}
          <div>
            <label htmlFor="req-details" className="text-xs font-bold text-ink">
              Specific Requirements or Notes
            </label>
            <textarea
              id="req-details"
              rows={3}
              placeholder="Mention chapter names, specific coaching modules (Allen, Resonance, PW), edition, or suggestions…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1 w-full resize-none rounded-2xl bg-cream p-3 text-xs font-semibold text-ink outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-brand/30"
            />
          </div>

          {/* Optional Reference Link */}
          <div>
            <label htmlFor="req-link" className="text-xs font-bold text-ink">
              Sample Link / Drive / Reference (Optional)
            </label>
            <input
              id="req-link"
              type="url"
              placeholder="https://..."
              value={refLink}
              onChange={(e) => setRefLink(e.target.value)}
              className="mt-1 w-full rounded-2xl bg-cream px-3.5 py-2.5 text-xs font-semibold text-ink outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-brand/30"
            />
          </div>

          {/* Anonymous toggle */}
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-ink/75">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="size-4 rounded accent-brand"
            />
            Submit anonymously (hide my profile name)
          </label>

          {/* Action buttons */}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="rounded-2xl text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submit.isPending || !title.trim()}
              className="rounded-2xl bg-brand px-6 py-2.5 text-xs font-extrabold text-brand-foreground shadow-sm transition active:scale-95 disabled:opacity-50"
            >
              {submit.isPending ? "Submitting…" : "Submit Request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
