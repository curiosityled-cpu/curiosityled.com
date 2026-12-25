/**
 * TeamExpandDialog — the whole team, read at full size.
 *
 * The roster card on the page is a summary: the reporting tree is clamped to a
 * scroll box and the hierarchy cards sit beneath it. This opens the same
 * reading in a large popup — the entire roster, every hierarchy card, and the
 * frontline staff who never log in — so nothing is cut off or scrolled past.
 */
import React from "react";
import { Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import TeamHierarchyView from "@/components/team/TeamHierarchyView";
import SubtreeCardGrid from "@/components/team/SubtreeCardGrid";
import FrontlineStaffList from "@/components/team/FrontlineStaffList";

function SectionHeading({ children }) {
  return (
    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
      {children}
    </p>
  );
}

export default function TeamExpandDialog({ open, onOpenChange, rollup }) {
  const hierarchy = rollup?.hierarchy || [];
  const subtreeCards = rollup?.subtree_cards || [];
  const frontline = rollup?.frontline_members || [];
  const atRisk = rollup?.at_risk || [];
  const leaderLevel = rollup?.leader_level || 1;
  const showingTree = hierarchy.length > 0;
  const total = showingTree
    ? hierarchy.length
    : subtreeCards.length || frontline.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[96vw] p-0 gap-0">
        <DialogHeader className="border-b border-border px-6 py-4 pr-12">
          <DialogTitle>Your team at full size</DialogTitle>
          <DialogDescription>
            {total > 0
              ? `${total} ${total === 1 ? "person" : "people"} in your reporting line — the whole roster, every hierarchy card, and each person's goals and score.`
              : "Nobody reports to you yet."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[80vh] space-y-6 overflow-y-auto px-6 py-5">
          {total === 0 && (
            <div className="py-10 text-center">
              <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Your team appears here once people are given you as their manager, or frontline
                staff are aligned to you in the roster.
              </p>
            </div>
          )}

          {showingTree && (
            <section>
              <SectionHeading>Reporting line</SectionHeading>
              <div className="rounded-xl border border-border">
                <TeamHierarchyView nodes={hierarchy} fullHeight />
              </div>
            </section>
          )}

          {subtreeCards.length > 0 && (
            <section>
              <SectionHeading>Hierarchy cards</SectionHeading>
              <SubtreeCardGrid
                subtreeCards={subtreeCards}
                level={leaderLevel}
                atRisk={atRisk}
              />
            </section>
          )}

          {!showingTree && frontline.length > 0 && (
            <section>
              <SectionHeading>Frontline staff</SectionHeading>
              <FrontlineStaffList members={frontline} />
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}