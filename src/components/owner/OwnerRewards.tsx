import { useEffect, useState } from "react";
import { useConfigKey } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";
import { Button } from "@/components/ui/button";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";
type Rewards = { sparksPerHour?: number; multiplier?: number; multiplierUntil?: string | null };

/** Owner-tunable spark earn rate and "double sparks" events. The database applies it when a session is saved. */
export function OwnerRewards() {
  const cur = useConfigKey<Rewards>("rewards", {});
  const save = useSaveConfig();
  const [perHour, setPerHour] = useState(cur.sparksPerHour ?? 10);
  const [mult, setMult] = useState(cur.multiplier ?? 1);
  const [until, setUntil] = useState(cur.multiplierUntil ?? "");
  useEffect(() => {
    setPerHour(cur.sparksPerHour ?? 10);
    setMult(cur.multiplier ?? 1);
    setUntil(cur.multiplierUntil ?? "");
  }, [cur.sparksPerHour, cur.multiplier, cur.multiplierUntil]);

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

  return (
    <section className={box}>
      <h2 className="font-display text-lg">Sparks</h2>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-bold">Sparks per study hour (1–100)
          <input type="number" min={1} max={100} className={`${field} mt-1 w-full`} value={perHour} onChange={(e) => setPerHour(Number(e.target.value))} />
        </label>
        <label className="text-xs font-bold">Bonus multiplier (1–5×)
          <input type="number" min={1} max={5} step={0.5} className={`${field} mt-1 w-full`} value={mult} onChange={(e) => setMult(Number(e.target.value))} />
        </label>
        <label className="col-span-2 text-xs font-bold">Bonus lasts until (date; empty = no bonus)
          <input type="date" className={`${field} mt-1 w-full`} value={until} onChange={(e) => setUntil(e.target.value)} />
        </label>
      </div>
      <Button size="sm" disabled={save.isPending}
        onClick={() => save.mutate({ key: "rewards", value: { sparksPerHour: clamp(perHour, 1, 100), multiplier: clamp(mult, 1, 5), multiplierUntil: until || null } })}>
        Save sparks
      </Button>
      <p className="text-xs text-muted-foreground">Default is 10 per hour (1 per 6 minutes). Tip: set 2× until Sunday for a “double sparks weekend”. Applies to sessions saved from now on.</p>
    </section>
  );
}
