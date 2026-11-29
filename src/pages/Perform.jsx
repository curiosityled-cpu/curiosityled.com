/**
 * Perform — the performance workspace.
 * Route: /team (the Team page's home; the navigation label is Perform).
 *
 * One page, two scopes: My work and the leader's own tree — "My team" for a
 * reporting line, "My portfolio" for an HRBP. The tree scope scales with the
 * leader: at directs depth it lists individuals, above that it lists each
 * direct rolled up across their subtree. Organization-wide reading lives in
 * Leadership Intelligence, not here. Every action opens the route that already
 * completes it (Reviews, Lead's check-in, My Performance).
 */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import LeadSection from "@/components/lead/ui/LeadSection";
import PerformHero from "@/components/perform/PerformHero";
import ScopeSwitcher from "@/components/perform/ScopeSwitcher";
import AttentionList from "@/components/perform/AttentionList";
import MyGoalsCard from "@/components/perform/MyGoalsCard";
import PeopleList from "@/components/perform/PeopleList";
import TeamRollupList from "@/components/perform/TeamRollupList";
import CascadeStrip from "@/components/perform/CascadeStrip";
import MyCheckinsCard from "@/components/perform/MyCheckinsCard";
import CheckInScope from "@/components/perform/CheckInScope";
import ReviewHistoryCard from "@/components/perform/ReviewHistoryCard";
import TeamReviewHistoryCard from "@/components/perform/TeamReviewHistoryCard";
import ReviewDetailSheet from "@/components/perform/ReviewDetailSheet";
import { personalReviewRows, teamReviewRows } from "@/lib/reviewHistory";
import {
  todayKeyET,
  mondayKeyOf,
  weekStanding,
  buildMyWorkItems,
  buildTeamItems,
} from "@/lib/performItems";

export default function Perform() {
  const { user } = useAuth();
  const activeClientId = useActiveClientId();
  const todayKey = useMemo(() => todayKeyET(), []);
  const weekStart = useMemo(() => mondayKeyOf(todayKey), [todayKey]);
  const tenant = activeClientId ? { client_id: activeClientId } : {};

  // ── Review work: the same role-scoped source the Reviews page reads ──
  const {
    data: reviewData = null,
    isLoading: reviewLoading,
    isFetching: reviewFetching,
    refetch: refetchReviews,
  } = useQuery({
    queryKey: ["perform-reviews", user?.email, activeClientId],
    queryFn: async () => {
      try {
        const res = await base44.functions.invoke("getReviewWorkspace", tenant);
        return res.data;
      } catch {
        // Keep the page usable, but let the review cards say the read failed
        // rather than claim there are no reviews.
        return { cycles: [], error: "Reviews could not be loaded" };
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  // ── Team / organization rollup (access-controlled, as before) ──
  const {
    data: rollup = null,
    isLoading: rollupLoading,
    isFetching: rollupFetching,
    refetch: refetchRollup,
  } = useQuery({
    queryKey: ["perform-rollup", user?.email, activeClientId],
    queryFn: async () => {
      try {
        // Ask for this person's own reporting line (or portfolio) rather than
        // the enterprise reading: Perform is about the work that is theirs.
        const res = await base44.functions.invoke("getTeamRollup", {
          ...tenant,
          scope: "team",
        });
        return res.data;
      } catch {
        return null;
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  // ── My check-in standing for this week ──
  const { data: weekCheckins = [] } = useQuery({
    queryKey: ["perform-checkins", user?.email, weekStart],
    queryFn: async () => {
      try {
        return await base44.entities.DailyCheckIn.filter(
          { user_email: user.email, check_in_date: { $gte: weekStart } },
          "-check_in_date",
          30
        );
      } catch {
        return [];
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  // ── My goals and KPIs ──
  const { data: goals = [] } = useQuery({
    queryKey: ["perform-goals", user?.email, activeClientId],
    queryFn: async () => {
      try {
        const [mine, assigned] = await Promise.all([
          base44.entities.Goal.filter(
            { ...tenant, created_by: user.email, status: "active" },
            "-updated_date",
            20
          ),
          base44.entities.Goal.filter(
            { ...tenant, assigned_to_emails: { $in: [user.email] }, status: "active" },
            "-updated_date",
            20
          ),
        ]);
        const byId = new Map();
        [...mine, ...assigned].forEach((goal) => byId.set(goal.id, goal));
        return [...byId.values()];
      } catch {
        return [];
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  const { data: kpis = [] } = useQuery({
    queryKey: ["perform-kpis", user?.email, activeClientId],
    queryFn: async () => {
      try {
        return await base44.entities.KPI.filter(
          { ...tenant, owner_email: user.email, status: "active" },
          "-updated_date",
          10
        );
      } catch {
        return [];
      }
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  // ── Scopes the person may read ──
  // Only a real reporting line or portfolio earns a second scope. Enterprise
  // scopes (Platform Admin, Analyst, partner-wide) read the org in Leadership
  // Intelligence, so Perform stays about the work that is theirs to act on.
  const scopes = useMemo(() => {
    const list = [{ id: "my", label: "My work" }];
    const size = rollup?.scope_size || 0;
    if (rollup?.scope_type === "vertical" && size > 0) list.push({ id: "tree", label: "My team" });
    else if (rollup?.scope_type === "portfolio" && size > 0) list.push({ id: "tree", label: "My portfolio" });
    // Check-ins is where a day is read or captured — your own, or any person in
    // scope once a leader picks them — and it carries the Insights reading of
    // the same check-ins as its second tab.
    list.push({ id: "checkins", label: "Check-ins" });
    return list;
  }, [rollup]);

  // Last scope is remembered; My work is the default and the fallback.
  const storageKey = user?.email ? `perform:scope:${user.email}` : null;
  // A link can open a scope directly (?scope=checkins), and that wins over the
  // remembered one.
  const location = useLocation();
  const navigate = useNavigate();
  const urlScope = useMemo(
    () => new URLSearchParams(location.search).get("scope"),
    [location.search]
  );
  // ?scope=insights was the old address of the insights reading; it now opens
  // the Check-ins scope on its Insights tab.
  const urlTab = useMemo(
    () => new URLSearchParams(location.search).get("tab"),
    [location.search]
  );
  const [scope, setScope] = useState(
    urlScope === "insights" ? "checkins" : urlScope || "my"
  );
  const initialCheckinView =
    urlScope === "insights" || urlTab === "insights" ? "insights" : "history";

  useEffect(() => {
    if (!storageKey || urlScope) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setScope(saved);
    } catch {
      /* ignore */
    }
  }, [storageKey, urlScope]);

  // Links into this page can arrive while it is already open (the check-in
  // links under the hero): the query is the instruction, so it is followed.
  useEffect(() => {
    const next = urlScope === "insights" ? "checkins" : urlScope;
    if (next) setScope(next);
  }, [urlScope, urlTab]);

  const chooseScope = (id) => {
    setScope(id);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, id);
      } catch {
        /* ignore */
      }
    }
    // The address follows the scope, so a link into another scope always
    // changes the URL — and a link into this one is followed when it does.
    const params = new URLSearchParams(location.search);
    if (id === "my") params.delete("scope");
    else params.set("scope", id);
    params.delete("tab");
    const query = params.toString();
    navigate(`/team${query ? `?${query}` : ""}`, { replace: true });
  };

  const activeScope = scopes.some((s) => s.id === scope) ? scope : "my";

  // ── The organizational goals the team's work rolls up to (context only) ──
  const { data: cascadeGoals = [] } = useQuery({
    queryKey: ["perform-cascade-goals", activeClientId],
    queryFn: async () => {
      try {
        return await base44.entities.OrgBusinessGoal.filter(
          { ...tenant, is_active: true },
          "-created_date",
          4
        );
      } catch {
        return [];
      }
    },
    enabled: !!user?.email && activeScope === "tree",
    staleTime: 60_000,
  });

  const loading = !user || reviewLoading || rollupLoading;
  const items = useMemo(() => {
    if (activeScope === "tree") return buildTeamItems({ reviewData, todayKey });
    return buildMyWorkItems({ reviewData, checkins: weekCheckins, goals, kpis, todayKey });
  }, [activeScope, reviewData, weekCheckins, goals, kpis, todayKey]);

  // ── Review history: the cycles this person is reviewed in, and (as a leader)
  // the people in their scope across the cycles they can manage ──
  const myReviews = useMemo(() => personalReviewRows(reviewData?.cycles), [reviewData]);
  const teamReviews = useMemo(() => teamReviewRows(reviewData?.cycles), [reviewData]);
  const [detailReview, setDetailReview] = useState(null);

  const openReviewCount = (reviewData?.cycles || []).reduce(
    (sum, cycle) => sum + (cycle.my_tasks || []).filter((task) => !task.submitted).length,
    0
  );
  const standing = useMemo(() => weekStanding(weekCheckins, todayKey), [weekCheckins, todayKey]);

  const myWeekTiles = [
    { label: "Check-ins", value: `${standing.done}/${standing.elapsed}`, hint: "this week" },
    { label: "Open reviews", value: String(openReviewCount), hint: "assigned to you" },
    { label: "Active goals", value: String(goals.length), hint: "in flight" },
    { label: "KPIs", value: String(kpis.length), hint: "you own" },
  ];

  const agg = rollup?.aggregates || {};
  const outcomeTiles = [
    {
      label: "Goals complete",
      value: `${agg.goals?.completion_pct ?? 0}%`,
      hint: `${agg.goals?.completed ?? 0} of ${agg.goals?.total ?? 0}`,
    },
    {
      label: "Check-ins",
      value: `${agg.checkins?.participation_pct ?? 0}%`,
      hint: "of people have checked in",
    },
    {
      label: "Assessments",
      value: `${agg.assessments?.completion_rate ?? 0}%`,
      hint: "have a scored assessment",
    },
    { label: "At risk", value: String(rollup?.at_risk?.length ?? 0), hint: "people with gaps" },
  ];

  const people = useMemo(() => {
    const atRisk = new Set((rollup?.at_risk || []).map((row) => row.email));
    const members = rollup?.members || [];
    if (members.length > 0) {
      return members.slice(0, 8).map((member) => ({
        id: member.email,
        name: member.full_name || member.email,
        role: member.current_role || member.app_role || "",
        detail: `${member.goals?.in_progress ?? 0} goals in progress · ${
          member.checkins?.submitted_count ?? 0
        } check-ins`,
        atRisk: atRisk.has(member.email),
      }));
    }
    return (rollup?.at_risk || []).slice(0, 8).map((row) => ({
      id: row.email,
      name: row.full_name || row.email,
      role: "",
      detail: (row.reasons || []).join(" · "),
      atRisk: true,
    }));
  }, [rollup]);

  const scopeSize = rollup?.scope_size || 0;
  const teams = rollup?.subtree_cards || [];
  const description =
    activeScope === "my"
      ? "Your own reviews, check-ins and goals — what needs you today."
      : activeScope === "checkins"
      ? scopeSize > 0
        ? "Every day, per person — read the scores or capture a day someone missed, then read what the questions are telling you."
        : "Every day inside your organization's backfill window — read the scores or capture a day you missed, then read what the questions are telling you."
      : `${rollup?.scope_label || "Your team"} · ${scopeSize} ${
          scopeSize === 1 ? "person" : "people"
        } in scope.`;

  const heroStats =
    activeScope === "my"
      ? [{ label: "To act on", value: items.length }]
      : activeScope === "checkins"
      ? []
      : [
          { label: "To act on", value: items.length },
          { label: "People", value: scopeSize },
        ];

  const attentionDescription =
    activeScope === "my"
      ? "Your own reviews, check-ins and goal updates, most urgent first."
      : "The reviews and conversations your team is waiting on.";

  const treeLabel = scopes.find((s) => s.id === "tree")?.label || "My team";
  const isPortfolio = treeLabel === "My portfolio";

  const emptyTitle =
    activeScope === "my"
      ? "You're clear"
      : isPortfolio
      ? "Your portfolio is up to date"
      : "Your team is up to date";

  const emptyHint =
    activeScope === "my"
      ? "No review, check-in or goal update is waiting on you."
      : "No review or conversation is waiting on you right now.";

  const contextLabel =
    activeScope === "my" ? "Your week" : isPortfolio ? "Portfolio context" : "Team context";

  const contextDescription =
    activeScope === "my"
      ? "How your own check-ins and workload stand this week."
      : teams.length > 0
      ? "Your direct reports, each rolled up across the people they lead."
      : "Who is in scope, and who needs a conversation first.";

  const refetchAll = () => {
    refetchReviews();
    refetchRollup();
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <PerformHero
          description={description}
          stats={heroStats}
          tiles={
            activeScope === "my"
              ? myWeekTiles
              : activeScope === "checkins"
              ? []
              : outcomeTiles
          }
          isFetching={reviewFetching || rollupFetching}
          onRefresh={refetchAll}
        />

        <ScopeSwitcher scopes={scopes} value={activeScope} onChange={chooseScope} />

        {activeScope === "checkins" ? (
          <CheckInScope
            user={user}
            defaultAudience={scopeSize > 0 ? "vertical" : "self"}
            initialView={initialCheckinView}
          />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <LeadSection label="Needs attention" description={attentionDescription} collapsible>
                <AttentionList
                  items={activeScope === "my" ? items.slice(0, 3) : items}
                  loading={loading}
                  emptyTitle={emptyTitle}
                  emptyHint={emptyHint}
                />
              </LeadSection>

              {activeScope === "my" ? (
                <LeadSection
                  label="Performance reviews"
                  description="Every review you're part of — where it stands, and its full record."
                >
                  <ReviewHistoryCard
                    rows={myReviews}
                    loading={reviewLoading}
                    error={reviewData?.error}
                    onOpen={setDetailReview}
                  />
                </LeadSection>
              ) : (
                <LeadSection
                  label="Team reviews"
                  description="Everyone in your reporting line — status, stage, and the records you can read."
                >
                  <TeamReviewHistoryCard
                    rows={teamReviews}
                    loading={reviewLoading}
                    error={reviewData?.error}
                    onOpen={setDetailReview}
                  />
                </LeadSection>
              )}
            </div>

            {activeScope === "my" ? (
              <div className="space-y-6">
                <LeadSection
                  label="Your check-ins"
                  description="How your own week stands, and the way into your history."
                >
                  <MyCheckinsCard standing={standing} />
                </LeadSection>

                <LeadSection
                  label="Outcomes"
                  collapsible
                  description="Your KPIs, goals and OKRs — and where each stands."
                >
                  <MyGoalsCard goals={goals} kpis={kpis} />
                </LeadSection>
              </div>
            ) : (
              <div className="space-y-6">
                <LeadSection label={contextLabel} description={contextDescription}>
                  {teams.length > 0 ? (
                    <TeamRollupList teams={teams} />
                  ) : (
                    <PeopleList
                      people={people}
                      emptyTitle="No one in your team yet"
                      emptyHint="When people report to you, their goals and check-ins appear here."
                      footer={{ label: "Open the review cycle", to: "/reviews" }}
                    />
                  )}
                </LeadSection>

                <CascadeStrip goals={cascadeGoals} />
              </div>
            )}
          </div>
        )}

        <ReviewDetailSheet entry={detailReview} onClose={() => setDetailReview(null)} />
      </div>
    </div>
  );
}