/**
 * TalentScorecard — Combined Performance + Development summary card.
 * Layout mirrors Today's Playbook: header bar, then bordered sections.
 *   1. "My Performance" (→ /my-performance): KPIs list + cascaded org goals
 *   2. "My Development" (→ /my-development): Active Journeys, Active Learning, Experiences
 */
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Minus, Target, ArrowRight, Compass, BookOpen, Sparkles, Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Progress } from "@/components/ui/progress";
import LeadCard from "@/components/lead/ui/LeadCard";

const DIRECTION_ICONS = {
  higher_better: { icon: TrendingUp, color: "text-emerald-600" },
  lower_better: { icon: TrendingDown, color: "text-blue-600" },
  maintain: { icon: Minus, color: "text-amber-600" },
};

const DEV_STATS = [
  { key: "journeys", label: "Active Journeys", icon: Compass, color: "text-purple-600", bg: "bg-purple-50" },
  { key: "learning", label: "Active Learning", icon: BookOpen, color: "text-blue-600", bg: "bg-blue-50" },
  { key: "experiences", label: "Experiences", icon: Sparkles, color: "text-amber-600", bg: "bg-amber-50" },
];

function KpiRow({ kpi }) {
  const isOnTrack = kpi.current_value != null && kpi.target_value != null;
  const dir = DIRECTION_ICONS[kpi.direction] || DIRECTION_ICONS.higher_better;
  const Icon = dir.icon;
  const onTrack = isOnTrack && (
    kpi.direction === "higher_better" ? (kpi.current_value >= kpi.target_value)
    : kpi.direction === "lower_better" ? (kpi.current_value <= kpi.target_value)
    : Math.abs(kpi.current_value - kpi.target_value) <= (kpi.target_value * 0.05)
  );

  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        <Icon className={`w-3 h-3 flex-shrink-0 ${dir.color}`} />
        <p className="text-xs text-foreground truncate">{kpi.title}</p>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {isOnTrack && (
          <>
            <span className={`text-[10px] font-semibold ${onTrack ? "text-emerald-600" : "text-amber-600"}`}>
              {kpi.current_value}{kpi.unit}
            </span>
            <span className="text-[10px] text-muted-foreground">/ {kpi.target_value}{kpi.unit}</span>
          </>
        )}
        <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${onTrack ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
          {onTrack ? "On" : "Off"}
        </span>
      </div>
    </div>
  );
}

function SectionLink({ to, label }) {
  return (
    <Link to={to} className="text-[10px] text-[#0202ff] font-medium hover:underline flex-shrink-0">
      {label} →
    </Link>
  );
}

export default function TalentScorecard({ kpis = [], cascadedGoals = [], goals = [], teamRead = null }) {
  const { user } = useAuth();
  const activeClientId = useActiveClientId();
  const [kpiExpanded, setKpiExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_scorecard_kpi"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [goalsExpanded, setGoalsExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_scorecard_goals"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [devExpanded, setDevExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_scorecard_dev"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [scorecardExpanded, setScorecardExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_scorecard"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });

  const { data: devStats = { journeys: 0, learning: 0, experiences: 0 } } = useQuery({
    queryKey: ['dev-stats', user?.email, activeClientId],
    queryFn: async () => {
      if (!user?.email) return { journeys: 0, learning: 0, experiences: 0 };
      try {
        const scope = activeClientId ? { client_id: activeClientId } : {};
        const [plans, assigned, exps] = await Promise.all([
          base44.entities.DevelopmentPlan.filter({ ...scope, user_email: user.email, status: { $in: ["active", "paused"] } }),
          base44.entities.AssignedLearning.filter({ ...scope, user_email: user.email, status: { $ne: "completed" } }),
          base44.entities.DevelopmentExperience.filter({ ...scope, user_email: user.email }),
        ]);
        return { journeys: plans.length, learning: assigned.length, experiences: exps.length };
      } catch {
        return { journeys: 0, learning: 0, experiences: 0 };
      }
    },
    enabled: !!user?.email,
    staleTime: 5 * 60 * 1000,
  });

  const topKpis = kpis.filter(k => k.status === "active").slice(0, 3);
  const activeCascaded = cascadedGoals.filter(g => g.status === "active");
  const activeGoals = goals.filter(g => g.status === "active" && g.goal_type !== "kpi");
  const hasPerfData = topKpis.length > 0 || activeCascaded.length > 0 || activeGoals.length > 0;
  const hasDevData = devStats.journeys > 0 || devStats.learning > 0 || devStats.experiences > 0;
  const hasAnyData = hasPerfData || hasDevData || !!teamRead;

  return (
    <LeadCard padded={false} className="overflow-hidden">

      {/* ── Accent bar ─────────────────────────────────────────────────── */}
      <div className="h-0.5 w-full" style={{ backgroundColor: '#0202ff' }} />

      {/* ── Header ──────────────────────────────────────────────────── */}
      <button
        onClick={() => { const v = !scorecardExpanded; setScorecardExpanded(v); try { localStorage.setItem("cl_collapse_scorecard", JSON.stringify(v)); } catch {} }}
        className="flex items-center gap-2.5 px-5 py-3.5 w-full text-left group"
      >
        <Trophy className="w-4 h-4 text-[#0202ff] flex-shrink-0" />
        <p className="text-sm font-semibold text-[var(--ld-text)] flex-1 group-hover:opacity-80 transition-opacity">Talent Scorecard</p>
        {scorecardExpanded
          ? <ChevronUp className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />}
      </button>

      {/* ── Content area ─────────────────────────────────────────────── */}
      {scorecardExpanded && (
      <div className="px-5 pb-5 space-y-4 border-t border-[var(--ld-border)] pt-4">

        {/* ── Empty state when no performance or development data ─────── */}
        {!hasAnyData && (
          <div className="rounded-xl border border-dashed border-[var(--ld-border)] px-5 py-6 text-center">
            <Trophy className="w-6 h-6 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-xs font-medium text-foreground mb-1">No talent data yet</p>
            <p className="text-[10px] text-muted-foreground mb-3 leading-relaxed">
              Add KPIs, goals, or development plans to see your progress here.
            </p>
            <div className="flex items-center justify-center gap-3">
              <SectionLink to="/my-performance" label="Set up performance" />
              <span className="text-muted-foreground/30">·</span>
              <SectionLink to="/my-development" label="Set up development" />
            </div>
          </div>
        )}

        {/* ── Your team ──────────────────────────────────────────────── */}
        {teamRead && (
          <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Your team</p>
              <SectionLink to="/team" label="Open" />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <div>
                <p className="text-sm font-semibold text-[var(--ld-text)]">{teamRead.participation}%</p>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Checked in</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ld-text)]">{teamRead.checkins}</p>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Check-ins</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ld-text)]">{teamRead.goalsDone}/{teamRead.goalsTotal}</p>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Goals done</p>
              </div>
            </div>
            {teamRead.kpis.length > 0 && (
              <div className="divide-y divide-border/40 mt-2">
                {teamRead.kpis.slice(0, 3).map((k) => <KpiRow key={k.id} kpi={k} />)}
              </div>
            )}
          </div>
        )}

        {/* ── KPI sub-card ────────────────────────────────────────────── */}
        {topKpis.length > 0 && (
          <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
            <button
              className="flex items-center justify-between w-full text-left"
              onClick={() => { const v = !kpiExpanded; setKpiExpanded(v); try { localStorage.setItem("cl_collapse_scorecard_kpi", JSON.stringify(v)); } catch {} }}
            >
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">KPI</p>
              <div className="flex items-center gap-2">
                <SectionLink to="/my-performance" label="All" />
                {kpiExpanded
                  ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
              </div>
            </button>
            {kpiExpanded && (
              <div className="divide-y divide-border/40 mt-2">
                {topKpis.map(k => <KpiRow key={k.id} kpi={k} />)}
              </div>
            )}
          </div>
        )}

        {/* ── Goals sub-card (Org Goals + My Goals) ──────────────────── */}
        {(activeCascaded.length > 0 || activeGoals.length > 0) && (
          <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
            <button
              className="flex items-center justify-between w-full text-left"
              onClick={() => { const v = !goalsExpanded; setGoalsExpanded(v); try { localStorage.setItem("cl_collapse_scorecard_goals", JSON.stringify(v)); } catch {} }}
            >
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Goals</p>
              <div className="flex items-center gap-2">
                <SectionLink to="/my-performance" label="All" />
                {goalsExpanded
                  ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
              </div>
            </button>
            {goalsExpanded && (
              <div className="mt-2 space-y-3">
                {activeCascaded.length > 0 && (
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground/70 uppercase tracking-widest mb-1.5">Org Goals</p>
                    <div className="space-y-1.5">
                      {activeCascaded.slice(0, 3).map(g => (
                        <div key={g.id} className="flex items-center gap-2">
                          <Target className="w-3 h-3 text-indigo-500 flex-shrink-0" />
                          <p className="text-xs text-foreground truncate flex-1">{g.title}</p>
                          <span className="text-[10px] text-muted-foreground flex-shrink-0">{g.progress || 0}%</span>
                        </div>
                      ))}
                      {activeCascaded.length > 3 && (
                        <p className="text-[10px] text-muted-foreground pl-5">+{activeCascaded.length - 3} more</p>
                      )}
                    </div>
                  </div>
                )}
                {activeCascaded.length > 0 && activeGoals.length > 0 && (
                  <div className="border-t border-border/40" />
                )}
                {activeGoals.length > 0 && (
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground/70 uppercase tracking-widest mb-1.5">My Goals</p>
                    <div className="space-y-2">
                      {activeGoals.slice(0, 3).map(g => (
                        <div key={g.id}>
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-medium text-foreground truncate flex-1 mr-2">{g.title}</p>
                            <span className="text-[10px] text-muted-foreground flex-shrink-0">{g.progress || 0}%</span>
                          </div>
                          <Progress value={g.progress || 0} className="h-1" />
                        </div>
                      ))}
                      {activeGoals.length > 3 && (
                        <p className="text-[10px] text-muted-foreground">+{activeGoals.length - 3} more active</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── My Development sub-card ───────────────────────────────── */}
        {hasDevData && (
          <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
            <button
              className="flex items-center justify-between w-full text-left"
              onClick={() => { const v = !devExpanded; setDevExpanded(v); try { localStorage.setItem("cl_collapse_scorecard_dev", JSON.stringify(v)); } catch {} }}
            >
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Development</p>
              <div className="flex items-center gap-2">
                <SectionLink to="/my-development" label="All" />
                {devExpanded
                  ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
              </div>
            </button>
            {devExpanded && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {DEV_STATS.map((s) => {
                  const Icon = s.icon;
                  return (
                    <div key={s.key} className={`rounded-xl ${s.bg} px-2.5 py-2.5 text-center`}>
                      <Icon className={`w-3.5 h-3.5 mx-auto mb-1.5 ${s.color}`} />
                      <p className={`text-lg font-bold leading-none ${s.color}`}>{devStats[s.key]}</p>
                      <p className="text-[10px] text-muted-foreground mt-1 leading-tight">{s.label}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </LeadCard>
  );
}