/**
 * TeamTreeExpandDialog — a reporting line read at full size.
 *
 * The card on the page clamps its tree to a small box. This opens the same
 * chart in a large popup: every branch expandable, each person's own signals on
 * their row, nothing cut off — the shape the Lead team card uses, so a leader
 * reads one tree everywhere.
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

export default function TeamTreeExpandDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  nodes = [],
  signals,
  empty = "Nobody in this view yet.",
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] p-0 gap-0">
        <DialogHeader className="border-b border-border px-6 py-4 pr-12">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>

        <div className="max-h-[80vh] overflow-y-auto px-6 py-5">
          {nodes.length === 0 ? (
            <div className="py-10 text-center">
              <Users className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{empty}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-border px-3 py-2">
              <TeamTree nodes={nodes} signals={signals} controls />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}