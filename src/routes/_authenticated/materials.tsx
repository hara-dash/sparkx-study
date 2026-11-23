import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Link2, PlusCircle, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { MessageMaker } from "@/components/MessageMaker";
import { PremiumGate } from "@/components/PremiumGate";
import { Link } from "@tanstack/react-router";
import { Mail, HelpCircle, BookOpen } from "lucide-react";
import { useUser } from "@/lib/auth";
import { activeExamId } from "@/lib/active-exam";
import { Block, BlockGroup, T } from "@/lib/studio";
import { MaterialRequestModal } from "@/components/MaterialRequestModal";
import { FormulaSheetsDeck } from "@/components/materials/FormulaSheetsDeck";
import { createSupportTicket } from "@/lib/support-ticket";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({
    meta: [
      { title: "All materials — Study SparkX" },
      { name: "description", content: "Notes, PDFs and study materials for your exam on Study Spark." },
      { property: "og:title", content: "All materials — Study SparkX" },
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
  const [reqOpen, setReqOpen] = useState(false);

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
      <div className="space-y-4">
        <h1 className="font-display text-xl"><T k="materials.title">All materials</T></h1>
        <PremiumGate featureName="Study Materials & Topper Notes">
          <BlockGroup>
            <Block id="materials.bot" page="materials">
              <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-cream shadow-sm">
                <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-brand/30" />
                <div className="pointer-events-none absolute -bottom-10 -left-10 size-36 rounded-full bg-accent/20" />
                <p className="relative text-[11px] font-extrabold uppercase tracking-[0.15em] text-accent">
                  Study Spark Official Library
                </p>
                <p className="relative mt-2 font-display text-2xl font-bold">Need Custom Material?</p>
                <p className="relative mt-1 text-[13px] font-semibold text-cream/75">
                  Looking for specific coaching modules, handwritten formula sheets, or PYQ sets? Dispatched directly to your device upon request.
                </p>
                <div className="relative mt-4 flex flex-wrap gap-2.5">
                  <a
                    href="https://t.me/JeE227_bot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-brand-foreground shadow-sm transition active:scale-[0.98] hover:bg-brand/90"
                  >
                    <Sparkles className="size-4" /> Download Complete Study Package →
                  </a>
                  <Link
                    to="/support"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm font-extrabold text-cream backdrop-blur transition active:scale-[0.98] hover:bg-white/20"
                  >
                    <HelpCircle className="size-4" /> Support Desk
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const ticket = createSupportTicket({
                        category: "Material Request",
                        title: "Study Material Request",
                        description: "Student requesting new study notes / formula sheet / PYQ upload.",
                        userEmail: user?.email,
                        userId: user?.id,
                      });
                      window.location.href = ticket.mailtoUrl;
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-sm font-extrabold text-cream backdrop-blur transition active:scale-[0.98] hover:bg-white/20"
                  >
                    <Mail className="size-4 text-accent" /> studysparkx@yahoo.com
                  </button>
                </div>
              </div>
            </Block>

            <Block id="materials.list" page="materials">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="mat-search" className="sr-only">Search materials</label>
                  <input id="mat-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes, PYQs, formula sheets…"
                    className="w-full rounded-2xl bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground" />
                  <a
                    href="https://t.me/JeE227_bot"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 flex items-center gap-1.5 rounded-2xl bg-ink text-cream px-4 py-3 text-xs font-extrabold transition active:scale-95 hover:bg-ink/90"
                  >
                    <PlusCircle className="size-4 text-brand" /> Request Notes
                  </a>
                </div>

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
                        <a key={k.t} href="https://t.me/JeE227_bot" target="_blank" rel="noopener noreferrer" className="rounded-3xl bg-card p-4 text-left transition active:scale-95 hover:shadow-sm">
                          <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand">{k.c}</span>
                          <p className="mt-1 font-display text-[14px] font-bold">{k.t}</p>
                          <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{k.d}</p>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-3xl bg-card p-5 text-center">
                      <p className="text-[13px] font-semibold text-muted-foreground">Nothing matches “{q}”.</p>
                      <a
                        href="https://t.me/JeE227_bot"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-2.5 text-xs font-extrabold text-brand-foreground shadow-sm transition active:scale-95"
                      >
                        <Sparkles className="size-3.5" /> Request &ldquo;{q}&rdquo; to be added
                      </a>
                    </div>
                  )
                ) : list.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    {list.map((m) => (
                      <button key={m.id} onClick={() => void openMaterial(m)} className="rounded-3xl bg-card p-4 text-left transition active:scale-95">
                        <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-brand">
                          <BookOpen className="size-3" /> {m.category}
                        </span>
                        <p className="mt-1 font-display text-[14px] font-bold">{m.title}</p>
                        <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{m.description ?? "No description"}</p>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-ink/60">
                          <span>{m.subject ?? "General"}</span>
                          <span className="text-brand">Open →</span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-sm text-muted-foreground py-8">No materials found in this category.</p>
                )}

                {/* High Yield Exam Formula Sheets (Positioned down below materials) */}
                <div className="pt-4">
                  <FormulaSheetsDeck />
                </div>
              </div>
            </Block>

            <Block id="materials.maker" page="materials"><MessageMaker /></Block>
          </BlockGroup>
        </PremiumGate>

        <MaterialRequestModal
          open={reqOpen}
          onOpenChange={setReqOpen}
          initialQuery={q}
        />
      </div>
    </AppShell>
  );
}
export default Materials;
