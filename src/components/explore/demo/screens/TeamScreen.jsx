import React from "react";
import { AlertCircle, ArrowRight, Users } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import DemoControl from "@/components/explore/demo/DemoControl";

const ROSTER = [
  {
    name: "Marcus Bell",
    role: "Warehouse associate · Shift A",
    last: "Today 05:52",
    load: 4,
    note: "Two pickers short",
    attention: true,
  },
  { name: "Aisha Rahman", role: "Team lead · Shift A", last: "Today 06:04", load: 3, note: "Steady" },
  { name: "Tom Okafor", role: "Picker · Shift B", last: "Yesterday 14:20", load: 2, note: "Steady" },
  { name: "Lena Fischer", role: "Customer care", last: "Today 07:10", load: 5, note: "Backlog" },
  { name: "Sam Whitfield", role: "Picker · Shift A", last: "2 days ago", load: 3, note: "Not checked in" },
];

export default function TeamScreen({ activeAction, onAction, onInert }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Lead · Team
          </p>
          <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-foreground">
            Who needs you today
          </h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            14 people · ordered by what needs attention, not by name
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> 11 checked in · 3 not yet
        </div>
      </div>

      <LeadCard padded={false} className="overflow-hidden">
        <div className="hidden grid-cols-[1.4fr_0.9fr_0.7fr] gap-3 border-b border-border px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground sm:grid">
          <span>Person</span>
          <span>Last check-in</span>
          <span>Load</span>
        </div>

        <ul className="divide-y divide-border">
          {ROSTER.map((person) => {
            const row = (
              <div className="grid grid-cols-1 gap-1.5 px-4 py-3 text-left sm:grid-cols-[1.4fr_0.9fr_0.7fr] sm:items-center sm:gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      person.attention
                        ? "bg-amber-500/15 text-amber-700"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {person.name.split(" ").map((p) => p[0]).join("")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {person.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{person.role}</p>
                  </div>
                </div>
                <div className="text-[11.5px] text-muted-foreground">{person.last}</div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 w-1.5 rounded-full ${
                          n <= person.load
                            ? person.load >= 4
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                            : "bg-border"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10.5px] text-muted-foreground">{person.note}</span>
                </div>
              </div>
            );

            return person.attention ? (
              <li key={person.name} className="bg-amber-500/[0.06]">
                <DemoControl
                  id="open-person"
                  activeAction={activeAction}
                  onAction={onAction}
                  onInert={onInert}
                  className="block w-full hover:bg-amber-500/10"
                >
                  {row}
                </DemoControl>
              </li>
            ) : (
              <li key={person.name}>{row}</li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
          <span className="flex items-center gap-1.5 text-[11px] text-amber-700">
            <AlertCircle className="h-3.5 w-3.5" /> 2 conversations suggested today
          </span>
          <DemoControl
            id="open-team"
            activeAction={activeAction}
            onAction={onAction}
            onInert={onInert}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-semibold text-foreground hover:bg-muted"
          >
            Open the team view
            <ArrowRight className="h-3.5 w-3.5" />
          </DemoControl>
        </div>
      </LeadCard>
    </div>
  );
}