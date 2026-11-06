import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ShieldCheck, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BADGES } from "@/lib/badges";
import { getLevel } from "@/lib/gamification";
import { Achievement } from "@/components/Achievement";
import { Button } from "@/components/ui/button";

export function GamificationPanel({
  userId,
  sparks,
  name,
}: {
  userId: string;
  sparks: number;
  name: string;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);

  const shared = useQuery({
    queryKey: ["shared-achievements", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("posts")
        .select("flair")
        .eq("user_id", userId)
        .like("flair", "badge:%");
      return new Set((data ?? []).map((p) => p.flair));
    },
  });

  const freezeQuery = useQuery({
    queryKey: ["streak-freeze", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("streak_freeze_used_at")
        .eq("id", userId)
        .single();
      const used = data?.streak_freeze_used_at;
      if (!used) return false;
      const d = new Date(used);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    },
  });

  const freeze = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("use_streak_freeze");
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["streak-freeze", userId] }),
  });

  const levelInfo = getLevel(sparks);
  const unlocked = new Set(
    BADGES.filter((b) => b.condition({ sparks, streak: 0, sessions: 0 })).map((b) => b.id),
  );
  const badge = selected ? BADGES.find((b) => b.id === selected) : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h4 className="font-display text-lg">Level {levelInfo.current.level}: {levelInfo.current.name}</h4>
          <span className="text-2xl">{levelInfo.current.icon}</span>
        </div>
        <div className="flex justify-between text-xs font-bold">
          <span>{levelInfo.sparks} sparks</span>
          {levelInfo.next && <span>{levelInfo.next.min} to {levelInfo.next.name}</span>}
        </div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-cream">
          <div
            className="h-full bg-gradient-to-r from-brand to-accent transition-all duration-500"
            style={{ width: `${levelInfo.progress}%` }}
          />
        </div>
      </div>

      <div>
        <h4 className="font-display text-base">Badges • {unlocked.size}/{BADGES.length}</h4>
        <p className="text-xs text-muted-foreground">Tap an unlocked badge to share it.</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BADGES.map((b) => {
            const on = unlocked.has(b.id);
            return (
              <button
                key={b.id}
                type="button"
                disabled={!on}
                onClick={() => setSelected(selected === b.id ? null : b.id)}
                title={b.description}
                className={`relative rounded-2xl p-2 text-center transition active:scale-95 ${on ? "bg-brand/15" : "bg-cream opacity-45"} ${selected === b.id ? "ring-2 ring-brand" : ""}`}
              >
                <span className="mb-1 block text-2xl">{b.icon}</span>
                <span className="block text-[10px] font-bold leading-tight">{b.name}</span>
                {shared.data?.has(`badge:${b.id}`) && (
                  <span className="absolute right-1 top-1 text-[9px]">📢</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {badge && (
        <Achievement
          achievementKey={`badge:${badge.id}`}
          kind="badge"
          value={0}
          label={badge.name}
          emoji={badge.icon}
          name={name}
        />
      )}

      {/* Streak Freeze Explained & Status Card */}
      <div className="rounded-2xl border border-ink/10 bg-card p-4 space-y-2.5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-black text-ink flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-brand" />
              Monthly Emergency Streak Freeze
            </p>
            <p className="text-[11px] font-semibold text-ink/60 leading-relaxed">
              If you miss a study day, Streak Freeze auto-preserves your hard-earned streak so it never resets to zero. You receive 1 emergency freeze every month.
            </p>
          </div>
          {freezeQuery.data ? (
            <span className="rounded-full bg-mint/20 px-2.5 py-1 text-[10px] font-black text-mint shrink-0">
              Active This Month
            </span>
          ) : (
            <span className="rounded-full bg-brand/15 px-2.5 py-1 text-[10px] font-black text-brand shrink-0">
              1 Ready
            </span>
          )}
        </div>

        {freezeQuery.data ? (
          <p className="text-[11px] font-bold text-mint bg-mint/10 rounded-xl p-2.5 text-center">
            🛡️ Your streak is shielded for this month. Keep studying consistently!
          </p>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full rounded-xl text-xs font-bold py-2.5"
            disabled={freeze.isPending}
            onClick={() => {
              if (confirm("Activate your monthly emergency streak freeze to protect your current streak?")) {
                freeze.mutate();
              }
            }}
          >
            {freeze.isPending ? "Activating..." : "🛡️ Activate Emergency Freeze (1/Month)"}
          </Button>
        )}

        <div className="pt-1 text-center">
          <Link
            to="/you"
            className="text-[11px] font-extrabold text-brand hover:underline inline-flex items-center gap-1"
          >
            View full Streak Shield & Vault <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
