import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Megaphone, Radio, Bell, Users, CheckCircle2, Trash2, Eye, 
  Sparkles, RefreshCw, AlertTriangle, ShieldCheck, Filter, 
  Layers, ExternalLink, Calendar, Zap, Compass, Check
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { generateSmartNotification } from "@/lib/ai-summary.functions";
import { 
  APP_KNOWLEDGE_BASE, 
  OFFICIAL_EXAM_RADAR 
} from "@/lib/notification-intelligence";
import { timeAgo } from "@/lib/auth";
import { subscribeToWebPush } from "@/lib/web-push-client";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-xs font-bold";

export function BroadcastStudio() {
  const qc = useQueryClient();

  // 1. Live Banner state
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerText, setBannerText] = useState("");
  const [bannerEmoji, setBannerEmoji] = useState("⚡");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerTheme, setBannerTheme] = useState<"gold" | "mint" | "danger" | "navy">("gold");
  const [savingBanner, setSavingBanner] = useState(false);

  // 2. AI Smart Dispatcher state
  const [mode, setMode] = useState<"changelog_scan" | "exam_radar" | "onboarding" | "custom">("changelog_scan");
  const [audience, setAudience] = useState("all");
  const [urgency, setUrgency] = useState<"normal" | "important" | "urgent">("normal");
  const [tone, setTone] = useState<"motivational" | "empathetic" | "official">("motivational");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastText, setBroadcastText] = useState("");
  const [broadcastLink, setBroadcastLink] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [alsoSendPush, setAlsoSendPush] = useState(true);
  const [pushSending, setPushSending] = useState(false);

  const aiSmartGen = useServerFn(generateSmartNotification);

  // Fetch live connected Web Push devices per account
  const pushDevicesQuery = useQuery({
    queryKey: ["admin-web-push-devices"],
    queryFn: async () => {
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch("/api/web-push", {
        headers: { Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
      });
      if (!res.ok) return { totalDevices: 0, totalAccounts: 0, devices: [] };
      return (await res.json()) as {
        totalDevices: number;
        totalAccounts: number;
        devices: { userId: string; displayName: string; deviceLabel: string; updatedAt?: string }[];
      };
    },
  });

  // Fetch active system notifications for telemetry audit
  const notificationsQuery = useQuery({
    queryKey: ["admin-notifications-audit"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    void supabase
      .from("app_config")
      .select("value")
      .eq("key", "live_broadcast_banner")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value && typeof data.value === "object") {
          const v = data.value as any;
          setBannerEnabled(!!v.enabled);
          setBannerText(v.text || "");
          setBannerEmoji(v.emoji || "⚡");
          setBannerUrl(v.url || "");
          setBannerTheme(v.theme || "gold");
        }
      });
  }, []);

  async function saveBanner() {
    setSavingBanner(true);
    const payload = {
      enabled: bannerEnabled,
      text: bannerText.trim(),
      emoji: bannerEmoji.trim(),
      url: bannerUrl.trim(),
      theme: bannerTheme,
      updated_at: new Date().toISOString(),
    };
    await supabase.from("app_config").upsert([
      { key: "live_broadcast_banner", value: payload, updated_at: new Date().toISOString() },
      {
        key: "banner",
        value: {
          on: bannerEnabled,
          text: bannerEmoji ? `${bannerEmoji} ${bannerText.trim()}` : bannerText.trim(),
          tone: bannerTheme === "danger" ? "warn" : "info",
        },
        updated_at: new Date().toISOString(),
      },
    ]);
    setSavingBanner(false);
    toast.success(bannerEnabled ? "Live Top Banner activated!" : "Live Banner disabled");
    void qc.invalidateQueries({ queryKey: ["app_config"] });
  }

  // AI Generation Mutation
  const aiGen = useMutation({
    mutationFn: () =>
      aiSmartGen({
        data: {
          mode,
          targetAudience: audience,
          urgency,
          tone,
          notes: customPrompt.trim() || undefined,
        },
      }),
    onSuccess: (r) => {
      setBroadcastTitle(r.title);
      setBroadcastText(r.body);
      if (r.actionUrl) setBroadcastLink(r.actionUrl);
      toast.success("✨ Smart notification synthesized! Ready to dispatch.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "AI generation failed"),
  });

  // Dispatch Notification Mutation
  const dispatchMutation = useMutation({
    mutationFn: async () => {
      if (!broadcastTitle.trim() || !broadcastText.trim()) {
        throw new Error("Title and body cannot be empty");
      }
      
      const audienceTag = audience !== "all" ? `[${audience.toUpperCase()}]` : "";
      const urgencyTag = urgency === "urgent" ? "[URGENT]" : urgency === "important" ? "[IMPORTANT]" : "";
      
      let finalBody = broadcastText.trim();
      if (audienceTag && !finalBody.includes(audienceTag)) {
        finalBody = `${audienceTag} ${finalBody}`;
      }
      if (urgencyTag && !finalBody.includes(urgencyTag)) {
        finalBody = `${urgencyTag} ${finalBody}`;
      }

      const { data, error } = await supabase.from("notifications").insert({
        title: broadcastTitle.trim().slice(0, 45),
        body: finalBody.slice(0, 180),
        kind: urgency === "urgent" ? "urgent" : mode === "changelog_scan" ? "update" : "owner",
        link_url: broadcastLink.trim() || null,
      }).select();

      if (error) throw error;

      let pushInfo: { sent?: number; total?: number } | null = null;
      if (alsoSendPush) {
        try {
          const { data: sess } = await supabase.auth.getSession();
          const res = await fetch("/api/web-push", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
            },
            body: JSON.stringify({
              title: broadcastTitle.trim().slice(0, 60),
              body: finalBody.slice(0, 200),
              url: broadcastLink.trim() || "/focus",
            }),
          });
          if (res.ok) {
            pushInfo = (await res.json()) as { sent?: number; total?: number };
          }
        } catch {}
      }

      return { data, pushInfo };
    },
    onSuccess: (res) => {
      const sentCount = res?.pushInfo?.sent ?? 0;
      const totalCount = res?.pushInfo?.total ?? 0;
      if (alsoSendPush && totalCount > 0) {
        toast.success(`🚀 Broadcast sent in-app + pushed to ${sentCount}/${totalCount} browser devices!`);
      } else {
        toast.success(`🚀 Notification dispatched to targeted students!`);
      }
      setBroadcastTitle("");
      setBroadcastText("");
      setBroadcastLink("");
      setCustomPrompt("");
      void qc.invalidateQueries({ queryKey: ["admin-notifications-audit"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Delete notification mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Notification retracted successfully");
      void qc.invalidateQueries({ queryKey: ["admin-notifications-audit"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: Advanced AI Notification & Exam Radar Command */}
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2 text-ink">
              <Sparkles className="size-5 text-brand" /> Intelligent Notification & Update Command
            </h2>
            <p className="text-xs text-muted-foreground">
              Synthesizes new features, exam radar bulletins, and persona onboarding with emotional resonance.
            </p>
          </div>
          <span className="rounded-full bg-brand/10 border border-brand/20 px-3 py-1 text-[11px] font-black text-brand">
            Engine v{APP_KNOWLEDGE_BASE.version} Active
          </span>
        </div>

        {/* Mode Selector */}
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-2">Synthesizer Workflow</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: "changelog_scan", label: "✨ New App Crux", desc: "Latest releases, Mimo AI, Push, Timers" },
              { id: "exam_radar", label: "🔴 Exam Radar", desc: "Official dates, admit cards" },
              { id: "onboarding", label: "🌱 New User Guide", desc: "Day 1-7 walkthrough tips" },
              { id: "custom", label: "✍️ Custom Prompt", desc: "Custom instructions for AI" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as any)}
                className={`rounded-2xl p-3 text-left border transition-all ${
                  mode === m.id
                    ? "bg-brand/15 border-brand text-brand ring-1 ring-brand font-black shadow-sm"
                    : "bg-background border-border/70 text-foreground hover:bg-muted/50"
                }`}
              >
                <p className="text-xs font-black">{m.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{m.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Audience & Urgency */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">Target Audience Segment</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: "🌐 All" },
                { id: "new_users", label: "🌱 New Users" },
                { id: "returning_users", label: "🔥 Returning" },
                { id: "jee", label: "🎯 JEE" },
                { id: "neet", label: "🩺 NEET" },
                { id: "bitsat", label: "⚡ BITSAT" },
                { id: "gate", label: "🎓 GATE" },
                { id: "nda", label: "🎖️ NDA" },
                { id: "upsc", label: "🏛️ UPSC" },
              ].map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAudience(a.id)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-black border transition ${
                    audience === a.id
                      ? "bg-brand text-cream border-brand shadow-sm"
                      : "bg-background border-border text-foreground hover:bg-muted"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">Urgency & Glow</label>
            <div className="flex gap-2">
              {[
                { id: "normal", label: "Normal", bg: "bg-card" },
                { id: "important", label: "Important (Amber)", bg: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
                { id: "urgent", label: "Urgent (Red Alert)", bg: "bg-rose-500/15 text-rose-600 border-rose-500/30 font-black" },
              ].map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setUrgency(u.id as any)}
                  className={`flex-1 rounded-xl border p-2 text-xs transition ${
                    urgency === u.id ? "ring-2 ring-brand border-brand font-bold" : "border-border opacity-70"
                  } ${u.bg}`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* AI Synthesis Prompt & 1-Click Trigger */}
        <div className="rounded-2xl bg-cream/60 dark:bg-muted/30 p-4 space-y-2 border border-border/60">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-black text-brand">
              <Zap className="size-3.5" /> AI Synthesis Parameters ({tone} tone)
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={aiGen.isPending}
              onClick={() => aiGen.mutate()}
              className="gap-1.5 text-xs font-black"
            >
              <RefreshCw className={`size-3 ${aiGen.isPending ? "animate-spin" : ""}`} />
              {aiGen.isPending ? "Generating Copy…" : "Synthesize with Gemini"}
            </Button>
          </div>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder={
              mode === "changelog_scan"
                ? "Auto-scans latest app additions (71 JEEPrep Mocks, 113 Chapter drills, Timer faces, Q-bank). Add extra notes if desired..."
                : mode === "exam_radar"
                ? "e.g. NTA JEE Main Session 1 Admit Cards Released or Syllabus practical chapters weightage increased."
                : "Type instructions for AI..."
            }
            className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-medium"
          />
        </div>

        {/* Draft Title, Body & Link */}
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Title (Max 45 chars)</label>
              <input
                className={`${field} w-full`}
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                maxLength={45}
                placeholder="e.g. ✨ 71 New Mocks & Topic Drills!"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Action Link (App Route)</label>
              <input
                className={`${field} w-full`}
                value={broadcastLink}
                onChange={(e) => setBroadcastLink(e.target.value)}
                placeholder="/hub?tab=mocks or /focus or /vault"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Body Text (Max 180 chars)</label>
            <textarea
              className={`${field} w-full resize-none`}
              rows={2}
              maxLength={180}
              placeholder="Emotionally engaging, clear explanation of what changed and what to do."
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
            />
          </div>
        </div>

        {/* Live Preview */}
        {broadcastTitle && (
          <div className="pt-2">
            <p className="text-[11px] font-black text-muted-foreground mb-1.5 flex items-center gap-1">
              <Eye className="size-3.5" /> Live Student Drawer Preview ({audience.toUpperCase()}):
            </p>
            <div
              className={`rounded-2xl p-3.5 border ${
                urgency === "urgent"
                  ? "bg-rose-500/10 border-rose-500/40 text-foreground shadow-[0_0_15px_rgba(244,63,94,0.12)] ring-1 ring-rose-500/30"
                  : urgency === "important"
                  ? "bg-amber-500/10 border-amber-500/30 text-foreground"
                  : "bg-card border-border/70"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="text-xl shrink-0 mt-0.5">{urgency === "urgent" ? "🔴" : mode === "onboarding" ? "🌱" : "✨"}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="rounded-md bg-brand/20 text-brand px-1.5 py-0.5 text-[9px] font-black uppercase">
                      {mode === "exam_radar" ? "🔴 Exam Radar" : mode === "onboarding" ? "🌱 Guide" : "✨ Crux Update"}
                    </span>
                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-black uppercase text-muted-foreground">
                      {audience.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs font-black text-ink">{broadcastTitle}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{broadcastText}</p>
                  {broadcastLink && (
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-black text-brand underline">
                      Explore now &rarr;
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
          <label className="flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={alsoSendPush}
              onChange={(e) => setAlsoSendPush(e.target.checked)}
              className="size-4 accent-[var(--color-brand)]"
            />
            <span>🚀 Also send Background Browser Push (delivers even when app is closed)</span>
          </label>
          <button
            type="button"
            disabled={pushSending}
            onClick={async () => {
              setPushSending(true);
              try {
                const { data: sess } = await supabase.auth.getSession();
                const userId = sess.session?.user?.id;
                // Auto-subscribe this owner device if not yet registered
                if (userId) {
                  await subscribeToWebPush(userId);
                  void qc.invalidateQueries({ queryKey: ["admin-web-push-devices"] });
                }
                const res = await fetch("/api/web-push", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
                  },
                  body: JSON.stringify({
                    title: broadcastTitle.trim() || "Study SparkX Test Push 🐾",
                    body: broadcastText.trim() || "Background Web Push is working cleanly!",
                    url: broadcastLink.trim() || "/focus",
                    targetUserId: userId,
                  }),
                });
                const j = (await res.json().catch(() => null)) as any;
                if (res.ok) {
                  toast.success(`Test push sent: ${j?.sent ?? 0}/${j?.total ?? 0} device(s)`);
                } else {
                  toast.error(j?.error || "Test push failed");
                }
              } finally {
                setPushSending(false);
              }
            }}
            className="rounded-xl border border-border bg-card px-2.5 py-1 text-[11px] font-extrabold text-foreground hover:bg-muted transition cursor-pointer"
          >
            {pushSending ? "Sending..." : "Test Push to Me"}
          </button>
        </div>

        {/* Connected Push Devices Per Account */}
        <div className="rounded-2xl border border-border/60 bg-background/60 px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-foreground flex items-center gap-1.5">
              <Bell className="size-3.5 text-brand" />
              Connected Push Devices: {pushDevicesQuery.data?.totalDevices ?? 0} across{" "}
              {pushDevicesQuery.data?.totalAccounts ?? 0} account(s)
            </span>
            <button
              type="button"
              onClick={() => void qc.invalidateQueries({ queryKey: ["admin-web-push-devices"] })}
              className="text-[10px] font-bold text-brand hover:underline cursor-pointer"
            >
              Refresh
            </button>
          </div>
          {(pushDevicesQuery.data?.devices ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {pushDevicesQuery.data!.devices.slice(0, 12).map((d, idx) => (
                <span
                  key={`${d.userId}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground"
                >
                  <span className="text-foreground">{d.displayName}</span>
                  <span>·</span>
                  <span>{d.deviceLabel}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <Button
          onClick={() => dispatchMutation.mutate()}
          disabled={!broadcastTitle.trim() || !broadcastText.trim() || dispatchMutation.isPending}
          className="w-full gap-2 font-black"
        >
          <Megaphone className="size-4" />
          {dispatchMutation.isPending ? "Broadcasting…" : `Dispatch Smart Notification (${audience.toUpperCase()})`}
        </Button>
      </section>

      {/* SECTION 2: Telemetry & Active Notification Audit */}
      <section className={box}>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-500" /> Active Broadcast Telemetry & Log
            </h2>
            <p className="text-xs text-muted-foreground">
              Audit all live announcements sent to student inboxes. Retract or inspect any item.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void qc.invalidateQueries({ queryKey: ["admin-notifications-audit"] })}
            className="text-xs gap-1"
          >
            <RefreshCw className="size-3" /> Refresh Log
          </Button>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {notificationsQuery.isLoading ? (
            <p className="py-6 text-center text-xs text-muted-foreground">Loading telemetry...</p>
          ) : (notificationsQuery.data ?? []).length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No active broadcasts found.</p>
          ) : (
            notificationsQuery.data?.map((n) => {
              const isUrgent = n.kind === "urgent" || n.body.includes("[URGENT]");
              return (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 p-3 rounded-2xl border ${
                    isUrgent ? "bg-rose-500/10 border-rose-500/30" : "bg-card/70 border-border/70"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className="text-xs font-black text-ink">{n.title}</span>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-black uppercase text-muted-foreground">
                        {n.kind}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{n.body}</p>
                    {n.link_url && (
                      <p className="text-[10px] text-brand mt-1 truncate">Action: {n.link_url}</p>
                    )}
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(n.id)}
                    disabled={deleteMutation.isPending}
                    title="Retract / Delete"
                    className="text-destructive hover:bg-destructive/10 p-2 h-auto"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* SECTION 3: Live Top Marquee Banner */}
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Radio className="size-4 text-amber-500 animate-pulse" /> Live Top Sticky Banner
            </h2>
            <p className="text-xs text-muted-foreground">
              Displays a real-time banner across the top of all student viewports.
            </p>
          </div>
          <Button size="sm" onClick={saveBanner} disabled={savingBanner} className="gap-1.5 text-xs font-bold">
            <CheckCircle2 className="size-3.5" /> {savingBanner ? "Saving…" : "Publish Banner"}
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
            <input
              type="checkbox"
              checked={bannerEnabled}
              onChange={(e) => setBannerEnabled(e.target.checked)}
              className="size-4 rounded accent-brand"
            />
            Banner Active (Visible to students)
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Emoji</label>
            <input
              className={`${field} w-full`}
              value={bannerEmoji}
              onChange={(e) => setBannerEmoji(e.target.value)}
              placeholder="⚡"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-muted-foreground mb-1">Banner Announcement Text</label>
            <input
              className={`${field} w-full`}
              value={bannerText}
              onChange={(e) => setBannerText(e.target.value)}
              placeholder="e.g. 71 NTA CBT Mock Papers are now LIVE in SparkPrep! Check your target score."
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Action Link (Optional)</label>
            <input
              className={`${field} w-full`}
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="/hub?tab=mocks or /focus"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Color Theme</label>
            <div className="flex gap-2">
              {[
                { id: "gold", label: "Gold", bg: "bg-amber-500/20 text-amber-600 border-amber-500/40" },
                { id: "mint", label: "Mint", bg: "bg-teal-500/20 text-teal-600 border-teal-500/40" },
                { id: "danger", label: "Red Alert", bg: "bg-rose-500/20 text-rose-600 border-rose-500/40" },
                { id: "navy", label: "Navy", bg: "bg-slate-800 text-slate-200 border-slate-700" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBannerTheme(t.id as any)}
                  className={`flex-1 rounded-xl border p-2 text-xs font-bold transition-all ${t.bg} ${
                    bannerTheme === t.id ? "ring-2 ring-brand" : "opacity-60"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: App Capabilities Registry (Ground Truth) */}
      <section className={box}>
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Layers className="size-4 text-brand" />
          <div>
            <h2 className="font-display text-base font-bold">App Capabilities & Feature Knowledge Ground Truth</h2>
            <p className="text-xs text-muted-foreground">
              These features are automatically monitored by the notification engine and presented to students.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {APP_KNOWLEDGE_BASE.features.map((feat) => (
            <div key={feat.id} className="p-3 rounded-2xl bg-card/60 border border-border/70 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-ink">{feat.title}</span>
                <span className="rounded-md bg-brand/10 text-brand px-1.5 py-0.5 text-[9px] font-bold">
                  {feat.tag}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">{feat.desc}</p>
              <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                <span>Route: {feat.url}</span>
                <span className="font-semibold">{feat.addedIn}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
