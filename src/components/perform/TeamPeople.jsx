/**
 * TeamPeople — who is in the leader's team, drawn as its reporting line.
 *
 * Two kinds of people sit in one reporting line: registered members, who carry
 * goals and weekly check-ins, and roster-only frontline staff, who never log in
 * but do check in daily. Both are nodes in the same chart, nested under the
 * manager they report to, because a manager's team is the people who report to
 * them, not the people who happen to have an account.
 */
import React, { useState } from "react";
import { AlertTriangle, Maximize2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import TeamTree from "@/components/team/TeamTree";
import TeamTreeExpandDialog from "@/components/team/TeamTreeExpandDialog";

function daysAgo(value) {
  const day = value ? String(value).slice(0, 10) : null;
  if (!day) return "No check-in on record";
  const then = new Date(`${day}T12:00:00`).getTime();
  const days = Math.round((Date.now() - then) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Checked in today";
  if (days === 1) return "Checked in yesterday";
  return `Last check-in ${days} days ago`;
}

export default function TeamPeople({ rollup }) {
  const [expanded, setExpanded] = useState(false);
  const hierarchy = rollup?.hierarchy || [];
  const members = rollup?.members || [];
  const frontline = rollup?.frontline_members || [];
  const atRisk = new Set((rollup?.at_risk || []).map((row) => row.email));

  // A scope that withholds the tree (aggregated detail) still lists its people,
  // so they are drawn as a flat line under the leader rather than not at all.
  const nodes = hierarchy.length
    ? hierarchy
    : [
        ...members.map((member) => ({
          email: member.email,
          full_name: member.full_name || member.email,
          current_role: [member.current_role, member.app_role].filter(Boolean).join(" · "),
          parent_email: null,
          depth: 0,
          is_frontline: false,
          at_risk: atRisk.has(member.email),
          checkins: member.checkins || {},
        })),
        ...frontline.map((person) => ({
          email: person.email,
          full_name: person.name || person.email,
          current_role: [person.job_title, person.team].filter(Boolean).join(" · "),
          parent_email: null,
          depth: 0,
          is_frontline: true,
          at_risk: false,
          checkins: { last_submitted: person.last_check_in_at || null },
        })),
      ];

  if (nodes.length === 0) {
    return (
      <LeadCard>
        <p className="text-sm font-semibold text-[var(--ld-text)]">Nobody reports to you yet</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
          Your team appears here once people are given you as their manager, or frontline staff
          are aligned to you in the roster.
        </p>
      </LeadCard>
    );
  }

  const directs = nodes.filter((node) => !node.parent_email).length;
  const rollupSize = Math.max(0, nodes.length - directs);

  const signals = (node) => (
    <>
      {node.at_risk && (
        <span className="hidden items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 sm:inline-flex">
          <AlertTriangle className="h-2.5 w-2.5" /> Needs attention
        </span>
      )}
      <span className="whitespace-nowrap text-[11px] text-[var(--ld-muted)]">
        {daysAgo(node.checkins?.last_submitted || node.last_check_in_at)}
      </span>
    </>
  );

  return (
    <LeadCard padded={false} className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--ld-border)] px-4 py-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--ld-muted)]">
          Reporting line
        </p>
        <div className="flex items-center gap-2">
          <p className="text-[10px] text-[var(--ld-muted)]">
            {directs} {directs === 1 ? "direct" : "directs"}
            {rollupSize > 0 ? ` · ${rollupSize} in rollup` : ""}
          </p>
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-1 rounded border border-[var(--ld-border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ld-muted)] transition-colors hover:bg-[var(--ld-accent-soft)] hover:text-[var(--ld-accent)]"
            aria-label="Open your team at full size"
          >
            <Maximize2 className="h-3 w-3" /> Expand
          </button>
        </div>
      </div>
      <div className="px-3 py-1.5">
        <TeamTree nodes={nodes} signals={signals} controls />
      </div>

      <TeamTreeExpandDialog
        open={expanded}
        onOpenChange={setExpanded}
        title="Your team"
        subtitle={`${nodes.length} ${nodes.length === 1 ? "person" : "people"} in your reporting line, with their latest check-in.`}
        nodes={nodes}
        signals={signals}
        empty="Your team appears here once people are given you as their manager."
      />
    </LeadCard>
  );
}