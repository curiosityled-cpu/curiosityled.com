/**
 * TeamGrowthExpandDialog — growth by person, read at full size.
 *
 * The card on the page clamps the reporting tree to a small scroll box. This
 * opens the same chart in a large popup: the whole reporting line, every branch
 * expandable, each person's learning, journeys and latest assessment on their
 * row — the same shape the Team card uses, so a leader reads one tree
 * everywhere. A scope that withholds reporting lines still lists its people.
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
import TeamTree from "@/components/team/TeamTree";
import { GrowthSignals, PersonRow } from "./GrowthPersonRow";

export default function TeamGrowthExpandDialog({
  open,
  onOpenChange,
  nodes = [],
  people = [],
}) {
  const showingTree = nodes.length > 0;
  const total = showingTree ? nodes.length : people.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] p-0 gap-0">
        <DialogHeader className="border-b border-border px-6 py-4 pr-12">
          <DialogTitle>Growth by person</DialogTitle>
          <DialogDescription>
            {total > 0
              ? `${total} ${total === 1 ? "person" : "people"} — the whole reporting line, each person's learning, journeys and latest assessment.`
              : "Nobody reports to you yet."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">
          {total === 0 && (
            <div className="py-10 text-center">
              <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                When people join your reporting line, their development appears here.
              </p>
            </div>
          )}

          {showingTree && (
            <div className="rounded-xl border border-border px-3 py-2">
              <TeamTree
                nodes={nodes}
                signals={(node) => <GrowthSignals node={node} />}
                controls
              />
            </div>
          )}

          {!showingTree && people.length > 0 && (
            <ul className="flex flex-col gap-2">
              {people.map((person) => (
                <PersonRow key={person.email} person={person} />
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}