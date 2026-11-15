import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { CommunityFeed } from "@/components/CommunityFeed";
import { FormulaSheetsDeck } from "@/components/materials/FormulaSheetsDeck";
import { Button } from "@/components/ui/button";
import { ExternalLink, BookOpen, MessageSquare, Send, Sparkles, Download, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "Feed & Study Materials — Study Spark" },
      { name: "description", content: "Community updates, study feeds, and preparation materials." },
    ],
  }),
  component: FeedPage,
});

const BOT_URL = "https://t.me/JeE227_bot";

const CATEGORIES = ["All", "Notes", "Books", "Practice", "Revision"] as const;
type Cat = (typeof CATEGORIES)[number];

const STUDY_MATERIALS = [
  { t: "Class 11 & 12 Complete Formula Book", d: "Physics, Chem & Math high-yield formulas with diagrammatic proofs", c: "Revision", tag: "Most Popular" },
  { t: "Topper Handwritten Physics Notes", d: "Mechanics, Electrodynamics & Optics handwritten memory maps", c: "Notes", tag: "Verified" },
  { t: "Organic Chemistry Reaction Roadmaps", d: "Named reactions, reagents & mechanism flowcharts", c: "Notes", tag: "High Yield" },
  { t: "Previous 10 Years Chapterwise PYQ Bank", d: "Official NTA/CBSE questions with detailed step-by-step verified solutions", c: "Practice", tag: "PYQs" },
  { t: "Rapid Revision Mind Maps & Cheat Sheets", d: "One-page condensed overviews for last-minute cramming", c: "Revision", tag: "Cheat Sheets" },
  { t: "NCERT Fingertips & Exemplar Problems", d: "Direct line-by-line questions from standard textbooks", c: "Books", tag: "NCERT" },
  { t: "Mock Test Papers with Video Explanations", d: "Full-length 3-hour mock exam papers modeled on latest syllabus", c: "Practice", tag: "Mock CBT" },
  { t: "Inorganic Chemistry Memory Cards", d: "Coordination compounds, p-block & d-block trend summaries", c: "Revision", tag: "Flashcards" },
];

export function FeedPage() {
  const [activeTab, setActiveTab] = useState<"feed" | "materials">("feed");
  const [cat, setCat] = useState<Cat>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMaterials = STUDY_MATERIALS.filter((m) => {
    const matchCat = cat === "All" || m.c === cat;
    const matchQuery =
      !searchQuery.trim() ||
      m.t.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.d.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("feed")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === "feed"
                  ? "bg-ink text-white shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="size-4" /> Community Feed
            </button>

            <button
              onClick={() => setActiveTab("materials")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === "materials"
                  ? "bg-ink text-white shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookOpen className="size-4" /> Study Materials
            </button>
          </div>

          {/* Telegram Bot Link */}
          <a
            href={BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/30 text-[#229ED9] px-4 py-2 text-xs font-black transition active:scale-95 shrink-0"
          >
            <Send className="size-3.5" /> Study Materials Bot (@JeE227_bot) <ExternalLink className="size-3" />
          </a>
        </div>

        {/* Tab 1: Community Feed */}
        {activeTab === "feed" && (
          <div className="space-y-4">
            <CommunityFeed />
          </div>
        )}

        {/* Tab 2: Study Materials */}
        {activeTab === "materials" && (
          <div className="space-y-6">
            {/* Bot Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink to-ink/90 p-6 sm:p-8 text-cream shadow-md">
              <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-brand/30 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 size-40 rounded-full bg-accent/20 blur-2xl" />

              <span className="relative inline-flex items-center gap-1.5 rounded-full bg-brand/20 px-3 py-1 text-xs font-extrabold text-amber-300">
                <Sparkles className="size-3.5" /> Instant Material Delivery
              </span>

              <h2 className="relative mt-2 font-display text-2xl sm:text-3xl font-black text-white">
                Study Spark Material Dispatcher
              </h2>
              <p className="relative mt-1.5 text-xs sm:text-sm font-medium text-cream/80 max-w-xl leading-relaxed">
                All coaching modules, toppers' handwritten formula books, question banks, and revision notes are hosted on our official Telegram bot. Download instantly or request any specific study material for free!
              </p>

              <div className="relative mt-5 flex flex-wrap gap-3">
                <a
                  href={BOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-orange-500 px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md transition active:scale-95 hover:brightness-110"
                >
                  <Download className="size-4" /> Open Telegram Material Bot →
                </a>

                <a
                  href={BOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-4 py-3 text-xs sm:text-sm font-extrabold text-cream backdrop-blur transition active:scale-95"
                >
                  <Send className="size-4 text-accent" /> Request Custom Material
                </a>
              </div>
            </div>

            {/* Formula Sheets Deck Component */}
            <FormulaSheetsDeck />

            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes, chapters, formula books, question banks…"
                  className="w-full rounded-2xl border border-border bg-card pl-10 pr-4 py-2.5 text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>

              {/* Category Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      cat === c
                        ? "bg-ink text-white font-black"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Materials Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredMaterials.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-3xl border border-border bg-card p-5 flex flex-col justify-between space-y-4 hover:border-brand/40 hover:shadow-sm transition group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-brand/10 text-brand px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                        {item.tag}
                      </span>
                      <span className="text-xs font-bold text-muted-foreground">{item.c}</span>
                    </div>

                    <h3 className="font-display text-sm font-bold text-foreground group-hover:text-brand transition-colors">
                      {item.t}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {item.d}
                    </p>
                  </div>

                  <a
                    href={BOT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full rounded-2xl bg-muted/60 hover:bg-brand hover:text-white border border-border/80 px-3 py-2 text-xs font-bold text-foreground flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <Download className="size-3.5" /> Download on Bot <ExternalLink className="size-3 opacity-60" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default FeedPage;
