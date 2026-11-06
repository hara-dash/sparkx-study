import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { MessageMaker } from "@/components/MessageMaker";
import { BOT_URL } from "@/lib/stats";
import { Block, BlockGroup, T } from "@/lib/studio";
import { PremiumGate } from "@/components/PremiumGate";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({
    meta: [
      { title: "All materials — Study Spark" },
      {
        name: "description",
        content: "Get notes, PDFs and study materials through the Study Spark Telegram bot.",
      },
      { property: "og:title", content: "All materials — Study Spark" },
      {
        property: "og:description",
        content: "Notes, PDFs and study materials via our Telegram bot.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Materials,
});

const CATEGORIES = ["All", "Notes", "Books", "Practice", "Revision"] as const;
type Cat = (typeof CATEGORIES)[number];

const kinds: { t: string; d: string; c: Exclude<Cat, "All">; tags: string }[] = [
  {
    t: "Short notes",
    d: "Chapter-wise notes",
    c: "Notes",
    tags: "physics chemistry maths biology",
  },
  { t: "Handwritten notes", d: "Topper-style pages", c: "Notes", tags: "toppers" },
  { t: "PDFs & books", d: "Reference material", c: "Books", tags: "ncert hc verma" },
  { t: "NCERT", d: "Textbooks and exemplars", c: "Books", tags: "ncert neet jee" },
  { t: "Question banks", d: "Practice sets", c: "Practice", tags: "dpp questions" },
  { t: "Previous year papers", d: "PYQs with solutions", c: "Practice", tags: "pyq jee neet" },
  { t: "Mock tests", d: "Full-length tests", c: "Practice", tags: "mock test series" },
  { t: "Formula sheets", d: "Quick revision", c: "Revision", tags: "formula physics maths" },
  { t: "Mind maps", d: "One-page chapter maps", c: "Revision", tags: "revision summary" },
];

function Materials() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("All");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return kinds.filter(
      (k) =>
        (cat === "All" || k.c === cat) &&
        (!s || `${k.t} ${k.d} ${k.tags}`.toLowerCase().includes(s)),
    );
  }, [q, cat]);

  return (
    <AppShell>
      <h1 className="font-display text-xl"><T k="materials.title">All materials</T></h1>
      <BlockGroup>
      <Block id="materials.list" page="materials">
      <PremiumGate featureName="Study Materials & Notes">
      <div className="space-y-4 md:space-y-6">
      <a
        href={BOT_URL}
        target="_blank"
        rel="noreferrer"
        className="relative block overflow-hidden rounded-[28px] bg-ink p-6 text-cream transition active:scale-[0.98]"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-brand/30" />
        <p className="relative text-[11px] font-extrabold uppercase tracking-[0.15em] text-accent">
          Telegram bot
        </p>
        <p className="relative mt-2 font-display text-2xl font-bold">JEE_Cracker</p>
        <p className="relative mt-1 text-[13px] font-semibold text-cream/75">
          Every study material in one place. Open the bot and ask for what you need.
        </p>
        <span className="relative mt-4 inline-block rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-brand-foreground">
          Open in Telegram →
        </span>
      </a>

      <div className="space-y-3">
        <label htmlFor="mat-search" className="sr-only">
          Search materials
        </label>
        <input
          id="mat-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search notes, PYQs, formula sheets…"
          className="w-full rounded-2xl bg-card px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground"
        />
        <div
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="Category"
        >
          {CATEGORIES.map((c) => (
            <button
              key={c}
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-extrabold transition active:scale-95 ${cat === c ? "bg-ink text-cream" : "bg-card text-muted-foreground"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {list.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {list.map((k) => (
            <a
              key={k.t}
              href={BOT_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-3xl bg-card p-4 transition active:scale-95"
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-brand">
                {k.c}
              </span>
              <p className="mt-1 font-display text-[14px] font-bold">{k.t}</p>
              <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{k.d}</p>
            </a>
          ))}
        </div>
      ) : (
        <p className="rounded-3xl bg-card p-4 text-[13px] font-semibold text-muted-foreground">
          Nothing matches “{q}”. Ask the bot directly — it has more than this list.
        </p>
      )}
      </div>
      </PremiumGate>
      </Block>
      <Block id="materials.maker" page="materials">
        <MessageMaker />
      </Block>
      </BlockGroup>
    </AppShell>
  );
}
