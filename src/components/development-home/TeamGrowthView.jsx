import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { DevEmpty, DevSection } from "./DevSection";
import TeamMomentumCard from "./TeamMomentumCard";
import TeamGrowthPeople from "./TeamGrowthPeople";

/**
 * My team's growth — the same reading as My growth, one level up: how much
 * development the reporting line has started and finished, and where it stalled.
 * It reads the same team rollup Perform reads, so the two never disagree.
 */
export default function TeamGrowthView() {
  const { user } = useAuth();
  const [rollup, setRollup] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }
      try {
        const res = await base44.functions.invoke("getTeamRollup", { scope: "team" });
        if (!cancelled) setRollup(res.data || null);
      } catch (error) {
        console.error("Error loading team growth:", error);
        if (!cancelled) setRollup(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  // Registered people in the reporting line, never the reader themselves and
  // never roster-only frontline staff — they have no development records.
  const people = useMemo(() => {
    const nodes = (rollup?.hierarchy || []).filter(
      (node) => node.depth > 0 && !node.is_frontline
    );
    const source = nodes.length ? nodes : rollup?.members || [];
    return source.map((node) => ({
      email: node.email,
      name: node.full_name || node.email,
      role: node.current_role || node.app_role || "",
      started: node.learner_progress?.started || 0,
      completed: node.learner_progress?.completed || 0,
      journeys: node.journeys || { enrolled: 0, in_progress: 0, completed: 0 },
      assessment: node.assessments?.latest_overall_pct ?? null,
    }));
  }, [rollup]);

  const started = people.reduce((sum, person) => sum + person.started, 0);
  const completed = people.reduce((sum, person) => sum + person.completed, 0);
  const inProgressJourneys =
    rollup?.aggregates?.journeys?.in_progress ??
    people.reduce((sum, person) => sum + (person.journeys.in_progress || 0), 0);
  const scored = people.filter((person) => person.assessment != null);
  const assessmentAvg = scored.length
    ? Math.round(scored.reduce((sum, person) => sum + person.assessment, 0) / scored.length)
    : null;
  const noActivity = people.filter(
    (person) => person.started === 0 && (person.journeys.enrolled || 0) === 0
  ).length;

  if (loading) {
    return (
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2 h-[260px] animate-pulse rounded-[20px] bg-[var(--pf-soft)]" />
        <div className="lg:col-span-3 h-[260px] animate-pulse rounded-[20px] bg-[var(--pf-soft)]" />
      </div>
    );
  }

  if (!rollup) {
    return (
      <div className="mt-6">
        <DevEmpty
          icon={Users}
          title="Team growth isn't available right now"
          text="Your team's development could not be read. Reload the page to try again."
        />
      </div>
    );
  }

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <TeamMomentumCard
          peopleCount={rollup.scope_size || people.length}
          started={started}
          completed={completed}
          inProgressJourneys={inProgressJourneys}
          assessmentAvg={assessmentAvg}
          noActivity={noActivity}
        />
      </div>

      <div className="lg:col-span-3">
        <DevSection
          title="Growth by person"
          subtitle="Everyone in your reporting line, and how their development is moving."
          actions={
            <Link
              to="/team"
              className="text-xs font-bold text-[var(--pf-accent)] transition-colors hover:text-[#E1A45E]"
            >
              Open team view
            </Link>
          }
        >
          <TeamGrowthPeople people={people} />
        </DevSection>
      </div>
    </div>
  );
}