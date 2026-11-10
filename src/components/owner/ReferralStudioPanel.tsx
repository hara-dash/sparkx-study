import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Gift, Save, RotateCcw, CheckCircle2, XCircle, RefreshCw, Users, Crown, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_REFERRAL_CONFIG,
  type ReferralConfig,
  type ReferralGift,
  mergeReferralConfig,
  writeCachedReferralConfig,
  formatReferralGift,
  getBazaarGiftCatalogOptions,
  adminFetchReferrals,
  adminUpdateReferralStatus,
} from "@/lib/referrals";

function GiftEditor({
  title,
  subtitle,
  gift,
  onChange,
}: {
  title: string;
  subtitle: string;
  gift: ReferralGift;
  onChange: (next: ReferralGift) => void;
}) {
  const catalogOptions = getBazaarGiftCatalogOptions();

  return (
    <div className="rounded-2xl bg-muted/30 border border-border/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold text-foreground">{title}</h4>
          <p className="text-[11px] text-muted-foreground">{subtitle}</p>
        </div>
        <span className="rounded-full bg-brand/15 text-brand px-2.5 py-0.5 text-[11px] font-black">
          {formatReferralGift(gift, true)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-muted-foreground">Spark Orbs (🔮)</label>
          <Input
            type="number"
            min={0}
            max={100000}
            value={gift.orbs}
            onChange={(e) => onChange({ ...gift, orbs: Math.max(0, Number(e.target.value) || 0) })}
            className="h-8 text-xs font-mono font-bold"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-muted-foreground">Bonus Pro Pass Days (👑)</label>
          <Input
            type="number"
            min={0}
            max={365}
            value={gift.pro_days}
            onChange={(e) => onChange({ ...gift, pro_days: Math.max(0, Number(e.target.value) || 0) })}
            className="h-8 text-xs font-mono font-bold"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-muted-foreground">Optional Item / Avatar Gift</label>
        <select
          value={gift.item_id}
          onChange={(e) => onChange({ ...gift, item_id: e.target.value })}
          className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground"
        >
          <option value="">None (No item gift)</option>
          {catalogOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-bold text-muted-foreground">
          Custom Reward Display Label (optional)
        </label>
        <Input
          value={gift.custom_label}
          onChange={(e) => onChange({ ...gift, custom_label: e.target.value })}
          placeholder="Leave blank to auto-format (e.g. 🔮 50 Orbs)"
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}

export function ReferralStudioPanel() {
  const qc = useQueryClient();

  const configQuery = useQuery({
    queryKey: ["app-config-referrals"],
    queryFn: async (): Promise<ReferralConfig> => {
      const [{ data: refRow }, { data: flagRow }] = await Promise.all([
        supabase.from("app_config").select("value").eq("key", "referral_config").maybeSingle(),
        supabase.from("app_config").select("value").eq("key", "flags").maybeSingle(),
      ]);
      const base = refRow?.value ? mergeReferralConfig(refRow.value) : DEFAULT_REFERRAL_CONFIG;
      const flags = (flagRow?.value && typeof flagRow.value === "object" ? flagRow.value : {}) as Record<string, unknown>;
      return {
        ...base,
        enabled: base.enabled && flags["referrals"] !== false,
      };
    },
  });

  const [form, setForm] = useState<ReferralConfig>(DEFAULT_REFERRAL_CONFIG);
  const [initialized, setInitialized] = useState(false);

  if (configQuery.data && !initialized) {
    setForm(configQuery.data);
    setInitialized(true);
  }

  const referralsListQuery = useQuery({
    queryKey: ["admin-referrals-list"],
    queryFn: () => adminFetchReferrals(),
    retry: false,
  });

  const saveReferralConfig = useMutation({
    mutationFn: async (cfg: ReferralConfig) => {
      const nowIso = new Date().toISOString();
      const { error } = await supabase.from("app_config").upsert(
        {
          key: "referral_config",
          value: cfg as any,
          updated_at: nowIso,
        },
        { onConflict: "key" }
      );
      if (error) throw error;

      const { data: flagsRow } = await supabase
        .from("app_config")
        .select("value")
        .eq("key", "flags")
        .maybeSingle();
      const existingFlags =
        flagsRow?.value && typeof flagsRow.value === "object" && !Array.isArray(flagsRow.value)
          ? (flagsRow.value as Record<string, unknown>)
          : {};
      await supabase.from("app_config").upsert(
        {
          key: "flags",
          value: { ...existingFlags, referrals: cfg.enabled },
          updated_at: nowIso,
        },
        { onConflict: "key" }
      );

      writeCachedReferralConfig(cfg);
      return cfg;
    },
    onSuccess: (saved) => {
      toast.success(
        saved.enabled
          ? "Refer & Earn (Beta) & Milestone rewards saved!"
          : "Refer & Earn paused/discontinued for all users."
      );
      qc.setQueryData(["app-config-referrals"], saved);
      void qc.invalidateQueries({ queryKey: ["app-config-referrals"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save referral configuration");
    },
  });

  const handleModerate = async (referralId: string, action: "admin_approve" | "admin_revoke") => {
    try {
      const res = await adminUpdateReferralStatus(referralId, action);
      toast.success(res.message || "Updated referral status");
      void qc.invalidateQueries({ queryKey: ["admin-referrals-list"] });
    } catch (err: any) {
      toast.error(err?.message || "Action failed");
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Configuration Card */}
      <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-brand/15 text-brand grid place-items-center">
              <Gift className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-black text-foreground">
                  Refer &amp; Earn Program (Beta)
                </h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                    form.enabled
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-rose-500/15 text-rose-500"
                  }`}
                >
                  {form.enabled ? "LIVE" : "DISCONTINUED / PAUSED"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure rewards for signup focus, 7-day retention, and SparkX Pro purchases — or discontinue anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setForm(DEFAULT_REFERRAL_CONFIG)}
              className="font-bold text-xs gap-1"
            >
              <RotateCcw className="size-3.5" />
              Defaults
            </Button>
            <Button
              type="button"
              onClick={() => saveReferralConfig.mutate(form)}
              disabled={saveReferralConfig.isPending}
              size="sm"
              className="font-bold text-xs gap-1.5"
            >
              <Save className="size-3.5" />
              {saveReferralConfig.isPending ? "Saving..." : "Save Referral Settings"}
            </Button>
          </div>
        </div>

        {/* Master Switches & Qualification */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-foreground">Enable Refer &amp; Earn App-Wide</p>
              <p className="text-[11px] text-muted-foreground">
                Turn off to completely hide and discontinue referrals for every user (including you).
              </p>
            </div>
            <Switch
              checked={form.enabled}
              onCheckedChange={(c) => setForm({ ...form, enabled: c })}
            />
          </div>

          <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-foreground">Show BETA Pill</p>
              <p className="text-[11px] text-muted-foreground">
                Displays a Beta badge next to Refer &amp; Earn on profile cards.
              </p>
            </div>
            <Switch
              checked={form.beta_badge}
              onCheckedChange={(c) => setForm({ ...form, beta_badge: c })}
            />
          </div>

          <div className="space-y-1.5 p-4 rounded-2xl border border-border/60 bg-muted/20">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Stage 1 Study Requirement</span>
              <span className="font-mono text-brand">{form.min_focus_minutes} min</span>
            </label>
            <Input
              type="number"
              min={0}
              max={180}
              value={form.min_focus_minutes}
              onChange={(e) =>
                setForm({
                  ...form,
                  min_focus_minutes: Math.max(0, Math.min(180, Number(e.target.value) || 0)),
                })
              }
              className="h-8 text-xs font-bold font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              Minutes the invited friend must focus to unlock Stage 1 gifts (0 = instant on signup).
            </p>
          </div>

          <div className="space-y-1.5 p-4 rounded-2xl border border-border/60 bg-muted/20">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Max Verified Referrals / User</span>
              <span className="font-mono text-foreground">{form.max_rewards_per_user}</span>
            </label>
            <Input
              type="number"
              min={1}
              max={1000}
              value={form.max_rewards_per_user}
              onChange={(e) =>
                setForm({
                  ...form,
                  max_rewards_per_user: Math.max(1, Math.min(1000, Number(e.target.value) || 50)),
                })
              }
              className="h-8 text-xs font-bold font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              Safety cap on rewarded referrals per student during Beta.
            </p>
          </div>
        </div>

        {/* Copy Messaging */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Card Headline</label>
            <Input
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Card Description</label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="text-xs"
            />
          </div>
        </div>

        {/* Stage 1: Signup Gifts */}
        <div className="space-y-3 pt-2 border-t border-border/50">
          <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            Milestone 1 · First Focus Session Rewards (Both Users)
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <GiftEditor
              title="Referrer Gift (Inviter)"
              subtitle="Granted when friend finishes qualifying session"
              gift={form.referrer_gift}
              onChange={(referrer_gift) => setForm({ ...form, referrer_gift })}
            />
            <GiftEditor
              title="Referee Gift (New Friend)"
              subtitle="Granted to the invited friend on first focus"
              gift={form.referee_gift}
              onChange={(referee_gift) => setForm({ ...form, referee_gift })}
            />
          </div>
        </div>

        {/* Stage 2: 7-Day Retention Bonus */}
        <div className="space-y-4 pt-3 border-t border-border/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-500 grid place-items-center">
                <Calendar className="size-4" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-foreground">
                  Milestone 2 · Multi-Day App Retention Bonus
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Rewards inviter when their referred friend actively studies across {form.active_days_target} distinct days (default +50 🔮).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-muted-foreground">Target Days:</span>
                <Input
                  type="number"
                  min={2}
                  max={90}
                  value={form.active_days_target}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      active_days_target: Math.max(2, Math.min(90, Number(e.target.value) || 7)),
                    })
                  }
                  className="w-16 h-8 text-xs font-mono font-bold text-right"
                />
              </div>
              <Switch
                checked={form.active_days_enabled}
                onCheckedChange={(c) => setForm({ ...form, active_days_enabled: c })}
              />
            </div>
          </div>

          {form.active_days_enabled && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <GiftEditor
                title={`Referrer ${form.active_days_target}-Day Bonus`}
                subtitle="Credited automatically once friend hits target days"
                gift={form.active_days_gift}
                onChange={(active_days_gift) => setForm({ ...form, active_days_gift })}
              />
              <GiftEditor
                title={`Optional Friend ${form.active_days_target}-Day Bonus`}
                subtitle="Leave 0 Orbs if only inviter receives retention bonus"
                gift={form.active_days_referee_gift}
                onChange={(active_days_referee_gift) => setForm({ ...form, active_days_referee_gift })}
              />
            </div>
          )}
        </div>

        {/* Stage 3: SparkX Pro Upgrade Bonus */}
        <div className="space-y-4 pt-3 border-t border-border/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-amber-500/15 text-amber-500 grid place-items-center">
                <Crown className="size-4" />
              </div>
              <div>
                <h4 className="font-display text-sm font-bold text-foreground">
                  Milestone 3 · SparkX Pro Purchase Bonus
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Mega bonus credited automatically if the referred user buys SparkX Pro (default +250 🔮).
                </p>
              </div>
            </div>
            <Switch
              checked={form.pro_upgrade_enabled}
              onCheckedChange={(c) => setForm({ ...form, pro_upgrade_enabled: c })}
            />
          </div>

          {form.pro_upgrade_enabled && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <GiftEditor
                title="Referrer SparkX Pro Bonus"
                subtitle="Granted instantly when referred friend buys Pro"
                gift={form.pro_upgrade_gift}
                onChange={(pro_upgrade_gift) => setForm({ ...form, pro_upgrade_gift })}
              />
              <GiftEditor
                title="Optional Friend Cashback Gift"
                subtitle="Leave 0 Orbs if only referrer gets the Pro bonus"
                gift={form.pro_upgrade_referee_gift}
                onChange={(pro_upgrade_referee_gift) => setForm({ ...form, pro_upgrade_referee_gift })}
              />
            </div>
          )}
        </div>
      </div>

      {/* Live Referral Activity & Moderation */}
      <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-brand" />
            <h3 className="font-display text-sm font-bold text-foreground">
              Recent Referrals &amp; Milestone Log
            </h3>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void qc.invalidateQueries({ queryKey: ["admin-referrals-list"] })}
            className="text-xs font-bold gap-1 h-8"
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
        </div>

        {referralsListQuery.isLoading ? (
          <p className="text-xs text-muted-foreground">Loading referral activity...</p>
        ) : referralsListQuery.isError ? (
          <p className="text-xs text-rose-500">
            Could not load referral log ({(referralsListQuery.error as Error)?.message}).
          </p>
        ) : (referralsListQuery.data ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground italic bg-muted/30 rounded-2xl p-4">
            No referral claims recorded yet. Share a test invite link (`?ref=SPK-...`) to test end-to-end!
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {(referralsListQuery.data ?? []).map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-muted/20 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-foreground truncate">
                    {row.referrer_name || row.referrer_id.slice(0, 8)} →{" "}
                    {row.referee_name || row.referee_id.slice(0, 8)}
                    <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                      ({row.code_used})
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Status:{" "}
                    <span
                      className={`font-black uppercase ${
                        row.status === "qualified"
                          ? "text-emerald-500"
                          : row.status === "pending"
                            ? "text-amber-500"
                            : "text-rose-500"
                      }`}
                    >
                      {row.status}
                    </span>{" "}
                    · Studied {Math.floor((row.referee_focus_seconds || 0) / 60)}m · Milestones:{" "}
                    {(row.milestones_claimed ?? []).length > 0
                      ? (row.milestones_claimed ?? []).join(", ")
                      : "none"}{" "}
                    · {new Date(row.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {row.status === "pending" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleModerate(row.id, "admin_approve")}
                      className="h-7 text-[11px] font-bold text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 gap-1"
                    >
                      <CheckCircle2 className="size-3" />
                      Verify &amp; Reward
                    </Button>
                  )}
                  {row.status !== "revoked" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleModerate(row.id, "admin_revoke")}
                      className="h-7 text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 gap-1"
                    >
                      <XCircle className="size-3" />
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
