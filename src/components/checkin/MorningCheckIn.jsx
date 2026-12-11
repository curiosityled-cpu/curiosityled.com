/**
 * MorningCheckIn — 5-measure morning self-check (configurable preset).
 * Uses AI-generated Likert statements from saveDailyCheckIn backend.
 * Measures come from the active check-in preset (passed via props).
 * Notes are opt-in (collapsed behind "+ add a note") to shorten the flow.
 */
import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { saveCheckInToHistory } from "@/lib/checkInStore";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Sun, ChevronRight, CheckCircle2, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHECK_IN_PRESETS, SCALE_LABELS, withStandardMeasuresFallback } from "@/lib/checkInPresets";
import { useCustomCheckInQuestions } from "@/hooks/useCustomCheckInQuestions";
import CustomQuestionsCard from "@/components/checkin/CustomQuestionsCard";
import RetroactiveCheckInCard from "@/components/checkin/RetroactiveCheckInCard";
import { actingAsPayload, impersonatedEmail } from "@/lib/impersonation";
import { useActiveClientId } from "@/components/contexts/ClientContext";

const DEFAULT_MEASURES = CHECK_IN_PRESETS.balance.measures;

function ScorePicker({ value, onChange }) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all
            ${value === n
              ? "bg-[#0202ff] text-white shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
          {n}
          <span className="block text-[9px] font-normal leading-tight mt-0.5 opacity-80">
            {SCALE_LABELS[n]}
          </span>
        </button>
      ))}
    </div>
  );
}

function OptInNote({ value, onChange }) {
  const [expanded, setExpanded] = useState(!!value);
  if (expanded) {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Add a note (optional)"
        rows={2}
        autoFocus
        className="w-full text-sm bg-muted/40 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/60"
      />
    );
  }
  return (
    <button
      onClick={() => setExpanded(true)}
      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-0.5"
    >
      <Plus className="w-3 h-3" /> Add a note
    </button>
  );
}

function getTodayET() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function getDraftKey(userEmail) {
  return `morning_draft_${userEmail}_${getTodayET()}`;
}

const COMPLETED_KEY = "morning_checkin_completed";

function wasCompletedToday(userEmail) {
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    if (!raw) return false;
    const { date, email } = JSON.parse(raw);
    return date === getTodayET() && email === userEmail;
  } catch { return false; }
}

function markCompletedToday(userEmail, scores) {
  try {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify({ date: getTodayET(), email: userEmail, scores }));
  } catch {}
}

export default function MorningCheckIn({ onComplete, todayRecord, userEmail, measures = DEFAULT_MEASURES, fallbackMeasures = DEFAULT_MEASURES }) {
  // The organisation the day belongs to, stamped on the record so the org's own
  // check-in reporting can see it. The record itself stays owner-only.
  const activeClientId = useActiveClientId();

  // DB truth takes priority once loaded, but localStorage completion is a floor:
  // if the user just completed (localStorage says done) but the DB hasn't persisted yet
  // (fire-and-forget save still in-flight), we trust localStorage to prevent a reset.
  const alreadyDone = !!todayRecord?.morning_completed || wasCompletedToday(userEmail);

  // Initialize step to 6 immediately if we already know it's done — prevents flash of step 1
  const [step, setStep] = useState(() => alreadyDone ? 6 : 0);
  const [questions, setQuestions] = useState(null);
  const [scores, setScores] = useState(() => ({
    energy:     todayRecord?.energy_score     || 3,
    confidence: todayRecord?.confidence_score || 3,
    focus:      todayRecord?.focus_score      || 3,
    load:       todayRecord?.load_score       || 3,
    growth:     todayRecord?.growth_score     || 3,
  }));
  const [notes, setNotes] = useState(() => ({
    energy:     todayRecord?.energy_note     || "",
    confidence: todayRecord?.confidence_note || "",
    focus:      todayRecord?.focus_note      || "",
    load:       todayRecord?.load_note       || "",
    growth:     todayRecord?.growth_note     || "",
  }));
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [showRetroactive, setShowRetroactive] = useState(false);
  const { questions: customQs, loading: customLoading } = useCustomCheckInQuestions("morning");
  // With every standard measure switched off the custom questions carry the
  // check-in; where this person's role has none, the standard measures come back
  // so the check-in is never empty.
  const MEASURES = withStandardMeasuresFallback(
    measures,
    fallbackMeasures,
    customLoading ? null : customQs
  );
  // AI-generated custom question texts (keyed by question_key) to persist in
  // questions_used so history shows the exact text shown that day.
  const aiQuestionTexts = Object.fromEntries(
    (customQs || [])
      .filter((q) => q.is_ai_generated && q.title)
      .map((q) => [q.question_key, q.title])
  );
  const [customAnswers, setCustomAnswers] = useState(() => todayRecord?.custom_answers || {});
  const [customNotes, setCustomNotes] = useState(() => todayRecord?.custom_notes || {});
  const [customPending, setCustomPending] = useState(false);
  const updateCustomNote = (k, v) => setCustomNotes(n => ({ ...n, [k]: v }));

  // Guard against re-fetching questions on every re-render
  const fetchInitiatedRef = useRef(false);
  const stepRef = useRef(alreadyDone ? 6 : 0);

  // Persist in-progress draft to localStorage on every step/score/note change
  useEffect(() => {
    if (!userEmail || alreadyDone || step < 1 || step > MEASURES.length) return;
    const draft = { step, scores, notes, questions };
    localStorage.setItem(getDraftKey(userEmail), JSON.stringify(draft));
  }, [step, scores, notes, questions, userEmail, alreadyDone]);

  // Keep stepRef in sync so the effect can read current step without being a dependency
  useEffect(() => { stepRef.current = step; }, [step]);

  useEffect(() => {
    // Wait until we know the user and today's record status
    if (!userEmail) return;

    if (alreadyDone) {
      setStep(6);
      if (todayRecord && !editMode) {
        setScores({
          energy:     todayRecord.energy_score     || 3,
          confidence: todayRecord.confidence_score || 3,
          focus:      todayRecord.focus_score      || 3,
          load:       todayRecord.load_score       || 3,
          growth:     todayRecord.growth_score     || 3,
        });
        setNotes({
          energy:     todayRecord.energy_note     || "",
          confidence: todayRecord.confidence_note || "",
          focus:      todayRecord.focus_note      || "",
          load:       todayRecord.load_note       || "",
          growth:     todayRecord.growth_note     || "",
        });
      }
      localStorage.removeItem(getDraftKey(userEmail));
      return;
    }

    // todayRecord is still loading (undefined) and localStorage says not done — don't start the fetch yet
    if (todayRecord === undefined && !wasCompletedToday(userEmail)) return;

    // Don't reset step if we're already in the done state
    if (stepRef.current >= 6) return;

    // An organization can switch every standard measure off (custom-questions-only
    // check-ins). With no measures to step through there is nothing to load, so the
    // card moves straight on instead of waiting on prompts it will never show.
    if (MEASURES.length === 0) {
      // Nothing standard to answer. Wait for this person's questions before
      // committing, since their absence puts the standard measures back.
      if (customLoading) return;
      setStep(1);
      return;
    }

    // Try to rehydrate an in-progress draft first
    try {
      const raw = localStorage.getItem(getDraftKey(userEmail));
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.step >= 1 && draft.step <= MEASURES.length) {
          setStep(Math.min(draft.step, MEASURES.length));
          setScores(draft.scores);
          setNotes(draft.notes);
          if (draft.questions) setQuestions(draft.questions);
          fetchInitiatedRef.current = true;
          return;
        }
      }
    } catch { /* ignore parse errors */ }

    // Only fetch once per mount
    if (fetchInitiatedRef.current) return;
    fetchInitiatedRef.current = true;

    let cancelled = false;
    const timeout = setTimeout(() => { if (!cancelled) setStep(1); }, 8000);

    base44.functions.invoke("saveDailyCheckIn", { action: "get_questions", check_in_type: "morning", client_date: getTodayET(), ...actingAsPayload() })
      .then(res => {
        clearTimeout(timeout);
        if (!cancelled) { setQuestions(res.data?.questions || null); setStep(1); }
      })
      .catch(() => {
        clearTimeout(timeout);
        if (!cancelled) setStep(1);
      });

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [alreadyDone, userEmail, todayRecord, editMode, customLoading]);

  const currentMeasure = MEASURES[step - 1];

  const handleNext = () => {
    if (step < MEASURES.length) {
      setStep(s => s + 1);
    } else if (customQs.length > 0 && !customPending) {
      setCustomPending(true);
    } else {
      handleSave();
    }
  };

  const handleSave = () => {
    setSaving(true);
    // Immediately update UI and notify parent — don't wait for the API round-trip
    setStep(6);
    if (userEmail) {
      localStorage.removeItem(getDraftKey(userEmail));
      markCompletedToday(userEmail, scores);
      saveCheckInToHistory(userEmail, 'morning', scores); // persist to multi-day history store
    }
    // Pass null — morning check-in doesn't change Big 3. Passing [] would be
    // interpreted as "explicitly clear Big 3" and wipe the override.
    try { onComplete?.(null, 'morning', scores); } catch (cbErr) { console.error('onComplete error:', cbErr); }

    const today = getTodayET();
    // When the organization has switched every standard measure off, the answers
    // are the custom questions alone — sending the untouched default scores would
    // record a 3 the person never gave.
    const customPayload = customQs.length > 0
      ? { custom_answers: customAnswers, custom_notes: customNotes }
      : {};
    const scorePayload = MEASURES.length === 0
      ? {
          ...customPayload,
          questions_used: { ...(questions || {}), ...aiQuestionTexts },
        }
      : {
          energy_score: scores.energy, energy_note: notes.energy,
          confidence_score: scores.confidence, confidence_note: notes.confidence,
          focus_score: scores.focus, focus_note: notes.focus,
          load_score: scores.load, load_note: notes.load,
          growth_score: scores.growth, growth_note: notes.growth,
          ...customPayload,
          questions_used: { ...(questions || {}), ...aiQuestionTexts },
        };

    // Primary: direct entity save (most reliable, bypasses backend function RLS issues).
    // While proxying, the day belongs to the person being proxied and this browser
    // holds the administrator's token, so the save goes through the server instead.
    const acting = actingAsPayload();
    const completedPayload = { ...scorePayload, morning_completed: true, morning_completed_at: new Date().toISOString() };
    const directSave = acting.acting_as_email
      ? base44.functions.invoke("saveDailyCheckIn", {
          action: "save",
          check_in_type: "morning",
          client_date: today,
          existing_record_id: todayRecord?.id || null,
          ...acting,
          ...scorePayload,
        })
      : todayRecord?.id
        ? base44.entities.DailyCheckIn.update(todayRecord.id, completedPayload)
        : base44.entities.DailyCheckIn.create({ user_email: userEmail, client_id: activeClientId || undefined, check_in_date: today, check_in_type: 'morning', ...completedPayload });

    directSave.catch(err => {
      // Fallback: try backend function if direct save fails
      console.warn('Direct save failed, trying backend:', err);
      return base44.functions.invoke("saveDailyCheckIn", { action: "save", check_in_type: "morning", client_date: today, existing_record_id: todayRecord?.id || null, ...acting, ...scorePayload, questions_used: questions || {} });
    }).catch(err => {
      console.error('Save error:', err);
    }).finally(() => setSaving(false));
  };

  if (showRetroactive) {
    // While proxying, the day belongs to the person being proxied, so the card
    // reads and writes their record through the server.
    const proxied = impersonatedEmail() || undefined;
    return (
      <RetroactiveCheckInCard
        initialType="morning"
        targetEmail={proxied}
        actingAsEmail={proxied}
        onSaved={() => { setShowRetroactive(false); onComplete?.(null, 'morning', null); }}
        onCancel={() => setShowRetroactive(false)}
      />
    );
  }

  // Loading
  if (step === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
      </div>
    );
  }

  const handleEditSave = async () => {
    setSaving(true);
    const scorePayload = {
      energy_score: scores.energy, energy_note: notes.energy,
      confidence_score: scores.confidence, confidence_note: notes.confidence,
      focus_score: scores.focus, focus_note: notes.focus,
      load_score: scores.load, load_note: notes.load,
      growth_score: scores.growth, growth_note: notes.growth,
      questions_used: { ...(questions || {}), ...aiQuestionTexts },
    };
    try {
      const acting = actingAsPayload();
      if (acting.acting_as_email) {
        // The proxied person's record is owner-only, so it is saved server-side.
        await base44.functions.invoke("saveDailyCheckIn", {
          action: "save",
          check_in_type: "morning",
          client_date: getTodayET(),
          existing_record_id: todayRecord?.id || null,
          ...acting,
          ...scorePayload,
        });
      } else if (todayRecord?.id) {
        await base44.entities.DailyCheckIn.update(todayRecord.id, { ...scorePayload, morning_completed: true });
      } else {
        await base44.entities.DailyCheckIn.create({ user_email: userEmail, client_id: activeClientId || undefined, check_in_date: getTodayET(), check_in_type: 'morning', morning_completed: true, ...scorePayload });
      }
      setEditMode(false); setExpanded(false);
      onComplete?.(null, 'morning', scores);
    } catch (err) {
      console.error('Edit save error:', err);
    } finally { setSaving(false); }
  };

  // Done state — collapsible
  if (step === 6 && !editMode) {
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 py-3.5 flex items-center gap-3">
          <button
            className="flex items-center gap-3 flex-1 min-w-0 text-left"
            onClick={() => setExpanded(v => !v)}
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Morning check-in done</p>
              <div className="flex gap-3 mt-1 flex-wrap">
                {MEASURES.map(m => (
                  <div key={m.key} className="flex items-center gap-1">
                    <span className="text-xs">{m.emoji}</span>
                    <span className="text-xs font-semibold text-foreground">{scores[m.key]}</span>
                  </div>
                ))}
              </div>
            </div>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          </button>
          {/* With every standard measure switched off there are no scores to
              edit — the answers are the custom questions, so the control is
              left out rather than opening an editor with nothing in it. */}
          {MEASURES.length > 0 && (
            <button
              onClick={() => { setEditMode(true); setEditStep(1); }}
              className="text-xs text-[#0202ff] font-medium hover:underline flex-shrink-0 ml-1"
            >
              Edit
            </button>
          )}
        </div>
        {expanded && (
          <div className="border-t border-border px-4 py-3 space-y-2">
            {MEASURES.map(m => (
              <div key={m.key} className="flex items-start gap-2">
                <span className="text-sm">{m.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-foreground">{m.label}</p>
                    <span className="text-xs font-bold text-[#0202ff]">{scores[m.key]}/5</span>
                  </div>
                  {notes[m.key] && <p className="text-[10px] text-muted-foreground mt-0.5">{notes[m.key]}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Edit mode
  if (editMode) {
    const measure = MEASURES[editStep - 1];
    const question = questions?.[measure.key] || `Rate your ${measure.label.toLowerCase()} right now.`;
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
          <Sun className="w-4 h-4 text-amber-400" />
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Edit morning check-in</p>
          <span className="ml-auto text-xs text-muted-foreground">{editStep}/{MEASURES.length}</span>
        </div>
        <div className="h-1 bg-muted"><div className="h-1 bg-[#0202ff] transition-all" style={{ width: `${(editStep/MEASURES.length)*100}%` }} /></div>
        <AnimatePresence mode="wait">
          <motion.div key={editStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="px-5 py-5 space-y-4">
            <div className="flex items-center gap-2"><span className="text-xl">{measure.emoji}</span><p className="text-xs font-semibold text-[#0202ff] uppercase tracking-wide">{measure.label} · {measure.desc}</p></div>
            <p className="text-sm font-medium text-foreground leading-snug">{question}</p>
            <ScorePicker value={scores[measure.key]} onChange={(v) => setScores(s => ({ ...s, [measure.key]: v }))} />
            <OptInNote value={notes[measure.key]} onChange={(v) => setNotes(n => ({ ...n, [measure.key]: v }))} />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-xs" onClick={() => { setEditMode(false); setExpanded(false); }}>Cancel</Button>
              <Button onClick={() => editStep < MEASURES.length ? setEditStep(s => s+1) : handleEditSave()} disabled={saving} className="flex-1 bg-[#0202ff] hover:bg-[#0101dd] text-sm">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editStep < MEASURES.length ? <><span>Next</span><ChevronRight className="w-3.5 h-3.5" /></> : "Save changes"}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // Custom KPI questions step (appended after the standard measures)
  if (customPending && !editMode) {
    const hasRequired = customQs.some(q => q.is_required);
    return (
      <CustomQuestionsCard
        questions={customQs}
        answers={customAnswers}
        notes={customNotes}
        onChange={(k, v) => setCustomAnswers(a => ({ ...a, [k]: v }))}
        onNoteChange={updateCustomNote}
        onComplete={() => { setCustomPending(false); handleSave(); }}
        onSkip={hasRequired ? null : () => { setCustomPending(false); handleSave(); }}
        saving={saving}
        title="Quick KPI check"
        subtitle="A few operational questions before you finish"
        accent="#0202ff"
        icon={<Sun className="w-4 h-4 text-amber-400" />}
      />
    );
  }

  // No standard measures for this organization — show the custom questions when
  // there are any, otherwise a single button that completes the check-in.
  if (MEASURES.length === 0) {
    const hasRequired = customQs.some(q => q.is_required);
    if (customQs.length > 0) {
      return (
        <CustomQuestionsCard
          questions={customQs}
          answers={customAnswers}
          notes={customNotes}
          onChange={(k, v) => setCustomAnswers(a => ({ ...a, [k]: v }))}
          onNoteChange={updateCustomNote}
          onComplete={handleSave}
          onSkip={hasRequired ? null : handleSave}
          saving={saving}
          title="Morning check-in"
          subtitle="A few quick questions to start your day"
          accent="#0202ff"
          icon={<Sun className="w-4 h-4 text-amber-400" />}
        />
      );
    }
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
          <Sun className="w-4 h-4 text-amber-400" />
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Morning check-in</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Ready when you are — log your morning intent for today.
          </p>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-[#0202ff] hover:bg-[#0101dd] flex items-center justify-center gap-1.5"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Complete morning check-in"}
          </Button>
        </div>
      </div>
    );
  }

  const measure = currentMeasure;
  const question = questions?.[measure.key] || `Rate your ${measure.label.toLowerCase()} right now.`;

  return (
    <div className="ld-card overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
        <Sun className="w-4 h-4 text-amber-400" />
        <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Morning check-in</p>
        <span className="ml-auto text-xs text-muted-foreground">{step}/{MEASURES.length}</span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-muted">
        <div className="h-1 bg-[#0202ff] transition-all duration-300" style={{ width: `${(step / MEASURES.length) * 100}%` }} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="px-5 py-5 space-y-4"
        >
          {/* Measure label */}
          <div className="flex items-center gap-2">
            <span className="text-xl">{measure.emoji}</span>
            <div>
              <p className="text-xs font-semibold text-[#0202ff] uppercase tracking-wide">{measure.label} · {measure.desc}</p>
            </div>
          </div>

          {/* AI Likert statement */}
          <p className="text-sm font-medium text-foreground leading-snug">{question}</p>

          {/* Score picker */}
          <ScorePicker
            value={scores[measure.key]}
            onChange={(v) => setScores(s => ({ ...s, [measure.key]: v }))}
          />

          {/* Opt-in note */}
          <OptInNote
            value={notes[measure.key]}
            onChange={(v) => setNotes(n => ({ ...n, [measure.key]: v }))}
          />

          <Button
            onClick={handleNext}
            disabled={saving}
            className="w-full bg-[#0202ff] hover:bg-[#0101dd] flex items-center gap-1.5"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : step < MEASURES.length ? <><span>Next</span><ChevronRight className="w-3.5 h-3.5" /></> : "Complete check-in"}
          </Button>
          <button
            onClick={() => setShowRetroactive(true)}
            className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            Complete a missed check-in
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}