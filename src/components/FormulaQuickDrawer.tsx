import React, { useState, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BookOpen, Search, Copy, Check, Sparkles, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FORMULA_VAULT, FormulaItem } from "@/components/materials/FormulaSheetsDeck";

interface FormulaQuickDrawerProps {
  triggerClassName?: string;
  triggerVariant?: "default" | "outline" | "ghost" | "secondary";
  triggerLabel?: string;
  showIconOnly?: boolean;
}

export function FormulaQuickDrawer({
  triggerClassName = "",
  triggerVariant = "outline",
  triggerLabel = "Formulas",
  showIconOnly = false,
}: FormulaQuickDrawerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState<"All" | "Physics" | "Chemistry" | "Mathematics">("All");
  const [highYieldOnly, setHighYieldOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return FORMULA_VAULT.filter((item) => {
      if (subject !== "All" && item.subject !== subject) return false;
      if (highYieldOnly && !item.highYield) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.formula.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [search, subject, highYieldOnly]);

  const handleCopy = (item: FormulaItem) => {
    navigator.clipboard.writeText(item.formula);
    setCopiedId(item.id);
    toast.success(`Copied: ${item.name}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant={triggerVariant}
          size="sm"
          className={`rounded-2xl font-bold text-xs gap-1.5 shadow-xs cursor-pointer ${triggerClassName}`}
          title="Open Quick Formula Reference"
        >
          <BookOpen className="size-3.5 text-brand" />
          {!showIconOnly && <span>{triggerLabel}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md p-0 flex flex-col bg-background border-l border-border shadow-2xl z-[150]"
      >
        {/* Drawer Header */}
        <SheetHeader className="p-4 sm:p-5 border-b border-border/60 shrink-0 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-brand/10 text-brand">
                <BookOpen className="size-4" />
              </span>
              <div>
                <SheetTitle className="text-base font-black tracking-tight text-foreground">
                  Formula Quick-Drawer
                </SheetTitle>
                <p className="text-[11px] font-semibold text-muted-foreground">
                  High-Yield Revision & Constants
                </p>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search equations, topics, names..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-8 pl-8 pr-7 text-xs rounded-xl bg-muted/40 border border-border/60 placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand text-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Subject Filter Pills */}
          <div className="flex items-center gap-1.5 pt-1 overflow-x-auto scrollbar-none">
            {(["All", "Physics", "Chemistry", "Mathematics"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(s)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 transition ${
                  subject === s
                    ? "bg-brand text-white shadow-xs"
                    : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {s}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setHighYieldOnly((v) => !v)}
              className={`px-2 py-1 rounded-xl text-[11px] font-black shrink-0 transition flex items-center gap-1 ${
                highYieldOnly
                  ? "bg-amber-500/20 text-amber-500 border border-amber-500/40"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="size-3" />
              <span>High Yield</span>
            </button>
          </div>
        </SheetHeader>

        {/* Formula Cards Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border/70 bg-card p-3.5 shadow-xs space-y-2.5 hover:border-brand/40 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                      {item.subject}
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      • {item.topic}
                    </span>
                    {item.highYield && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-500 border border-amber-500/30">
                        ⚡ High Yield
                      </span>
                    )}
                  </div>
                  <h4 className="font-display font-black text-xs text-foreground mt-1">
                    {item.name}
                  </h4>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(item)}
                  className="size-7 p-0 shrink-0 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
                  title="Copy formula"
                >
                  {copiedId === item.id ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </Button>
              </div>

              {/* Equation Box (Horizontally Scrollable so equations never clip) */}
              <div className="overflow-x-auto scrollbar-none rounded-xl border border-brand/20 bg-brand/5 dark:bg-brand/10 p-2.5 font-mono text-xs font-bold text-foreground">
                <div className="whitespace-nowrap">{item.formula}</div>
              </div>

              {/* Notes */}
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Tip: </span>
                {item.notes}
              </p>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="p-8 text-center space-y-1">
              <BookOpen className="size-6 mx-auto text-muted-foreground" />
              <p className="text-xs font-bold text-foreground">No formulas found</p>
              <p className="text-[11px] text-muted-foreground">Try clearing search or filters</p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
