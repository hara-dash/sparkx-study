import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/auth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export const APP_URL = "https://sparkx-study.lovable.app";
export type AchievementKind = "level" | "sparks" | "streak" | "badge";

const kindEmoji: Record<AchievementKind, string> = {
  level: "⚡",
  sparks: "✦",
  streak: "🔥",
  badge: "🏅",
};

/** Big headline + small caption for an achievement, shared by card, image and feed. */
export function achievementText(kind: AchievementKind, value: number, label: string) {
  if (kind === "streak") return { big: `${value}`, unit: value === 1 ? "DAY STREAK" : "DAY STREAK", caption: `${value} days in a row` };
  if (kind === "sparks") return { big: `${value}`, unit: "SPARKS", caption: label };
  if (kind === "level") return { big: label.split(" · ")[0] ?? label, unit: "LEVEL UNLOCKED", caption: label };
  return { big: label, unit: "BADGE UNLOCKED", caption: label };
}

/** Keys of achievements the signed-in user has already posted to Community. */
export function useSharedAchievements() {
  const { user } = useUser();
  return useQuery({
    queryKey: ["achievement-shared", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("achievement_key")
        .eq("user_id", user!.id)
        .not("achievement_key", "is", null);
      if (error) throw error;
      return new Set(data.map((r) => r.achievement_key as string));
    },
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a branded promotional picture (1080x1350) in the browser. */
export async function makeAchievementImage(opts: {
  kind: AchievementKind;
  value: number;
  label: string;
  name: string;
  emoji?: string | undefined;
}): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Image maker unavailable");
  await document.fonts?.ready;
  const display = "Outfit, 'Space Grotesk', system-ui, sans-serif";
  const body = "Figtree, system-ui, sans-serif";

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#1b1530");
  bg.addColorStop(0.55, "#2a1f4a");
  bg.addColorStop(1, "#ff7a3d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // glow orbs
  for (const [x, y, r, col] of [
    [880, 220, 320, "rgba(255,196,61,0.35)"],
    [160, 1150, 380, "rgba(94,234,212,0.25)"],
  ] as const) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // sparkles
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 40; i++) {
    const x = (i * 263) % W;
    const y = (i * 419) % H;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffc43d";
  ctx.font = `800 40px ${body}`;
  ctx.fillText("✦ STUDY CHAMP ✦", W / 2, 130);

  ctx.font = `260px ${body}`;
  ctx.fillText(opts.emoji ?? kindEmoji[opts.kind], W / 2, 470);

  const t = achievementText(opts.kind, opts.value, opts.label);
  ctx.fillStyle = "#ffffff";
  let size = opts.kind === "streak" || opts.kind === "sparks" ? 280 : 120;
  ctx.font = `900 ${size}px ${display}`;
  while (ctx.measureText(t.big).width > W - 140 && size > 60) {
    size -= 8;
    ctx.font = `900 ${size}px ${display}`;
  }
  const bigLines = wrap(ctx, t.big, W - 140).slice(0, 2);
  let y = opts.kind === "streak" || opts.kind === "sparks" ? 760 : 680;
  for (const l of bigLines) {
    ctx.fillText(l, W / 2, y);
    y += size * 0.95;
  }
  ctx.fillStyle = "#ffc43d";
  ctx.font = `900 64px ${display}`;
  ctx.fillText(t.unit, W / 2, y + 10);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `700 48px ${body}`;
  ctx.fillText(`by ${opts.name}`, W / 2, y + 100);

  // footer pill
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.roundRect(90, H - 230, W - 180, 150, 40);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 40px ${body}`;
  ctx.fillText("Study with me on Study Spark 🚀", W / 2, H - 160);
  ctx.fillStyle = "#ffc43d";
  ctx.font = `700 34px ${body}`;
  ctx.fillText(APP_URL.replace("https://", ""), W / 2, H - 110);

  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create picture"))), "image/png"),
  );
}

export function Achievement({
  achievementKey,
  kind,
  value,
  label,
  name,
  emoji,
}: {
  achievementKey: string;
  kind: AchievementKind;
  value: number;
  label: string;
  name: string;
  emoji?: string | undefined;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useUser();
  const shared = useSharedAchievements();
  const [busy, setBusy] = useState(false);
  const isShared = shared.data?.has(achievementKey) ?? false;
  const shareText = `I just unlocked "${label}" on Study Spark! 🔥 Join me and study smarter: ${APP_URL}`;

  async function shareCommunity() {
    if (!user || isShared) return;
    setBusy(true);
    const { error } = await supabase.from("posts").insert({
      user_id: user.id,
      body: `${name} unlocked ${label}! ${kind === "streak" ? "Another day showing up 🔥" : "Every focused hour adds up ✨"}`,
      achievement_kind: kind,
      achievement_value: value,
      achievement_key: achievementKey,
      flair: "win",
    });
    setBusy(false);
    if (error) {
      if (error.code === "23505") toast.info("You already shared this achievement");
      else toast.error(error.message);
      qc.invalidateQueries({ queryKey: ["achievement-shared"] });
      return;
    }
    qc.invalidateQueries({ queryKey: ["achievement-shared"] });
    qc.invalidateQueries({ queryKey: ["posts"] });
    qc.invalidateQueries({ queryKey: ["board-preview"] });
    toast.success("Shared with the community");
    navigate({ to: "/board" });
  }

  async function sharePhoto() {
    try {
      setBusy(true);
      const blob = await makeAchievementImage({ kind, value, label, name, emoji });
      const file = new File([blob], "study-spark-achievement.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Study Spark", text: shareText });
      } else {
        download(blob);
        toast.success("Picture saved — post it on WhatsApp, Instagram or Facebook");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        toast.error(e instanceof Error ? e.message : "Could not share");
    } finally {
      setBusy(false);
    }
  }

  async function savePhoto() {
    const blob = await makeAchievementImage({ kind, value, label, name, emoji });
    download(blob);
  }

  return (
    <div className="space-y-2">
      <AchievementImage kind={kind} value={value} label={label} emoji={emoji} name={name} />
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={shareCommunity} size="sm" disabled={busy || isShared || shared.isLoading} variant={isShared ? "secondary" : "default"}>
          {isShared ? (
            <>
              <Check /> Shared
            </>
          ) : (
            "Post to Community"
          )}
        </Button>
        <Button onClick={sharePhoto} size="sm" variant="secondary" disabled={busy}>
          <Share2 /> Share photo
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 text-xs font-extrabold">
        <a
          className="rounded-full bg-mint px-3 py-1.5 text-neutral-900"
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        <a
          className="rounded-full bg-brand/15 px-3 py-1.5 text-brand"
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(APP_URL)}&quote=${encodeURIComponent(shareText)}`}
          target="_blank"
          rel="noreferrer"
        >
          Facebook
        </a>
        <button onClick={savePhoto} className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-accent-foreground">
          <Download className="size-3" /> Save for Instagram
        </button>
      </div>
    </div>
  );
}

function download(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "study-spark-achievement.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Bold achievement card used in the feed and previews. */
export function AchievementImage({
  kind = "level",
  value = 0,
  label,
  emoji,
  name,
}: {
  kind?: AchievementKind;
  value?: number;
  label: string;
  emoji?: string | undefined;
  name?: string;
}) {
  const t = achievementText(kind, value, label);
  const numeric = kind === "streak" || kind === "sparks";
  return (
    <div className="relative mt-3 overflow-hidden rounded-3xl bg-gradient-to-br from-[#1f1929] via-brand to-accent p-5 text-white shadow-lg">
      <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-accent/40 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-6 size-40 rounded-full bg-mint/30 blur-2xl" />
      <div className="relative flex items-center gap-4">
        <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-white/15 text-5xl ring-1 ring-white/30 backdrop-blur">
          {emoji ?? kindEmoji[kind]}
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">{t.unit}</p>
          <p className={`font-display font-black leading-none ${numeric ? "text-5xl tabular-nums" : "text-2xl"}`}>
            {t.big}
          </p>
          {kind === "streak" && (
            <p className="mt-1 text-sm font-extrabold">🔥 {value} {value === 1 ? "day" : "days"} in a row</p>
          )}
          {name && <p className="mt-1 truncate text-xs font-bold text-white/80">{name} · Study Spark</p>}
        </div>
      </div>
    </div>
  );
}
