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

  // Everyone in the reporting line: registered people from the tree, plus
  // roster-only frontline staff, whose development the rollup reads separately
  // because they have no account to appear in the tree with. The reader
  // themselves is never counted.
  const people = useMemo(() => {
    const nodes = (rollup?.hierarchy || []).filter(
      (node) => node.depth > 0 && !node.is_frontline
    );
    const registered = (nodes.length ? nodes : rollup?.members || []).map((node) => ({
      email: node.email,
      name: node.full_name || node.email,
      role: node.current_role || node.app_role || "",
      started: node.learner_progress?.started || 0,
      completed: node.learner_progress?.completed || 0,
      journeys: node.journeys || { enrolled: 0, in_progress: 0, completed: 0 },
      assessment: node.assessments?.latest_overall_pct ?? null,
    }));

    const seen = new Set(registered.map((person) => person.email));
    const frontline = (rollup?.frontline_members || [])
      .filter((person) => person.email && !seen.has(person.email))
      .map((person) => ({
        email: person.email,
        name: person.name || person.email,
        role: person.job_title || person.team || "",
        started: person.growth?.learning?.started || 0,
        completed: person.growth?.learning?.completed || 0,
        journeys: person.growth?.journeys || { enrolled: 0, in_progress: 0, completed: 0 },
        assessment: person.growth?.assessment ?? null,
      }));

    // People with development on record read first, so a long roster does not
    // bury the ones a leader can actually act on.
    const active = (person) => person.started > 0 || person.journeys.enrolled > 0;
    return [...registered, ...frontline].sort(
      (a, b) => Number(active(b)) - Number(active(a)) || a.name.localeCompare(b.name)
    );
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
          peopleCount={people.length}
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
          <TeamGrowthPeople nodes={rollup?.hierarchy || []} people={people} />
        </DevSection>
      </div>
    </div>
  );
}