import { createContext, useContext, useState, type ReactNode } from "react";
import {
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Pencil,
  Check,
  GripVertical,
  RotateCcw,
  LayoutGrid,
} from "lucide-react";
import { useIsAdmin } from "@/lib/auth";
import { useConfig, useConfigKey } from "@/lib/app-config";
import { useSaveConfig } from "@/lib/save-config";
import { Button } from "@/components/ui/button";
import { useFloatingDrag, RemoveZone, setFabHidden } from "@/components/FloatingDrag";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Link } from "@tanstack/react-router";

export const BLOCKS: Record<string, { id: string; label: string }[]> = {
  focus: [
    { id: "focus.plan", label: "Today's plan" },
    { id: "focus.room", label: "Focus room" },
    { id: "focus.social", label: "Circles & Community" },
    { id: "focus.insights", label: "Insights" },
    { id: "focus.countdown", label: "Exam countdown" },
    { id: "focus.support", label: "Support & motivation" },
    { id: "focus.custom_cards", label: "Action Buttons & Custom Cards" },
  ],
  hub: [
    { id: "hub.summary", label: "Summary" },
    { id: "hub.revision", label: "Revision" },
    { id: "hub.subjects", label: "Subjects & chapters" },
    { id: "hub.custom_cards", label: "Action Buttons & Custom Cards" },
  ],
  you: [
    { id: "you.profile", label: "Profile card" },
    { id: "you.streak", label: "Streak Shield Vault" },
  ],
  materials: [
    { id: "materials.bot", label: "Resource Desk Banner" },
    { id: "materials.list", label: "Materials Library" },
    { id: "materials.maker", label: "Message the Maker" },
  ],
};

type Span = "full" | "twothirds" | "half" | "third";
export type Layout = {
  order: Record<string, string[]>;
  hidden: string[];
  span: Record<string, Span>;
};

const SPAN: Record<Span, string> = {
  full: "md:col-span-6",
  twothirds: "md:col-span-4",
  half: "md:col-span-3",
  third: "md:col-span-2",
};

const SPAN_CHIPS: { key: Span; label: string }[] = [
  { key: "third", label: "1/3" },
  { key: "half", label: "1/2" },
  { key: "twothirds", label: "2/3" },
  { key: "full", label: "Full" },
];

const Ctx = createContext<{
  editing: boolean;
  setEditing: (v: boolean) => void;
  draggedBlock: string | null;
  setDraggedBlock: (id: string | null) => void;
}>({
  editing: false,
  setEditing: () => {},
  draggedBlock: null,
  setDraggedBlock: () => {},
});

export const useEditing = () => useContext(Ctx).editing;
export const useStudio = () => useContext(Ctx);

export const EDIT_FAB_ID = "studio-edit";

export function EditAppFab({
  editing,
  toggle,
  stop,
}: {
  editing: boolean;
  toggle: () => void;
  stop: () => void;
}) {
  const f = useFloatingDrag(EDIT_FAB_ID, toggle, stop);

  // If accidentally hidden in local storage, allow admin to still recover it
  return (
    <>
      <Button
        {...f.handlers}
        style={f.style}
        aria-pressed={editing}
        title="Tap to toggle Edit App Mode · Drag to reposition"
        className={`fixed z-50 touch-none rounded-full shadow-xl transition-all font-bold ${
          f.dragging ? "scale-105" : ""
        } ${
          f.pos ? "" : "bottom-24 left-3 md:bottom-5 md:left-5"
        } ${
          editing
            ? "bg-brand text-white ring-4 ring-brand/30 shadow-brand/40"
            : "bg-ink text-cream hover:bg-ink/90 ring-2 ring-cream/20"
        }`}
        size="sm"
      >
        {editing ? (
          <>
            <Check className="mr-1.5 size-4" /> Done editing
          </>
        ) : (
          <>
            <Pencil className="mr-1.5 size-4 text-accent" /> Edit app
          </>
        )}
      </Button>
      <RemoveZone show={f.dragging} over={f.overZone} />
    </>
  );
}

/** Docked Studio Control Toolbar shown at the bottom of the screen while in Edit Mode */
function DockedStudioToolbar({ onDone }: { onDone: () => void }) {
  const save = useSaveConfig(true);
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl bg-ink/95 px-4 py-2.5 text-cream shadow-2xl backdrop-blur ring-1 ring-white/10 max-w-[95vw] overflow-x-auto">
      <div className="flex items-center gap-2 mr-1">
        <span className="size-2 rounded-full bg-brand animate-pulse" />
        <span className="font-display text-xs font-black tracking-wide text-brand">
          STUDIO EDIT MODE
        </span>
      </div>

      <div className="h-4 w-px bg-white/20" />

      <Link
        to="/owner"
        search={{ tab: "layout" }}
        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-cream hover:bg-white/20 transition whitespace-nowrap"
      >
        <LayoutGrid className="size-3.5 text-accent" /> Layout Studio →
      </Link>

      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          save.mutate({ key: "layout", value: { order: {}, span: {}, hidden: [] } });
        }}
        disabled={save.isPending}
        className="rounded-xl px-2.5 py-1 text-xs text-cream/75 hover:text-cream hover:bg-white/10 h-7"
        title="Reset all blocks to factory positions"
      >
        <RotateCcw className="size-3 mr-1" /> Reset Layout
      </Button>

      <div className="h-4 w-px bg-white/20" />

      <Button
        size="sm"
        onClick={onDone}
        className="rounded-xl bg-brand px-3 py-1 text-xs font-extrabold text-white hover:bg-brand/90 h-7 shadow-sm"
      >
        <Check className="size-3.5 mr-1" /> Done
      </Button>
    </div>
  );
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const admin = useIsAdmin();
  const [on, setOn] = useState(false);
  const [draggedBlock, setDraggedBlock] = useState<string | null>(null);

  const editing = admin && on;

  return (
    <Ctx.Provider
      value={{
        editing,
        setEditing: setOn,
        draggedBlock,
        setDraggedBlock,
      }}
    >
      {children}

      {admin && (
        <EditAppFab
          editing={editing}
          toggle={() => setOn((v) => !v)}
          stop={() => setOn(false)}
        />
      )}

      {editing && <DockedStudioToolbar onDone={() => setOn(false)} />}
    </Ctx.Provider>
  );
}

export const OwnerFloatingStudioFAB = EditAppFab;

export function useLayout(): Layout {
  const raw = useConfigKey<Partial<Layout>>("layout", {});
  return {
    order: raw.order ?? {},
    hidden: Array.isArray(raw.hidden) ? raw.hidden : [],
    span: (raw.span ?? {}) as Record<string, Span>,
  };
}

export function fullOrder(page: string, saved?: string[]) {
  const all = (BLOCKS[page] ?? []).map((b) => b.id);
  const kept = [...new Set((Array.isArray(saved) ? saved : []).filter((id) => all.includes(id)))];
  return [...kept, ...all.filter((id) => !kept.includes(id))];
}

export function BlockGroup({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid grid-cols-1 gap-4 md:grid-cols-6 md:gap-6 ${className}`}>
      {children}
    </div>
  );
}

function useBlockControls(id: string, page: string) {
  const ctx = useStudio();
  const editing = ctx.editing;
  const layout = useLayout();
  const save = useSaveConfig(true);
  const order = fullOrder(page, layout.order[page]);
  const hidden = layout.hidden.includes(id);
  const rawSpan = layout.span[id];
  const span: Span = rawSpan && rawSpan in SPAN ? rawSpan : "full";

  const write = (next: Partial<Layout>) =>
    save.mutate({ key: "layout", value: { ...layout, ...next } });

  const move = (d: -1 | 1) => {
    const i = order.indexOf(id);
    const j = i + d;
    const current = order[i];
    const neighbor = order[j];
    if (!current || !neighbor) return;
    const next = [...order];
    next[i] = neighbor;
    next[j] = current;
    write({ order: { ...layout.order, [page]: next } });
  };

  const reorderTo = (targetId: string) => {
    if (targetId === id) return;
    const currentOrder = [...order];
    const fromIdx = currentOrder.indexOf(id);
    const toIdx = currentOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = currentOrder.splice(fromIdx, 1);
    if (moved) {
      currentOrder.splice(toIdx, 0, moved);
      write({ order: { ...layout.order, [page]: currentOrder } });
    }
  };

  const setSpan = (newSpan: Span) => {
    write({ span: { ...layout.span, [id]: newSpan } });
  };

  return {
    editing,
    hidden,
    span,
    order,
    pending: save.isPending,
    move,
    reorderTo,
    setSpan,
    toggle: () =>
      write({
        hidden: hidden
          ? layout.hidden.filter((x) => x !== id)
          : [...layout.hidden, id],
      }),
  };
}

/** Owner toolbar for a registered section with drag handle and direct width chips */
export function BlockBar({
  id,
  page,
  resizable = true,
}: {
  id: string;
  page: string;
  resizable?: boolean;
}) {
  const c = useBlockControls(id, page);
  const ctx = useStudio();
  if (!c.editing) return null;

  const friendlyName = BLOCKS[page]?.find((b) => b.id === id)?.label ?? id;

  return (
    <div className="relative z-20 mb-2 flex w-full flex-wrap items-center justify-between gap-1.5 rounded-2xl bg-ink p-2 text-cream shadow-md ring-1 ring-white/10">
      {/* Drag Grip & Label */}
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          className="cursor-grab text-muted-foreground hover:text-cream p-1 active:cursor-grabbing"
          title="Drag this card to reposition"
        >
          <GripVertical className="size-4 text-accent" />
        </div>
        <span className="truncate text-xs font-bold text-cream">
          {friendlyName}
        </span>
        {c.hidden && (
          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-300">
            Hidden
          </span>
        )}
      </div>

      {/* Direct Width Chips & Action Buttons */}
      <div className="flex items-center gap-1">
        {resizable && (
          <div className="flex items-center gap-0.5 rounded-xl bg-white/10 p-0.5 mr-1">
            {SPAN_CHIPS.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => c.setSpan(chip.key)}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-black transition ${
                  c.span === chip.key
                    ? "bg-brand text-white shadow-sm"
                    : "text-cream/70 hover:text-white"
                }`}
                title={`Set width to ${chip.label}`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        <Button
          title="Move up"
          aria-label={`Move up ${id}`}
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg text-cream hover:bg-white/10 hover:text-white"
          disabled={c.pending}
          onClick={() => c.move(-1)}
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          title="Move down"
          aria-label={`Move down ${id}`}
          variant="ghost"
          size="icon"
          className="size-7 rounded-lg text-cream hover:bg-white/10 hover:text-white"
          disabled={c.pending}
          onClick={() => c.move(1)}
        >
          <ArrowDown className="size-3.5" />
        </Button>
        <Button
          title={c.hidden ? "Show on page" : "Hide from page"}
          aria-label={`${c.hidden ? "Show" : "Hide"} ${id}`}
          variant="ghost"
          size="icon"
          className={`size-7 rounded-lg ${
            c.hidden ? "text-muted-foreground" : "text-brand hover:bg-brand/20"
          }`}
          disabled={c.pending}
          onClick={c.toggle}
        >
          {c.hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </Button>
      </div>
    </div>
  );
}

export function Block({
  id,
  page,
  children,
}: {
  id: string;
  page: string;
  children: ReactNode;
}) {
  const c = useBlockControls(id, page);
  const ctx = useStudio();
  const [isOver, setIsOver] = useState(false);

  if (c.hidden && !c.editing) return null;

  return (
    <div
      style={{ order: c.order.indexOf(id) }}
      draggable={c.editing}
      onDragStart={(e) => {
        if (!c.editing) return;
        e.dataTransfer.setData("text/plain", id);
        ctx.setDraggedBlock(id);
      }}
      onDragEnd={() => {
        ctx.setDraggedBlock(null);
        setIsOver(false);
      }}
      onDragOver={(e) => {
        if (!c.editing || !ctx.draggedBlock || ctx.draggedBlock === id) return;
        e.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e) => {
        if (!c.editing) return;
        e.preventDefault();
        setIsOver(false);
        const sourceId = e.dataTransfer.getData("text/plain") || ctx.draggedBlock;
        if (sourceId && sourceId !== id) {
          c.reorderTo(sourceId);
        }
      }}
      className={`relative min-w-0 col-span-1 ${SPAN[c.span]} transition-all ${
        c.editing
          ? "rounded-3xl p-1.5 ring-2 ring-dashed ring-brand/60 bg-brand/[0.02]"
          : ""
      } ${isOver ? "ring-4 ring-brand scale-[1.01] bg-brand/10" : ""} ${
        c.hidden ? "opacity-45 grayscale" : ""
      }`}
    >
      <BlockBar id={id} page={page} />
      {children}
    </div>
  );
}

export function T({ k, children }: { k: string; children: string }) {
  const editing = useEditing();
  const cfg = useConfig();
  const save = useSaveConfig(true);
  const text = cfg.text[k]?.trim() || children;
  const [draft, setDraft] = useState<string | null>(null);

  if (!editing) return <>{text}</>;

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        title="Edit text"
        className="cursor-text rounded px-1 outline-1 outline-dashed outline-accent hover:bg-accent/10"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            setDraft(text);
          }
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDraft(text);
        }}
      >
        {text}
      </span>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <DialogContent onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Edit text</DialogTitle>
          </DialogHeader>
          <input
            aria-label="Text"
            maxLength={200}
            value={draft ?? ""}
            onChange={(e) => setDraft(e.target.value)}
            className="rounded-lg border border-border bg-background p-2.5 text-sm font-semibold"
          />
          <DialogFooter>
            <Button
              disabled={save.isPending}
              onClick={(e) => {
                e.preventDefault();
                save.mutate(
                  { key: "text", value: { ...cfg.text, [k]: (draft ?? "").trim() } },
                  { onSuccess: () => setDraft(null) }
                );
              }}
            >
              Save text
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
