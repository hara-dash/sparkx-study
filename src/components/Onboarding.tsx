import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { useExamList } from "@/lib/exam-catalog";
import { claimReferralCode, readPendingReferral } from "@/lib/referrals";
import { Button } from "@/components/ui/button";

/* ─── helpers ─────────────────────────────────────────────────────────── */

function handleDateInput(
  raw: string,
  setDisplay: (v: string) => void,
  setIso: (v: string) => void,
) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  let formatted = digits;
  if (digits.length > 2) formatted = digits.slice(0, 2) + "/" + digits.slice(2);
  if (digits.length > 4)
    formatted = digits.slice(0, 2) + "/" + digits.slice(2, 4) + "/" + digits.slice(4);
  setDisplay(formatted);
  if (digits.length === 8) {
    const dd = digits.slice(0, 2), mm = digits.slice(2, 4), yyyy = digits.slice(4);
    setIso(`${yyyy}-${mm}-${dd}`);
  } else {
    setIso("");
  }
}

function daysUntil(isoDate: string): number | null {
  if (!isoDate) return null;
  const diff = new Date(isoDate).getTime() - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days > 0 ? days : null;
}

/* ─── progress dots ───────────────────────────────────────────────────── */

function ProgressDots({ step }: { step: number }) {
  if (step === 0) return null;
  return (
    <div className="flex justify-center gap-2 pt-6 pb-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${
            step === i
              ? "w-6 bg-brand"
              : step > i
                ? "w-2 bg-brand/40"
                : "w-2 bg-ink/15"
          }`}
        />
      ))}
    </div>
  );
}

/* ─── slide wrapper ───────────────────────────────────────────────────── */

function Slide({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col px-6 pb-10 pt-4 animate-in fade-in slide-in-from-right-4 duration-300">
      {children}
    </div>
  );
}

/* ─── feature teaser ──────────────────────────────────────────────────── */

function Teaser({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="mt-auto rounded-2xl bg-ink/5 px-4 py-3 text-sm text-ink/60 font-semibold flex items-start gap-2">
      <span className="text-base shrink-0">{icon}</span>
      <span>{text}</span>
    </div>
  );
}

/* ─── main component ──────────────────────────────────────────────────── */

export function Onboarding() {
  const { user } = useUser();
  const qc = useQueryClient();
  const exams = useExamList();
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState(0);
  const [exam, setExam] = useState("");
  const [displayDate, setDisplayDate] = useState("");
  const [isoDate, setIsoDate] = useState("");
  const [goal, setGoal] = useState(4);
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const [referralCode, setReferralCode] = useState<string>(() => readPendingReferral() || "");
  const [showReferralInput, setShowReferralInput] = useState(false);
  const [referralBusy, setReferralBusy] = useState(false);
  const [referralApplied, setReferralApplied] = useState(false);
  const [referralMsg, setReferralMsg] = useState("");

  const me = useQuery({
    queryKey: ["onboarded", user?.id],
    enabled: !!user,
    queryFn: async () =>
      (
        await supabase
          .from("profiles")
          .select("onboarded_at")
          .eq("id", user!.id)
          .maybeSingle()
      ).data,
  });

  if (!user || !me.data || me.data.onboarded_at || dismissed) return null;

  const examData = exams.data?.find((e) => e.id === exam);
  const subjects = examData?.subjects ?? [];
  const allSubjects = [
    ...new Set([
      ...picked,
      ...extra
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ]),
  ].slice(0, 30);

  async function handleApplyReferral() {
    const clean = referralCode.trim();
    if (clean.length < 5) {
      toast.error("Please enter a valid referral code");
      return;
    }
    setReferralBusy(true);
    try {
      const res = await claimReferralCode(clean);
      if (res.success) {
        setReferralApplied(true);
        setReferralMsg("Referral code applied! Welcome bonus unlocked 🎁");
        toast.success("Referral applied! Bonus unlocked.");
      } else {
        setReferralMsg(res.error || "Could not apply referral code");
        toast.error(res.error || "Could not apply referral code");
      }
    } catch {
      setReferralMsg("Network error applying referral");
    } finally {
      setReferralBusy(false);
    }
  }

  async function finish(skip: boolean) {
    setBusy(true);
    const codeToClaim = (referralCode.trim() || readPendingReferral() || "").trim();
    if (codeToClaim.length >= 5 && !referralApplied) {
      void claimReferralCode(codeToClaim).catch(() => {});
    }

    if (user?.id) {
      try {
        if (skip) {
          localStorage.setItem(`spark_skipped_onboarding_${user.id}`, "true");
          localStorage.removeItem(`spark_profile_completed_${user.id}`);
        } else {
          localStorage.removeItem(`spark_skipped_onboarding_${user.id}`);
          localStorage.setItem(`spark_profile_completed_${user.id}`, "true");
        }
      } catch {}
    }

    const { error } = await supabase.rpc("complete_onboarding", {
      _exam: exam || "other",
      _date: (isoDate || null) as string,
      _goal: goal,
      _subjects: allSubjects.length ? allSubjects : ["Study"],
      _skip: skip,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }

    // Persist skip vs completed state into profile focus_layout
    if (user?.id) {
      void (async () => {
        try {
          const { data } = await supabase.from("profiles").select("focus_layout").eq("id", user.id).maybeSingle();
          const currentFl = (data?.focus_layout && typeof data.focus_layout === "object") ? { ...(data.focus_layout as any) } : {};
          if (skip) {
            currentFl.skipped_onboarding = true;
            currentFl.profile_completed = false;
          } else {
            currentFl.skipped_onboarding = false;
            currentFl.profile_completed = true;
          }
          await supabase.from("profiles").update({ focus_layout: currentFl }).eq("id", user.id);
        } catch {}
      })();
    }

    setDismissed(true);
    for (const k of ["onboarded", "exam-profile", "account-subjects", "exam-subjects", "profile"])
      void qc.invalidateQueries({ queryKey: [k] });
    if (!skip && typeof window !== "undefined") {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("sparkx:start-walkthrough"));
      }, 350);
    }
  }

  const days = daysUntil(isoDate);

  /* ── Slide 0: Welcome ──────────────────────────────────────────────── */
  const slide0 = (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-8 text-center">
      <div className="relative">
        <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-brand/30 via-amber-400/20 to-brand/10 blur-lg animate-pulse" />
        <img
          src="/assets/mascot/mimo_welcome.jpg"
          alt="Mimo the Study SparkX Cat"
          className="relative size-28 rounded-3xl object-cover border-2 border-brand/40 shadow-xl"
        />
      </div>
      <div>
        <h1 className="font-display text-4xl font-black leading-tight text-ink">
          Welcome to
          <br />
          Study SparkX
        </h1>
        <p className="mt-2 text-base font-semibold text-ink/60">
          Mimo & your focused study sanctuary await.
        </p>
      </div>
      <div className="mt-2 w-full max-w-xs space-y-3">
        <button
          onClick={() => setStep(1)}
          className="w-full rounded-2xl bg-brand px-8 py-4 font-display text-lg font-black text-white shadow-lg transition-transform active:scale-95"
        >
          Let's set you up →
        </button>
        <button
          onClick={() => void finish(true)}
          className="block w-full text-xs text-ink/40 underline underline-offset-2"
        >
          Skip for now
        </button>
      </div>
    </div>
  );

  /* ── Slide 1: Exam pick ────────────────────────────────────────────── */
  const slide1 = (
    <Slide>
      <h2 className="font-display text-2xl font-black text-ink">
        What are you preparing for? 🎯
      </h2>
      <p className="mt-1 text-sm text-ink/50">Pick the one that fits you best.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {(exams.data ?? []).map((e) => (
          <button
            key={e.id}
            onClick={() => {
              setExam(e.id);
              setPicked(e.subjects);
            }}
            className={`rounded-full px-4 py-2 text-sm font-extrabold transition-all ${
              exam === e.id
                ? "bg-brand text-white shadow-md scale-105"
                : "bg-ink/8 text-ink hover:bg-ink/15"
            }`}
          >
            {e.name}
          </button>
        ))}
        <button
          onClick={() => {
            setExam("other");
            setPicked([]);
          }}
          className={`rounded-full px-4 py-2 text-sm font-extrabold transition-all ${
            exam === "other"
              ? "bg-brand text-white shadow-md scale-105"
              : "bg-ink/8 text-ink hover:bg-ink/15"
          }`}
        >
          Something else
        </button>
      </div>
      <div className="mt-auto space-y-3">
        <Teaser
          icon="💡"
          text="We'll personalise your Exam Hub and unlock relevant mock tests & PYQs."
        />
        <Button
          onClick={() => setStep(2)}
          disabled={!exam}
          className="w-full rounded-2xl py-6 font-display text-base font-black"
        >
          Continue →
        </Button>
      </div>
    </Slide>
  );

  /* ── Slide 2: Exam date ────────────────────────────────────────────── */
  const slide2 = (
    <Slide>
      <h2 className="font-display text-2xl font-black text-ink">
        When is your exam? 📅
      </h2>
      <p className="mt-1 text-sm text-ink/50">We'll count down every day.</p>
      <div className="mt-5">
        <input
          type="text"
          inputMode="numeric"
          placeholder="DD / MM / YYYY"
          value={displayDate}
          onChange={(e) =>
            handleDateInput(e.target.value, setDisplayDate, setIsoDate)
          }
          className="w-full rounded-2xl border-2 border-ink/10 bg-ink/5 px-5 py-4 text-center font-display text-2xl font-black tracking-widest text-ink placeholder:text-ink/25 focus:border-brand focus:outline-none"
        />
        {days !== null && (
          <div className="mt-3 rounded-2xl bg-brand/10 px-4 py-3 text-center text-sm font-bold text-brand">
            ⏱️ {days} days to go — let's make them count!
          </div>
        )}
      </div>
      <div className="mt-auto space-y-3">
        <Teaser
          icon="📊"
          text="Your exam countdown will appear on your dashboard every day you open the app."
        />
        <Button
          onClick={() => setStep(3)}
          className="w-full rounded-2xl py-6 font-display text-base font-black"
        >
          {isoDate ? "Continue →" : "Skip this →"}
        </Button>
      </div>
    </Slide>
  );

  /* ── Slide 3: Daily goal ───────────────────────────────────────────── */
  const goalOptions = [1, 2, 3, 4, 5, 6];
  const slide3 = (
    <Slide>
      <h2 className="font-display text-2xl font-black text-ink">
        How many hours can you study daily? 💪
      </h2>
      <p className="mt-1 text-sm text-ink/50">
        Be honest — you can always change this later.
      </p>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {goalOptions.map((h) => (
          <button
            key={h}
            onClick={() => setGoal(h)}
            className={`rounded-2xl py-4 font-display text-lg font-black transition-all ${
              goal === h
                ? "bg-ink text-cream shadow-md scale-105"
                : "bg-ink/8 text-ink hover:bg-ink/15"
            }`}
          >
            {h === 6 ? "6h+" : `${h}h`}
          </button>
        ))}
      </div>
      <div className="mt-auto space-y-3">
        <Teaser
          icon="🔥"
          text="We'll track your streak and celebrate every goal you hit. Consistency beats perfection."
        />
        <Button
          onClick={() => setStep(4)}
          className="w-full rounded-2xl py-6 font-display text-base font-black"
        >
          Continue →
        </Button>
      </div>
    </Slide>
  );

  /* ── Slide 4: Subjects ─────────────────────────────────────────────── */
  const slide4 = (
    <Slide>
      <h2 className="font-display text-2xl font-black text-ink">
        Your subjects 📚
      </h2>
      <p className="mt-1 text-sm text-ink/50">
        Select all that apply — we'll set up your chapter tracker.
      </p>
      <div className="mt-4 flex flex-wrap gap-2 overflow-y-auto max-h-52">
        {subjects.length > 0 ? (
          subjects.map((s) => (
            <button
              key={s}
              onClick={() =>
                setPicked((p) =>
                  p.includes(s) ? p.filter((x) => x !== s) : [...p, s],
                )
              }
              className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                picked.includes(s)
                  ? "bg-brand text-white scale-105"
                  : "bg-ink/8 text-ink hover:bg-ink/15"
              }`}
            >
              {s}
            </button>
          ))
        ) : (
          <p className="text-sm text-ink/40">
            Enter your subjects below, separated by commas.
          </p>
        )}
      </div>
      <input
        value={extra}
        onChange={(e) => setExtra(e.target.value)}
        placeholder="Add custom subjects, separated by commas…"
        className="mt-3 w-full rounded-2xl border border-ink/10 bg-ink/5 px-4 py-3 text-sm text-ink placeholder:text-ink/30 focus:border-brand focus:outline-none"
      />
      <div className="mt-auto space-y-3">
        <Teaser
          icon="📈"
          text="Rate each chapter, spot your weak spots, and build a study plan that actually works."
        />
        <Button
          onClick={() => setStep(5)}
          className="w-full rounded-2xl py-6 font-display text-base font-black"
        >
          {allSubjects.length > 0 ? "Continue →" : "Skip this →"}
        </Button>
      </div>
    </Slide>
  );

  /* ── Slide 5: All set ──────────────────────────────────────────────── */
  const slide5 = (
    <Slide>
      <div className="flex flex-1 flex-col items-center justify-center text-center gap-4">
        <div className="text-5xl">🎉</div>
        <h2 className="font-display text-3xl font-black text-ink">
          You're all set!
        </h2>
        <p className="text-sm text-ink/50">Here's what we've got for you:</p>
        <div className="mt-2 w-full rounded-2xl bg-ink/5 px-5 py-4 text-left space-y-2.5">
          <div className="flex items-center gap-3 text-sm font-bold text-ink">
            <span className="text-brand">✓</span>
            <span>
              Exam:{" "}
              <span className="font-black">
                {examData?.name ?? exam ?? "Not set"}
              </span>
            </span>
          </div>
          {days !== null && (
            <div className="flex items-center gap-3 text-sm font-bold text-ink">
              <span className="text-brand">✓</span>
              <span>
                Exam date:{" "}
                <span className="font-black">{displayDate}</span>
                <span className="text-ink/50 font-normal">
                  {" "}
                  ({days} days away)
                </span>
              </span>
            </div>
          )}
          <div className="flex items-center gap-3 text-sm font-bold text-ink">
            <span className="text-brand">✓</span>
            <span>
              Daily goal: <span className="font-black">{goal}h</span>
            </span>
          </div>
          {allSubjects.length > 0 && (
            <div className="flex items-start gap-3 text-sm font-bold text-ink">
              <span className="text-brand shrink-0">✓</span>
              <span>
                Subjects:{" "}
                <span className="font-black">
                  {allSubjects.slice(0, 4).join(", ")}
                  {allSubjects.length > 4 && ` +${allSubjects.length - 4} more`}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Subtle, non-intrusive referral code accordion */}
        <div className="w-full text-center pt-1">
          {!showReferralInput ? (
            <button
              type="button"
              onClick={() => setShowReferralInput(true)}
              className="text-xs font-semibold text-ink/40 hover:text-ink/80 transition-colors underline underline-offset-4"
            >
              Have a friend's referral code? (Optional)
            </button>
          ) : (
            <div className="rounded-2xl border border-ink/10 bg-ink/5 p-3.5 text-left space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-xs font-bold text-ink/70">
                <span>Enter Referral Code</span>
                <button
                  type="button"
                  onClick={() => setShowReferralInput(false)}
                  className="text-[11px] text-ink/40 hover:text-ink/80"
                >
                  Hide
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SPK-ABC123"
                  className="flex-1 rounded-xl bg-cream px-3 py-2 text-xs font-mono font-bold uppercase outline-none focus:ring-2 focus:ring-brand text-ink"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={referralBusy || referralCode.trim().length < 5 || referralApplied}
                  onClick={handleApplyReferral}
                  className="rounded-xl px-3 text-xs font-extrabold"
                >
                  {referralApplied ? "Applied ✓" : referralBusy ? "..." : "Apply"}
                </Button>
              </div>
              {referralMsg && (
                <p className={`text-[11px] font-bold ${referralApplied ? "text-emerald-600" : "text-amber-600"}`}>
                  {referralMsg}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-brand/10 border border-brand/20 p-3 text-left">
          <img
            src="/assets/mascot/mimo_excited.jpg"
            alt="Mimo Excited"
            className="size-11 rounded-xl object-cover shrink-0 border border-brand/30"
          />
          <p className="text-xs font-semibold text-ink/80 leading-snug">
            Mimo's excited! Next up: a quick interactive tour of Focus, Hidden Gems, Exam Hub &amp; 1-Tap Help (skippable anytime).
          </p>
        </div>

        <button
          onClick={() => void finish(false)}
          disabled={busy}
          className="mt-4 w-full rounded-2xl bg-brand px-8 py-4 font-display text-lg font-black text-white shadow-lg transition-transform active:scale-95 disabled:opacity-60"
        >
          {busy ? "Setting up…" : "Start Studying →"}
        </button>
      </div>
    </Slide>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-cream">
      <ProgressDots step={step} />

      {/* Back button */}
      {step >= 1 && step <= 4 && (
        <button
          onClick={() => setStep((s) => s - 1)}
          className="absolute left-5 top-5 z-10 rounded-full bg-ink/8 px-3 py-1.5 text-xs font-bold text-ink/60 hover:bg-ink/15"
        >
          ← Back
        </button>
      )}

      <div className="flex flex-1 flex-col max-w-md w-full mx-auto overflow-hidden">
        {step === 0 && slide0}
        {step === 1 && slide1}
        {step === 2 && slide2}
        {step === 3 && slide3}
        {step === 4 && slide4}
        {step === 5 && slide5}
      </div>
    </div>
  );
}
