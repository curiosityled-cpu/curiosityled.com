/**
 * TodaysPlaybook — Daily companion card.
 * Hero: Big 3 priorities (from last night or today's record)
 * Then: Situation signal → One move → Active goal → Loop closer
 */
import React, { useState, useEffect } from "react";
import {
  ArrowRight, CheckCircle2, Circle, MinusCircle,
  ChevronDown, ChevronUp, Flame, AlertTriangle, Target, Pencil, Loader2, X, Plus, BookOpen
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Big3QuickSet from "@/components/lead/Big3QuickSet";
import DecisionJournalCard from "@/components/lead/DecisionJournalCard";
import PlaybookInsights from "@/components/lead/PlaybookInsights";
import LeadCard from "@/components/lead/ui/LeadCard";
import TeamReadLine from "@/components/lead/TeamReadLine";
import { toast } from "sonner";

// ─── Big 3 item with status toggle ───────────────────────────────────────────
function Big3Item({ item, index, fromYesterday }) {
  const [done, setDone] = useState(item.status === "completed");
  return (
    <div className={`flex items-start gap-3 py-2.5 ${index > 0 ? "border-t border-border/60" : ""}`}>
      <button
        onClick={() => setDone(d => !d)}
        className="mt-0.5 flex-shrink-0 transition-colors"
      >
        {done
          ? <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          : <Circle className="w-5 h-5 text-muted-foreground/40 hover:text-[#0202ff]/50" />
        }
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium leading-snug transition-colors ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {item.title}
        </p>
        {item.context && (
          <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{item.context}</p>
        )}
      </div>
      {fromYesterday && (
        <span className="text-[9px] text-[#0202ff]/60 font-semibold uppercase tracking-wide flex-shrink-0 mt-0.5">Set last night</span>
      )}
    </div>
  );
}

// ─── Decision Journal outcome options ────────────────────────────────────────
const DECISION_OUTCOMES = [
  { value: "did_it",        label: "Did it",       Icon: CheckCircle2, color: "text-emerald-600", ring: "border-emerald-400 bg-emerald-50" },
  { value: "partly",        label: "Partly",       Icon: MinusCircle,  color: "text-amber-500",   ring: "border-amber-400 bg-amber-50" },
  { value: "not_yet",       label: "Not yet",      Icon: Circle,       color: "text-gray-400",    ring: "border-gray-300 bg-gray-50" },
  { value: "changed_course",label: "Changed course", Icon: ArrowRight, color: "text-blue-500",   ring: "border-blue-300 bg-blue-50" },
];

function DecisionLoopItem({ decision, onOutcomeSaved, onOpenAtreus }) {
  const [expanded, setExpanded]   = useState(false);
  const [outcome, setOutcome]     = useState(null);
  const [notes, setNotes]         = useState("");
  const [saving, setSaving]       = useState(false);
  const [done, setDone]           = useState(false);

  const handleSave = async () => {
    if (!outcome) return;
    setSaving(true);
    try {
      // Preserve JSON form fields by merging outcome notes into the existing JSON object
      let newOutcomeNotes = notes || undefined;
      const rawNotes = decision.outcome_notes || '';
      if (notes && rawNotes.startsWith('{')) {
        try {
          const existing = JSON.parse(rawNotes);
          newOutcomeNotes = JSON.stringify({ ...existing, outcome_text: notes });
        } catch { /* keep plain text */ }
      }
      await base44.entities.DecisionJournal.update(decision.id, {
        outcome,
        outcome_notes: newOutcomeNotes,
        outcome_date: new Date().toISOString(),
        status: 'completed',
      });
      setDone(true);
      toast.success("Outcome captured.");
      onOutcomeSaved?.();

      // If outcome wasn't ideal, trigger an Atreus debrief with full decision_context including pattern metadata
      if (outcome !== 'did_it' && onOpenAtreus) {
        try {
          const res = await base44.functions.invoke('analyzeDecisionQuality', {
            mode: 'debrief',
            decision_text: decision.decision_text,
            outcome,
            outcome_notes: notes,
          });
          // Handle both response structures: direct message string or object with nested fields
          const responseData = res.data || {};
          const debriefMsg = responseData.opening_prompt || responseData.debrief_message || responseData.message || `Let's debrief on how "${decision.decision_text.substring(0, 50)}..." went and what you're learning.`;
          
          // Pass decision context as flat object merged into context, not nested
          onOpenAtreus(debriefMsg, {
            mode: 'decision_debrief',
            decision_text: decision.decision_text,
            outcome,
            pattern_name: decision.pattern_name,
            pattern_bucket: decision.pattern_bucket,
            calibration_flag: responseData.overconfidence_detected ? 'overconfidence_bias' : null,
            pageType: 'today',
          });
        } catch (e) {
          // non-blocking — debrief is an enhancement; log for debugging
          console.warn('Decision debrief failed:', e.message);
        }
      }
    } catch (e) {
      console.error('Outcome save error', e);
      toast.error("Couldn't save outcome.");
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs text-emerald-600">
        <CheckCircle2 className="w-3.5 h-3.5" /> Loop closed on: <span className="font-medium truncate">{decision.decision_text}</span>
      </div>
    );
  }

  return (
    <div className="border-t border-border/60 first:border-t-0 pt-2 first:pt-0">
      <button className="flex items-start justify-between w-full text-left gap-2 py-1" onClick={() => setExpanded(v => !v)}>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-[#0202ff]/70 mb-0.5">{decision.pattern_name}</p>
          <p className="text-xs font-semibold text-foreground leading-snug line-clamp-2">{decision.decision_text}</p>
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />}
      </button>
      {expanded && (
        <div className="mt-2.5 space-y-2.5">
          <p className="text-xs text-muted-foreground">How did this play out?</p>
          <div className="grid grid-cols-2 gap-1.5">
            {DECISION_OUTCOMES.map(({ value, label, Icon, color, ring }) => (
              <button
                key={value}
                onClick={() => setOutcome(value)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-medium transition-all ${outcome === value ? ring + " " + color : "bg-muted/60 border-border text-muted-foreground hover:bg-muted"}`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
          {outcome && (
            <textarea
              placeholder={outcome === "did_it" ? "Any notes on how it went? (optional)" : "What happened? What would you do differently?"}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full text-sm text-foreground placeholder:text-muted-foreground bg-muted/50 border border-border rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-[#0202ff]/30"
              rows={2}
            />
          )}
          {outcome && (
            <Button size="sm" className="w-full bg-[#0202ff] hover:bg-[#0101dd] text-white text-xs h-8" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Capture outcome"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function TodaysPlaybook({ pulse, todayRecord, yesterdayBig3 = [], trends, goals, assignments, pulses, pendingDecisions = [], topPattern, crossToolData, teamRead = null, insight, hasInAppPatterns = false, onDecisionCommitted, onDecisionOutcomeSaved, onOpenAtreus, onRefresh, onBig3Saved, userEmail, isMorningWindow }) {
  const [loopExpanded, setLoopExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_playbook_loop"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });
  const [playbookExpanded, setPlaybookExpanded] = useState(() => {
    try { const s = localStorage.getItem("cl_collapse_playbook"); return s !== null ? JSON.parse(s) : true; } catch { return true; }
  });

  // Filter decisions older than 7 days for outcome surface in Close the Loop
  // Use timezone-aware date comparison: decisions are stored as ISO UTC, so we compare ISO strings
  const sevenDaysAgoET = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(d);
  })();
  const outcomePendingDecisions = (pendingDecisions || []).filter(d => {
    if (!d.created_date) return false;
    const decisionDateET = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date(d.created_date));
    return decisionDateET < sevenDaysAgoET;
  });

  // Determine the Big 3 to show: today's record first, then fall back to yesterday's.
  // Yesterday's Big 3 were set in last night's evening check-in FOR today — they should
  // show immediately in the morning, not be hidden until the morning check-in is done.
  const todayBig3     = (todayRecord?.big3_priorities || []).filter(p => p?.title);
  const big3          = todayBig3.length > 0 ? todayBig3 : yesterdayBig3.filter(p => p?.title);
  const big3FromYesterday = todayBig3.length === 0 && big3.length > 0;

  return (
    <LeadCard padded={false} className="overflow-hidden">

      {/* ── Accent bar ─────────────────────────────────────────────────── */}
      <div className="h-0.5 w-full" style={{ backgroundColor: '#0202ff' }} />

      {/* ── Header ──────────────────────────────────────────────────── */}
      <button
        onClick={() => { const v = !playbookExpanded; setPlaybookExpanded(v); try { localStorage.setItem("cl_collapse_playbook", JSON.stringify(v)); } catch {} }}
        className="flex items-center gap-2.5 px-5 py-3.5 w-full text-left group"
      >
        <BookOpen className="w-4 h-4 text-[#0202ff] flex-shrink-0" />
        <p className="text-sm font-semibold text-[var(--ld-text)] flex-1 group-hover:opacity-80 transition-opacity">Today's Playbook</p>
        {big3FromYesterday && (
          <span className="text-[10px] text-[#6c84e8] font-medium bg-[#0202ff]/10 dark:bg-[#0202ff]/15 dark:text-[#8fa4f0] px-2 py-0.5 rounded-full">From last night</span>
        )}
        {playbookExpanded
          ? <ChevronUp className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-[var(--ld-muted)] flex-shrink-0" />}
      </button>

      {/* ── Content area ─────────────────────────────────────────────── */}
      {playbookExpanded && (
      <div className="px-5 pb-5 space-y-4 border-t border-[var(--ld-border)] pt-4">

        {/* ── The team's week, beside your own ───────────────────────── */}
        {teamRead && (
          <TeamReadLine
            items={[
              { value: `${teamRead.participation}%`, label: "of team checked in" },
              { value: teamRead.checkins, label: "check-ins" },
              { value: `${teamRead.goalsPct}%`, label: "goals complete" },
            ]}
          />
        )}

        {/* ── BIG 3 block ────────────────────────────────────────────── */}
        <div className="border-t border-[var(--ld-border)] pt-3 first:border-t-0 first:pt-0">
          <p className="text-[10px] font-bold text-[var(--ld-muted)] uppercase tracking-widest mb-2">Your Big 3 Priorities</p>
          {big3.length > 0 ? (
            <div>
              {big3.map((p, i) => (
                <Big3Item key={p.id || i} item={p} index={i} fromYesterday={false} />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground italic">
                No priorities were set last night.
              </p>
              <Big3QuickSet todayRecord={todayRecord} onSaved={onBig3Saved} />
            </div>
          )}
        </div>

        {/* ── Close the loop sub-card ────────────────────────────────── */}
        {outcomePendingDecisions.length > 0 && (
          <div className="border-t border-[var(--ld-border)] pt-3">
            <button className="flex items-center justify-between w-full text-left" onClick={() => { const v = !loopExpanded; setLoopExpanded(v); try { localStorage.setItem("cl_collapse_playbook_loop", JSON.stringify(v)); } catch {} }}>
              <p className="text-[10px] font-bold text-[var(--ld-muted)] uppercase tracking-widest">Close the loop</p>
              {loopExpanded
                ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
            </button>

            {loopExpanded && (
              <div className="mt-3 space-y-4">

                {/* Decisions subsection */}
                {outcomePendingDecisions.length > 0 && (
                  <div>
                    <p className="text-[9px] font-bold text-[#0202ff]/70 uppercase tracking-widest mb-2">Entries (7+ days old)</p>
                    <div className="space-y-1">
                      {outcomePendingDecisions.map(d => (
                        <DecisionLoopItem
                          key={d.id}
                          decision={d}
                          onOutcomeSaved={() => onDecisionOutcomeSaved?.()}
                          onOpenAtreus={onOpenAtreus}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <DecisionJournalCard />
              </div>
            )}
          </div>
        )}

        {/* ── Patterns & narrative: the read that closes the playbook ── */}
        <PlaybookInsights
          crossToolData={crossToolData}
          hasInAppPatterns={hasInAppPatterns}
          trends={trends}
          insight={insight}
          goals={goals}
          pulses={pulses}
          pendingDecisions={pendingDecisions}
          onOpenAtreus={onOpenAtreus}
          onDecisionCommitted={onDecisionCommitted}
        />
      </div>
      )}
    </LeadCard>
  );
}