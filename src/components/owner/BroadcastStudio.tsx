import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone, Radio, Bell, Users, CheckCircle2, Trash2, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const box = "space-y-4 rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-xl border border-border bg-background p-2.5 text-sm";

export function BroadcastStudio() {
  const qc = useQueryClient();

  // 1. Live Banner state
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerText, setBannerText] = useState("");
  const [bannerEmoji, setBannerEmoji] = useState("⚡");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerTheme, setBannerTheme] = useState<"gold" | "mint" | "danger" | "navy">("gold");
  const [savingBanner, setSavingBanner] = useState(false);

  // 2. Direct Broadcast state
  const [broadcastText, setBroadcastText] = useState("");
  const [audience, setAudience] = useState("all");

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
    // Save to both live_broadcast_banner and legacy banner key for AppShell compatibility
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

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      if (!broadcastText.trim()) throw new Error("Broadcast message cannot be empty");
      const { data, error } = await supabase.rpc("admin_broadcast", {
        _audience: audience,
        _text: broadcastText.trim(),
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (count) => {
      toast.success(`🚀 Notification broadcasted to ${count ?? "all"} students!`);
      setBroadcastText("");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {/* Live Global Marquee Banner */}
      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold flex items-center gap-2">
              <Radio className="size-5 text-amber-500 animate-pulse" /> Live Global Announcement Banner
            </h2>
            <p className="text-xs text-muted-foreground">
              Displays a real-time banner across the top of all student devices.
            </p>
          </div>
          <Button size="sm" onClick={saveBanner} disabled={savingBanner} className="gap-1.5">
            <CheckCircle2 className="size-4" /> {savingBanner ? "Saving…" : "Publish Banner"}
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
              placeholder="e.g. NEET Mock Test 4 is now LIVE! Rate weak chapters before Saturday."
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
              placeholder="/hub or /materials or https://..."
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

        {/* Live Preview */}
        {bannerText && (
          <div className="pt-2">
            <p className="text-[11px] font-bold text-muted-foreground mb-1 flex items-center gap-1">
              <Eye className="size-3.5" /> Live Preview:
            </p>
            <div
              className={`rounded-2xl border px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-3 ${
                bannerTheme === "gold"
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
                  : bannerTheme === "mint"
                  ? "bg-teal-500/15 border-teal-500/30 text-teal-700 dark:text-teal-300"
                  : bannerTheme === "danger"
                  ? "bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300"
                  : "bg-slate-800 border-slate-700 text-slate-100"
              }`}
            >
              <span>{bannerEmoji} {bannerText}</span>
              {bannerUrl && <span className="underline opacity-80">View &rarr;</span>}
            </div>
          </div>
        )}
      </section>

      {/* Mass Push Notification Broadcast */}
      <section className={box}>
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Megaphone className="size-5 text-brand" />
          <div>
            <h2 className="font-display text-lg font-bold">Direct Push Broadcast</h2>
            <p className="text-xs text-muted-foreground">
              Dispatches an official notification to student inboxes simultaneously.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Target Audience</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: "All Students" },
                { id: "active_7d", label: "Active Past 7 Days" },
                { id: "JEE", label: "JEE Aspirants" },
                { id: "NEET", label: "NEET Aspirants" },
                { id: "UPSC", label: "UPSC Aspirants" },
                { id: "Boards", label: "Boards Students" },
              ].map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAudience(a.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition-all ${
                    audience === a.id
                      ? "bg-brand text-primary-foreground border-brand"
                      : "bg-background border-border text-foreground hover:bg-cream"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1">Broadcast Notification Message</label>
            <textarea
              className={`${field} w-full resize-none`}
              rows={3}
              placeholder="e.g. Good luck with your mock exam today! Remember to review weak formulas before starting."
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
            />
          </div>

          <Button
            onClick={() => broadcastMutation.mutate()}
            disabled={!broadcastText.trim() || broadcastMutation.isPending}
            className="w-full sm:w-auto gap-2"
          >
            <Bell className="size-4" />
            {broadcastMutation.isPending ? "Broadcasting…" : "Send Broadcast to Inboxes"}
          </Button>
        </div>
      </section>
    </div>
  );
}
