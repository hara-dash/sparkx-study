import { useEffect, useRef, useState, type PointerEvent } from "react";

/** Shared storage keys for a floating button: `${id}-hidden`, `${id}-pos`, event `${id}-change`. */
export function setFabHidden(id: string, hidden: boolean) {
  localStorage.setItem(`${id}-hidden`, hidden ? "1" : "0");
  if (!hidden) localStorage.removeItem(`${id}-pos`);
  window.dispatchEvent(new Event(`${id}-change`));
}

export function useFabHidden(id: string) {
  const [hidden, set] = useState(false);
  useEffect(() => {
    const sync = () => set(localStorage.getItem(`${id}-hidden`) === "1");
    sync();
    window.addEventListener(`${id}-change`, sync);
    return () => window.removeEventListener(`${id}-change`, sync);
  }, [id]);
  return hidden;
}

type Pos = { x: number; y: number };
const SIZE = 56;

function clamp(p: Pos, w = SIZE, h = SIZE): Pos {
  return {
    x: Math.min(Math.max(8, p.x), window.innerWidth - w - 8),
    y: Math.min(Math.max(8, p.y), window.innerHeight - h - 8),
  };
}
const inZone = (x: number, y: number) => Math.hypot(x - window.innerWidth / 2, y - (window.innerHeight - 56)) < 56;

/**
 * Drag-to-move floating button. Tap = onTap. Drop on the ✕ zone = hide (restore via setFabHidden(id, false)).
 * Position is kept per device in localStorage.
 */
export function useFloatingDrag(id: string, onTap: () => void, onHide?: () => void) {
  const hidden = useFabHidden(id);
  const [pos, setPos] = useState<Pos | null>(null);
  const [dragging, setDragging] = useState(false);
  const [overZone, setOverZone] = useState(false);
  const drag = useRef<{ dx: number; dy: number; sx: number; sy: number; w: number; h: number; moved: boolean } | null>(null);

  useEffect(() => {
    const load = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(`${id}-pos`) ?? "null") as Pos | null;
        setPos(saved && typeof saved.x === "number" ? clamp(saved) : null);
      } catch {
        setPos(null);
      }
    };
    load();
    const onResize = () => setPos((p) => (p ? clamp(p) : p));
    window.addEventListener(`${id}-change`, load);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener(`${id}-change`, load);
      window.removeEventListener("resize", onResize);
    };
  }, [id]);

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, w: r.width, h: r.height, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
      d.moved = true;
      setDragging(true);
      setOverZone(inZone(e.clientX, e.clientY));
      setPos(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }, d.w, d.h));
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      drag.current = null;
      setDragging(false);
      setOverZone(false);
      if (!d?.moved) return onTap();
      if (inZone(e.clientX, e.clientY)) {
        localStorage.removeItem(`${id}-pos`);
        setPos(null);
        setFabHidden(id, true);
        onHide?.();
        return;
      }
      const next = clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }, d.w, d.h);
      localStorage.setItem(`${id}-pos`, JSON.stringify(next));
    },
    onPointerCancel: () => {
      drag.current = null;
      setDragging(false);
      setOverZone(false);
    },
  };

  return { hidden, pos, dragging, overZone, handlers, style: pos ? { left: pos.x, top: pos.y } : undefined };
}

/** The ✕ drop target shown at the bottom while a floating button is being dragged. */
export function RemoveZone({ show, over }: { show: boolean; over: boolean }) {
  if (!show) return null;
  return (
    <div
      className={`pointer-events-none fixed bottom-6 left-1/2 z-[85] grid size-16 -translate-x-1/2 place-items-center rounded-full border-2 border-dashed text-xl transition ${over ? "scale-125 border-brand bg-brand text-brand-foreground" : "border-cream bg-ink/80 text-cream"}`}
      aria-hidden
    >
      ✕
    </div>
  );
}
