/**
 * TeamOverviewSection — the manager's quick team read on the Lead page.
 *
 * Pulse (how the team is doing), then the roster — the reporting tree itself,
 * frontline staff included — and the talent scorecard, all from the same
 * getTeamRollup payload the Team page uses.
 */
import React, { useState } from "react";
import TeamPulseHero from "@/components/team/TeamPulseHero";
import TeamExpandDialog from "@/components/team/TeamExpandDialog";
import TeamRosterCard from "@/components/team/TeamRosterCard";
import SubtreeCardGrid from "@/components/team/SubtreeCardGrid";
import TeamMemberRow from "@/components/team/TeamMemberRow";
import TeamHierarchyView from "@/components/team/TeamHierarchyView";
import TeamTalentScorecard from "@/components/team/TeamTalentScorecard";
import FrontlineStaffList from "@/components/team/FrontlineStaffList";

export default function TeamOverviewSection({ rollup }) {
  const [expanded, setExpanded] = useState(false);

  if (!rollup) return null;

  const members = rollup.members || [];
  const frontline = rollup.frontline_members || [];
  const subtreeCards = rollup.subtree_cards || [];
  const hierarchy = rollup.hierarchy || [];
  const atRisk = rollup.at_risk || [];
  const atRiskEmails = new Set(atRisk.map((r) => r.email));
  const detailLevel = rollup.detail_level || "full";
  const leaderLevel = rollup.leader_level || 1;
  const scopeSize = rollup.scope_size || 0;
  const isAggregatedOnly = detailLevel === "aggregated";
  const isSubtreeLevel = subtreeCards.length > 0 && leaderLevel >= 3;
  // The roster is the reporting tree. Only a scope that withholds individuals
  // (aggregated) or has no reporting lines yet falls back to the flat list.
  const showingTree = hierarchy.length > 0;

  const listContent = isSubtreeLevel ? (
    <SubtreeCardGrid subtreeCards={subtreeCards} level={leaderLevel} atRisk={atRisk} />
  ) : !isAggregatedOnly && members.length > 0 ? (
    <div className="divide-y divide-border">
      {members.map((m) => (
        <TeamMemberRow key={m.id || m.email} member={m} isAtRisk={atRiskEmails.has(m.email)} />
      ))}
    </div>
  ) : (
    <p className="px-4 py-6 text-xs text-muted-foreground text-center">
      No one reports to you yet.
    </p>
  );

  return (
    <div className="space-y-4">
      {/* Team Pulse — synthesized situational read */}
      {rollup.team_pulse && <TeamPulseHero rollup={rollup} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <TeamRosterCard
          count={showingTree ? hierarchy.length : isSubtreeLevel ? subtreeCards.length : members.length + frontline.length}
          atRisk={isAggregatedOnly ? [] : atRisk}
          onExpand={() => setExpanded(true)}
        >
          <div className="px-3 pt-3 pb-2.5 border-b border-border/70">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Roster
            </p>
          </div>
          {showingTree ? <TeamHierarchyView nodes={hierarchy} /> : listContent}
          {!showingTree && <FrontlineStaffList members={frontline} />}
        </TeamRosterCard>

        {/* Talent scorecard — team health and KPIs */}
        <TeamTalentScorecard
          aggregates={rollup.aggregates}
          kpis={rollup.aggregates?.kpis || []}
          teamSize={scopeSize}
        />
      </div>

      <TeamExpandDialog open={expanded} onOpenChange={setExpanded} rollup={rollup} />
    </div>
  );
}