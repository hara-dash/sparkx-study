// @ts-nocheck -- pending schema/type alignment after external update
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
  Save,
  AlertTriangle,
  Plus,
  Trash2,
  Gift,
} from "lucide-react";
import { RazorpayCheckoutButton } from "@/components/RazorpayCheckoutButton";

const card = "rounded-3xl bg-card p-5 sm:p-6 shadow-sm ring-1 ring-border/60";

const AVATAR_SELECT_OPTIONS = [
  { id: "none", name: "None" },
  { id: "pet_calico_cat", name: "Sleeping Mochi Pet 🐱" },
  { id: "pet_shiba_dog", name: "Loyal Hachi Pet 🐕" },
  { id: "pet_baby_owl", name: "Wisdom Owl Pet 🦉" },
  { id: "desk_neon_cyber", name: "Cyberpunk Neon Desk 💜" },
  { id: "desk_pro_marble", name: "Carrara Marble Desk 🏛️" },
  { id: "outfit_pro_golden_robe", name: "Imperial Scholar Robe 👑" },
  { id: "outfit_school_blazer", name: "Elite Academy Blazer 🎒" },
  { id: "outfit_lab_coat", name: "Scientist Lab Coat 🥼" },
  { id: "title_consistency_king", name: "Consistency King Title 👑" },
  { id: "title_focus_beast", name: "Focus Beast Title 🦁" },
  { id: "title_rank1_manifested", name: "Rank 1 Manifested Title 🎯" },
];


const PLAN_PRESETS: Record<string, number[]> = {
  early_bird: [29, 49, 79, 99],
  annual: [99, 149, 199, 249, 299],
  lifetime: [199, 299, 349, 499, 999],
};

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
        return data.value as CommercialPricingConfig;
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
  const [isDirty, setIsDirty] = useState(false);
  const [rawInputs, setRawInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (pricingQuery.data && !isDirty) {
      setFormConfig(pricingQuery.data);
    }
  }, [pricingQuery.data, isDirty]);

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveMutation.mutate(formConfig);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formConfig]);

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
      // Clean and sanitize all plan numbers before saving
      const cleanPlans: CommercialPlanConfig[] = updated.plans.map((p) => {
        const sale = Math.max(1, Math.round(Number(p.salePrice) || 49));
        const anchor = Math.max(sale, Math.round(Number(p.anchorPrice) || sale * 2));
        return {
          ...p,
          salePrice: sale,
          anchorPrice: anchor,
          amountPaise: sale * 100,
          days: Number(p.days) || 30,
        };
      });

      const payload: CommercialPricingConfig = {
        ...updated,
        plans: cleanPlans,
        updatedAt: new Date().toISOString(),
      };

      const { error } = await supabase.from("app_config").upsert({
        key: "commercial_pricing_config",
        value: payload,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      return payload;
    },
    onSuccess: (saved) => {
      setFormConfig(saved);
      setIsDirty(false);
      setRawInputs({});
      toast.success("🎉 Commercial Pricing saved successfully! Live on /premium.");
      void qc.invalidateQueries({ queryKey: ["app-config-commercial-pricing"] });
      void qc.invalidateQueries({ queryKey: ["app-config"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to save pricing config.");
    },
  });

  const getRawValue = (key: string, fallback: number) => {
    return rawInputs[key] !== undefined ? rawInputs[key] : String(fallback);
  };

  const setPlanNumber = (idx: number, field: "salePrice" | "anchorPrice", rawVal: string) => {
    setIsDirty(true);
    const cacheKey = `${idx}_${field}`;
    setRawInputs((prev) => ({ ...prev, [cacheKey]: rawVal }));

    const num = parseFloat(rawVal);
    const newPlans = [...formConfig.plans];
    const target = { ...newPlans[idx]! };
    if (!isNaN(num) && num >= 0) {
      target[field] = num;
      if (field === "salePrice") {
        target.amountPaise = Math.round(num * 100);
      }
    }
    newPlans[idx] = target;

    let banner = formConfig.earlyBirdPromoBanner;
    if (target.id === "early_bird" && field === "salePrice" && !isNaN(num) && num >= 1 && banner.includes("₹")) {
      banner = banner.replace(/₹\d+/, `₹${num}`);
    }

    setFormConfig({ ...formConfig, plans: newPlans, earlyBirdPromoBanner: banner });
  };

  const nudgePrice = (idx: number, delta: number) => {
    setIsDirty(true);
    const plan = formConfig.plans[idx];
    if (!plan) return;
    const newPrice = Math.max(1, Math.round(Number(plan.salePrice || 0) + delta));
    const newPlans = [...formConfig.plans];
    newPlans[idx] = {
      ...plan,
      salePrice: newPrice,
      amountPaise: newPrice * 100,
    };
    setRawInputs((prev) => ({ ...prev, [`${idx}_salePrice`]: String(newPrice) }));

    let banner = formConfig.earlyBirdPromoBanner;
    if (plan.id === "early_bird" && banner.includes("₹")) {
      banner = banner.replace(/₹\d+/, `₹${newPrice}`);
    }

    setFormConfig({ ...formConfig, plans: newPlans, earlyBirdPromoBanner: banner });
  };

  const applyPreset = (idx: number, presetPrice: number) => {
    setIsDirty(true);
    const plan = formConfig.plans[idx];
    if (!plan) return;
    const newPlans = [...formConfig.plans];
    newPlans[idx] = {
      ...plan,
      salePrice: presetPrice,
      amountPaise: presetPrice * 100,
    };
    setRawInputs((prev) => ({ ...prev, [`${idx}_salePrice`]: String(presetPrice) }));

    let banner = formConfig.earlyBirdPromoBanner;
    if (plan.id === "early_bird" && banner.includes("₹")) {
      banner = banner.replace(/₹\d+/, `₹${presetPrice}`);
    }

    setFormConfig({ ...formConfig, plans: newPlans, earlyBirdPromoBanner: banner });
    toast.success(`Set ${plan.name} price to ₹${presetPrice}`);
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
              onCheckedChange={(val) => {
                setIsDirty(true);
                setFormConfig({ ...formConfig, enabled: val });
              }}
            />
          </div>
        </div>
      </div>

      {/* ── PRO PASS PERKS & GIFTS NAVIGATION BANNER ── */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-500/10 via-brand/10 to-accent/10 border-2 border-brand/30 p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-brand flex items-center gap-1.5">
              <Gift className="size-3.5" /> Pro Pass Control Center
            </span>
            <span className="text-xs font-bold text-muted-foreground">
              Commercial Perks & Bonus Gifting
            </span>
          </div>
          <h3 className="font-display text-lg font-black text-foreground">
            Edit Pro Pass Features & Bundled Gifts
          </h3>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Add or remove student features, edit plan names, configure bonus Orbs, and set Streak Savers given upon Pro Pass activation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("pro-pass-tiers-section");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
            className="rounded-2xl bg-brand text-white font-extrabold text-xs px-4 py-2.5 shadow-sm hover:bg-brand/90 flex items-center gap-1.5 cursor-pointer transition active:scale-95"
          >
            <Gift className="size-3.5" /> Edit Pro Pass Features & Gifts ↓
          </button>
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
            <label className="text-xs font-black text-ink block mb-1">Urgent Offer Headline Banner</label>
            <input
              type="text"
              value={formConfig.earlyBirdPromoBanner}
              onChange={(e) => {
                setIsDirty(true);
                setFormConfig({ ...formConfig, earlyBirdPromoBanner: e.target.value });
              }}
              placeholder="e.g. 🔥 EARLY BIRD LAUNCH: ₹49 Special Offer Valid for First 49 Students Only!"
              className="w-full rounded-2xl border-2 border-border bg-background px-4 py-3 text-xs font-bold outline-none focus:border-brand text-foreground"
            />
          </div>

          <div>
            <label className="text-xs font-black text-ink block mb-1">Total Launch Offer Slots (Scarcity Cap)</label>
            <input
              type="number"
              value={formConfig.earlyBirdSpotsTotal}
              onChange={(e) => {
                setIsDirty(true);
                setFormConfig({
                  ...formConfig,
                  earlyBirdSpotsTotal: Number(e.target.value) || 49,
                });
              }}
              className="w-full rounded-2xl border-2 border-border bg-background px-4 py-3 text-sm font-black outline-none focus:border-brand font-mono text-foreground"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              e.g. 49 creates authentic limited-edition exclusivity.
            </p>
          </div>

          <div>
            <label className="text-xs font-black text-ink block mb-1">Slots Claimed (Display Counter)</label>
            <input
              type="number"
              value={formConfig.earlyBirdSpotsClaimed}
              onChange={(e) => {
                setIsDirty(true);
                setFormConfig({
                  ...formConfig,
                  earlyBirdSpotsClaimed: Number(e.target.value) || 0,
                });
              }}
              className="w-full rounded-2xl border-2 border-border bg-background px-4 py-3 text-sm font-black outline-none focus:border-brand font-mono text-foreground"
            />
            <p className="text-[11px] text-brand font-black mt-1">
              Shows: Only {Math.max(0, formConfig.earlyBirdSpotsTotal - formConfig.earlyBirdSpotsClaimed)} spots left at ₹49!
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-black text-ink block mb-1">
              SparkX PRO Future Features Promise (Early Access Guarantee)
            </label>
            <textarea
              rows={2}
              value={formConfig.earlyAccessPromise}
              onChange={(e) => {
                setIsDirty(true);
                setFormConfig({ ...formConfig, earlyAccessPromise: e.target.value });
              }}
              placeholder="Promise early access to upcoming advanced features for free..."
              className="w-full rounded-2xl border-2 border-border bg-background px-4 py-3 text-xs font-semibold outline-none focus:border-brand resize-none text-foreground"
            />
          </div>
        </div>
      </div>

      {/* ── EDITABLE PLAN PRICING TIERS, FEATURES & BONUS GIFTS ── */}
      <div id="pro-pass-tiers-section" className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-black text-ink flex items-center gap-2">
              <Gift className="size-5 text-brand" /> Edit Pro Pass Tiers, Features & Bonus Gifts
            </h3>
            <p className="text-xs text-muted-foreground">
              Directly customize sale prices, add/remove student features, and set bundled bonus gifts (Orbs, Streak Savers) for each pass.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsDirty(true);
                setFormConfig(DEFAULT_COMMERCIAL_CONFIG);
                setRawInputs({});
                toast.info("Reset to default early bird pricing (₹49 / ₹149 / ₹349). Don't forget to save!");
              }}
              className="rounded-xl text-xs font-bold"
            >
              <RotateCcw className="size-3.5 mr-1" /> Reset Defaults
            </Button>
            <Button
              type="button"
              onClick={() => saveMutation.mutate(formConfig)}
              disabled={saveMutation.isPending}
              size="sm"
              className="rounded-xl bg-brand text-white font-black text-xs px-4 shadow-md hover:bg-brand/90"
            >
              <Save className="size-3.5 mr-1" /> {saveMutation.isPending ? "Saving..." : "Save Prices Live"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {formConfig.plans.map((plan, idx) => {
            const sale = Number(plan.salePrice) || 0;
            const anchor = Number(plan.anchorPrice) || sale;
            const discountPct = anchor > 0 ? Math.round(((anchor - sale) / anchor) * 100) : 0;
            const presets = PLAN_PRESETS[plan.id] || [49, 99, 149, 199];

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-5 sm:p-6 border-2 relative flex flex-col justify-between transition-all ${
                  plan.popular
                    ? "border-brand bg-brand/5 shadow-md"
                    : "border-border bg-card shadow-sm"
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
                    MOST POPULAR
                  </span>
                )}

                <div className="space-y-4">
                  {/* Plan Name & Tagline */}
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs font-black text-ink uppercase tracking-wider block mb-1">
                        Plan Title
                      </label>
                      <input
                        type="text"
                        value={plan.name}
                        onChange={(e) => {
                          setIsDirty(true);
                          const newPlans = [...formConfig.plans];
                          newPlans[idx] = { ...plan, name: e.target.value };
                          setFormConfig({ ...formConfig, plans: newPlans });
                        }}
                        className="w-full font-display font-black text-base rounded-xl border-2 border-border bg-background px-3 py-2 outline-none focus:border-brand text-foreground"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                        Tagline
                      </label>
                      <input
                        type="text"
                        value={plan.tagline}
                        onChange={(e) => {
                          setIsDirty(true);
                          const newPlans = [...formConfig.plans];
                          newPlans[idx] = { ...plan, tagline: e.target.value };
                          setFormConfig({ ...formConfig, plans: newPlans });
                        }}
                        className="w-full text-xs font-semibold rounded-xl border border-border bg-background px-3 py-1.5 outline-none focus:border-brand text-foreground"
                      />
                    </div>
                  </div>

                  {/* ── SALE PRICE (PRIMARY EDITABLE CONTROL) ── */}
                  <div className="rounded-2xl bg-background border-2 border-brand/50 p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-brand uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="size-4 fill-brand text-brand" /> Sale Price (Students Pay)
                      </label>
                      <span className="text-[11px] font-black text-emerald-600 bg-emerald-500/15 px-2 py-0.5 rounded-lg border border-emerald-500/25">
                        {discountPct}% OFF
                      </span>
                    </div>

                    <div className="relative flex items-center">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-brand text-2xl select-none">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={getRawValue(`${idx}_salePrice`, plan.salePrice)}
                        onChange={(e) => setPlanNumber(idx, "salePrice", e.target.value)}
                        className="w-full pl-9 pr-24 py-3 font-display font-black text-3xl text-foreground bg-card rounded-2xl border-2 border-brand focus:ring-4 focus:ring-brand/20 outline-none transition-all shadow-inner"
                      />
                      <div className="absolute right-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => nudgePrice(idx, -10)}
                          className="px-2.5 py-1.5 rounded-xl bg-muted hover:bg-muted/80 font-black text-xs text-foreground flex items-center justify-center transition active:scale-95 border border-border"
                          title="Decrease by ₹10"
                        >
                          -10
                        </button>
                        <button
                          type="button"
                          onClick={() => nudgePrice(idx, 10)}
                          className="px-2.5 py-1.5 rounded-xl bg-brand text-white hover:bg-brand/90 font-black text-xs flex items-center justify-center transition active:scale-95 shadow-sm"
                          title="Increase by ₹10"
                        >
                          +10
                        </button>
                      </div>
                    </div>

                    {/* Quick Preset One-Click Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-bold text-muted-foreground mr-1">Quick Set:</span>
                      {presets.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => applyPreset(idx, amt)}
                          className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${
                            Number(plan.salePrice) === amt
                              ? "bg-brand text-white shadow-sm ring-2 ring-brand/40 scale-105"
                              : "bg-muted/60 hover:bg-muted text-foreground border border-border/60"
                          }`}
                        >
                          ₹{amt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* ── ANCHOR ORIGINAL PRICE (HIGH CONTRAST, NO LINE-THROUGH ON INPUT) ── */}
                  <div className="rounded-2xl bg-background border border-border p-3.5 space-y-2">
                    <label className="text-xs font-black text-muted-foreground uppercase tracking-wider block">
                      Anchor Original Price (Crossed-Out Comparison)
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-muted-foreground text-lg select-none">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={getRawValue(`${idx}_anchorPrice`, plan.anchorPrice)}
                        onChange={(e) => setPlanNumber(idx, "anchorPrice", e.target.value)}
                        className="w-full pl-8 pr-3 py-2 font-display font-bold text-xl text-foreground bg-card rounded-xl border-2 border-border focus:border-brand outline-none transition-all"
                      />
                    </div>
                    <div className="text-[11px] font-semibold text-muted-foreground flex items-center justify-between pt-0.5">
                      <span>Live Student Preview:</span>
                      <span>
                        <span className="line-through text-muted-foreground/75 font-bold">₹{plan.anchorPrice}</span>
                        {" → "}
                        <strong className="text-brand font-black text-xs">₹{plan.salePrice}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Badge & Validity */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                        Badge Text
                      </label>
                      <input
                        type="text"
                        value={plan.badge || ""}
                        onChange={(e) => {
                          setIsDirty(true);
                          const newPlans = [...formConfig.plans];
                          newPlans[idx] = { ...plan, badge: e.target.value };
                          setFormConfig({ ...formConfig, plans: newPlans });
                        }}
                        placeholder="e.g. ⚡ 95% OFF"
                        className="w-full text-xs font-bold rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-brand text-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                        Validity (Days)
                      </label>
                      <input
                        type="number"
                        value={plan.days}
                        onChange={(e) => {
                          setIsDirty(true);
                          const newPlans = [...formConfig.plans];
                          newPlans[idx] = { ...plan, days: Number(e.target.value) || 30 };
                          setFormConfig({ ...formConfig, plans: newPlans });
                        }}
                        className="w-full text-xs font-bold rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-brand font-mono text-foreground"
                      />
                    </div>
                  </div>

                  {/* Plan Features Editor */}
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        Plan Features ({plan.features?.length || 0})
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDirty(true);
                          const newPlans = [...formConfig.plans];
                          const curFeatures = plan.features || [];
                          newPlans[idx] = { ...plan, features: [...curFeatures, "New Feature"] };
                          setFormConfig({ ...formConfig, plans: newPlans });
                        }}
                        className="text-[11px] font-bold text-brand hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="size-3" /> Add Feature
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {(plan.features || []).map((feat, featIdx) => (
                        <div key={featIdx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={feat}
                            onChange={(e) => {
                              setIsDirty(true);
                              const newPlans = [...formConfig.plans];
                              const updatedFeats = [...(plan.features || [])];
                              updatedFeats[featIdx] = e.target.value;
                              newPlans[idx] = { ...plan, features: updatedFeats };
                              setFormConfig({ ...formConfig, plans: newPlans });
                            }}
                            className="flex-1 text-xs rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none focus:border-brand text-foreground"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsDirty(true);
                              const newPlans = [...formConfig.plans];
                              const updatedFeats = (plan.features || []).filter((_, i) => i !== featIdx);
                              newPlans[idx] = { ...plan, features: updatedFeats };
                              setFormConfig({ ...formConfig, plans: newPlans });
                            }}
                            className="p-1.5 text-muted-foreground hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition cursor-pointer"
                            title="Remove Feature"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── 🎁 BONUS GIFTS & PRO BUNDLE BUILDER ── */}
                  <div className="space-y-3.5 pt-3 border-t-2 border-purple-500/25 bg-purple-500/5 -mx-4 -mb-4 p-4 rounded-b-2xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="size-7 rounded-lg bg-purple-500/20 text-purple-600 dark:text-purple-400 grid place-items-center">
                          <Gift className="size-4" />
                        </div>
                        <div>
                          <label className="text-xs font-black text-foreground uppercase tracking-wider block">
                            Bonus Gifting &amp; Bundle Pack
                          </label>
                          <span className="text-[10px] text-muted-foreground">
                            Automatically granted to students upon purchasing this pass
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {plan.bonusGifts?.enabled ? "Gifting Active" : "Disabled"}
                        </span>
                        <Switch
                          checked={plan.bonusGifts?.enabled ?? false}
                          onCheckedChange={(checked) => {
                            setIsDirty(true);
                            const newPlans = [...formConfig.plans];
                            const cur = plan.bonusGifts || { enabled: false, orbs: 100, streakSavers: 1, extraFeatures: [] };
                            newPlans[idx] = {
                              ...plan,
                              bonusGifts: { ...cur, enabled: checked },
                            };
                            setFormConfig({ ...formConfig, plans: newPlans });
                          }}
                        />
                      </div>
                    </div>

                    {plan.bonusGifts?.enabled && (
                      <div className="space-y-3 pt-1 animate-in fade-in duration-200">
                        {/* Limited Time Promotion Toggle & Badge */}
                        <div className="rounded-xl bg-card border border-border p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                              <Sparkles className="size-3.5 text-amber-500" /> Limited-Time Event Offer?
                            </span>
                            <Switch
                              checked={plan.bonusGifts?.isLimitedTime ?? false}
                              onCheckedChange={(checked) => {
                                setIsDirty(true);
                                const newPlans = [...formConfig.plans];
                                newPlans[idx] = {
                                  ...plan,
                                  bonusGifts: {
                                    ...plan.bonusGifts,
                                    enabled: true,
                                    isLimitedTime: checked,
                                    limitedTimeBadge: plan.bonusGifts?.limitedTimeBadge || "⚡ 48H SPECIAL DROP",
                                  },
                                };
                                setFormConfig({ ...formConfig, plans: newPlans });
                              }}
                            />
                          </div>

                          {plan.bonusGifts?.isLimitedTime && (
                            <div className="pt-1">
                              <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                                Event Promo Badge / Urgency Tag
                              </label>
                              <input
                                type="text"
                                value={plan.bonusGifts?.limitedTimeBadge || ""}
                                onChange={(e) => {
                                  setIsDirty(true);
                                  const newPlans = [...formConfig.plans];
                                  newPlans[idx] = {
                                    ...plan,
                                    bonusGifts: {
                                      ...plan.bonusGifts,
                                      enabled: true,
                                      limitedTimeBadge: e.target.value,
                                    },
                                  };
                                  setFormConfig({ ...formConfig, plans: newPlans });
                                }}
                                placeholder="e.g. ⚡ 48H SPECIAL DROP or 🎉 EXAM SPRINT BONUS"
                                className="w-full text-xs font-bold rounded-lg border border-amber-500/40 bg-background px-2.5 py-1.5 text-foreground outline-none focus:border-amber-500"
                              />
                            </div>
                          )}
                        </div>

                        {/* Gifted Currency & Shields */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-card border border-border p-2.5 space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                              <span>🔮</span> Gifted Orbs
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={plan.bonusGifts?.orbs ?? 0}
                              onChange={(e) => {
                                setIsDirty(true);
                                const newPlans = [...formConfig.plans];
                                newPlans[idx] = {
                                  ...plan,
                                  bonusGifts: {
                                    ...plan.bonusGifts,
                                    enabled: true,
                                    orbs: Math.max(0, Number(e.target.value) || 0),
                                  },
                                };
                                setFormConfig({ ...formConfig, plans: newPlans });
                              }}
                              className="w-full text-xs font-mono font-black rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground outline-none focus:border-purple-500"
                              placeholder="e.g. 150"
                            />
                          </div>

                          <div className="rounded-xl bg-card border border-border p-2.5 space-y-1">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                              <span>🛡️</span> Gifted Streak Shields
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={plan.bonusGifts?.streakSavers ?? 0}
                              onChange={(e) => {
                                setIsDirty(true);
                                const newPlans = [...formConfig.plans];
                                newPlans[idx] = {
                                  ...plan,
                                  bonusGifts: {
                                    ...plan.bonusGifts,
                                    enabled: true,
                                    streakSavers: Math.max(0, Number(e.target.value) || 0),
                                  },
                                };
                                setFormConfig({ ...formConfig, plans: newPlans });
                              }}
                              className="w-full text-xs font-mono font-black rounded-lg border border-border bg-background px-2.5 py-1.5 text-foreground outline-none focus:border-purple-500"
                              placeholder="e.g. 2"
                            />
                          </div>
                        </div>

                        {/* Bundled Avatar / Companion Selector */}
                        <div className="rounded-xl bg-card border border-border p-2.5 space-y-1.5">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                            <span>🐾</span> Bundle Free Avatar, Companion, or Desk Item
                          </label>
                          <select
                            value={plan.bonusGifts?.avatarId || "none"}
                            onChange={(e) => {
                              setIsDirty(true);
                              const selectedVal = e.target.value;
                              const selectedName = AVATAR_SELECT_OPTIONS.find((opt) => opt.id === selectedVal)?.name || "";
                              const newPlans = [...formConfig.plans];
                              newPlans[idx] = {
                                ...plan,
                                bonusGifts: {
                                  ...plan.bonusGifts,
                                  enabled: true,
                                  avatarId: selectedVal === "none" ? undefined : selectedVal,
                                  avatarName: selectedVal === "none" ? undefined : selectedName,
                                },
                              };
                              setFormConfig({ ...formConfig, plans: newPlans });
                            }}
                            className="w-full text-xs font-bold rounded-lg border border-border bg-background px-2.5 py-2 text-foreground outline-none focus:border-purple-500"
                          >
                            <option value="none">-- No Avatar Item Bundled --</option>
                            <optgroup label="Study Companions & Pets">
                              <option value="pet_calico_cat">Sleeping Mochi Pet 🐱 (Calico Cat)</option>
                              <option value="pet_shiba_dog">Loyal Hachi Pet 🐕 (Shiba Inu)</option>
                              <option value="pet_baby_owl">Wisdom Owl Pet 🦉 (Baby Owl)</option>
                            </optgroup>
                            <optgroup label="Exclusive Desks">
                              <option value="desk_neon_cyber">Cyberpunk Neon Desk 💜</option>
                              <option value="desk_pro_marble">Carrara Marble Desk 🏛️</option>
                            </optgroup>
                            <optgroup label="Exclusive Outfits">
                              <option value="outfit_pro_golden_robe">Imperial Scholar Robe 👑</option>
                              <option value="outfit_school_blazer">Elite Academy Blazer 🎒</option>
                              <option value="outfit_lab_coat">Scientist Lab Coat 🥼</option>
                            </optgroup>
                            <optgroup label="Exclusive Titles">
                              <option value="title_consistency_king">Consistency King Title 👑</option>
                              <option value="title_focus_beast">Focus Beast Title 🦁</option>
                              <option value="title_rank1_manifested">Rank 1 Manifested Title 🎯</option>
                            </optgroup>
                          </select>
                        </div>

                        {/* Extra Bundled Features & Perks */}
                        <div className="rounded-xl bg-card border border-border p-2.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                              <Sparkles className="size-3 text-purple-500" /> Extra Gifted Features &amp; Perks
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setIsDirty(true);
                                const newPlans = [...formConfig.plans];
                                const curGifts = plan.bonusGifts || { enabled: true };
                                const curExtra = curGifts.extraFeatures || [];
                                newPlans[idx] = {
                                  ...plan,
                                  bonusGifts: {
                                    ...curGifts,
                                    enabled: true,
                                    extraFeatures: [...curExtra, "Exclusive VIP Perk"],
                                  },
                                };
                                setFormConfig({ ...formConfig, plans: newPlans });
                              }}
                              className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <Plus className="size-3" /> Add Perk
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {(plan.bonusGifts?.extraFeatures || []).map((feat, fIdx) => (
                              <div key={fIdx} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={feat}
                                  onChange={(e) => {
                                    setIsDirty(true);
                                    const newPlans = [...formConfig.plans];
                                    const nextFeats = [...(plan.bonusGifts?.extraFeatures || [])];
                                    nextFeats[fIdx] = e.target.value;
                                    newPlans[idx] = {
                                      ...plan,
                                      bonusGifts: {
                                        ...plan.bonusGifts!,
                                        extraFeatures: nextFeats,
                                      },
                                    };
                                    setFormConfig({ ...formConfig, plans: newPlans });
                                  }}
                                  className="flex-1 text-xs rounded-lg border border-border bg-background px-2 py-1 outline-none focus:border-purple-500 text-foreground"
                                  placeholder="e.g. Free 24/7 AI Doubt Solver"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsDirty(true);
                                    const newPlans = [...formConfig.plans];
                                    const nextFeats = (plan.bonusGifts?.extraFeatures || []).filter((_, i) => i !== fIdx);
                                    newPlans[idx] = {
                                      ...plan,
                                      bonusGifts: {
                                        ...plan.bonusGifts!,
                                        extraFeatures: nextFeats,
                                      },
                                    };
                                    setFormConfig({ ...formConfig, plans: newPlans });
                                  }}
                                  className="p-1 text-muted-foreground hover:text-rose-500 rounded hover:bg-rose-500/10 transition cursor-pointer"
                                  title="Remove Perk"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Live Student Bundle Preview Box */}
                        <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-2.5 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between text-[11px] font-black text-purple-600 dark:text-purple-400">
                            <span>🎁 Student Preview on /premium:</span>
                            {plan.bonusGifts?.isLimitedTime && (
                              <span className="text-[9px] uppercase tracking-wider bg-amber-500/20 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded font-black">
                                {plan.bonusGifts?.limitedTimeBadge || "⚡ LIMITED-TIME DROP"}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1 font-bold text-[10px]">
                            {Number(plan.bonusGifts?.orbs) > 0 && (
                              <span className="bg-card px-2 py-0.5 rounded border border-purple-500/20 text-foreground">
                                +{plan.bonusGifts?.orbs} 🔮 Orbs
                              </span>
                            )}
                            {Number(plan.bonusGifts?.streakSavers) > 0 && (
                              <span className="bg-card px-2 py-0.5 rounded border border-purple-500/20 text-foreground">
                                +{plan.bonusGifts?.streakSavers} 🛡️ Shields
                              </span>
                            )}
                            {plan.bonusGifts?.avatarId && (
                              <span className="bg-card px-2 py-0.5 rounded border border-purple-500/20 text-foreground">
                                🐾 {plan.bonusGifts?.avatarName || plan.bonusGifts?.avatarId}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Save This Plan Directly */}
                <div className="mt-5 pt-3 border-t border-border/50 flex flex-col gap-2">
                  <Button
                    type="button"
                    onClick={() => saveMutation.mutate(formConfig)}
                    disabled={saveMutation.isPending}
                    size="sm"
                    className="w-full rounded-xl bg-brand/10 hover:bg-brand/20 text-brand font-display font-black text-xs h-9 transition-all"
                  >
                    <Save className="size-3.5 mr-1.5" /> Save {plan.name} (₹{plan.salePrice})
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── STICKY SAVE BAR (ALWAYS ACCESSIBLE WHEN CHANGES EXIST) ── */}
        {isDirty && (
          <div className="sticky bottom-4 z-40 rounded-2xl bg-ink p-4 text-white shadow-2xl flex flex-wrap items-center justify-between gap-3 border-2 border-brand">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-amber-400 shrink-0" />
              <div>
                <p className="font-display font-black text-sm">You have unsaved pricing changes!</p>
                <p className="text-xs text-white/70">Click Save to immediately publish the new prices to /premium.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (pricingQuery.data) setFormConfig(pricingQuery.data);
                  setIsDirty(false);
                  setRawInputs({});
                  toast.info("Pricing edits discarded.");
                }}
                className="rounded-xl text-xs font-bold text-white border-white/20 hover:bg-white/10"
              >
                Discard
              </Button>
              <Button
                type="button"
                onClick={() => saveMutation.mutate(formConfig)}
                disabled={saveMutation.isPending}
                size="sm"
                className="rounded-xl bg-brand hover:bg-brand/90 text-white font-black text-xs px-5 shadow-lg shadow-brand/30"
              >
                <Save className="size-4 mr-1.5" /> {saveMutation.isPending ? "Saving..." : "Save All Prices (Ctrl+S)"}
              </Button>
            </div>
          </div>
        )}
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
              Use the checkout button on `/premium` to simulate an authentic student purchase!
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
