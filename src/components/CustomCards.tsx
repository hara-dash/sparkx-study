import { useState } from "react";
import { useConfig, type CustomCard } from "@/lib/app-config";
import { useEditing } from "@/lib/studio";
import { useSaveConfig } from "@/lib/save-config";
import { Button } from "@/components/ui/button";
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Link } from "@tanstack/react-router";

const COLOR_MAP: Record<
  NonNullable<CustomCard["color"]>,
  { bg: string; text: string; btn: string }
> = {
  brand: { bg: "bg-brand", text: "text-brand-foreground", btn: "bg-white text-neutral-900 hover:bg-white/90" },
  ink: { bg: "bg-ink", text: "text-cream", btn: "bg-brand text-brand-foreground hover:bg-brand/90" },
  accent: { bg: "bg-accent", text: "text-accent-foreground", btn: "bg-neutral-900 text-white hover:bg-neutral-800" },
  mint: { bg: "bg-mint", text: "text-neutral-900", btn: "bg-neutral-900 text-white hover:bg-neutral-800" },
  card: { bg: "bg-card", text: "text-card-foreground", btn: "bg-brand text-brand-foreground hover:bg-brand/90" },
};

export function CustomCards({
  place,
}: {
  place: "focus" | "hub" | "materials";
}) {
  const { cards } = useConfig();
  const editing = useEditing();
  const save = useSaveConfig(true);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [editingCard, setEditingCard] = useState<CustomCard | null>(null);

  const pageCards = cards.filter((c) => (editing ? c.place === place : c.on && c.place === place));

  if (!pageCards.length && !editing) return null;

  const updateCard = (id: string, patch: Partial<CustomCard>) => {
    const next = cards.map((c) => (c.id === id ? { ...c, ...patch } : c));
    save.mutate({ key: "cards", value: next });
  };

  const moveCard = (id: string, direction: -1 | 1) => {
    const list = [...cards];
    const index = list.findIndex((c) => c.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target]!;
    list[target] = temp!;
    save.mutate({ key: "cards", value: list });
  };

  const reorderTo = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    const list = [...cards];
    const fromIdx = list.findIndex((c) => c.id === sourceId);
    const toIdx = list.findIndex((c) => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    if (moved) {
      list.splice(toIdx, 0, moved);
      save.mutate({ key: "cards", value: list });
    }
  };

  const deleteCard = (id: string) => {
    const next = cards.filter((c) => c.id !== id);
    save.mutate({ key: "cards", value: next });
  };

  const addCard = () => {
    const newCard: CustomCard = {
      id: crypto.randomUUID(),
      title: "New Action Element",
      body: "Short description or helpful study shortcut",
      place,
      buttonLabel: "Explore Now",
      url: "/materials",
      on: true,
      size: "normal",
      color: "brand",
    };
    save.mutate({ key: "cards", value: [...cards, newCard] });
  };

  return (
    <div className="space-y-3">
      {editing && (
        <div className="flex items-center justify-between rounded-2xl bg-ink/5 p-2 px-3 border border-ink/10">
          <span className="font-display text-xs font-bold text-ink/70">
            Action Buttons & Cards ({place} page)
          </span>
          <Button
            size="sm"
            onClick={addCard}
            className="rounded-xl bg-brand text-xs font-bold text-white h-7 shadow-sm"
          >
            <Plus className="mr-1 size-3.5" /> Add Button / Card
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {pageCards.map((c, idx) => {
          const colorKey = c.color || "brand";
          const theme = COLOR_MAP[colorKey] ?? COLOR_MAP.brand;
          const size = c.size || "normal";
          const isFull = size === "full" || size === "large";
          const isCompact = size === "compact";
          const isExternal = c.url?.startsWith("http://") || c.url?.startsWith("https://");

          return (
            <div
              key={c.id}
              draggable={editing}
              onDragStart={(e) => {
                if (!editing) return;
                e.dataTransfer.setData("text/plain", c.id);
                setDraggedId(c.id);
              }}
              onDragEnd={() => setDraggedId(null)}
              onDragOver={(e) => {
                if (!editing || !draggedId || draggedId === c.id) return;
                e.preventDefault();
              }}
              onDrop={(e) => {
                if (!editing) return;
                e.preventDefault();
                const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
                if (sourceId && sourceId !== c.id) {
                  reorderTo(sourceId, c.id);
                }
              }}
              className={`relative rounded-3xl p-5 shadow-sm transition-all ${
                isFull ? "sm:col-span-2" : "sm:col-span-1"
              } ${theme.bg} ${theme.text} ${
                editing
                  ? "ring-2 ring-dashed ring-brand hover:scale-[1.01]"
                  : ""
              } ${!c.on ? "opacity-50 grayscale" : ""}`}
            >
              {/* Owner Edit Bar on top of Card */}
              {editing && (
                <div className="mb-3 flex items-center justify-between rounded-xl bg-ink/90 p-1.5 px-2 text-cream backdrop-blur">
                  <div className="flex items-center gap-1.5">
                    <div className="cursor-grab text-muted-foreground hover:text-cream">
                      <GripVertical className="size-4 text-accent" />
                    </div>
                    <span className="font-mono text-[10px] font-bold">#{idx + 1}</span>
                    <span className="text-[10px] uppercase font-bold text-accent">
                      {size} · {colorKey}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setEditingCard(c)}
                      className="size-6 text-cream hover:bg-white/20"
                      title="Edit details"
                    >
                      <Pencil className="size-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => moveCard(c.id, -1)}
                      className="size-6 text-cream hover:bg-white/20"
                    >
                      <ArrowUp className="size-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === pageCards.length - 1}
                      onClick={() => moveCard(c.id, 1)}
                      className="size-6 text-cream hover:bg-white/20"
                    >
                      <ArrowDown className="size-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => updateCard(c.id, { on: !c.on })}
                      className="size-6 text-cream hover:bg-white/20"
                    >
                      {c.on ? <Eye className="size-3" /> : <EyeOff className="size-3 text-rose-300" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteCard(c.id)}
                      className="size-6 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Card Content */}
              <div className={`${isCompact ? "flex items-center justify-between gap-3" : "space-y-2"}`}>
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-display font-bold break-words ${
                      size === "large" ? "text-xl sm:text-2xl" : "text-base"
                    }`}
                  >
                    {c.title}
                  </p>
                  {c.body && !isCompact && (
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs opacity-85">
                      {c.body}
                    </p>
                  )}
                </div>

                {/* Card Button */}
                {c.url && c.buttonLabel && (
                  <div className={isCompact ? "shrink-0" : "pt-2"}>
                    {isExternal ? (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 font-display text-xs font-black shadow-sm transition active:scale-95 ${theme.btn}`}
                      >
                        {c.buttonLabel}
                        <ExternalLink className="size-3 opacity-70" />
                      </a>
                    ) : (
                      <Link
                        to={c.url as any}
                        className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 font-display text-xs font-black shadow-sm transition active:scale-95 ${theme.btn}`}
                      >
                        {c.buttonLabel} →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Card Modal */}
      {editingCard && (
        <Dialog open={true} onOpenChange={(open) => !open && setEditingCard(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Action Button / Card</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs font-bold">
              <div>
                <label className="text-muted-foreground">Title</label>
                <input
                  value={editingCard.title}
                  maxLength={60}
                  onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border p-2.5 bg-background text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-muted-foreground">Subtitle / Text</label>
                <textarea
                  value={editingCard.body}
                  maxLength={300}
                  rows={2}
                  onChange={(e) => setEditingCard({ ...editingCard, body: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-border p-2 bg-background text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground">Button Label</label>
                  <input
                    value={editingCard.buttonLabel}
                    maxLength={24}
                    onChange={(e) => setEditingCard({ ...editingCard, buttonLabel: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-border p-2 bg-background text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground">URL Target</label>
                  <input
                    value={editingCard.url}
                    onChange={(e) => setEditingCard({ ...editingCard, url: e.target.value })}
                    placeholder="/materials or https://..."
                    className="mt-1 w-full rounded-xl border border-border p-2 bg-background text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-muted-foreground">Element Size</label>
                  <select
                    value={editingCard.size || "normal"}
                    onChange={(e) => setEditingCard({ ...editingCard, size: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-border p-2 bg-background text-xs capitalize"
                  >
                    <option value="compact">Compact Banner</option>
                    <option value="normal">Standard Card</option>
                    <option value="half">Half Width (50%)</option>
                    <option value="full">Full Width (100%)</option>
                    <option value="large">Hero Spotlight</option>
                  </select>
                </div>
                <div>
                  <label className="text-muted-foreground">Color Theme</label>
                  <select
                    value={editingCard.color || "brand"}
                    onChange={(e) => setEditingCard({ ...editingCard, color: e.target.value as any })}
                    className="mt-1 w-full rounded-xl border border-border p-2 bg-background text-xs capitalize"
                  >
                    <option value="brand">Brand Coral</option>
                    <option value="ink">Deep Ink</option>
                    <option value="accent">Accent Amber</option>
                    <option value="mint">Mint Green</option>
                    <option value="card">Clean Card</option>
                  </select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => {
                  updateCard(editingCard.id, editingCard);
                  setEditingCard(null);
                }}
                className="rounded-xl bg-brand font-bold text-xs text-white"
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
