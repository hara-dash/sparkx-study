import { RotateCcw, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ORB_PACKAGES,
  SURVIVAL_ITEMS,
  TITLE_ITEMS,
  getEffectiveBazaarPrice,
  getEffectiveOrbPackages,
  type SparkEconomyConfig,
  type OrbPackOverride,
} from "@/lib/spark-orbs";
import { STUDYICON_MODELS } from "@/components/studyicon/StudyiconModels";

interface BazaarPriceEditorProps {
  config: SparkEconomyConfig;
  onChange: (next: SparkEconomyConfig) => void;
}

export function BazaarPriceEditor({ config, onChange }: BazaarPriceEditorProps) {
  const effectivePacks = getEffectiveOrbPackages(config);

  const setItemPrice = (itemId: string, price: number) => {
    const clean = Math.max(0, Math.round(price));
    const nextOverrides = {
      ...(config.bazaar_price_overrides ?? {}),
      [itemId]: clean,
    };
    onChange({
      ...config,
      ...(itemId === "streak_saver_shield" ? { streak_saver_price: clean } : {}),
      bazaar_price_overrides: nextOverrides,
    });
  };

  const setPackField = (packId: string, patch: Partial<OrbPackOverride>) => {
    const prev = config.orb_pack_overrides?.[packId] ?? {};
    onChange({
      ...config,
      orb_pack_overrides: {
        ...(config.orb_pack_overrides ?? {}),
        [packId]: { ...prev, ...patch },
      },
    });
  };

  const resetAllPrices = () => {
    onChange({
      ...config,
      streak_saver_price: 100,
      bazaar_price_overrides: {},
      orb_pack_overrides: {},
    });
  };

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-6 space-y-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-purple-500/15 text-purple-500 grid place-items-center">
            <ShoppingBag className="size-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-foreground">
              Spark Bazaar Product Pricing Editor
            </h3>
            <p className="text-xs text-muted-foreground">
              Edit ₹ prices &amp; Orb amounts for top-up packs, Survival/Title items, and Spark Avatars. Click Save All Changes above to publish.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resetAllPrices}
          className="text-xs font-bold gap-1 shrink-0"
        >
          <RotateCcw className="size-3.5" />
          Reset All Prices to Default
        </Button>
      </div>

      {/* 1. Orb Packages (INR & Orbs) */}
      <div className="space-y-3">
        <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          1. Orb Top-Up Packs (₹ Price &amp; Orbs Amount)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {effectivePacks.map((pack, idx) => {
            const basePack = ORB_PACKAGES[idx]!;
            return (
              <div
                key={pack.id}
                className="rounded-2xl bg-muted/25 border border-border/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-extrabold text-foreground">
                    {basePack.name}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">{pack.id}</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground">Price (₹)</label>
                    <Input
                      type="number"
                      min={1}
                      max={50000}
                      value={pack.priceInRs}
                      onChange={(e) =>
                        setPackField(pack.id, {
                          priceInRs: Math.max(1, Number(e.target.value) || basePack.priceInRs),
                        })
                      }
                      className="h-8 text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground">Orbs (🔮)</label>
                    <Input
                      type="number"
                      min={1}
                      max={1000000}
                      value={pack.orbs}
                      onChange={(e) =>
                        setPackField(pack.id, {
                          orbs: Math.max(1, Number(e.target.value) || basePack.orbs),
                        })
                      }
                      className="h-8 text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground">Bonus Tag</label>
                    <Input
                      value={pack.badge ?? ""}
                      onChange={(e) => setPackField(pack.id, { badge: e.target.value })}
                      className="h-8 text-[11px]"
                      placeholder="Badge"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Survival & Titles */}
      <div className="space-y-3 pt-2 border-t border-border/50">
        <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          2. Survival Shields &amp; Profile Titles (Orb Cost)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...SURVIVAL_ITEMS, ...TITLE_ITEMS].map((item) => {
            const effective = getEffectiveBazaarPrice(item.id, item.orbCost, config);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-muted/25 border border-border/60 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg shrink-0">{item.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Default: {item.orbCost} 🔮{item.proOnly ? " · Pro" : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Input
                    type="number"
                    min={0}
                    max={100000}
                    value={effective}
                    onChange={(e) => setItemPrice(item.id, Number(e.target.value) || 0)}
                    className="w-20 h-8 text-xs font-mono font-bold text-right"
                  />
                  <span className="text-xs">🔮</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Spark Avatars Catalog */}
      <div className="space-y-3 pt-2 border-t border-border/50">
        <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          3. Spark Avatars Pricing ({STUDYICON_MODELS.length} Models · Set 0 for Free)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {STUDYICON_MODELS.map((model) => {
            const itemId = `studyicon_${model.id}`;
            const effective = getEffectiveBazaarPrice(itemId, model.orbCost, config);
            return (
              <div
                key={model.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-muted/25 border border-border/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">{model.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    Default: {model.orbCost === 0 ? "Free" : `${model.orbCost} 🔮`}
                    {model.proOnly ? " · VIP Pro" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Input
                    type="number"
                    min={0}
                    max={100000}
                    value={effective}
                    onChange={(e) => setItemPrice(itemId, Number(e.target.value) || 0)}
                    className="w-20 h-8 text-xs font-mono font-bold text-right"
                  />
                  <span className="text-xs">🔮</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
