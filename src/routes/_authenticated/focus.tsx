import { isOffline, queueOfflineSession } from "@/lib/offline-queue";
import { notifyStudyStateChanged } from "@/lib/live-study-presence";
import { triggerPostSessionReferralCheck } from "@/lib/referrals";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Motivation } from "@/components/Motivation";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { BookOpen, Settings2, Heart, ExternalLink, Pause, Play, Check } from "lucide-react";
import { focusSections, useFocusLayout, type FocusSection } from "@/lib/focus-layout";
import { BlockBar, T, fullOrder, useEditing, useLayout } from "@/lib/studio";
import { usePhaseAlerts } from "@/hooks/use-phase-alerts";
import { useConfig, useFlag } from "@/lib/app-config";
import { CustomCards } from "@/components/CustomCards";
import { SessionSummary, type SummaryData } from "@/components/SessionSummary";
import { shouldShowSummary } from "@/lib/session-summary";
import { useIdleGuard } from "@/hooks/use-idle-guard";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ExamCountdown } from "@/components/ExamCountdown";
import { FocusRoom } from "@/components/FocusRoom";
import { DailyGoal, StudyInsights } from "@/components/StudyInsights";
import { TodayPlan, useTodayTasks } from "@/components/TodayPlan";
import { GhostStudyRival } from "@/components/pro/GhostStudyRival";
import { AISmartDebrief } from "@/components/pro/AISmartDebrief";
import { useIsPremium } from "@/components/PremiumGate";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { clock, formatDuration, useUser } from "@/lib/auth";

const DEFAULT_SUBJECTS = ["Physics", "Chemistry", "Maths"];
type Settings = { focus: number; brk: number; rounds: number };
const DEFAULT_SETTINGS: Settings = { focus: 25, brk: 5, rounds: 4 };
const MIN_LOG_SECONDS = 30;
const TIMER_KEY = "spark-timer-state";

type TimerState = {
  timerType: "pomodoro" | "normal";
  mode: "focus" | "break";
  round: number;
  running: boolean;
  /** Wall-clock ms when the current running segment began. */
  runStart: number | null;
  /** Seconds accumulated in this phase before the current running segment. */
  acc: number;
  sessionId: string | null;
};

const IDLE: TimerState = {
  timerType: "pomodoro",
  mode: "focus",
  round: 1,
  running: false,
  runStart: null,
  acc: 0,
  sessionId: null,
};

export const Route = createFileRoute("/_authenticated/focus")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Focus timer — Study Spark" },
      {
        name: "description",
        content: "Run a pomodoro or normal study timer and log your study hours.",
      },
      { property: "og:title", content: "Focus timer — Study Spark" },
      {
        property: "og:description",
        content: "Run a pomodoro or normal study timer and log your study hours.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FocusPage,
});

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(n) || min));
}

function bigClock(s: number) {
  const h = Math.floor(s / 3600);
  return h > 0 ? `${h}:${clock(s % 3600)}` : clock(s);
}

function phaseSeconds(t: TimerState, now: number) {
  const live = t.running && t.runStart ? Math.max(0, (now - t.runStart) / 1000) : 0;
  return Math.floor(t.acc + live);
}

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

function FocusPage() {
  const { user } = useUser();
  const cfg = useConfig();
  const summaryEnabled = useFlag("sessionSummary");
  const ghostRivalEnabled = useFlag("ghostRival");
  const isPremiumQuery = useIsPremium();
  const isPremium = !!isPremiumQuery.data;
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const distractRef = useRef(0);
  const savedSessionRef = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const { layout: personalLayout } = useFocusLayout(user?.id);
  const ownerLayout = useLayout();
  const studioEditing = useEditing();
  // Owner order is the default until a student saves their own order; owner-hidden sections never render for students.
  const layout = useMemo(() => {
    const ownerOrder = fullOrder("focus", ownerLayout.order["focus"]).map((id) => id.slice(6)).filter((s): s is FocusSection => focusSections.some((f) => f === s));
    const personalIsDefault = personalLayout.order.every((s, i) => s === focusSections[i]);
    const order = studioEditing || personalIsDefault ? [...new Set([...ownerOrder, ...personalLayout.order])] : personalLayout.order;
    const ownerHidden = ownerLayout.hidden.filter((h) => h.startsWith("focus.")).map((h) => h.slice(6));
    const hidden = studioEditing ? [] : personalLayout.hidden.concat(personalLayout.order.filter((s) => ownerHidden.includes(s)));
    return { order, hidden, ownerHidden };
  }, [personalLayout, ownerLayout, studioEditing]);

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [subjects, setSubjects] = useState<string[]>(DEFAULT_SUBJECTS);
  const [subject, setSubject] = useState(DEFAULT_SUBJECTS[0] ?? "Physics");
  const [editing, setEditing] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [autoStart, setAutoStart] = useState(false);
  useEffect(() => { setAutoStart(localStorage.getItem("study-spark-autostart") === "1"); }, []);
  function skipBreak() {
    setTimer((c) => ({ ...c, running: false, runStart: null, acc: 0, mode: "focus", round: c.round + 1 }));
  }

  const [timer, setTimer] = useState<TimerState>(IDLE);
  const [now, setNow] = useState(() => Date.now());
  const [hydrated, setHydrated] = useState(false);
  const pendingSession = useRef<Promise<string | null> | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPipActive, setIsPipActive] = useState(false);

  const { timerType, mode, round, running } = timer;
  useEffect(() => {
    if (!running || mode !== "focus") return;
    const on = () => { if (document.visibilityState === "hidden") distractRef.current += 1; };
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [running, mode]);
  useEffect(() => {
    if(!running || !timer.sessionId) return;
    const id = timer.sessionId;
    let lastSent = 0;
    const activity = () => { if(Date.now()-lastSent<15000) return; lastSent=Date.now(); void supabase.rpc("record_study_activity",{_timer_id:id}); };
    activity();
    const events = ["pointerdown","keydown","touchstart"] as const;
    events.forEach(e => window.addEventListener(e,activity,{passive:true}));
    return () => events.forEach(e => window.removeEventListener(e,activity));
  },[running,timer.sessionId]);
  const focusLen = settings.focus * 60;
  const breakLen = settings.brk * 60;
  const isPomo = timerType === "pomodoro";
  const phase = phaseSeconds(timer, now);
  const total = mode === "focus" ? focusLen : breakLen;
  const secondsLeft = total - phase;
  const elapsed = phase;

  // Load preferences + any saved running timer
  useEffect(() => {
    let local: TimerState = IDLE;
    try {
      const s = JSON.parse(localStorage.getItem("sprout-settings") ?? "null");
      setSettings(s || cfg.timer);
      const subj = JSON.parse(localStorage.getItem("sprout-subjects") ?? "null");
      if (Array.isArray(subj) && subj.length) setSubjects(subj);
      const savedSubject = localStorage.getItem("spark-subject");
      setSubject(
        savedSubject || (Array.isArray(subj) && subj.length ? subj[0] : DEFAULT_SUBJECTS[0] ?? "Physics"),
      );
      const t = localStorage.getItem("sprout-timer-type");
      const saved = JSON.parse(localStorage.getItem(TIMER_KEY) ?? "null") as TimerState | null;
      if (saved && typeof saved.acc === "number") local = { ...IDLE, ...saved };
      else if (t === "normal" || t === "pomodoro") local = { ...IDLE, timerType: t };
    } catch {
      /* ignore */
    }
    setTimer(local);
    setNow(Date.now());
    setHydrated(true);

    // Reconcile with the server's record of an open session.
    void Promise.resolve(supabase.rpc("active_study_session")).then(({ data, error }) => {
      if (error) return;
      const active = data?.[0];
      let needsFreshSession = false;
      setTimer((cur) => {
        if (active) {
          if (cur.sessionId === active.id) return cur;
          if (!cur.running && cur.acc === 0) {
            // Local state lost (new device / cleared storage): resume from the server start time.
            return {
              ...cur,
              mode: "focus",
              running: true,
              runStart: Date.parse(active.started_at ?? new Date().toISOString()),
              acc: 0,
              sessionId: active.id,
            };
          }
          return { ...cur, sessionId: active.id };
        }
        // If local timer is actively running in focus phase, re-register a server session instead of dropping live presence
        if (cur.running && (cur.timerType === "normal" || cur.mode === "focus")) {
          needsFreshSession = true;
          return cur.sessionId ? { ...cur, sessionId: null } : cur;
        }
        return cur.sessionId ? { ...cur, sessionId: null } : cur;
      });
      if (needsFreshSession) {
        startSession();
      }
    });
  }, [cfg.ready]);

  // Persist timer state so a reload restores it
  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
      notifyStudyStateChanged();
    }
  }, [timer, hydrated]);

  // Wall-clock ticker: re-derive on every tick and whenever the tab becomes visible again.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    const onVis = () => setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, [running]);

  // Heartbeat + keepalive activity so passive reading/lectures stay live in circles & focus room
  useEffect(() => {
    if (!timer.sessionId) return;
    const id = timer.sessionId;
    const beat = () => {
      void supabase.rpc("heartbeat_study_session", { _timer_id: id });
      void supabase.rpc("record_study_activity", { _timer_id: id });
    };
    beat();
    const h = setInterval(beat, 25_000);
    const onVis = () => document.visibilityState === "visible" && beat();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(h);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [timer.sessionId]);

  function saveSubjects(list: string[]) {
    setSubjects(list);
    localStorage.setItem("sprout-subjects", JSON.stringify(list));
  }

  function pickSubject(s: string) {
    setSubject(s);
    localStorage.setItem("spark-subject", s);
    notifyStudyStateChanged();
  }

  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const focusTaskRef = useRef<string | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("spark-focus-task");
    if (saved) {
      setFocusTaskId(saved);
      focusTaskRef.current = saved;
    }
  }, []);
  function pickTask(id: string | null) {
    setFocusTaskId(id);
    focusTaskRef.current = id;
    if (id) localStorage.setItem("spark-focus-task", id);
    else localStorage.removeItem("spark-focus-task");
  }

  const startSession = useCallback(() => {
    if (!user || pendingSession.current || isOffline()) return;
    const p = Promise.resolve(supabase.rpc("start_study_timer")).then(({ data, error }) => {
      pendingSession.current = null;
      if (error || !data) {
        toast.error("Could not start a tracked session");
        return null;
      }
      setTimer((cur) => ({ ...cur, sessionId: data }));
      notifyStudyStateChanged();
      void queryClient.invalidateQueries({ queryKey: ["live-focus-room"] });
      void queryClient.invalidateQueries({ queryKey: ["live-focus-sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["circle-live-study"] });
      void queryClient.invalidateQueries({ queryKey: ["circle-live"] });
      return data;
    });
    pendingSession.current = p;
  }, [user, queryClient]);

  async function takeSessionId(id: string | null) {
    if (id) return id;
    const pending = pendingSession.current;
    return pending ? await pending : null;
  }

  const saveSession = useMutation({
    mutationFn: async (v: {
      id: string | null;
      seconds: number;
      subject: string;
      mode: string;
    }) => {
      const id = await takeSessionId(v.id);
      savedSessionRef.current = id;
      if (!id || isOffline()) {
        if (v.seconds >= MIN_LOG_SECONDS) {
          queueOfflineSession(v.subject, v.seconds);
          toast("Session saved offline — will sync when you reconnect");
        }
        return 0;
      }
      if (v.seconds < MIN_LOG_SECONDS) {
        await supabase.rpc("discard_study_session", { _timer_id: id });
        return 0;
      }
      const taskId = focusTaskRef.current;
      if (taskId) {
        await supabase.rpc("link_session_task", { _timer_id: id, _task_id: taskId });
      }
      const { data, error } = await supabase.rpc("log_study_session", {
        _timer_id: id,
        _subject: v.subject.trim() || "Study",
        _mode: v.mode,
        _seconds: v.seconds,
      });
      if (error) {
        // Session vanished server-side (e.g. replaced on another device): still save the time.
        throw error;
      }
      return data ?? 0;
    },
    onSuccess: (secs, v) => {
      if (!secs) { distractRef.current = 0; return; }
      const id = savedSessionRef.current;
      if (summaryEnabled && id && shouldShowSummary(id, secs, autoStart, v.mode)) setSummary({ id, seconds: secs, subject: v.subject, distractions: distractRef.current });
      distractRef.current = 0;
      toast.success(`Logged ${formatDuration(secs)} of ${v.subject || "study"}.`);

      for (const key of ["today", "week", "my-stats", "leaderboard", "streak-badge", "my-streak", "my-server-stats"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ["live-focus-room"] });
      queryClient.invalidateQueries({ queryKey: ["live-focus-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["circle-live-study"] });
      queryClient.invalidateQueries({ queryKey: ["circle-live"] });
      queryClient.invalidateQueries({ queryKey: ["subject-breakdown"] });
      queryClient.invalidateQueries({ queryKey: ["study-calendar"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["chapter-study"] });

      void triggerPostSessionReferralCheck(queryClient, user?.id).then((msg) => {
        if (msg) toast.success(msg);
      });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save session"),
  });

  function toggleRun() {
    if (running) {
      setTimer((cur) => ({
        ...cur,
        running: false,
        runStart: null,
        acc: phaseSeconds(cur, Date.now()),
      }));
      return;
    }
    alerts.ask();
    const t = Date.now();
    setNow(t);
    setTimer((cur) => ({ ...cur, running: true, runStart: t }));
    if (!timer.sessionId && (timerType === "normal" || mode === "focus")) startSession();
  }

  const alerts = usePhaseAlerts(running);
  // Pomodoro phase completion (works even after a long hidden tab)
  useEffect(() => {
    if (!isPomo || !running || secondsLeft > 0) return;
    const auto = autoStart;
    const t = Date.now();
    alerts.chime(mode === "focus" ? `Focus done. Take ${settings.brk}` : "Break over. Back to focus");
    if (mode === "focus") {
      saveSession.mutate({ id: timer.sessionId, seconds: focusLen, subject, mode: timerType });
      if (round >= settings.rounds) {
        toast.success("All rounds done — great work!");
        setTimer((c) => ({
          ...c,
          running: false,
          runStart: null,
          acc: 0,
          mode: "focus",
          round: 1,
          sessionId: null,
        }));
      } else {
        toast.success(`Round ${round} done — take ${settings.brk}.`);
        setNow(t);
        setTimer((c) => ({
          ...c,
          running: auto,
          runStart: auto ? t : null,
          acc: 0,
          mode: "break",
          sessionId: null,
        }));
      }
    } else {
      setNow(t);
      setTimer((c) => ({
        ...c,
        running: auto,
        runStart: auto ? t : null,
        acc: 0,
        mode: "focus",
        round: c.round + 1,
      }));
      if (auto) startSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, running, isPomo]);

  function clearTimer(type: TimerState["timerType"] = timerType) {
    setTimer({ ...IDLE, timerType: type });
  }

  const done = !isPomo ? elapsed : mode === "focus" ? Math.min(phase, focusLen) : 0;

  function endAndSave(override?: number) {
    const id = timer.sessionId;
    const secs = override ?? done;
    if (id || pendingSession.current) {
      saveSession.mutate({ id, seconds: secs, subject, mode: timerType });
    }
    if (secs >= MIN_LOG_SECONDS && !id && !pendingSession.current) {
      queueOfflineSession(subject, secs);
      toast("Session saved offline — will sync when you reconnect");
    } else if (secs > 0 && secs < MIN_LOG_SECONDS) toast(`Under ${MIN_LOG_SECONDS} seconds — not logged.`);
    clearTimer();
  }

  // Idle guard: ask "Still studying?" after 90 idle minutes; auto-pause (preserving time) 5 min later.
  const [idleAsk, setIdleAsk] = useState(false);
  const [idlePaused, setIdlePaused] = useState(false);
  const doneAtWarn = useRef(0);
  const doneRef = useRef(done);
  doneRef.current = done;
  const [idleKey, setIdleKey] = useState(0);
  useIdleGuard(
    running,
    () => {
      doneAtWarn.current = doneRef.current;
      setIdleAsk(true);
    },
    () => {
      setIdleAsk(false);
      // Pause the timer safely — NEVER forcefully terminate or destroy active study session
      const preservedSecs = doneAtWarn.current > 0 ? doneAtWarn.current : doneRef.current;
      setTimer((cur) => {
        const nextTimer = {
          ...cur,
          running: false,
          runStart: null,
          acc: preservedSecs,
        };
        try {
          localStorage.setItem("sprout-timer-v1", JSON.stringify(nextTimer));
        } catch {}
        return nextTimer;
      });
      setIdlePaused(true);
      toast.info("Timer paused at 1h 30m checkpoint. Your study time is safe! Tap Resume when you're back.", {
        duration: 9000,
      });
    },
    idleKey,
  );

  const atStart = isPomo ? phase === 0 && mode === "focus" && round === 1 : elapsed === 0;
  const idle = !running && timer.acc === 0 && !timer.sessionId;

  function switchType(t: "pomodoro" | "normal") {
    if (t === timerType) return;
    if (!idle && !atStart) {
      toast.error("End the current session first.");
      return;
    }
    localStorage.setItem("sprout-timer-type", t);
    clearTimer(t);
  }

  function updateSetting(key: keyof Settings, value: number) {
    const limits = { focus: [1, 180], brk: [1, 60], rounds: [1, 12] } as const;
    const next = { ...settings, [key]: clamp(value, limits[key][0], limits[key][1]) };
    setSettings(next);
    localStorage.setItem("sprout-settings", JSON.stringify(next));
  }
  const canEditSettings = !running && phase === 0;

  // ---------- Focus mode (fullscreen + landscape) ----------
  const landscapeTouch = useMedia("(orientation: landscape) and (pointer: coarse)");
  const [focusMode, setFocusMode] = useState(false);
  const [exitedLandscape, setExitedLandscape] = useState(false);
  useEffect(() => {
    if (!landscapeTouch) setExitedLandscape(false);
  }, [landscapeTouch]);
  const showFocus = focusMode || (landscapeTouch && !exitedLandscape);

  function enterFocus() {
    setFocusMode(true);
    setExitedLandscape(false);
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {
        /* overlay fallback stays active */
      });
    }
  }

  const exitFocus = useCallback(() => {
    setFocusMode(false);
    if (window.matchMedia("(orientation: landscape) and (pointer: coarse)").matches) {
      setExitedLandscape(true);
    }
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) {
        setFocusMode((on) => {
          if (on && window.matchMedia("(orientation: landscape) and (pointer: coarse)").matches) {
            setExitedLandscape(true);
          }
          return false;
        });
      }
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!showFocus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") exitFocus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showFocus, exitFocus]);

  // ---------- Data ----------
  const [dayKey, setDayKey] = useState(() => new Date().toDateString());
  useEffect(() => {
    const h = setInterval(() => setDayKey(new Date().toDateString()), 30_000);
    return () => clearInterval(h);
  }, []);
  const today = useQuery({
    queryKey: ["today", user?.id, dayKey],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_sessions")
        .select("seconds")
        .eq("user_id", user!.id)
        .eq("is_active", false)
        .gte("ended_at", startOfToday());
      if (error) throw error;
      return data.reduce((sum, r) => sum + r.seconds, 0);
    },
  });

  void today;

  const tasksQ = useTodayTasks(user?.id);
  const focusTask = tasksQ.data?.tasks.find((t) => t.id === focusTaskId && !t.done) ?? null;

  const progress = Math.max(0, Math.min(100, Math.round((phase / total) * 100)));
  const clockText = isPomo ? clock(Math.max(secondsLeft, 0)) : bigClock(elapsed);
  const modeLabel = !isPomo ? "Stopwatch" : mode === "focus" ? "Focus" : "Break";
  const runLabel = running ? "Pause" : atStart ? "Start" : "Resume";
  const announcement = hydrated
    ? running
      ? `${modeLabel} running${isPomo ? `, round ${round} of ${settings.rounds}` : ""}`
      : atStart
        ? `${modeLabel} ready`
        : `${modeLabel} paused at ${clockText}`
    : "";
  const hint =
    !isPomo || mode === "focus"
      ? done < MIN_LOG_SECONDS
        ? `Sessions under ${MIN_LOG_SECONDS} sec aren't logged`
        : `End to log ${formatDuration(done)}`
      : "Break time — nothing is logged";

  // Draw sleek Picture-in-Picture floating card for external tabs/apps
  const drawPipCanvas = useCallback(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, "#19181F");
    bgGrad.addColorStop(1, "#100F14");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Accent glow orb
    ctx.save();
    ctx.beginPath();
    ctx.arc(w - 40, 40, 90, 0, Math.PI * 2);
    ctx.fillStyle = mode === "focus" ? "rgba(232, 90, 60, 0.15)" : "rgba(16, 185, 129, 0.15)";
    ctx.fill();
    ctx.restore();

    // Top Header: Brand & Mode Pill
    ctx.fillStyle = "#FAF5EF";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("⚡ Study Spark", 24, 38);

    // Mode Pill Badge
    const pillText = !isPomo ? "STOPWATCH" : mode === "focus" ? (running ? "● FOCUSING" : "FOCUS PAUSED") : "☕ BREAK TIME";
    ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillWidth = ctx.measureText(pillText).width + 20;
    const pillX = w - 24 - pillWidth;
    
    // Pill background
    ctx.fillStyle = mode === "focus" ? "#E85A3C" : "#10B981";
    ctx.beginPath();
    ctx.roundRect(pillX, 22, pillWidth, 24, 12);
    ctx.fill();

    ctx.fillStyle = "#FAF5EF";
    ctx.fillText(pillText, pillX + 10, 38);

    // Subject Chip (Center Top)
    const subjLabel = subject ? "📚 " + subject : "📚 General Study";
    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const subjW = ctx.measureText(subjLabel).width + 24;
    ctx.fillStyle = "rgba(250, 245, 239, 0.12)";
    ctx.beginPath();
    ctx.roundRect((w - subjW) / 2, 64, subjW, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#FAF5EF";
    ctx.fillText(subjLabel, (w - subjW) / 2 + 12, 81);

    // Big Tabular Timer Clock
    ctx.fillStyle = "#FAF5EF";
    ctx.font = "bold 78px 'Space Grotesk', -apple-system, monospace";
    ctx.textAlign = "center";
    ctx.fillText(clockText, w / 2, 178);

    // Subtitle / Round Info
    ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillStyle = "rgba(250, 245, 239, 0.65)";
    const subText = isPomo ? `Round ${round} of ${settings.rounds}  •  ${progress}% Complete` : (running ? "Timer Running" : "Timer Paused");
    ctx.fillText(subText, w / 2, 212);
    ctx.textAlign = "start";

    // Progress Bar
    const barX = 36;
    const barY = 240;
    const barW = w - 72;
    const barH = 12;

    // Track
    ctx.fillStyle = "rgba(250, 245, 239, 0.15)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    // Fill
    const fillW = Math.max(8, Math.min(barW, (barW * progress) / 100));
    const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    fillGrad.addColorStop(0, "#E85A3C");
    fillGrad.addColorStop(1, "#F4B838");
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 6);
    ctx.fill();
  }, [clockText, mode, isPomo, running, round, settings.rounds, progress, subject]);

  // Sync canvas redraw whenever timer ticks or PiP is active
  useEffect(() => {
    drawPipCanvas();
  }, [drawPipCanvas, clockText, running, progress]);

  // Sync browser document title for background tabs
  useEffect(() => {
    if (running) {
      document.title = `(${clockText}) ⏱️ ${modeLabel} • Study Spark`;
    } else {
      document.title = "Time to Focus • Study Spark";
    }
    return () => {
      document.title = "Study Spark";
    };
  }, [running, clockText, modeLabel]);

  // Handle PiP exit from browser controls
  useEffect(() => {
    const video = pipVideoRef.current;
    if (!video) return;
    const onLeave = () => setIsPipActive(false);
    video.addEventListener("leavepictureinpicture", onLeave);
    return () => video.removeEventListener("leavepictureinpicture", onLeave);
  }, []);

  // Pop out floating always-on-top Picture-in-Picture window
  const togglePip = useCallback(async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPipActive(false);
        return;
      }
      if (!pipCanvasRef.current || !pipVideoRef.current) return;
      drawPipCanvas();
      if (!pipVideoRef.current.srcObject) {
        const stream = pipCanvasRef.current.captureStream(30);
        pipVideoRef.current.srcObject = stream;
      }
      await pipVideoRef.current.play();
      await pipVideoRef.current.requestPictureInPicture();
      setIsPipActive(true);
      toast.success("Mini-timer popped out! Always-on-top over other apps/tabs.");
    } catch (err) {
      console.warn("PiP error:", err);
      toast.info("Mini-timer will show live in your browser tab title when you switch tabs!");
    }
  }, [drawPipCanvas]);

  const roundDots = isPomo && (
    <div
      className="relative grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${settings.rounds}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: settings.rounds }).map((_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full ${i < round - 1 || (i === round - 1 && mode === "break") ? "bg-brand" : "bg-cream/25"}`}
        />
      ))}
    </div>
  );

  // Today's plan and Focus room sit beside the timer on wide screens.
  const sideSections = layout.order.filter((s) => (s === "plan" || s === "room") && !layout.hidden.includes(s));
  const renderSection = (section: string) =>
    section === "plan" ? (user ? <TodayPlan userId={user.id} focusTaskId={focusTaskId} onFocusTask={pickTask} locked={!idle && !atStart} /> : null)
      : section === "room" ? <FocusRoom /> : null;
  return (
    <AppShell>
      <AlertDialog open={idleAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Still studying? ⏱️</AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed">
              You've reached 1.5 hours of focus without interaction. If you're still studying, confirm below to keep the timer going. Otherwise, we'll automatically pause your timer so all your study time is safely preserved!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-row items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIdleAsk(false);
                const preservedSecs = doneAtWarn.current > 0 ? doneAtWarn.current : doneRef.current;
                setTimer((cur) => {
                  const nextTimer = { ...cur, running: false, runStart: null, acc: preservedSecs };
                  try {
                    localStorage.setItem("sprout-timer-v1", JSON.stringify(nextTimer));
                  } catch {}
                  return nextTimer;
                });
                setIdlePaused(true);
              }}
              className="rounded-xl text-xs font-semibold"
            >
              Pause Timer
            </Button>
            <AlertDialogAction
              onClick={() => {
                setIdleAsk(false);
                setIdleKey((k) => k + 1);
              }}
              className="rounded-xl bg-brand text-xs font-bold text-brand-foreground"
            >
              Yes, still studying!
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {summaryEnabled && <SessionSummary data={summary} onClose={() => setSummary(null)} />}
      {showFocus &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Focus mode"
            className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-ink text-cream"
            style={{
              paddingTop: "max(1rem, env(safe-area-inset-top))",
              paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
              paddingLeft: "max(1rem, env(safe-area-inset-left))",
              paddingRight: "max(1rem, env(safe-area-inset-right))",
            }}
          >
            <div className="flex items-center justify-between gap-3 px-2">
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-accent">
                {modeLabel}
                {isPomo ? ` · Round ${round} of ${settings.rounds}` : ""}
              </span>
              <button
                onClick={exitFocus}
                aria-label="Exit focus mode"
                className="rounded-full bg-cream/10 px-4 py-2 text-sm font-extrabold transition active:scale-95"
              >
                ✕ Exit <span className="hidden sm:inline">(Esc)</span>
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
              <p
                className="font-display font-bold leading-none tabular-nums"
                style={{ fontSize: "min(22vw, 36dvh)" }}
              >
                {clockText}
              </p>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-cream/75">
                {subject || "Study"}
              </p>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cream/60">
                Today · {formatDuration((today.data ?? 0) + done)}
              </p>
              {focusTask && (
                <p className="max-w-[80vw] truncate text-sm font-semibold text-cream/85">
                  ◎ {focusTask.title}
                </p>
              )}
              <p className="sr-only" role="status" aria-live="polite">
                {announcement}
              </p>
              {isPomo && <div className="w-full max-w-md">{roundDots}</div>}
            </div>
            <div className="mx-auto flex w-full max-w-md gap-3">
              <button
                onClick={toggleRun}
                className="flex-1 rounded-2xl bg-accent py-4 text-lg font-extrabold text-ink transition active:scale-95"
              >
                {runLabel}
              </button>
              <button
                onClick={() => endAndSave()}
                disabled={saveSession.isPending}
                className="rounded-2xl bg-cream/10 px-6 py-4 text-lg font-bold transition active:scale-95 disabled:opacity-50"
              >
                End
              </button>
            </div>
          </div>,
          document.body,
        )}

      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl"><T k="focus.title">Time to focus.</T></h1>
        <Button asChild variant="ghost" size="sm"><Link to="/settings"><Settings2 /> <T k="focus.customize">Customize</T></Link></Button>
      </div>
      <CustomCards place="focus" />
      <div className={`grid items-start gap-4 ${sideSections.length ? "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" : "lg:grid-cols-1"}`}>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1">
            {(["pomodoro", "normal"] as const).map((t) => (
              <button
                key={t}
                onClick={() => switchType(t)}
                className={`rounded-xl py-2.5 text-sm font-extrabold transition active:scale-95 ${
                  timerType === t ? "bg-ink text-cream" : "text-ink/50"
                }`}
              >
                {t === "pomodoro" ? "Pomodoro" : "Normal timer"}
              </button>
            ))}
          </div>
        <div className="relative overflow-hidden rounded-[28px] bg-ink p-5 text-cream md:p-6">
          <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-brand/30 md:size-48" />
          <div className="pointer-events-none absolute -left-6 bottom-4 size-20 rounded-full bg-accent/20 md:size-28" />

          <div className="relative flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2">
              <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.18em] text-accent whitespace-nowrap truncate">
                {!isPomo ? "Stopwatch" : mode === "focus" ? "Focus session" : "Break"}
              </span>
              {isPomo && (
                <span className="rounded-full bg-cream/10 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-cream/70 whitespace-nowrap shrink-0">
                  {round} of {settings.rounds}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                onClick={alerts.toggle}
                aria-label={alerts.enabled ? "Turn phase alerts off" : "Turn phase alerts on"}
                title="Chime when a phase ends"
                className="rounded-full bg-cream/10 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 shrink-0"
              >
                {alerts.enabled ? "🔔" : "🔕"}
              </button>
              <button
                onClick={togglePip}
                aria-label="Pop out floating mini timer over other tabs & apps"
                title="Pop out floating mini timer (Always-on-top over Notion, PDFs, YouTube, etc.)"
                className={`rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1.5 shrink-0 ${
                  isPipActive ? "bg-accent text-ink" : "bg-cream/10 text-cream hover:bg-cream/20"
                }`}
              >
                <ExternalLink className="size-3 shrink-0" />
                <span className="hidden sm:inline">{isPipActive ? "Mini Timer On" : "Pop-Out PiP"}</span>
              </button>
              <button
                onClick={enterFocus}
                aria-label="Open focus mode"
                title="Focus mode (fullscreen)"
                className="rounded-full bg-cream/10 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] font-extrabold transition active:scale-95 flex items-center gap-1 shrink-0"
              >
                <span>⛶</span>
                <span className="hidden sm:inline">Focus mode</span>
              </button>
            </div>
          </div>

          <div className="relative my-3 grid place-items-center md:my-4">
            <div
              className={`pointer-events-none grid size-48 place-items-center rounded-full bg-brand/20 md:size-60 ${running ? "pulse-ring" : ""}`}
            />
            <div className="absolute grid size-40 place-items-center rounded-full bg-brand text-center md:size-52">
              <div>
                <p
                  className="font-display text-5xl font-bold leading-none tabular-nums md:text-6xl"
                  aria-label={`${modeLabel} timer ${clockText}`}
                >
                  {clockText}
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="mx-auto mt-2 max-w-36 gap-1 rounded-full bg-cream/15 px-3 text-cream hover:bg-cream/25 hover:text-cream" aria-label="Choose study subject">
                      <BookOpen className="size-3.5 shrink-0" /><span className="truncate">{subject || "Study"}</span><span aria-hidden="true">⌄</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-h-[85dvh] overflow-y-auto">
                    <DialogHeader><DialogTitle>Study subject</DialogTitle><DialogDescription>Choose or edit your subjects.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-base">Subject</h2>
              <button
                onClick={() => setEditing((e) => !e)}
                className="text-xs font-extrabold text-brand"
              >
                {editing ? "Done" : "Edit"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {subjects.map((s, i) =>
                editing ? (
                  <div key={i} className="flex items-center gap-1 rounded-full bg-cream pl-3 pr-1">
                    <input
                      value={s}
                      onChange={(e) => {
                        const list = [...subjects];
                        const old = list[i];
                        list[i] = e.target.value.slice(0, 30);
                        saveSubjects(list);
                        if (subject === old) pickSubject(list[i] ?? "Study");
                      }}
                      className="w-24 bg-transparent py-1.5 text-sm font-bold outline-none"
                    />
                    <button
                      onClick={() => {
                        if (subjects.length <= 1) return;
                        const list = subjects.filter((_, j) => j !== i);
                        saveSubjects(list);
                        if (subject === s) pickSubject(list[0] ?? "Study");
                      }}
                      aria-label={`Remove ${s}`}
                      className="grid size-6 place-items-center rounded-full bg-ink/10 text-xs font-bold"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <button
                    key={i}
                    onClick={() => pickSubject(s)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold transition ${
                      subject === s ? "bg-brand text-brand-foreground" : "bg-cream text-ink/60"
                    }`}
                  >
                    {s}
                  </button>
                ),
              )}
            </div>
            {editing && (
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = newSubject.trim().slice(0, 30);
                  if (!v || subjects.includes(v)) return;
                  saveSubjects([...subjects, v]);
                  setNewSubject("");
                }}
              >
                <input
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="Add a subject"
                  className="flex-1 rounded-2xl bg-cream px-4 py-2 text-sm font-semibold outline-none placeholder:text-ink/35"
                />
                <button className="rounded-2xl bg-ink px-4 text-sm font-extrabold text-cream">
                  Add
                </button>
              </form>
            )}
          </div>

                  </DialogContent>
                </Dialog>
                {isPomo && <p className="mt-1 text-[10px] font-bold text-cream/70">{progress}% complete</p>}
                {focusTask && (
                  <p className="mx-auto mt-1 max-w-[9rem] truncate text-[11px] font-semibold text-cream/85 md:max-w-[13rem] md:text-xs">
                    ◎ {focusTask.title}
                  </p>
                )}
              </div>
            </div>
          </div>

          {isPomo && <div className="mb-4">{roundDots}</div>}

          {idlePaused && (
            <div className="relative mb-4 w-full rounded-2xl border border-amber-400/40 bg-amber-500/15 p-3.5 backdrop-blur-md animate-in fade-in slide-in-from-top-1 text-left">
              <div className="flex items-start gap-2.5">
                <div className="rounded-xl bg-amber-400/20 p-2 text-amber-300 shrink-0">
                  <Pause className="size-4" />
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-display text-xs font-bold text-cream">
                    Timer Paused at 1h 30m Checkpoint ⏸️
                  </h4>
                  <p className="text-[11px] text-cream/75 leading-relaxed">
                    We paused your timer while you were away so extra time wasn't counted. All your focus time is safely preserved!
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1.5">
                    <Button
                      size="sm"
                      onClick={() => {
                        setIdlePaused(false);
                        toggleRun();
                        setIdleKey((k) => k + 1);
                        toast.success("Timer resumed! Happy studying.");
                      }}
                      className="rounded-xl bg-accent px-3 py-1 h-7 text-xs font-bold text-ink shadow-sm hover:bg-accent/90"
                    >
                      <Play className="size-3 mr-1 fill-current" />
                      Resume
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setIdlePaused(false);
                        endAndSave(done);
                      }}
                      className="rounded-xl bg-cream/15 px-3 py-1 h-7 text-xs font-bold text-cream hover:bg-cream/25"
                    >
                      <Check className="size-3 mr-1" />
                      Finish & Save
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="relative flex gap-3">
            <MagneticButton strength={0.35} maxDistance={40}>
              <button
                onClick={toggleRun}
                className="w-full rounded-2xl bg-accent px-10 py-3.5 text-base font-extrabold text-ink transition active:scale-95 md:py-4 md:text-lg"
              >
                {runLabel}
              </button>
            </MagneticButton>
            {isPomo && mode === "break" && (
              <Button variant="ghost" onClick={skipBreak} className="rounded-2xl bg-cream/10 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 md:py-4">
                Skip
              </Button>
            )}
            <button
              onClick={() => endAndSave()}
              disabled={saveSession.isPending}
              className="rounded-2xl bg-cream/10 px-5 py-3.5 text-base font-bold text-cream transition active:scale-95 disabled:opacity-50 md:py-4"
            >
              End
            </button>
          </div>
          <p className="relative mt-2 text-right text-[11px] font-semibold text-cream/70">{hint}</p>
          <p className="sr-only" role="status" aria-live="polite">
            {announcement}
          </p>
        </div>

        {user && (
          <div>
            <DailyGoal userId={user.id} todaySeconds={(today.data ?? 0) + done} />
          </div>
        )}

        </div>
        <div className="flex min-w-0 flex-col gap-3">


          {isPomo && (
            <div className="rounded-3xl order-5 bg-card p-4 md:p-5">
              <h2 className="mb-2.5 font-display text-base">Pomodoro settings</h2>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["focus", "Focus (min)"],
                    ["brk", "Break (min)"],
                    ["rounds", "Repeats"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="rounded-2xl bg-cream p-2.5">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wide text-ink/50">
                      {label}
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={settings[key]}
                      disabled={!canEditSettings}
                      onChange={(e) => updateSetting(key, Number(e.target.value))}
                      className="w-full bg-transparent font-display text-xl font-bold outline-none disabled:opacity-50"
                    />
                  </label>
                ))}
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs font-bold">
                <input type="checkbox" checked={autoStart} onChange={(e) => { setAutoStart(e.target.checked); localStorage.setItem("study-spark-autostart", e.target.checked ? "1" : "0"); }} />
                Auto-start next phase
              </label>
              {!canEditSettings && (
                <p className="mt-2 text-[11px] font-semibold text-ink/45">
                  End the session to change settings.
                </p>
              )}
            </div>
          )}
          {sideSections.map((section) => (
            <div key={section} className={`order-6 hidden min-w-0 lg:block ${studioEditing ? "rounded-3xl outline-2 outline-dashed outline-brand/70" : ""} ${layout.ownerHidden.includes(section) ? "opacity-40" : ""}`} data-focus-section={section}>
              <BlockBar id={`focus.${section}`} page="focus" resizable={false} />
              {renderSection(section)}
            </div>
          ))}
          {ghostRivalEnabled && <GhostStudyRival className="order-7 hidden lg:block mt-3" />}
        </div>
      </div>
      {ghostRivalEnabled && <GhostStudyRival className="lg:hidden mb-4" />}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {layout.order.filter((section) => !layout.hidden.includes(section)).map((section) => (
          sideSections.includes(section) ? <div key={section} className={`min-w-0 lg:hidden ${studioEditing ? "rounded-3xl outline-2 outline-dashed outline-brand/70" : ""} ${layout.ownerHidden.includes(section) ? "opacity-40" : ""}`} data-focus-section={section}><BlockBar id={`focus.${section}`} page="focus" resizable={false} />{renderSection(section)}</div> : (
          <div key={section} className={`min-w-0 ${studioEditing ? "rounded-3xl outline-2 outline-dashed outline-brand/70" : ""} ${layout.ownerHidden.includes(section) ? "opacity-40" : ""}`} data-focus-section={section}>
            <BlockBar id={`focus.${section}`} page="focus" resizable={false} />
            {section === "plan" && user && (
              <TodayPlan
                userId={user.id}
                focusTaskId={focusTaskId}
                onFocusTask={pickTask}
                locked={!idle && !atStart}
              />
            )}
            {section === "room" && <FocusRoom />}
            {section === "insights" && <>
              <AISmartDebrief className="mb-3" />
{user && (
        <Dialog>
          <DialogTrigger asChild>
            <button className="flex w-full items-center justify-between gap-3 rounded-3xl bg-card p-4 text-left transition active:scale-[0.99] md:p-5">
              <span>
                <span className="block font-display text-base">Where your time goes</span>
                <span className="block text-[12px] font-semibold text-muted-foreground">
                  Subjects, month heatmap and offline sessions
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-brand px-3.5 py-2 text-xs font-extrabold text-brand-foreground">
                Open insights
              </span>
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto rounded-3xl">
            <DialogHeader className="sr-only">
              <DialogTitle className="font-display">Where your time goes</DialogTitle>
              <DialogDescription>Your private study breakdown.</DialogDescription>
            </DialogHeader>
            <StudyInsights userId={user.id} subjects={subjects} />
          </DialogContent>
        </Dialog>
      )}
            </>}
            {section === "countdown" && <ExamCountdown />}
            {section === "support" && <>
              <details className="rounded-2xl border border-border px-4 py-3"><summary className="cursor-pointer font-display text-sm">A little motivation</summary><div className="mt-3"><Motivation /></div></details>
              <Link to="/support" className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-accent px-4 py-3 text-accent-foreground transition active:scale-[0.98]"><span className="flex items-center gap-2 text-sm font-bold"><Heart className="size-4" /> Support & Donate</span><span aria-hidden="true">→</span></Link>
            </>}
            {section === "social" && <Link to="/circles" className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"><span><span className="block font-display text-base">Circles & Community</span><span className="text-xs text-muted-foreground">Chat, share thoughts and wins</span></span><span aria-hidden="true">↗</span></Link>}
          </div>
        )))}
      </div>
      {/* Hidden elements for Picture-in-Picture Floating Mini-Timer */}
      <canvas ref={pipCanvasRef} width={512} height={288} className="hidden" aria-hidden="true" />
      <video ref={pipVideoRef} autoPlay playsInline muted className="hidden" aria-hidden="true" />
    </AppShell>
  );
}
