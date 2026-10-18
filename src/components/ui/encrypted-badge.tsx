"use client";

import React from "react";

export default function EncryptedBadge({
  firstName,
  status,
}: {
  firstName?: string;
  status: "signed-up" | "signed-out";
}) {
  const name = firstName?.toUpperCase() ?? "USER";
  const label =
    status === "signed-up" ? `ACCESS_GRANTED::${name}` : `SESSION_CLOSED::${name}`;

  return (
    <div className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/8 px-4 py-2 backdrop-blur-xl shadow-[0_12px_40px_rgba(2,6,23,0.25)]">
      <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.85)]" />
      <span className="text-xs font-mono uppercase tracking-wider text-white/85">
        {label}
      </span>
    </div>
  );
}
