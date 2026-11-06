import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck, ExternalLink } from "lucide-react";
import { useUser } from "@/lib/auth";
import {
  useUserLevel,
  useUserBadges,
  useStreakFreeze,
  useStreakFreezeActivate,
  getLevelInfo,
  BADGES,
} from "@/lib/gamification";
import { Achievement, useSharedAchievements } from "@/components/Achievement";
import { Button } from "@/components/ui/button";

export function GamificationPanel({ name }: { name: string }) {
  const { user } = useUser();
  const levelQuery = useUserLevel(user?.id);
  const badgesQuery = useUserBadges(user?.id);
  const freezeQuery = useStreakFreeze(user?.id);
  const freeze = useStreakFreezeActivate(user?.id);
  const shared = useSharedAchievements();
  const [selected, setSelected] = useState<string | null>(null);

  if (!user) return null;
  const levelInfo = getLevelInfo(levelQuery.data?.sparks || 0);
  const unlocked = new Set(badgesQuery.data?.map((b) => b.badge_id) || []);
  const badge = BADGES.find((b) => b.id === selected);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-brand/15 to-accent/20 p-5 ring-1 ring-brand/20">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Level {levelInfo.level}
            </p>
            <h3 className="font-display text-2xl font-bold">{levelInfo.current.name}</h3>
          </div>
          <span className="text-5xl">{levelInfo.current.icon}</span>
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
