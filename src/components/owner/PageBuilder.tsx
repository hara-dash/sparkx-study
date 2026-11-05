import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import type { PageBlock } from "@/components/PageBlocks";
import { useConfirmAction } from "@/lib/confirm-action";

const box = "space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border/60";
const field = "min-w-0 rounded-lg border border-border bg-background p-2 text-sm";
const TYPES: PageBlock["t"][] = ["heading", "text", "callout", "list", "image", "button", "embed", "divider"];
const blank = (t: PageBlock["t"]): PageBlock =>
  t === "list" ? { t, items: [""] } : t === "image" ? { t, url: "" } : t === "button" ? { t, label: "", url: "" } : t === "embed" ? { t, url: "", height: 400 } : t === "divider" ? { t } : ({ t, text: "" } as PageBlock);

export function PageBuilder() {
  const qc = useQueryClient();
  const confirm = useConfirmAction();
  const pages = useQuery({
    queryKey: ["owner-pages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("custom_pages").select("id, slug, title, blocks, published, in_nav, sort_order").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const [id, setId] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [published, setPublished] = useState(false);
  const [inNav, setInNav] = useState(false);
  const [blocks, setBlocks] = useState<PageBlock[]>([]);

  function open(p?: NonNullable<typeof pages.data>[number]) {
    setId(p?.id ?? "new"); setSlug(p?.slug ?? ""); setTitle(p?.title ?? ""); setPublished(p?.published ?? false); setInNav(p?.in_nav ?? false);
    setBlocks(Array.isArray(p?.blocks) ? (p.blocks as unknown as PageBlock[]) : []);
  }
  const patch = (i: number, p: Partial<PageBlock>) => setBlocks((l) => l.map((b, j) => (j === i ? ({ ...b, ...p } as PageBlock) : b)));
  const move = (i: number, d: -1 | 1) => setBlocks((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; const c = [...l]; [c[i], c[j]] = [c[j]!, c[i]!]; return c; });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["owner-pages"] }); void qc.invalidateQueries({ queryKey: ["nav-pages"] }); void qc.invalidateQueries({ queryKey: ["custom-page"] }); };

  const save = useMutation({
    mutationFn: async () => {
      const s = slug.trim().toLowerCase();
      if (!/^[a-z0-9-]{2,40}$/.test(s) || !title.trim()) throw new Error("Use a title and a short slug (letters, numbers, dashes)");
      const row = { slug: s, title: title.trim().slice(0, 60), blocks: blocks.slice(0, 60) as unknown as Json, published, in_nav: inNav, updated_at: new Date().toISOString() };
      const { error } = id === "new"
        ? await supabase.from("custom_pages").insert({ ...row, sort_order: (pages.data?.length ?? 0) + 1 })
        : await supabase.from("custom_pages").update(row).eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Page saved"); setId(null); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });
  const del = useMutation({
    mutationFn: async (pid: string) => { const { error } = await supabase.from("custom_pages").delete().eq("id", pid); if (error) throw error; },
    onSuccess: () => { toast.success("Page deleted"); setId(null); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete"),
  });

  if (id === null) {
    return (
      <section className={box}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg">Pages</h2>
          <Button size="sm" onClick={() => open()}><Plus className="size-4" /> New page</Button>
        </div>
        {pages.isError && <p className="text-sm text-destructive">Could not load pages.</p>}
        <ul className="divide-y divide-border text-sm">
          {(pages.data ?? []).map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <button className="min-w-0 flex-1 text-left" onClick={() => open(p)}>
                <b>{p.title}</b>{" "}
                <span className="text-xs text-muted-foreground">/p/{p.slug} · {p.published ? "live" : "draft"}{p.in_nav ? " · in menu" : ""}</span>
              </button>
            </li>
          ))}
          {pages.data?.length === 0 && <li className="py-2 text-muted-foreground">No pages yet. Tap “New page” to build one.</li>}
        </ul>
      </section>
    );
  }

  return (
    <section className={box}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input className={field} placeholder="Page title" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Page title" />
        <input className={field} placeholder="slug (e.g. rules)" maxLength={40} value={slug} disabled={id !== "new"} onChange={(e) => setSlug(e.target.value)} aria-label="Page address" />
      </div>
      <div className="flex flex-wrap gap-4 text-sm font-bold">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Published</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={inNav} onChange={(e) => setInNav(e.target.checked)} /> Show in menu</label>
      </div>
      {blocks.map((b, i) => (
        <div key={i} className="space-y-2 rounded-2xl border border-border p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wide text-ink/50">{b.t}</span>
            <span className="flex">
              <Button size="icon" variant="ghost" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Delete block" onClick={() => setBlocks((l) => l.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
            </span>
          </div>
          {(b.t === "heading" || b.t === "text" || b.t === "callout") && (
            <textarea className={`${field} w-full`} rows={b.t === "text" ? 4 : 2} maxLength={2000} value={b.text} onChange={(e) => patch(i, { text: e.target.value } as Partial<PageBlock>)} />
          )}
          {b.t === "list" && (
            <textarea className={`${field} w-full`} rows={4} placeholder="One item per line" value={b.items.join("\n")} onChange={(e) => patch(i, { items: e.target.value.split("\n").slice(0, 40) } as Partial<PageBlock>)} />
          )}
          {(b.t === "image" || b.t === "button" || b.t === "embed") && (
            <input className={`${field} w-full`} placeholder="https://…" value={b.url} onChange={(e) => patch(i, { url: e.target.value } as Partial<PageBlock>)} />
          )}
          {b.t === "button" && <input className={`${field} w-full`} placeholder="Button label" maxLength={30} value={b.label} onChange={(e) => patch(i, { label: e.target.value } as Partial<PageBlock>)} />}
          {b.t === "embed" && <p className="text-[11px] text-muted-foreground">Allowed: YouTube, Vimeo, Google Docs/Forms/Drive, Spotify, Canva (use the "embed" link).</p>}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <select className={field} value="" onChange={(e) => { if (e.target.value) setBlocks((l) => [...l, blank(e.target.value as PageBlock["t"])]); }} aria-label="Add block">
          <option value="">+ Add block…</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>Save page</Button>
        <Button size="sm" variant="secondary" onClick={() => setId(null)}>Back</Button>
        {id !== "new" && (
          <Button size="sm" variant="destructive" disabled={del.isPending} onClick={async () => { if (await confirm("Delete this page?")) del.mutate(id); }}>Delete</Button>
        )}
      </div>
    </section>
  );
}
