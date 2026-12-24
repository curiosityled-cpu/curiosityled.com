/**
 * ManagerToday — The Daily Companion + Patterns (unified)
 * Route: /today
 *
 * Redesigned around a calm "headline + detail" density model:
 *   - Top Bar Rail: org badge + preset pill | density toggle + settings
 *   - Headline Tier Hero: greeting, signal, top priority, next move
 *   - 4 Collapsible Detail Zones (Today's Rhythm / What the System Sees / Your Work / Reflect)
 *   - Patterns tab preserved for deep-dive
 *
 * Density (compact/detailed) resolves from user preference → org default → compact.
 * Check-in measures resolve from the active preset (org default + user override).
 */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { loadCheckInHistory } from "@/lib/checkInStore";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { actingAsPayload } from "@/lib/impersonation";
import { useAuth } from "@/lib/AuthContext";
import { useAtreusChat } from "@/components/ai/AtreusContext";
import { useAtreusOrchestrator } from "@/components/ai/useAtreusOrchestrator";
import { ChevronRight, SlidersHorizontal, X, Target, Lightbulb, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CheckInSettings from "@/components/checkin/CheckInSettings";
import MorningCheckIn from "@/components/checkin/MorningCheckIn";
import EveningCheckIn from "@/components/checkin/EveningCheckIn";
import MiddayPriorityLoop from "@/components/checkin/MiddayPriorityLoop";
import WeeklyRhythmReflection from "@/components/checkin/WeeklyRhythmReflection";
import { runBpoPatternEngine } from "@/components/patterns/bpoPatternEngine";
import TodaysPlaybook from "@/components/lead/TodaysPlaybook";
import CheckInTrendDashboard from "@/components/patterns/CheckInTrendDashboard";
import TalentScorecard from "@/components/lead/TalentScoreCard";
import TeamOverviewSection from "@/components/team/TeamOverviewSection";
import DecisionJournalCard from "@/components/lead/DecisionJournalCard";
import { useActiveClientId } from "@/components/contexts/ClientContext";

// Density + preset
import { useManagerPreferences } from "@/hooks/useManagerPreferences";
import ZoneCard from "@/components/density/ZoneCard";
import DynamicHeroHeader from "@/components/lead/DynamicHeroHeader";
import DayScopeToggle from "@/components/lead/DayScopeToggle";
import LeadSection from "@/components/lead/ui/LeadSection";
import { buildLeadWeek } from "@/lib/leadWeek";

/**
 * One row per day, server record first and the browser's own copy on top —
 * the local store carries what this device just saved, the server record is
 * what a check-in made anywhere else left behind.
 */
function mergeCheckIns(base = [], extra = []) {
  const byDate = new Map();
  for (const r of base) if (r?.check_in_date) byDate.set(r.check_in_date, r);
  for (const r of extra) {
    if (!r?.check_in_date) continue;
    byDate.set(r.check_in_date, { ...(byDate.get(r.check_in_date) || {}), ...r });
  }
  return [...byDate.values()].sort((a, b) => (a.check_in_date < b.check_in_date ? 1 : -1));
}

function getFirstName(user) {
  const raw = user?.display_name || user?.data?.display_name || user?.full_name;
  return raw && raw.trim() && !raw.includes('@') ? raw.split(' ')[0] : 'there';
}

// "17:00" → minutes since midnight. Anything unreadable falls back to the
// platform default, so a missing setting never closes a card for the day.
function timeToMinutes(value, fallback) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

export default function ManagerToday() {
  const { user } = useAuth();
  const activeClientId = useActiveClientId();
  const queryClient = useQueryClient();
  const { openWithContext } = useAtreusChat();
  const { preset, standardMeasures, presetId, client: clientOrg } = useManagerPreferences();
  const [showSettings, setShowSettings] = useState(false);
  const [showWeeklyReflection, setShowWeeklyReflection] = useState(false);
  // Which half of the Lead page is in front of the reader: their own day, or
  // their team's. One view at a time, so neither has to be scrolled past.
  const [dayScope, setDayScope] = useState("mine");

  const todayET = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());

  const [localBig3Override, setLocalBig3Override] = useState(() => {
    try {
      const saved = sessionStorage.getItem('today_big3_override');
      if (!saved) return null;
      const { date, data } = JSON.parse(saved);
      if (date === todayET) return data;
      sessionStorage.removeItem('today_big3_override');
    } catch {}
    return null;
  });

  const { data: todayData, refetch: refetchToday } = useQuery({
    queryKey: ['daily-checkin-today', user?.email, todayET],
    queryFn: async () => {
      try {
        const res = await base44.functions.invoke("saveDailyCheckIn", { action: "get_today", client_date: todayET, ...actingAsPayload() });
        return { record: res.data?.record || null, yesterday_big3: res.data?.yesterday_big3 || [] };
      } catch { return { record: null, yesterday_big3: [] }; }
    },
    enabled: !!user?.email,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    // Today's record is read from the server on every arrival: while proxying,
    // a cached day from another identity must never stand in for this person's.
    refetchOnMount: 'always',
  });

  const todayRecord = todayData === undefined ? undefined : (todayData?.record ?? null);
  const yesterdayBig3 = todayData?.yesterday_big3 || [];

  // Completed days come from the server as well as this browser, so a check-in
  // made on another device still fills the week strip in the hero.
  const { data: serverHistory = [] } = useQuery({
    queryKey: ['daily-checkin-history', user?.email],
    queryFn: async () => {
      try {
        return await base44.entities.DailyCheckIn.filter(
          { user_email: user.email },
          '-check_in_date',
          30
        );
      } catch { return []; }
    },
    enabled: !!user?.email,
    staleTime: 5 * 60 * 1000,
  });

  const [checkInHistory, setCheckInHistory] = useState([]);
  useEffect(() => {
    if (!user?.email) return;
    setCheckInHistory(mergeCheckIns(serverHistory, loadCheckInHistory(user.email)));
  }, [user?.email, serverHistory]);

  const prevDateRef = useRef(todayET);
  useEffect(() => {
    if (prevDateRef.current !== todayET) {
      prevDateRef.current = todayET;
      setLocalBig3Override(null);
      try { sessionStorage.removeItem('today_big3_override'); } catch {}
    }
  }, [todayET]);

  const handleCheckInComplete = (big3Priorities, type, scores) => {
    if (big3Priorities && big3Priorities.length > 0) {
      setLocalBig3Override(big3Priorities);
      try {
        sessionStorage.setItem('today_big3_override', JSON.stringify({ date: todayET, data: big3Priorities }));
      } catch {}
    } else if (big3Priorities !== null && big3Priorities !== undefined) {
      setLocalBig3Override(null);
      try { sessionStorage.removeItem('today_big3_override'); } catch {}
    }
    if (type === 'midday') {
      queryClient.invalidateQueries({ queryKey: ['daily-checkin-today', user?.email] });
    }
    const update = {};
    if (type === 'morning') { update.morning_completed = true; update.morning_completed_at = new Date().toISOString(); }
    if (type === 'midday') { update.midday_loop_completed = true; update.midday_loop_completed_at = new Date().toISOString(); update.big3_priorities = big3Priorities || []; }
    if (type === 'evening') { update.evening_completed = true; update.evening_completed_at = new Date().toISOString(); update.big3_priorities = big3Priorities || []; }
    if (scores) {
      if (scores.energy != null) update.energy_score = scores.energy;
      if (scores.confidence != null) update.confidence_score = scores.confidence;
      if (scores.focus != null) update.focus_score = scores.focus;
      if (scores.load != null) update.load_score = scores.load;
      if (scores.growth != null) update.growth_score = scores.growth;
    }

    const optimisticRecord = { check_in_date: todayET, ...(todayData?.record || {}), ...update };
    if (type === 'morning' && !optimisticRecord.big3_priorities?.length && localBig3Override?.length) {
      optimisticRecord.big3_priorities = localBig3Override;
    }
    queryClient.setQueryData(['daily-checkin-today', user?.email, todayET], (old) => {
      const existing = old || { record: null, yesterday_big3: [] };
      return { ...existing, record: optimisticRecord };
    });

    if (user?.email) {
      setCheckInHistory(mergeCheckIns(serverHistory, loadCheckInHistory(user.email)));
      queryClient.invalidateQueries({ queryKey: ['daily-checkin-history', user?.email] });
    }

    queryClient.invalidateQueries({ queryKey: ['ml-pulses', user?.email, activeClientId] });
  };

  const { data: insight } = useQuery({
    queryKey: ['ml-insight', user?.email],
    queryFn: async () => {
      try {
        const rows = await base44.entities.AssessmentInsights.filter({ user_email: user.email }, '-created_date', 1);
        if (rows[0]) return rows[0];
      } catch {}
      try {
        const assessments = await base44.entities.Assessment.filter({ email: user.email }, '-created_date', 1);
        if (!assessments[0]) return null;
        const a = assessments[0];
        const competencies = [
          { key: 'Situational Intelligence', pct: a.si_pct },
          { key: 'Decision Making', pct: a.dm_pct },
          { key: 'Communication', pct: a.comm_pct },
          { key: 'Resource Management', pct: a.rm_pct },
          { key: 'Stakeholder Management', pct: a.sm_pct },
          { key: 'Performance Management', pct: a.pm_pct },
        ].filter(c => c.pct != null).sort((a, b) => b.pct - a.pct);
        return {
          id: a.id, created_date: a.created_date, archetype: a.archetype_label,
          top_strengths: competencies.slice(0, 2).map(c => `${c.key} (${c.pct}%)`),
          development_areas: competencies.slice(-2).reverse().map(c => `${c.key} (${c.pct}%)`)
        };
      } catch {}
      return null;
    },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['ml-goals', user?.email, activeClientId],
    queryFn: async () => {
      try {
        const scope = activeClientId ? { client_id: activeClientId } : {};
        const byCreator = await base44.entities.Goal.filter({ ...scope, created_by: user.email, status: 'active' }, '-created_date', 15);
        if (byCreator.length > 0) return byCreator;
        return await base44.entities.Goal.filter({ ...scope, assigned_to_emails: { $in: [user.email] }, status: 'active' }, '-created_date', 15);
      } catch { return []; }
    },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ['ml-assignments', user?.email],
    queryFn: async () => { try { return await base44.entities.AssignedLearning.filter({ user_email: user.email }, '-created_date', 10); } catch { return []; } },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  // Trends and pulses both feed the Patterns card, so they carry the tenant scope:
  // a manager working across two organisations reads only the active one here.
  const tenantScope = useMemo(() => (activeClientId ? { client_id: activeClientId } : {}), [activeClientId]);

  const { data: trends = null } = useQuery({
    queryKey: ['ml-trends', user?.email, activeClientId],
    queryFn: async () => { try { const rows = await base44.entities.ManagerTrends.filter({ ...tenantScope, user_email: user.email }, '-last_trend_computed_at', 1); return rows[0] || null; } catch { return null; } },
    enabled: !!user?.email, staleTime: 30 * 60 * 1000,
  });

  const { data: recentPulses = [] } = useQuery({
    queryKey: ['ml-pulses', user?.email, activeClientId],
    queryFn: async () => { try { return await base44.entities.ManagerPulse.filter({ ...tenantScope, user_email: user.email }, '-created_date', 50); } catch { return []; } },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: latestAssessment = null } = useQuery({
    queryKey: ['ml-assessment-latest', user?.email],
    queryFn: async () => { try { const rows = await base44.entities.Assessment.filter({ email: user.email }, '-created_date', 1); return rows[0] || null; } catch { return null; } },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: pendingDecisions = [], refetch: refetchDecisions } = useQuery({
    queryKey: ['ml-pending-decisions', user?.email, activeClientId],
    queryFn: async () => {
      if (!user?.email) return [];
      try {
        return await base44.entities.DecisionJournal.filter(
          { ...tenantScope, user_email: user.email, status: 'committed' },
          '-created_date',
          50
        );
      } catch (e) {
        return [];
      }
    },
    enabled: !!user?.email,
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  const topPattern = useMemo(() => {
    const patterns = runBpoPatternEngine({ trends, checkIns: checkInHistory, goals, activities: [], pulses: recentPulses });
    return patterns[0] || null;
  }, [trends, checkInHistory, goals, recentPulses]);

  // Cross-tool patterns: in-app patterns + external signals (Outlook, Google Calendar, HubSpot)
  // + simulated demo patterns for unconnected tools (Viva, LMS, HRIS, watchdog)
  const inAppPatternsForCrossTool = useMemo(
    () => runBpoPatternEngine({ trends, checkIns: checkInHistory, goals, activities: [], pulses: recentPulses }),
    [trends, checkInHistory, goals, recentPulses]
  );

  const { data: crossToolData = null } = useQuery({
    queryKey: ['ml-cross-tool-patterns', user?.email, activeClientId],
    queryFn: async () => {
      try {
        const res = await base44.functions.invoke('getCrossToolPatterns', {
          inAppPatterns: inAppPatternsForCrossTool,
        });
        return res.data?.data || null;
      } catch { return null; }
    },
    enabled: !!user?.email && inAppPatternsForCrossTool.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const decisionContextForOrchestrator = topPattern && pendingDecisions.length > 0 ? {
    mode: 'pattern_linked_decision',
    pattern_name: topPattern.name,
    pattern_bucket: topPattern.bucket,
  } : null;

  const { orchestratorData } = useAtreusOrchestrator({
    page: 'today',
    active_pattern: topPattern?.name || null,
    check_in_state: todayRecord ? {
      morning_done: !!todayRecord.morning_completed,
      evening_done: !!todayRecord.evening_completed,
      energy_score: todayRecord.energy_score,
      load_score: todayRecord.load_score,
    } : null,
    pending_decisions: pendingDecisions.length > 0 ? {
      count: pendingDecisions.length,
      recent: pendingDecisions.slice(0, 3).map(d => ({
        id: d.id,
        decision_text: d.decision_text,
        pattern_name: d.pattern_name,
        confidence: d.confidence,
        status: d.status,
      }))
    } : null,
    decision_context: decisionContextForOrchestrator,
    enabled: !!user?.email,
  });

  const openAtreus = (msg, decisionContext = null) => {
    openWithContext({
      context: {
        pageType: 'today',
        user_name: getFirstName(user),
        orchestrator_mode: orchestratorData?.mode,
        signal_score: orchestratorData?.signal_score,
        situation: orchestratorData?.situation,
        ...(decisionContext && {
          decision_mode: decisionContext.mode,
          decision_text: decisionContext.decision_text,
          outcome: decisionContext.outcome,
          pattern_name: decisionContext.pattern_name,
          pattern_bucket: decisionContext.pattern_bucket,
          calibration_flag: decisionContext.calibration_flag,
          related_decisions: decisionContext.related_decisions,
        }),
      },
      starterMessage: msg || orchestratorData?.opening_message || "I'd like to reflect on my leadership this week."
    });
  };

  const { data: kpis = [] } = useQuery({
    queryKey: ['ml-kpis', user?.email, activeClientId],
    queryFn: async () => {
      try {
        const scope = activeClientId ? { client_id: activeClientId } : {};
        const mine = await base44.entities.KPI.filter({ ...scope, owner_email: user.email, status: "active" }, "-updated_date", 10);
        if (mine.length > 0) return mine;
        // No KPIs of their own: read the shared KPIs the organisation is steering by,
        // so the scorecard shows real measures instead of an empty KPI section.
        return await base44.entities.KPI.filter({ ...scope, visibility: "shared", status: "active" }, "-updated_date", 10);
      } catch { return []; }
    },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: cascadedGoals = [] } = useQuery({
    queryKey: ['ml-cascaded-goals', user?.email, activeClientId],
    queryFn: async () => {
      try {
        const scope = activeClientId ? { client_id: activeClientId } : {};
        const allShared = await base44.entities.Goal.filter({ ...scope, visibility: "shared", status: "active" }, "-updated_date", 10);
        return allShared.filter(g => g.created_by !== user?.email);
      } catch { return []; }
    },
    enabled: !!user?.email, staleTime: 5 * 60 * 1000,
  });

  const { data: teamRollup } = useQuery({
    queryKey: ["teamRollup", user?.email, activeClientId],
    queryFn: async () => {
      const res = await base44.functions.invoke(
        "getTeamRollup",
        activeClientId ? { client_id: activeClientId } : {}
      );
      return res.data;
    },
    enabled: !!user?.email,
    staleTime: 60_000,
  });

  const firstName = getFirstName(user);
  const hour = parseInt(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hour: 'numeric', hour12: false
  }).format(new Date()), 10);

  const isMorningWindow = hour >= 5 && hour < 15;
  const isMiddayWindow = hour >= 11 && hour < 14;

  // The organisation's own choice of which check-ins run applies to everyone in
  // it, so an evening-only organisation is never offered a morning check-in.
  // An organisation that has never chosen keeps both, as before.
  const checkInConfig = clientOrg?.settings?.check_in_config || {};
  const checkInTypes = checkInConfig.ic_automation_type || "both";
  const runsMorning = checkInTypes !== "evening";
  const runsEvening = checkInTypes !== "morning";

  // Every card is on the page from the start of the day: what waits is the
  // notification, not the card. Only the evening check-in is held closed, until
  // the time this organisation set in its check-in schedule.
  const nowMinutes = timeToMinutes(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
    }).format(new Date()),
    hour * 60
  );
  // The organisation decides whether the evening card is held closed at all, and
  // at what time it opens. Unset keeps the lock on and follows the evening send
  // time, which is how it behaved before the switch existed.
  const eveningLockOn = checkInConfig.evening_lock_enabled !== false;
  const eveningOpensAt = eveningLockOn
    ? timeToMinutes(
        checkInConfig.evening_lock_time || checkInConfig.evening_send_time,
        17 * 60
      )
    : 0;
  const eveningOpen = nowMinutes >= eveningOpensAt;
  const eveningOpensLabel = new Date(2000, 0, 1, Math.floor(eveningOpensAt / 60), eveningOpensAt % 60)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const morningDone = !!todayRecord?.morning_completed;
  const eveningDone = !!todayRecord?.evening_completed;

  const showMorningCheckIn = runsMorning && !morningDone;
  // Running both types, the evening card appears once the morning check-in is
  // submitted; an evening-only organisation sees it from the start of the day.
  const showEveningCheckIn = runsEvening && !eveningDone && (!runsMorning || morningDone);
  const showMiddayLoop = isMiddayWindow && !todayRecord?.midday_loop_completed;

  const allDone = todayRecord?.morning_completed && todayRecord?.evening_completed;
  const hasHistoricalData = checkInHistory.length >= 1;

  // This week's check-ins, for the strip under the hero greeting
  const { days: weekDays, streak: checkInStreak } = useMemo(
    () => buildLeadWeek(todayRecord ? [todayRecord, ...checkInHistory] : checkInHistory, todayET),
    [checkInHistory, todayRecord, todayET]
  );

  // ── Headline derivations ──
  const etHour = hour;
  const greeting = etHour < 12 ? 'Good morning' : etHour < 17 ? 'Good afternoon' : 'Good evening';
  const day = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric' });

  // ── Zone 1 content (Today's Rhythm) ──
  const rhythmContent = (
    <>
      {runsMorning && (showMorningCheckIn || morningDone) && (
        <MorningCheckIn
          todayRecord={todayRecord}
          userEmail={user?.email}
          measures={preset.measures}
          fallbackMeasures={standardMeasures}
          onComplete={handleCheckInComplete}
        />
      )}
      {(showMiddayLoop || todayRecord?.midday_loop_completed) && (
        <MiddayPriorityLoop
          todayRecord={localBig3Override ? { ...todayRecord, big3_priorities: localBig3Override } : todayRecord}
          onComplete={handleCheckInComplete}
        />
      )}
      {isMiddayWindow && !todayRecord?.midday_loop_completed && !todayRecord?.big3_priorities?.length && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3.5 flex items-start gap-3">
          <span className="text-lg flex-shrink-0">📋</span>
          <div>
            <p className="text-sm font-semibold text-amber-800">No priorities set for today</p>
            <p className="text-xs text-amber-700 leading-relaxed mt-0.5">
              Set your Big 3 tonight in the evening check-in so tomorrow's midday loop has something to track.
            </p>
          </div>
        </div>
      )}
      {runsEvening && (showEveningCheckIn || eveningDone) && (
        <EveningCheckIn
          todayRecord={todayRecord}
          userEmail={user?.email}
          goals={goals}
          measures={preset.measures}
          fallbackMeasures={standardMeasures}
          onComplete={handleCheckInComplete}
          isActiveWindow={eveningOpen}
          locked={!eveningOpen}
          opensAtLabel={eveningOpensLabel}
        />
      )}
      {!!user?.email && (
        <TodaysPlaybook
          todayRecord={localBig3Override ? { ...todayRecord, big3_priorities: localBig3Override } : todayRecord}
          yesterdayBig3={yesterdayBig3}
          pulse={recentPulses[0] || null}
          trends={trends}
          goals={goals}
          assignments={assignments}
          pulses={recentPulses}
          pendingDecisions={pendingDecisions}
          topPattern={topPattern}
          crossToolData={crossToolData}
          insight={insight}
          hasInAppPatterns={inAppPatternsForCrossTool.length > 0}
          onDecisionCommitted={refetchDecisions}
          onDecisionOutcomeSaved={async () => { await refetchDecisions(); }}
          onOpenAtreus={openAtreus}
          onBig3Saved={(priorities) => {
            setLocalBig3Override(priorities);
            try {
              sessionStorage.setItem('today_big3_override', JSON.stringify({ date: todayET, data: priorities }));
            } catch {}
            queryClient.invalidateQueries({ queryKey: ['daily-checkin-today', user?.email] });
          }}
          onRefresh={() => {
            queryClient.invalidateQueries({ queryKey: ['daily-checkin-today', user?.email] });
            refetchToday();
          }}
          userEmail={user?.email}
          isMorningWindow={isMorningWindow}
        />
      )}
      {allDone && (
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl px-5 py-4 flex items-start gap-3">
          <span className="text-xl flex-shrink-0">✅</span>
          <div>
            <p className="text-sm font-semibold text-emerald-800">You've completed today's rhythm</p>
            <p className="text-xs text-emerald-700 leading-relaxed mt-0.5">
              Morning intent, midday check, and evening reflection — all done. See you tomorrow.
            </p>
          </div>
        </div>
      )}
    </>
  );

  // ── Zone 3 content (Reflect) ──
  const reflectContent = (
    <>
      <CheckInTrendDashboard checkIns={(() => {
        const ids = new Set(checkInHistory.map(r => r.check_in_date));
        const hasToday = ids.has(todayET);
        const hasScores = todayRecord && (todayRecord.energy_score != null || todayRecord.confidence_score != null);
        return (!hasToday && hasScores) ? [todayRecord, ...checkInHistory] : checkInHistory;
      })()} assessment={latestAssessment} />
      {hasHistoricalData && (
        <button
          onClick={() => setShowWeeklyReflection(true)}
          className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors group"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="w-4 h-4 text-[var(--ld-accent)] flex-shrink-0" />
            <div className="text-left">
              <p className="text-sm font-semibold text-slate-900">Weekly reflections</p>
              <p className="text-[10px] text-slate-500">Charts, AI narrative, risks, recognition & next steps</p>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}
    </>
  );

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-6">
      {/* ── Headline Tier Hero ── */}
      <DynamicHeroHeader
        firstName={firstName}
        greeting={greeting}
        day={day}
        hour={hour}
        todayRecord={todayRecord}
        userEmail={user?.email}
        weekDays={weekDays}
        streak={checkInStreak}
        onSettingsClick={() => setShowSettings(s => !s)}
      />

      {/* ── My Day | Team's Day ── */}
      <div className="mt-4">
        <DayScopeToggle value={dayScope} onChange={setDayScope} />
      </div>

      {dayScope === "mine" ? (
        /* ── Main grid: Rhythm + Playbook (left) | Scorecard + Reflect (right) ── */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-4">
            {rhythmContent}
          </div>

          <div className="space-y-4">
            <TalentScorecard kpis={kpis} cascadedGoals={cascadedGoals} goals={goals} />
            <ZoneCard
              title="Reflect"
              icon={Lightbulb}
              iconColor="text-[var(--ld-purple)]"
              accentColor="#9c4de6"
              collapsible
              defaultExpanded
            >
              {reflectContent}
            </ZoneCard>
          </div>
        </div>
      ) : (
        /* ── Team's Day: pulse, roster and talent read ── */
        <div>
          {teamRollup && !teamRollup.error && (
            (teamRollup.scope_size || 0) > 0 ||
            (teamRollup.members?.length || 0) > 0 ||
            (teamRollup.hierarchy?.length || 0) > 0 ||
            (teamRollup.subtree_cards?.length || 0) > 0 ||
            (teamRollup.frontline_members?.length || 0) > 0
          ) ? (
            <>
              <LeadSection
                label="Your team"
                description="Pulse, roster and talent read across your reporting tree."
              />
              <div className="mt-3">
                <TeamOverviewSection rollup={teamRollup} />
              </div>
            </>
          ) : (
            <div className="ld-card px-5 py-6">
              <p className="text-sm font-semibold text-[var(--ld-text)]">No team is linked to you yet</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
                Your team's day appears here once people are assigned to report to you.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Weekly reflection modal */}
      <WeeklyRhythmReflection
        isOpen={showWeeklyReflection}
        onClose={() => setShowWeeklyReflection(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['ml-pulses', user?.email, activeClientId] });
          queryClient.invalidateQueries({ queryKey: ['daily-checkin-history', user?.email] });
        }}
        userEmail={user?.email}
        assessmentInsight={insight}
      />

      {/* Settings slide-out */}
      <AnimatePresence>
        {showSettings && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40"
              onClick={() => setShowSettings(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-background z-50 overflow-y-auto shadow-2xl"
            >
              <div className="sticky top-0 bg-background border-b border-border px-5 py-4 flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0202ff]" />
                  <p className="text-sm font-semibold text-foreground">Lead Settings</p>
                </div>
                <button onClick={() => setShowSettings(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5">
                <CheckInSettings />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}