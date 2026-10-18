"use client";

import React from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  variant?: "sketch" | "invert";
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
};

export default function MagneticButton({
  children,
  variant = "sketch",
  className,
  onClick,
}: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tx = useTransform(x, (v) => `${v * 0.08}px`);
  const ty = useTransform(y, (v) => `${v * 0.04}px`);

  function handleMove(e: React.PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const cx = e.clientX - (rect.left + rect.width / 2);
    const cy = e.clientY - (rect.top + rect.height / 2);
    x.set(cx);
    y.set(cy);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  const base =
    "relative overflow-hidden rounded-md transition-transform duration-200 ease-out select-none";
  const sketch =
    "px-4 py-2 text-sm border border-black bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]";
  const invert =
    "px-8 py-2 text-sm font-bold bg-teal-500 text-white border-2 border-transparent hover:bg-white hover:text-black hover:border-teal-500";

  return (
    <motion.button
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={onClick}
      style={{ translateX: tx, translateY: ty }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(base, variant === "sketch" ? sketch : invert, className)}
    >
      <span className="relative z-10">{children}</span>
    </motion.button>
  );
}
