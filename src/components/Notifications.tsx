import { useEffect, useRef, useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { 
  Bell, CheckCheck, ExternalLink, ImagePlus, Megaphone, MessageSquare, 
  Sparkles, Trash2, X, Compass, Flame, ShieldAlert, BookOpen, Clock, 
  ArrowRight, Radio, Filter, RefreshCw
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin, useUser, timeAgo } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { writeUpdateSummary, generateSmartNotification } from "@/lib/ai-summary.functions";
import {
  isWebPushSupported,
  getCurrentPushSubscription,
  subscribeToWebPush,
} from "@/lib/web-push-client";
import { dispatchDesktopNotification } from "@/hooks/use-idle-guard";
import { IMAGE_ACCEPT, uploadImage, useMediaUrl } from "@/lib/media";
import { 
  buildPersonalizedNotifications, 
  SmartNotificationItem, 
  APP_KNOWLEDGE_BASE 
} from "@/lib/notification-intelligence";

const DISMISSED_STORAGE_KEY = "study_spark_dismissed_smart_notifs";
const READ_EXPIRY_MS = 36 * 60 * 60 * 1000; // Auto-remove read notifications after 36h (1.5 days)

function loadReadMap(storageKey: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const pruned: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && v > cutoff) pruned[k] = v;
    }
    return pruned;
  } catch {
    return {};
  }
}

function getDismissedIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDismissedId(id: string) {
  try {
    const current = getDismissedIds();
    if (!current.includes(id)) {
      localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify([...current, id]));
    }
  } catch {}
}

function useNotifications(userId: string | undefined) {
  const qc = useQueryClient();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const LOCAL_SEEN_KEY = userId ? `study_spark_notif_seen_${userId}` : "study_spark_notif_seen";
  const LOCAL_READ_MAP_KEY = userId ? `study_spark_notif_read_at_${userId}` : "study_spark_notif_read_at";

  const [localSeenAt, setLocalSeenAt] = useState<number>(() => {
    try {
      const val = localStorage.getItem(LOCAL_SEEN_KEY);
      return val ? parseInt(val, 10) : 0;
    } catch {
      return 0;
    }
  });

  const [readAtById, setReadAtById] = useState<Record<string, number>>(() =>
    loadReadMap(LOCAL_READ_MAP_KEY)
  );

  useEffect(() => {
    setDismissedIds(getDismissedIds());
  }, []);

  const list = useQuery({
    queryKey: ["notifications"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return data;
    },
  });

  const profileQuery = useQuery({
    queryKey: ["notifications-user-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null;
      const { data } = await supabase
        .from("profiles")
        .select("notifications_seen_at, exam_choice, created_at, onboarded_at, display_name")
        .eq("id", userId)
        .maybeSingle();
      return data;
    },
  });

  const serverSeenAt = profileQuery.data?.notifications_seen_at
    ? Date.parse(profileQuery.data.notifications_seen_at)
    : 0;
  const effectiveSeenAt = Math.max(serverSeenAt, localSeenAt);

  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`notifications-feed-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["notifications"] });
        if (payload.eventType === "INSERT" && payload.new) {
          const n = payload.new as { title?: string; body?: string };
          if (typeof Notification !== "undefined" && Notification.permission === "granted" && n.title) {
            dispatchDesktopNotification(n.title, n.body || "New update on Study SparkX 🐾");
          }
        }
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [userId, qc]);

  const mentions = useQuery({
    queryKey: ["inbox-mentions", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("inbox_messages")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) return [];
      return data ?? [];
    },
  });

  const isExpiredAfterRead = (id: string, createdAtIso: string, explicitReadAtIso?: string | null) => {
    const createdAtMs = Date.parse(createdAtIso) || 0;
    const explicitMs = explicitReadAtIso ? Date.parse(explicitReadAtIso) || 0 : 0;
    const mapMs = readAtById[id] || 0;
    const fallbackSeenMs = effectiveSeenAt > 0 && createdAtMs <= effectiveSeenAt ? effectiveSeenAt : 0;
    const readAt = explicitMs || mapMs || fallbackSeenMs;
    return readAt > 0 && Date.now() - readAt >= READ_EXPIRY_MS;
  };

  const smartFeed = useMemo(() => {
    return buildPersonalizedNotifications({
      userProfile: profileQuery.data,
      rawSystemNotifications: list.data,
      dismissedIds,
    }).filter((item) => !isExpiredAfterRead(item.id, item.createdAt));
  }, [profileQuery.data, list.data, dismissedIds, readAtById, effectiveSeenAt]);

  const visibleMentions = useMemo(() => {
    return (mentions.data ?? []).filter(
      (m) => !isExpiredAfterRead(m.id, m.created_at, m.read_at)
    );
  }, [mentions.data, readAtById, effectiveSeenAt]);

  const visibleBroadcasts = useMemo(() => {
    return (list.data ?? []).filter((n) => !isExpiredAfterRead(n.id, n.created_at));
  }, [list.data, readAtById, effectiveSeenAt]);

  const unreadMentions = visibleMentions.filter((m) => {
    if (m.read_at || readAtById[m.id]) return false;
    const time = Date.parse(m.created_at) || 0;
    return time > effectiveSeenAt;
  }).length;

  const unreadSystem = visibleBroadcasts.filter((n) => {
    if (readAtById[n.id]) return false;
    const time = Date.parse(n.created_at) || 0;
    return time > effectiveSeenAt;
  }).length;

  const unreadSmart = smartFeed.filter((s) => {
    if (readAtById[s.id]) return false;
    const time = Date.parse(s.createdAt) || 0;
    return time > effectiveSeenAt;
  }).length;

  const unread = unreadMentions + Math.max(unreadSystem, unreadSmart);

  const markItemRead = (id: string) => {
    const nowMs = Date.now();
    setReadAtById((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: nowMs };
      try {
        localStorage.setItem(LOCAL_READ_MAP_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const markAllRead = async () => {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    setLocalSeenAt(nowMs);
    try {
      localStorage.setItem(LOCAL_SEEN_KEY, String(nowMs));
    } catch {}

    setReadAtById((prev) => {
      const next = { ...prev };
      for (const item of smartFeed) {
        if (!next[item.id]) next[item.id] = nowMs;
      }
      for (const n of visibleBroadcasts) {
        if (!next[n.id]) next[n.id] = nowMs;
      }
      for (const m of visibleMentions) {
        if (!next[m.id]) next[m.id] = m.read_at ? Date.parse(m.read_at) || nowMs : nowMs;
      }
      try {
        localStorage.setItem(LOCAL_READ_MAP_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (userId) {
      qc.setQueryData(["notifications-user-profile", userId], (prev: any) => ({
        ...(prev ?? {}),
        notifications_seen_at: nowIso,
      }));
      qc.setQueryData(["inbox-mentions", userId], (prev: any[]) =>
        (prev ?? []).map((m) => ({ ...m, read_at: m.read_at || nowIso }))
      );

      try {
        await Promise.all([
          supabase.from("profiles").update({ notifications_seen_at: nowIso }).eq("id", userId),
          supabase.from("inbox_messages").update({ read_at: nowIso }).eq("user_id", userId).is("read_at", null),
        ]);
      } catch (e) {
        console.warn("Mark all read sync error:", e);
      }

      void qc.invalidateQueries({ queryKey: ["notifications-user-profile", userId] });
      void qc.invalidateQueries({ queryKey: ["inbox-mentions", userId] });
    }
  };

  const dismiss = (id: string) => {
    saveDismissedId(id);
    setDismissedIds((prev) => [...prev, id]);
  };

  return { 
    list: { ...list, data: visibleBroadcasts }, 
    mentions: { ...mentions, data: visibleMentions }, 
    smartFeed, 
    unread, 
    unreadMentions, 
    unreadSystem, 
    seenAt: effectiveSeenAt, 
    userProfile: profileQuery.data,
    dismiss,
    markItemRead,
    markAllRead
  };
}

export function NotificationBell() {
  const { user } = useUser();
  const qc = useQueryClient();
  const isAdmin = useIsAdmin();
  const { list, mentions, smartFeed, unread, unreadMentions, unreadSystem, seenAt, dismiss, markItemRead, markAllRead } = useNotifications(user?.id);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"smart" | "mentions" | "broadcasts">("smart");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && user) {
      await markAllRead();
    }
  }

  const [pushSupported] = useState(() => isWebPushSupported());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [subscribingPush, setSubscribingPush] = useState(false);

  useEffect(() => {
    if (!user?.id || !pushSupported) return;
    void getCurrentPushSubscription().then((sub) => {
      setPushSubscribed(!!sub);
      // If user already granted browser notification permission, silently register/sync this device too
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && !sub) {
        void subscribeToWebPush(user.id).then((r) => {
          if (r.ok) setPushSubscribed(true);
        });
      }
    });
  }, [user?.id, pushSupported, open]);

  async function enablePush() {
    if (!user?.id || subscribingPush) return;
    setSubscribingPush(true);
    const res = await subscribeToWebPush(user.id);
    setSubscribingPush(false);
    if (res.ok) {
      setPushSubscribed(true);
      toast.success("🔔 Background browser alerts enabled! You'll get updates even when the tab is closed.");
    } else {
      toast.error(res.error || "Could not enable browser alerts");
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) toast.error("Could not delete");
    else qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  if (!user) return null;

  return (
    <div ref={ref} className="relative z-[80]">
      <button
        onClick={toggle}
        aria-label={unread ? `${unread} new notifications` : "Notifications"}
        className="relative grid size-9 place-items-center rounded-full bg-card/80 border border-border/60 transition hover:bg-card active:scale-95 shadow-sm"
      >
        <Bell className="size-4 text-ink" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-black leading-5 text-white ring-2 ring-background animate-pulse shadow-md">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-2 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 z-[100] max-w-[calc(100vw-1rem)] rounded-3xl border border-border/80 bg-popover/95 p-3.5 text-popover-foreground shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header Strip with 3 Agile Tabs */}
          <div className="flex items-center justify-between border-b border-border/60 pb-2.5 px-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("smart")}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black transition ${
                  activeTab === "smart"
                    ? "bg-brand text-cream shadow-sm"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Sparkles className="size-3" />
                <span>For You</span>
                {smartFeed.some(s => s.priority === "urgent") && (
                  <span className="size-2 rounded-full bg-rose-400 animate-ping" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("mentions")}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black transition ${
                  activeTab === "mentions"
                    ? "bg-brand text-cream shadow-sm"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <MessageSquare className="size-3" />
                <span>Mentions</span>
                {unreadMentions > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[9px] font-black text-white">
                    {unreadMentions}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("broadcasts")}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black transition ${
                  activeTab === "broadcasts"
                    ? "bg-brand text-cream shadow-sm"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Radio className="size-3" />
                <span>All</span>
              </button>
            </div>

            <button
              type="button"
              title="Mark all as read"
              onClick={async () => {
                await markAllRead();
                toast.success("All notifications marked as read");
              }}
              className="text-[10px] font-black text-brand hover:underline flex items-center gap-1 shrink-0 px-2 py-1 rounded-lg hover:bg-brand/10 transition"
            >
              <CheckCheck className="size-3.5" /> Mark all read
            </button>
          </div>

          {/* Background Browser Push Opt-In Banner */}
          {pushSupported && !pushSubscribed && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="font-extrabold text-foreground truncate">🔔 Background Browser Alerts</p>
                <p className="text-[10px] text-muted-foreground truncate">
                  Get exam alerts &amp; owner updates even when closed
                </p>
              </div>
              <button
                type="button"
                disabled={subscribingPush}
                onClick={() => void enablePush()}
                className="shrink-0 rounded-xl bg-brand px-2.5 py-1 text-[10px] font-black text-white hover:bg-brand/90 transition cursor-pointer disabled:opacity-60"
              >
                {subscribingPush ? "Enabling..." : "Enable"}
              </button>
            </div>
          )}

          {/* Tab 1: Smart Feed (Personalized, Exam-Aware, Onboarding & Crux) */}
          {activeTab === "smart" && (
            <div className="max-h-[26rem] space-y-2.5 overflow-y-auto pt-2.5 pr-0.5 scrollbar-thin">
              {smartFeed.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <Sparkles className="size-6 text-brand/40 mx-auto mb-1.5" />
                  <p className="font-bold">You're completely up to date!</p>
                  <p className="mt-1 text-[11px] text-muted-foreground/75">
                    High-yield exam radar, updates, and tailored tips will show here automatically.
                  </p>
                </div>
              ) : (
                smartFeed.map((item) => {
                  const isUrgent = item.priority === "urgent";
                  const isImportant = item.priority === "important";
                  
                  return (
                    <div
                      key={item.id}
                      className={`relative rounded-2xl p-3.5 transition-all border ${
                        isUrgent
                          ? "bg-rose-500/10 border-rose-500/40 text-foreground shadow-[0_0_15px_rgba(244,63,94,0.12)] ring-1 ring-rose-500/30"
                          : isImportant
                          ? "bg-amber-500/10 border-amber-500/30 text-foreground"
                          : "bg-card/75 border-border/70 text-foreground"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="text-xl shrink-0 mt-0.5">{item.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                                  isUrgent
                                    ? "bg-rose-500 text-white animate-pulse"
                                    : item.category === "onboarding"
                                    ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                                    : item.category === "exam_radar"
                                    ? "bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                                    : "bg-brand/20 text-brand border border-brand/30"
                                }`}
                              >
                                {item.category === "onboarding"
                                  ? "🌱 Onboarding"
                                  : item.category === "exam_radar"
                                  ? "🔴 Exam Radar"
                                  : item.category === "app_update"
                                  ? "✨ Crux Update"
                                  : "⚡ Perk"}
                              </span>
                              {item.targetExam && (
                                <span className="rounded-md bg-muted px-1.5 py-0.5 text-[9px] font-black uppercase text-muted-foreground">
                                  {item.targetExam}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => dismiss(item.id)}
                              title="Dismiss this tip"
                              className="text-muted-foreground/60 hover:text-muted-foreground p-0.5 rounded transition"
                            >
                              <X className="size-3" />
                            </button>
                          </div>

                          <p className="text-xs font-black text-ink dark:text-cream leading-snug">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                            {item.body}
                          </p>

                          {item.actionUrl && (
                            <div className="mt-2.5 flex items-center gap-2">
                              <Link
                                to={item.actionUrl}
                                onClick={() => {
                                  markItemRead(item.id);
                                  setOpen(false);
                                }}
                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.2 text-[11px] font-black transition ${
                                  isUrgent
                                    ? "bg-rose-500 text-white hover:bg-rose-600 shadow-sm"
                                    : "bg-brand text-cream hover:opacity-90 shadow-sm"
                                }`}
                              >
                                <span>{item.actionLabel || "Explore now"}</span>
                                <ArrowRight className="size-3" />
                              </Link>
                              <span className="text-[10px] text-muted-foreground/60 font-semibold">
                                {timeAgo(item.createdAt)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 2: Mentions & Peer Discussion Tags */}
          {activeTab === "mentions" && (
            <div className="max-h-[26rem] space-y-2 overflow-y-auto pt-2.5 pr-0.5 scrollbar-thin">
              {(mentions.data ?? []).length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <MessageSquare className="size-6 text-brand/40 mx-auto mb-1.5" />
                  <p className="font-bold">No circle mentions yet</p>
                  <p className="mt-1 text-[11px] text-muted-foreground/75">
                    When someone tags you with @yourname in circles or study rooms, it shows here.
                  </p>
                </div>
              ) : (
                mentions.data?.map((m) => {
                  let info: { senderName?: string; context?: string; text?: string; url?: string } = {};
                  try {
                    info = JSON.parse(m.body);
                  } catch {
                    info = { text: m.body };
                  }
                  const isUnread = !m.read_at;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3 border transition ${
                        isUnread 
                          ? "bg-brand/10 border-brand/30 shadow-sm" 
                          : "bg-card/60 border-border/60"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-brand" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-black text-ink truncate">
                              {info.senderName || "A student"}
                            </p>
                            <span className="text-[10px] font-bold text-muted-foreground shrink-0">
                              {timeAgo(m.created_at)}
                            </span>
                          </div>
                          {info.context && (
                            <p className="text-[10px] font-bold uppercase tracking-wider text-brand/80">
                              {info.context}
                            </p>
                          )}
                          <p className="mt-1 line-clamp-2 text-xs italic text-ink/80">
                            "{info.text || m.body}"
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            {info.url && (
                              <Link
                                to={info.url}
                                onClick={async () => {
                                  if (isUnread && user) {
                                    await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
                                    qc.invalidateQueries({ queryKey: ["inbox-mentions", user.id] });
                                  }
                                  setOpen(false);
                                }}
                                className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-extrabold text-cream hover:opacity-90 inline-flex items-center gap-1"
                              >
                                View discussion →
                              </Link>
                            )}
                            {isUnread && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
                                  qc.invalidateQueries({ queryKey: ["inbox-mentions", user?.id] });
                                }}
                                className="text-[10px] font-bold text-muted-foreground hover:text-ink"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 3: Official Broadcasts & History */}
          {activeTab === "broadcasts" && (
            <div className="max-h-[26rem] space-y-2 overflow-y-auto pt-2.5 pr-0.5 scrollbar-thin">
              {(list.data ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">No broadcasts yet.</p>
              ) : (
                list.data?.map((n) => {
                  const isNew = Date.parse(n.created_at) > seenAt;
                  return (
                    <div
                      key={n.id}
                      className={`rounded-2xl p-3 border transition ${
                        isNew ? "bg-brand/10 border-brand/30" : "bg-card/60 border-border/60"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {n.kind === "update" ? (
                          <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
                        ) : (
                          <Megaphone className="mt-0.5 size-4 shrink-0 text-brand" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-ink">{n.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-ink/75">{n.body}</p>
                          {n.image_path && <NotificationImage path={n.image_path} />}
                          {n.link_url && (
                            <a
                              href={n.link_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => markItemRead(n.id)}
                              className="mt-2 inline-flex items-center gap-1 text-xs font-black text-brand hover:underline"
                            >
                              Open link <ExternalLink className="size-3" />
                            </a>
                          )}
                          <p className="mt-1 text-[10px] font-bold text-muted-foreground">{timeAgo(n.created_at)}</p>
                        </div>
                        {isAdmin && (
                          <button
                            aria-label="Delete notification"
                            onClick={() => remove(n.id)}
                            className="p-1 text-muted-foreground/60 hover:text-destructive transition"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

/** Owner-only: Smart Notification Command Center with AI Synthesis & Persona Targeting */
export function SendNotification() {
  const isAdmin = useIsAdmin();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"changelog_scan" | "exam_radar" | "onboarding" | "custom">("changelog_scan");
  const [audience, setAudience] = useState("all");
  const [urgency, setUrgency] = useState<"normal" | "important" | "urgent">("normal");
  const [tone, setTone] = useState<"motivational" | "empathetic" | "official">("motivational");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [notes, setNotes] = useState("");
  const [link, setLink] = useState("");
  const [image, setImage] = useState<File | null>(null);

  const aiSmartGen = useServerFn(generateSmartNotification);

  const aiGen = useMutation({
    mutationFn: () =>
      aiSmartGen({
        data: {
          mode,
          targetAudience: audience,
          urgency,
          tone,
          notes: notes.trim() || undefined,
        },
      }),
    onSuccess: (r) => {
      setTitle(r.title);
      setBody(r.body);
      if (r.actionUrl) setLink(r.actionUrl);
      toast.success("✨ Smart notification synthesized! Review and dispatch.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "AI generation failed"),
  });

  const send = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in again");
      
      let link_url: string | null = null;
      if (link.trim()) {
        const parsed = new URL(link.trim(), window.location.origin);
        link_url = parsed.pathname + parsed.search;
      }
      
      const image_path = image ? await uploadImage(image, auth.user.id, "notifications") : null;
      
      // Auto-tag audience and urgency in body if targeted
      let finalBody = body.trim();
      const audienceTag = audience !== "all" ? `[${audience.toUpperCase()}]` : "";
      const urgencyTag = urgency === "urgent" ? "[URGENT]" : urgency === "important" ? "[IMPORTANT]" : "";
      
      if (audienceTag && !finalBody.includes(audienceTag)) {
        finalBody = `${audienceTag} ${finalBody}`;
      }
      if (urgencyTag && !finalBody.includes(urgencyTag)) {
        finalBody = `${urgencyTag} ${finalBody}`;
      }

      const { error } = await supabase.from("notifications").insert({
        title: title.trim().slice(0, 45),
        body: finalBody.slice(0, 180),
        kind: urgency === "urgent" ? "urgent" : mode === "changelog_scan" ? "update" : "owner",
        image_path,
        link_url,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("🚀 Notification dispatched to targeted students!");
      setTitle("");
      setBody("");
      setNotes("");
      setImage(null);
      setLink("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not send notification"),
  });

  if (!isAdmin) return null;

  return (
    <section className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-black flex items-center gap-2">
            <Sparkles className="size-4 text-brand" /> Smart Notification & Exam Radar Command
          </h3>
          <p className="text-xs text-muted-foreground">
            AI-assisted updates, exam radar bulletins, and persona-targeted onboarding.
          </p>
        </div>
        <Button size="sm" variant={open ? "outline" : "default"} onClick={() => setOpen(!open)}>
          <Megaphone className="size-3.5" /> {open ? "Collapse" : "Compose Notification"}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 pt-3 border-t border-border/60">
          
          {/* Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">Intelligent Generation Mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: "changelog_scan", label: "✨ New App Crux", desc: "Latest mocks, timers, Q-bank" },
                { id: "exam_radar", label: "🔴 Exam Radar", desc: "Dates, admit card, syllabus" },
                { id: "onboarding", label: "🌱 New User Guide", desc: "Welcome tips for day 1-7" },
                { id: "custom", label: "✍️ Custom Prompt", desc: "Your tailored instructions" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id as any)}
                  className={`rounded-2xl p-2.5 text-left border transition-all ${
                    mode === m.id
                      ? "bg-brand/10 border-brand text-brand ring-1 ring-brand font-black"
                      : "bg-background border-border/70 text-foreground hover:bg-muted/50"
                  }`}
                >
                  <p className="text-xs font-black">{m.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Target Audience & Urgency */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Target Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-xl border border-border bg-background p-2 text-xs font-bold"
              >
                <option value="all">🌐 All Students (Universal)</option>
                <option value="new_users">🌱 New Users (&lt; 7 Days Onboarding)</option>
                <option value="returning_users">🔥 Veteran Students (Crux Updates)</option>
                <option value="jee">🎯 JEE Aspirants Only</option>
                <option value="neet">🩺 NEET Aspirants Only</option>
                <option value="bitsat">⚡ BITSAT Aspirants Only</option>
                <option value="gate">🎓 GATE Aspirants Only</option>
                <option value="nda">🎖️ NDA Aspirants Only</option>
                <option value="upsc">🏛️ UPSC Aspirants Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Urgency & Glow Level</label>
              <div className="flex gap-2">
                {[
                  { id: "normal", label: "Normal", bg: "bg-card" },
                  { id: "important", label: "Important (Amber)", bg: "bg-amber-500/20 text-amber-600" },
                  { id: "urgent", label: "Urgent (Red Glow)", bg: "bg-rose-500/20 text-rose-600 font-black" },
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

          {/* Context Notes & 1-Click AI Synthesizer */}
          <div className="rounded-2xl bg-cream/60 dark:bg-muted/30 p-3.5 space-y-2 border border-border/60">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black text-brand">
                <Sparkles className="size-3.5" /> AI Synthesis Parameters
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={aiGen.isPending}
                onClick={() => aiGen.mutate()}
                className="gap-1.5 text-xs font-black"
              >
                <RefreshCw className={`size-3 ${aiGen.isPending ? "animate-spin" : ""}`} />
                {aiGen.isPending ? "Synthesizing…" : "Generate Smart Copy"}
              </Button>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={3000}
              placeholder={
                mode === "changelog_scan"
                  ? "Leave blank to auto-scan latest features (71 JEEPrep Mocks, 113 Chapter drills, Timer themes), or add custom notes."
                  : mode === "exam_radar"
                  ? "e.g. NTA JEE Main Session 1 Admit Cards Released or Syllabus practical chapters weightage increased."
                  : "Enter specific instructions or student pain points to address..."
              }
              className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-medium"
            />
          </div>

          {/* Composed Notification Fields */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Notification Title (Max 45)</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={45}
                placeholder="e.g. 🔴 NTA JEE Session 1 Dates Announced!"
                className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1">Notification Body (Max 180)</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={2}
                maxLength={180}
                placeholder="Crisp, emotionally engaging explanation of what students should know and do."
                className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-medium"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Direct Action Link (App Route)</label>
                <input
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="/hub?tab=mocks or /focus or /vault"
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1">Attachment (Optional Image/GIF)</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-background p-2 text-xs font-bold hover:bg-muted">
                  <ImagePlus className="size-3.5" /> {image ? image.name : "Attach Banner"}
                  <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            </div>
          </div>

          {/* Live Mobile/Desktop Student Preview */}
          {title && (
            <div className="pt-1">
              <p className="text-[11px] font-black text-muted-foreground mb-1.5 flex items-center gap-1">
                <span>👁️ Live Student Preview ({audience.toUpperCase()}):</span>
              </p>
              <div
                className={`rounded-2xl p-3 border ${
                  urgency === "urgent"
                    ? "bg-rose-500/10 border-rose-500/40 text-foreground shadow-[0_0_15px_rgba(244,63,94,0.12)]"
                    : urgency === "important"
                    ? "bg-amber-500/10 border-amber-500/30 text-foreground"
                    : "bg-card border-border/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-brand/20 text-brand px-1.5 py-0.5 text-[9px] font-black uppercase mr-1.5">
                      {mode === "exam_radar" ? "🔴 Exam Radar" : mode === "onboarding" ? "🌱 Guide" : "✨ Update"}
                    </span>
                    <span className="text-xs font-black text-ink">{title}</span>
                    <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">{body}</p>
                    {link && (
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-black text-brand underline">
                        Explore &rarr;
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Button
            className="w-full gap-2 font-black"
            disabled={!title.trim() || !body.trim() || send.isPending}
            onClick={() => send.mutate()}
          >
            <Megaphone className="size-4" />
            {send.isPending ? "Broadcasting…" : `Dispatch to ${audience === "all" ? "All Students" : audience.toUpperCase() + " Aspirants"}`}
          </Button>

        </div>
      )}
    </section>
  );
}

function NotificationImage({ path }: { path: string }) {
  const url = useMediaUrl(path);
  if (!url.data) return null;
  return <img src={url.data} alt="Notification attachment" className="mt-2 max-h-36 w-full rounded-xl object-cover border border-border/60" />;
}
