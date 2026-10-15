import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Bubble } from "@/components/AppShell";
import { fetchPublicProfiles } from "@/lib/public-profiles";
import { initials } from "@/lib/auth";

function liveClock(startedAt: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 60000));
  const hours = Math.floor(minutes / 60);
  if (hours >= 2) return `${hours}h`;
  if (hours >= 1) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}

export function FocusRoom() {
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const active = useQuery({
    queryKey: ["live-focus-room"],
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("live_focus_sessions");
      if (error) throw error;
      const rows = data ?? [];
      const profiles = await fetchPublicProfiles(rows.map((row) => row.user_id));
      return rows.map((row) => ({ ...row, profile: profiles.get(row.user_id) }));
    },
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel(`focus-room-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "study_sessions" }, () =>
        queryClient.invalidateQueries({ queryKey: ["live-focus-room"] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return (
    <section className="rounded-3xl bg-card p-4 md:p-5" aria-labelledby="focus-room-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 id="focus-room-title" className="font-display text-base">
            Focus Room
          </h2>
          <p className="text-[11px] font-semibold text-ink/50">Studying now in your circles</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-extrabold text-brand">
          <Radio className="size-3.5" /> Live
        </span>
      </div>

      {active.isLoading ? (
        <p className="rounded-2xl bg-cream p-4 text-xs font-semibold text-ink/50">
          Checking the room…
        </p>
      ) : (active.data?.length ?? 0) === 0 ? (
        <p className="rounded-2xl bg-cream p-4 text-[13px] font-semibold text-ink/55">
          Nobody's studying right now — start a session and go first.
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
          {active.data?.map((row) => (
            <div
              key={row.user_id}
              className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-brand/20 bg-cream p-3"
            >
              <span className="pointer-events-none absolute -right-3 -top-3 size-12 rounded-full border-2 border-brand/40 pulse-ring" />
              <Bubble
                label={initials(row.profile?.display_name)}
                color={row.profile?.color ?? "brand"}
                src={row.profile?.avatar_url}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-extrabold">
                  {row.profile?.display_name ?? "Student"}
                </p>
                <p className="truncate text-[11px] font-semibold text-ink/50">{row.subject}</p>
              </div>
              <span className="relative text-xs font-extrabold tabular-nums text-brand">
                {liveClock(row.started_at, now)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
