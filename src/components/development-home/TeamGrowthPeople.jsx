/**
 * TeamGrowthPeople — everyone in the reporting line and where their development
 * stands, drawn as the same reporting tree the Team surface uses, so a leader
 * reads one shape everywhere: their directs at the top, the rollup nested
 * beneath them.
 */
import React, { useState } from "react";
import { Maximize2, Users } from "lucide-react";
import { DevEmpty, DevRowsSkeleton } from "./DevSection";
import TeamTree from "@/components/team/TeamTree";
import TeamGrowthExpandDialog from "./TeamGrowthExpandDialog";
import { GrowthSignals, PersonRow } from "./GrowthPersonRow";

export default function TeamGrowthPeople({ nodes = [], people = [], loading = false }) {
  const [expanded, setExpanded] = useState(false);

  if (loading) return <DevRowsSkeleton rows={4} />;

  if (!nodes.length && !people.length) {
    return (
      <DevEmpty
        icon={Users}
        title="No one reports to you yet"
        text="When people join your reporting line, their journeys, courses and assessments appear here."
      />
    );
  }

  const directs = nodes.length
    ? nodes.filter((node) => !node.parent_email).length
    : people.length;

  return (
    <div className="rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-panel)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--pf-soft-border)] px-3 py-1.5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--pf-muted)]">
          {nodes.length ? "Reporting line" : "Everyone in scope"}
        </p>
        <div className="flex items-center gap-2">
          <p className="text-[10px] text-[var(--pf-muted)]">
            {directs} {directs === 1 ? "direct" : "directs"}
          </p>
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-1 rounded border border-[var(--pf-soft-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pf-muted)] transition-colors hover:bg-[var(--pf-soft-hover)] hover:text-[var(--pf-accent)]"
            aria-label="Open growth by person at full size"
          >
            <Maximize2 className="h-3 w-3" /> Expand
          </button>
        </div>
      </div>

      <div className="max-h-[440px] overflow-y-auto px-2 py-1.5 pr-1">
        {nodes.length ? (
          <TeamTree
            nodes={nodes}
            signals={(node) => <GrowthSignals node={node} />}
            controls
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {people.map((person) => (
              <PersonRow key={person.email} person={person} />
            ))}
          </ul>
        )}
      </div>

      <TeamGrowthExpandDialog
        open={expanded}
        onOpenChange={setExpanded}
        nodes={nodes}
        people={people}
      />
    </div>
  );
}