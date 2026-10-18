"use client";

import React from "react";

export default function GlassyCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/20 bg-white/6 p-6 backdrop-blur-xl shadow-[0_20px_60px_rgba(15,23,42,0.18)]">
      {children}
    </div>
  );
}
