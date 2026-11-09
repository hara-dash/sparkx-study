import type { Json } from "@/integrations/supabase/types";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  DEFAULT_COMMERCIAL_CONFIG,
  type CommercialPricingConfig,
  type CommercialPlanConfig,
} from "@/lib/razorpay";
import {
  Crown,
  Zap,
  TrendingUp,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Tag,
  Flame,
  Copy,
  Check,
  RotateCcw,
  ExternalLink,
  Users,
} from "lucide-react";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";

const card = "rounded-3xl bg-card p-5 sm:p-6 shadow-sm ring-1 ring-border/60";

export function CommercialPricingStudio() {
  const qc = useQueryClient();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 1. Fetch Commercial Pricing Config
  const pricingQuery = useQuery({
    queryKey: ["app-config-commercial-pricing"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key,value")
        .eq("key", "commercial_pricing_config")
        .maybeSingle();

      if (error) throw error;
      if (data?.value && typeof data.value === "object") {
        return data.value as unknown as CommercialPricingConfig;
      }
      return DEFAULT_COMMERCIAL_CONFIG;
    },
  });

  // 2. Fetch Keys to calculate Commercial Sales & Revenue
  const keysQuery = useQuery({
    queryKey: ["app-config-activation-keys"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_config")
        .select("key,value")
        .eq("key", "system_activation_keys")
        .maybeSingle();

      if (error) throw error;
      const list = (Array.isArray(data?.value) ? data.value : []) as any[];
      return list;
    },
  });

  const [formConfig, setFormConfig] = useState<CommercialPricingConfig>(DEFAULT_COMMERCIAL_CONFIG);

  useEffect(() => {
    if (pricingQuery.data) {
      setFormConfig(pricingQuery.data);
    }
  }, [pricingQuery.data]);

  // Compute live analytics from sold keys
  const allKeys = keysQuery.data ?? [];
  const commercialKeys = allKeys.filter(
    (k) => k.commercial || (k.note && k.note.toLowerCase().includes("razorpay")),
  );

  const totalCommercialRevenue = commercialKeys.reduce((acc, k) => {
    const amt = k.commercial?.amount_rupees;
    if (typeof amt === "number") return acc + amt;
    // Estimate from note or plan
    if (k.note?.includes("49")) return acc + 49;
    if (k.note?.includes("149")) return acc + 149;
    if (k.note?.includes("349")) return acc + 349;
    return acc + 49;
  }, 0);

  // Mutation to save settings
  const saveMutation = useMutation({
    mutationFn: async (updated: CommercialPricingConfig) => {
      const payload: CommercialPricingConfig = {
        ...updated,
        updatedAt: new Date().toISOString(),
      };

      const { error } = await supabase.from("app_config").upsert({
        key: "commercial_pricing_config",
        value: payload as unknown as Json,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      return payload;
    },
    onSuccess: () => {
      toast.success("🎉 Commercial Pricing & Offers saved successfully! Live on /premium.");
      void qc.invalidateQueries({ queryKey: ["app-config-commercial-pricing"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to save pricing config.");
    },
  });

  const updatePlan = (
    index: number,
    field: keyof CommercialPlanConfig,
    value: string | number | boolean,
  ) => {
    const newPlans = [...formConfig.plans];
    const target = { ...newPlans[index]! };

    if (field === "salePrice" || field === "anchorPrice" || field === "days") {
      const num = Number(value);
      (target as any)[field] = isNaN(num) ? 0 : num;
      if (field === "salePrice") {
        target.amountPaise = (isNaN(num) ? 0 : num) * 100;
      }
    } else {
      (target as any)[field] = value;
    }

    newPlans[index] = target;
    setFormConfig({ ...formConfig, plans: newPlans });
  };

  const handleCopyKey = (keyString: string) => {
    navigator.clipboard.writeText(keyString);
    setCopiedKey(keyString);
    toast.success("Activation Key copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* ── TOP STATS HEADER ── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={card}>
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-brand/10 text-brand grid place-items-center font-bold">
              <CreditCard className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Razorpay Sales
              </p>
              <h3 className="font-display text-2xl font-black text-ink mt-0.5">
                {commercialKeys.length} <span className="text-sm font-normal text-muted-foreground">Keys Sold</span>
              </h3>
            </div>
          </div>
        </div>

        <div className={card}>
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-mint/15 text-mint grid place-items-center font-bold">
              <TrendingUp className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Revenue Generated
              </p>
              <h3 className="font-display text-2xl font-black text-mint mt-0.5">
                ₹{totalCommercialRevenue.toLocaleString("en-IN")}
              </h3>
            </div>
          </div>
        </div>

        <div className={card}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-2xl bg-accent/20 text-ink grid place-items-center font-bold">
                <Zap className="size-5 text-brand" />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Commercial Gateway
                </p>
                <p className="font-bold text-xs text-ink mt-0.5">
                  {formConfig.enabled ? "Active & Accepting" : "Paused"}
                </p>
              </div>
            </div>
            <Switch
              checked={formConfig.enabled}
              onCheckedChange={(val) => setFormConfig({ ...formConfig, enabled: val })}
            />
          </div>
        </div>
      </div>

      {/* ── PSYCHOLOGICAL SCARCITY & PROMO BANNER CONTROLS ── */}
      <div className={card}>
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div>
            <h3 className="font-display text-lg font-black text-ink flex items-center gap-2">
              <Flame className="size-5 text-brand fill-brand" /> Early Bird Scarcity & Psychology Banner
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Psychological pricing anchoring drives 4x-8x higher conversions for early stage products.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-bold text-ink">Urgent Offer Headline Banner</label>
            <input
              type="text"
              value={formConfig.earlyBirdPromoBanner}
              onChange={(e) =>
                setFormConfig({ ...formConfig, earlyBirdPromoBanner: e.target.value })
              }
              placeholder="e.g. 🔥 EARLY BIRD LAUNCH: ₹49 Special Offer Valid for First 49 Students Only!"
              className="mt-1 w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-xs font-semibold outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-ink">Total Launch Offer Slots (Scarcity Cap)</label>
            <input
              type="number"
              value={formConfig.earlyBirdSpotsTotal}
              onChange={(e) =>
                setFormConfig({
                  ...formConfig,
                  earlyBirdSpotsTotal: Number(e.target.value) || 49,
                })
              }
              className="mt-1 w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-xs font-semibold outline-none focus:border-brand font-mono"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              e.g. 49 creates authentic limited-edition exclusivity.
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-ink">Slots Claimed (Display Counter)</label>
            <input
              type="number"
              value={formConfig.earlyBirdSpotsClaimed}
              onChange={(e) =>
                setFormConfig({
                  ...formConfig,
                  earlyBirdSpotsClaimed: Number(e.target.value) || 0,
                })
              }
              className="mt-1 w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-xs font-semibold outline-none focus:border-brand font-mono"
            />
            <p className="text-[10px] text-brand font-bold mt-1">
              Shows: Only {Math.max(0, formConfig.earlyBirdSpotsTotal - formConfig.earlyBirdSpotsClaimed)} spots left at ₹49!
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-bold text-ink">
              SparkX PRO Future Features Promise (Early Access Guarantee)
            </label>
            <textarea
              rows={2}
              value={formConfig.earlyAccessPromise}
              onChange={(e) =>
                setFormConfig({ ...formConfig, earlyAccessPromise: e.target.value })
              }
              placeholder="Promise early access to upcoming advanced features for free..."
              className="mt-1 w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-xs font-semibold outline-none focus:border-brand resize-none"
            />
          </div>
        </div>
      </div>

      {/* ── EDITABLE PLAN PRICING TIERS ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-black text-ink flex items-center gap-2">
              <Tag className="size-5 text-brand" /> Edit Pricing Tiers & Anchor Psychology
            </h3>
            <p className="text-xs text-muted-foreground">
              Anchor prices are crossed out with high values, demonstrating immense discount value.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFormConfig(DEFAULT_COMMERCIAL_CONFIG)}
            className="rounded-xl text-xs font-bold"
          >
            <RotateCcw className="size-3.5 mr-1" /> Reset Defaults
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {formConfig.plans.map((plan, idx) => {
            const discountPct = Math.round(
              ((plan.anchorPrice - plan.salePrice) / plan.anchorPrice) * 100,
            );

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-5 border-2 relative flex flex-col justify-between ${
                  plan.popular
                    ? "border-brand bg-brand/5 shadow-md"
                    : "border-border bg-card"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-4 rounded-full bg-brand px-3 py-0.5 text-[9px] font-black uppercase text-white shadow-sm">
                    MOST POPULAR
                  </span>
                )}

                <div className="space-y-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">
                      Plan Name
                    </label>
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) => updatePlan(idx, "name", e.target.value)}
                      className="w-full font-display font-black text-sm rounded-xl border border-border bg-card px-3 py-2 outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={plan.tagline}
                      onChange={(e) => updatePlan(idx, "tagline", e.target.value)}
                      className="w-full text-xs font-semibold rounded-xl border border-border bg-card px-3 py-1.5 outline-none focus:border-brand"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50">
                    <div>
                      <label className="text-[10px] font-bold text-brand uppercase">
                        Sale Price (₹)
                      </label>
                      <input
                        type="number"
                        value={plan.salePrice}
                        onChange={(e) => updatePlan(idx, "salePrice", e.target.value)}
                        className="w-full font-display font-black text-lg text-ink rounded-xl border-2 border-brand bg-card px-3 py-1.5 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">
                        Anchor Price (₹)
                      </label>
                      <input
                        type="number"
                        value={plan.anchorPrice}
                        onChange={(e) => updatePlan(idx, "anchorPrice", e.target.value)}
                        className="w-full font-display font-bold text-lg text-muted-foreground rounded-xl border border-border bg-card px-3 py-1.5 outline-none line-through"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold pt-1">
                    <span className="text-mint bg-mint/15 px-2 py-0.5 rounded-lg text-[11px]">
                      🔥 {discountPct}% OFF
                    </span>
                    <span className="text-muted-foreground font-mono text-[11px]">
                      {plan.days >= 9999 ? "Lifetime" : `${plan.days} Days`}
                    </span>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground uppercase">
                      Badge Text
                    </label>
                    <input
                      type="text"
                      value={plan.badge || ""}
                      onChange={(e) => updatePlan(idx, "badge", e.target.value)}
                      placeholder="e.g. ⚡ 95% OFF • FIRST 49"
                      className="w-full text-xs font-bold rounded-xl border border-border bg-card px-3 py-1.5 outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/50">
                  <p className="text-[11px] text-muted-foreground font-medium mb-2">
                    Features: {plan.features.length} items configured
                  </p>
                  <RazorpayCheckoutButton
                    plan={plan}
                    size="sm"
                    className="w-full rounded-xl text-xs font-extrabold"
                  >
                    <Zap className="size-3.5 mr-1" /> Test Pay ₹{plan.salePrice}
                  </RazorpayCheckoutButton>
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Bar */}
        <div className="flex justify-end pt-2">
          <Button
            type="button"
            onClick={() => saveMutation.mutate(formConfig)}
            disabled={saveMutation.isPending}
            className="rounded-2xl px-8 py-6 font-display font-black text-sm bg-brand hover:bg-brand/90 text-white shadow-lg shadow-brand/25"
          >
            {saveMutation.isPending ? "Saving..." : "Save Pricing & Offers to Live App →"}
          </Button>
        </div>
      </div>

      {/* ── COMMERCIAL SALES & DELIVERED KEYS TABLE ── */}
      <div className={card}>
        <div className="flex items-center justify-between pb-4 border-b border-border/60">
          <div>
            <h3 className="font-display text-lg font-black text-ink flex items-center gap-2">
              <ShieldCheck className="size-5 text-mint" /> Auto-Generated Razorpay Keys ({commercialKeys.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              Every successful Razorpay checkout automatically registers a cryptographic activation key here.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void qc.invalidateQueries({ queryKey: ["app-config-activation-keys"] })}
            className="rounded-xl text-xs font-bold"
          >
            Refresh List
          </Button>
        </div>

        {commercialKeys.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-xs font-semibold">
            <p>No commercial keys purchased yet.</p>
            <p className="mt-1 text-[11px]">
              Use the "Test Pay ₹49" button above or test on `/premium` to simulate an authentic student purchase!
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground font-bold uppercase text-[10px]">
                  <th className="pb-2.5">Key Prefix</th>
                  <th className="pb-2.5">Payment ID</th>
                  <th className="pb-2.5">Plan</th>
                  <th className="pb-2.5">Status</th>
                  <th className="pb-2.5">Date</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {commercialKeys.slice(0, 15).map((k, i) => (
                  <tr key={i} className="hover:bg-muted/30">
                    <td className="py-3 font-mono font-bold text-ink">
                      {k.display_prefix || "SPKX-…"}
                    </td>
                    <td className="py-3 font-mono text-muted-foreground text-[11px]">
                      {k.commercial?.payment_id || k.id}
                    </td>
                    <td className="py-3 font-semibold text-brand">
                      {k.commercial?.plan_name || k.note || "SparkX VIP"}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-mint/15 text-mint px-2 py-0.5 text-[10px] font-bold">
                        ✓ Activated
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground text-[11px]">
                      {k.created_at ? new Date(k.created_at).toLocaleDateString() : "Recent"}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopyKey(k.display_prefix)}
                        className="rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground hover:bg-secondary/80 inline-flex items-center gap-1"
                      >
                        {copiedKey === k.display_prefix ? (
                          <>
                            <Check className="size-3 text-mint" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" /> Copy
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
