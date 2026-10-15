import { useState } from "react";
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

/** Level card + badge collection; unlocked badges can be shared once and exported as a photo. */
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
    <div className="space-y-4">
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
        <h4 className="font-display text-base">Badges · {unlocked.size}/{BADGES.length}</h4>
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
                  <span className="absolute right-1 top-1 text-[9px]">✓</span>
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

      {freezeQuery.data ? (
        <p className="rounded-2xl bg-cream p-3 text-center text-xs font-bold text-muted-foreground">
          🛡️ Streak freeze used this month
        </p>
      ) : (
        <Button
          variant="secondary"
          className="w-full"
          disabled={freeze.isPending}
          onClick={() => {
            if (confirm("Use your monthly streak freeze? You can only use this once per month.")) freeze.mutate();
          }}
        >
          🛡️ Activate Streak Freeze (1/month)
        </Button>
      )}
    </div>
  );
}
