import React from "react";
import { ArrowRight, Award, Crown, Flame, Medal, Trophy } from "lucide-react";
import DemoControl from "@/components/explore/demo/DemoControl";

const BADGES = [
  { name: "First full week", note: "Five days of check-ins, 14 of 14 people", tone: "bg-violet-50 text-violet-600" },
  { name: "Conversation starter", note: "Three 1:1s logged in a fortnight", tone: "bg-emerald-50 text-emerald-600" },
  { name: "Late load handled", note: "Module 3 knowledge check passed", tone: "bg-amber-50 text-amber-600" },
];

const LEADERS = [
  { rank: 1, name: "Aisha Rahman", points: "2,480", tone: "text-yellow-500" },
  { rank: 2, name: "Marcus Bell", points: "2,120", tone: "text-gray-400" },
  { rank: 3, name: "Lena Fischer", points: "1,940", tone: "text-amber-700" },
  { rank: 4, name: "Priya Whitfield", points: "1,760", you: true },
  { rank: 5, name: "Tom Okafor", points: "1,510" },
];

function RankIcon({ rank }) {
  if (rank === 1) return <Crown className="h-4 w-4 text-yellow-500" />;
  if (rank === 2) return <Medal className="h-4 w-4 text-gray-400" />;
  if (rank === 3) return <Medal className="h-4 w-4 text-amber-700" />;
  return <span className="text-[11px] font-bold text-[var(--pf-muted)]">#{rank}</span>;
}

export default function RecognitionScreen({ activeAction, onAction, onInert }) {
  return (
    <div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--pf-muted)]">
          Achievements
        </p>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--pf-text)]">
          Badges, certificates and where you stand
        </h1>
        <p className="mt-1 max-w-[620px] text-[13px] leading-[1.55] text-[var(--pf-muted)]">
          Earned for the work that usually goes unseen: showing up, having the conversation, finishing
          the module.
        </p>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-violet-50 text-violet-600">
                <Medal className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-bold text-[var(--pf-text)]">Badges</h2>
              <span className="ml-auto text-[11px] font-semibold text-[var(--pf-muted)]">3 earned</span>
            </div>

            <ul className="mt-3 space-y-2">
              {BADGES.map((badge) => (
                <li
                  key={badge.name}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-3 py-2.5"
                >
                  <span className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg ${badge.tone}`}>
                    <Award className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-bold text-[var(--pf-text)]">
                      {badge.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--pf-muted)]">{badge.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
                <Trophy className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-bold text-[var(--pf-text)]">Certificate</h2>
            </div>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--pf-text)]">
              Warehouse associate induction · issued on completion of week one
            </p>
            <p className="mt-1 text-[11px] text-[var(--pf-muted)]">
              Verifiable link, and a PDF the learner can keep.
            </p>
          </section>
        </div>

        <section className="rounded-[20px] border border-[var(--pf-border)] bg-[var(--pf-surface)] p-5">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#B4762E]" />
            <h2 className="text-sm font-bold text-[var(--pf-text)]">Leaderboard</h2>
            <span className="ml-auto text-[11px] text-[var(--pf-muted)]">This month</span>
          </div>

          <div className="mt-3 space-y-1.5">
            {LEADERS.map((leader) => (
              <div
                key={leader.name}
                className={`flex items-center gap-2.5 rounded-lg px-2 py-2 ${
                  leader.you ? "bg-[#0202ff]/10" : "bg-[var(--pf-soft)]"
                }`}
              >
                <span className="flex w-6 flex-shrink-0 justify-center">
                  <RankIcon rank={leader.rank} />
                </span>
                <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-[var(--pf-text)]">
                  {leader.name}
                  {leader.you && <span className="ml-1 text-[10px] text-[#0202ff]">(you)</span>}
                </p>
                <span className="text-[12px] font-bold tabular-nums text-[var(--pf-text)]">
                  {leader.points}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[11px] leading-[1.5] text-[var(--pf-muted)]">
            Points come from check-ins, completed modules and logged conversations. Individual check-in
            scores are never shown here.
          </p>

          <div className="mt-4 flex justify-end">
            <DemoControl
              id="open-achievements"
              activeAction={activeAction}
              onAction={onAction}
              onInert={onInert}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0202ff] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#0101dd]"
            >
              Open achievements
              <ArrowRight className="h-3.5 w-3.5" />
            </DemoControl>
          </div>
        </section>
      </div>
    </div>
  );
}