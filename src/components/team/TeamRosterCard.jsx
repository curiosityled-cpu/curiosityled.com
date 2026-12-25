/**
 * TeamRosterCard — Combined Team roster + at-risk signals card.
 * Mirrors the Talent Scorecard design: accent bar, collapsible header,
 * at-risk sub-card, and roster list sub-card.
 */
import React, { useState } from "react";
import { Users, AlertTriangle, ChevronUp, ChevronDown, Maximize2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";

export default function TeamRosterCard({
  count,
  atRisk = [],
  onExpand,
  children,
}) {
  const [cardExpanded, setCardExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_team_roster"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [atRiskExpanded, setAtRiskExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_team_roster_atrisk"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });

  const persist = (key, setter) => (v) => { setter(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };

  return (
    <LeadCard padded={false} className="overflow-hidden">
      {/* Accent bar */}
      <div className="h-0.5 w-full" style={{ backgroundColor: '#0202ff' }} />

      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3.5">
        <button
          onClick={() => persist("cl_collapse_team_roster", setCardExpanded)(!cardExpanded)}
          className="flex items-center gap-2.5 flex-1 min-w-0 text-left group"
        >
          <Users className="w-4 h-4 text-[#0202ff] flex-shrink-0" />
          <p className="text-sm font-semibold text-[var(--ld-text)] flex-1 group-hover:opacity-80 transition-opacity">
            Team · {count}
          </p>
          {cardExpanded
            ? <ChevronUp className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
            : <ChevronDown className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />}
        </button>
        {onExpand && (
          <button
            onClick={onExpand}
            className="flex items-center gap-1 rounded border border-[var(--ld-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ld-muted)] transition-colors hover:bg-[var(--ld-accent-soft)] hover:text-[var(--ld-accent)]"
            aria-label="Open the whole team at full size"
          >
            <Maximize2 className="w-3 h-3" /> Expand
          </button>
        )}
      </div>

      {/* Content */}
      {cardExpanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-[var(--ld-border)] pt-4">
          {/* At-risk block */}
          {atRisk.length > 0 && (
            <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
              <button
                className="flex items-center justify-between w-full text-left"
                onClick={() => persist("cl_collapse_team_roster_atrisk", setAtRiskExpanded)(!atRiskExpanded)}
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    At-risk signals · {atRisk.length}
                  </p>
                </div>
                {atRiskExpanded
                  ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
              </button>
              {atRiskExpanded && (
                <div className="mt-3 space-y-2">
                  {atRisk.map((r) => (
                    <div key={r.email} className="flex items-start gap-2 px-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-card-foreground">{r.full_name || r.email}</p>
                        <p className="text-xs text-muted-foreground">{r.reasons.join(" · ")}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Roster / subtree block */}
          <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
            {children}
          </div>
        </div>
      )}
    </LeadCard>
  );
}