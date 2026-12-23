/**
 * TeamReadLine — one quiet line of the team's numbers, for cards that are
 * otherwise about the person reading them. Nothing renders when the viewer has
 * no team, so a personal page looks exactly as it did.
 */
import React from "react";
import { Users } from "lucide-react";

export default function TeamReadLine({ items = [], className = "" }) {
  const visible = (items || []).filter(
    (i) => i && i.value !== null && i.value !== undefined && i.value !== ""
  );
  if (visible.length === 0) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-muted/40 px-3 py-2 ${className}`}
    >
      <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        <Users className="w-3 h-3" /> Your team
      </span>
      {visible.map((item) => (
        <span key={item.label} className="text-[11px] text-foreground">
          <span className="font-semibold">{item.value}</span>{" "}
          <span className="text-muted-foreground">{item.label}</span>
        </span>
      ))}
    </div>
  );
}