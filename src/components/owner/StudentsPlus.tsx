import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDuration, timeAgo } from "@/lib/auth";
import { useConfirmAction } from "@/lib/confirm-action";
import { RoleButtons } from "@/components/owner/OwnerExtras";
import { Button } from "@/components/ui/button";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";
const DAY = 86_400_000;
type Row = {
  user_id: string;
  display_name: string;
  exam_choice: string;
  last_studied: string | null;
  today_seconds: number | string;
  week_seconds: number | string;
  total_seconds: number | string;
  sparks: number;
};

export function StudentsPlus() {
  const q = useQuery({
    queryKey: ["owner-users"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_progress");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "inactive" | "today">("all");
  const [sort, setSort] = useState<"today" | "week" | "total" | "recent">("today");
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    const list = (q.data ?? []).filter(
      (r) =>
        (!s || r.display_name.toLowerCase().includes(s)) &&
        (filter === "all" ||
          (filter === "today"
            ? Number(r.today_seconds) > 0
            : !r.last_studied || Date.now() - Date.parse(r.last_studied) > 7 * DAY)),
    );
    const key = {
      today: (r: Row) => Number(r.today_seconds),
      week: (r: Row) => Number(r.week_seconds),
      total: (r: Row) => Number(r.total_seconds),
      recent: (r: Row) => (r.last_studied ? Date.parse(r.last_studied) : 0),
    }[sort];
    return [...list].sort((a, b) => key(b) - key(a));
  }, [q.data, search, filter, sort]);

  function exportCsv() {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const text = [
      "Name,Exam,Last studied,Today (s),Week (s),Total (s),Sparks",
      ...rows.map((r) => [r.display_name, r.exam_choice, r.last_studied ?? "", r.today_seconds, r.week_seconds, r.total_seconds, r.sparks].map(esc).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = "study-spark-students.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  return (
    <section className={box}>
      <div className="flex flex-wrap gap-2">
        <input className={`${field} flex-1`} placeholder="Search by name…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search students" />
        <select className={field} value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter">
          <option value="all">All</option>
          <option value="today">Studied today</option>
          <option value="inactive">Inactive 7 days</option>
        </select>
        <select className={field} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
          <option value="today">Today</option>
          <option value="week">This week</option>
          <option value="total">All time</option>
          <option value="recent">Last active</option>
        </select>
        <Button size="sm" variant="secondary" onClick={exportCsv}>Export CSV</Button>
      </div>
      {q.isPending && <p role="status" className="text-sm">Loading your spark…</p>}
      <p className="text-xs text-muted-foreground">{rows.length} of {q.data?.length ?? 0} students</p>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.user_id} className="rounded-2xl bg-cream p-3">
            <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === r.user_id ? null : r.user_id)} aria-expanded={open === r.user_id}>
              <span className="min-w-0">
                <b className="block truncate">{r.display_name}</b>
                <span className="text-xs text-muted-foreground">{r.exam_choice} · {r.last_studied ? `studied ${timeAgo(r.last_studied)} ago` : "not studied yet"}</span>
              </span>
              <span className="text-right text-xs tabular-nums">
                <b>Today {formatDuration(Number(r.today_seconds))}</b>
                <br />
                Week {formatDuration(Number(r.week_seconds))} · {r.sparks}✨
              </span>
            </button>
            {open === r.user_id && <Detail row={r} />}
          </div>
        ))}
      </div>
    </section>
  );
}

type DetailData = {
  name: string;
  exam: string;
  joined: string;
  banned: boolean;
  circles: number;
  last14: { day: string; seconds: number }[];
  fields: Record<string, string>;
};

function Detail({ row }: { row: Row }) {
  const qc = useQueryClient();
  const confirm = useConfirmAction();
  const [msg, setMsg] = useState("");
  const d = useQuery({
    queryKey: ["owner-user-detail", row.user_id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_user_detail", { _user: row.user_id });
      if (error) throw error;
      return data as unknown as DetailData;
    },
  });
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("admin_send_message", { _user: row.user_id, _text: msg });
      if (error) throw error;
    },
    onSuccess: () => { setMsg(""); toast.success("Message sent"); },
    onError: (e) => toast.error(e.message),
  });
  const mod = useMutation({
    mutationFn: async (action: "ban" | "clear") => {
      const { error } = await supabase.rpc("moderate_user", { _user: row.user_id, _action: action });
      if (error) throw error;
      return action;
    },
    onSuccess: (a) => {
      toast.success(a === "ban" ? `${row.display_name} is banned` : `${row.display_name} is unbanned`);
      void qc.invalidateQueries({ queryKey: ["owner-user-detail", row.user_id] });
    },
    onError: (e) => toast.error(e.message),
  });
  const days = d.data?.last14 ?? [];
  const max = Math.max(...days.map((x) => x.seconds), 1);
  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm">
      {d.isPending && <p role="status" className="text-xs text-muted-foreground">Loading your spark…</p>}
      {d.data && (
        <>
          <p className="text-xs text-muted-foreground">
            Joined {new Date(d.data.joined).toLocaleDateString()} · {d.data.circles} circle(s){d.data.banned ? " · BANNED" : ""}
          </p>
          <div className="flex h-14 items-end gap-1" role="img" aria-label="Study time, last 14 days">
            {days.map((x) => (
              <div key={x.day} title={`${x.day}: ${formatDuration(x.seconds)}`} className="flex-1 rounded-sm bg-brand"
                style={{ height: `${Math.max(4, (x.seconds / max) * 100)}%`, opacity: x.seconds ? 1 : 0.2 }} />
            ))}
          </div>
          {Object.entries(d.data.fields).length > 0 && (
            <ul className="text-xs">
              {Object.entries(d.data.fields).map(([k, v]) => <li key={k}><b>{k}:</b> {v}</li>)}
            </ul>
          )}
        </>
      )}
      <div className="flex gap-2">
        <input className={`${field} flex-1`} placeholder="Message as Study Spark team…" maxLength={600} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="Message to student" />
        <Button size="sm" disabled={!msg.trim() || send.isPending} onClick={() => send.mutate()}>Send</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="destructive" disabled={mod.isPending}
          onClick={async () => { if (await confirm(`Ban ${row.display_name} from Study Spark?`)) mod.mutate("ban"); }}>Ban</Button>
        <Button size="sm" variant="secondary" disabled={mod.isPending} onClick={() => mod.mutate("clear")}>Unban</Button>
        <RoleButtons userId={row.user_id} />
      </div>
    </div>
  );
}
