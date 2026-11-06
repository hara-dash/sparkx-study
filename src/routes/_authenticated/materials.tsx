import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Link2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { MessageMaker } from "@/components/MessageMaker";
import { PremiumGate } from "@/components/PremiumGate";
import { BOT_URL } from "@/lib/stats";
import { useUser } from "@/lib/auth";
import { activeExamId } from "@/lib/active-exam";
import { Block, BlockGroup, T } from "@/lib/studio";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({
    meta: [
      { title: "All materials — Study Spark" },
      { name: "description", content: "Notes, PDFs and study materials for your exam on Study Spark." },
      { property: "og:title", content: "All materials — Study Spark" },
      { property: "og:description", content: "Notes, PDFs and study materials for your exam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Materials,
});

const CATEGORIES = ["All", "Notes", "Books", "Practice", "Revision"] as const;
type Cat = (typeof CATEGORIES)[number];

/** Shown only while the owner hasn't added any materials yet. */
const FALLBACK = [
  { t: "Short notes", d: "Chapter-wise notes", c: "Notes" },
  { t: "Handwritten notes", d: "Topper-style pages", c: "Notes" },
  { t: "PDFs & books", d: "Reference material", c: "Books" },
  { t: "NCERT", d: "Textbooks and exemplars", c: "Books" },
  { t: "Question banks", d: "Practice sets", c: "Practice" },
  { t: "Previous year papers", d: "PYQs with solutions", c: "Practice" },
  { t: "Mock tests", d: "Full-length tests", c: "Practice" },
  { t: "Formula sheets", d: "Quick revision", c: "Revision" },
  { t: "Mind maps", d: "One-page chapter maps", c: "Revision" },
];

type Mat = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  exam_id: string | null;
  subject: string | null;
  tags: string;
  link_url: string | null;
  file_path: string | null;
};

async function openMaterial(m: Mat) {
  void supabase.rpc("track_material_open", { _id: m.id });
  if (m.link_url) {
    window.open(m.link_url, "_blank", "noopener,noreferrer");
    return;
  }
  if (!m.file_path) return;
  const w = window.open("", "_blank"); // open first so popup blockers allow it
  const { data, error } = await supabase.storage.from("materials").createSignedUrl(m.file_path, 3600);
  if (error || !data) {
    w?.close();
    toast.error("Could not open this file");
    return;
  }
  if (w) w.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
}

function Materials() {
  const { user } = useUser();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("All");
  const [onlyMine, setOnlyMine] = useState(true);

  const profile = useQuery({
    queryKey: ["mat-exam", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("exam_choice").eq("id", user!.id).maybeSingle()).data,
  });
  const exam = activeExamId(profile.data);
  const items = useQuery({
    queryKey: ["materials"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("materials")
        .select("id, title, description, category, exam_id, subject, tags, link_url, file_path")
        .eq("visible", true)
        .order("sort_order")
        .order("created_at", { ascending: false })
        .limit(300);
      if (error) throw error;
      return data as Mat[];
    },
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items.data ?? []).filter(
      (m) =>
        (cat === "All" || m.category === cat) &&
        (!onlyMine || !exam || !m.exam_id || m.exam_id === exam) &&
        (!s || `${m.title} ${m.description ?? ""} ${m.subject ?? ""} ${m.tags}`.toLowerCase().includes(s)),
    );
  }, [items.data, q, cat, onlyMine, exam]);
  const fallback = FALLBACK.filter((k) => (cat === "All" || k.c === cat) && (!q.trim() || `${k.t} ${k.d}`.toLowerCase().includes(q.trim().toLowerCase())));
  const useFallback = items.isSuccess && (items.data?.length ?? 0) === 0;

  return (
    <AppShell>
      <h1 className="font-display text-xl"><T k="materials.title">All materials</T></h1>
      <BlockGroup>
        <Block id="materials.bot" page="materials">
          <a href={BOT_URL} target="_blank" rel="noreferrer" className="relative block overflow-hidden rounded-[28px] bg-ink p-6 text-cream transition active:scale-[0.98]">
            <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-brand/30" />
            <p className="relative text-[11px] font-extrabold uppercase tracking-[0.15em] text-accent">Telegram bot</p>
            <p className="relative mt-2 font-display text-2xl font-bold">JEE_Cracker</p>
            <p className="relative mt-1 text-[13px] font-semibold text-cream/75">Every study material in one place. Open the bot and ask for what you need.</p>
            <span className="relative mt-4 inline-block rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-brand-foreground">Open in Telegram →</span>
          </a>
        </Block>

        <Block id="materials.list" page="materials">
          <PremiumGate featureName="Study Materials & Notes">
            <div className="space-y-3">
              <label htmlFor="mat-search" className="sr-only">Search materials</label>
              <input id="mat-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes, PYQs, formula sheets…"
                className="w-full rounded-2xl bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground" />
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Category">
                {CATEGORIES.map((c) => (
                  <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition active:scale-95 ${cat === c ? "bg-ink text-cream" : "bg-card text-muted-foreground"}`}>{c}</button>
                ))}
                {exam && !useFallback && (
                  <button aria-pressed={onlyMine} onClick={() => setOnlyMine((v) => !v)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition active:scale-95 ${onlyMine ? "bg-brand text-brand-foreground" : "bg-card text-muted-foreground"}`}>My exam only</button>
                )}
              </div>

              {items.isPending ? (
                <p role="status" className="text-sm text-muted-foreground">Loading your spark…</p>
              ) : useFallback || items.isError ? (
                fallback.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {fallback.map((k) => (
                      <a key={k.t} href={BOT_URL} target="_blank" rel="noreferrer" className="rounded-3xl bg-card p-4 transition active:scale-95">
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand">{k.c}</span>
                        <p className="mt-1 font-display text-[14px] font-bold">{k.t}</p>
                        <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{k.d}</p>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-3xl bg-card p-4 text-[13px] font-semibold text-muted-foreground">Nothing matches “{q}”. Ask the bot directly — it has more than this list.</p>
                )
              ) : list.length ? (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                  {list.map((m) => (
                    <button key={m.id} onClick={() => void openMaterial(m)} className="rounded-3xl bg-card p-4 text-left transition active:scale-95">
                      <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-brand">
                        {m.file_path ? <FileText className="size-3" /> : <Link2 className="size-3" />}
                        {m.category}{m.subject ? ` · ${m.subject}` : ""}
                      </span>
                      <p className="mt-1 font-display text-[14px] font-bold">{m.title}</p>
                      {m.description && <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{m.description}</p>}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-3xl bg-card p-4 text-[13px] font-semibold text-muted-foreground">
                  Nothing matches{q ? ` “${q}”` : ""}. Try “All” or ask the Telegram bot — it has more than this list.
                </p>
              )}
            </div>
          </PremiumGate>
        </Block>

        <Block id="materials.maker" page="materials"><MessageMaker /></Block>
      </BlockGroup>
    </AppShell>
  );
}
