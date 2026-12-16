/**
 * EveningCheckIn — End-of-day reflection check (configurable preset) + Big 3 planning.
 * Measures come from the active check-in preset (passed via props).
 * Notes are opt-in (collapsed behind "+ add a note") to shorten the flow.
 */
import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { saveCheckInToHistory } from "@/lib/checkInStore";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Moon, Lock, ChevronRight, CheckCircle2, ChevronDown, ChevronUp, Plus } from "lucide-react";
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
          <span className="block text-[9px] font-normal leading-tight mt-0.5 opacity-80">{SCALE_LABELS[n]}</span>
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

function Big3Step({ goals, onSave, onSkip, isActiveWindow = true, initialPriorities = null }) {
  const defaultPriorities = [
    { title: "", context: "", goal_id: "" },
    { title: "", context: "", goal_id: "" },
    { title: "", context: "", goal_id: "" },
  ];
  const [priorities, setPriorities] = useState(
    initialPriorities && initialPriorities.length > 0
      ? initialPriorities.map(p => ({ title: p.title || "", context: p.context || "", goal_id: p.goal_id || "" }))
      : defaultPriorities
  );
  const [saving, setSaving] = useState(false);

  const activeGoals = (goals || []).filter(g => g.status === "active").slice(0, 15);

  const update = (idx, field, val) => {
    if (idx < 0 || idx >= priorities.length) return;
    setPriorities(prev => {
      if (!Array.isArray(prev) || idx < 0 || idx >= prev.length) return prev;
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: val };
      return updated;
    });
  };

  const handleSave = async () => {
    const filled = priorities.filter(p => p.title.trim());
    setSaving(true);
    try {
      await onSave(filled.map(p => ({ ...p, status: "planned" })));
    } catch (err) {
      console.error("Big3 save error:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-foreground">Big 3 for tomorrow</p>
        <p className="text-xs text-muted-foreground mt-0.5">What will make tomorrow count? Add at least 1 — all 3 are optional.</p>
      </div>

      {priorities.map((p, i) => (
        <div key={`priority-${i}`} className="space-y-2">
           <div className="flex items-center gap-2">
             <span className="w-5 h-5 rounded-full bg-[#0202ff] text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
             <input
               type="text"
               value={p.title}
               onChange={e => update(i, 'title', e.target.value)}
               onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
               placeholder={`Priority ${i + 1}`}
               autoComplete="off"
               autoCorrect="off"
               autoCapitalize="sentences"
               spellCheck="true"
               data-priority-index={i}
               className="flex-1 text-sm bg-muted/40 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/50"
             />
          </div>
          {p.title.trim() && (
          <div className="ml-7 space-y-1.5">
            {activeGoals.length > 0 && (
              <select
                value={p.goal_id}
                onChange={e => update(i, 'goal_id', e.target.value)}
                tabIndex={p.title ? 0 : -1}
                className="w-full text-xs bg-muted/40 rounded-lg px-2 py-1.5 focus:outline-none text-muted-foreground"
              >
                <option value="">Link to a goal (optional)</option>
                {activeGoals.map(g => (
                  <option key={g.id} value={g.id}>{g.title?.slice(0, 60)}</option>
                ))}
              </select>
            )}
            <textarea
               value={p.context}
               onChange={e => update(i, 'context', e.target.value)}
               placeholder="Any context or intention? (optional)"
               rows={1}
               className="w-full text-xs bg-muted/40 rounded-lg px-2 py-1.5 resize-none focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/50"
             />
          </div>
          )}
        </div>
      ))}

      <Button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-[#0202ff] hover:bg-[#0101dd]"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : isActiveWindow ? "Save & complete evening check-in" : "Save Big 3 for tomorrow"}
      </Button>
      <button
        onClick={onSkip}
        className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        Skip for tonight
      </button>
    </div>
  );
}

const DRAFT_KEY = "evening_checkin_draft";
const EVENING_COMPLETED_KEY = "evening_checkin_completed";

function wasEveningCompletedToday(userEmail) {
  try {
    const key = userEmail ? `${EVENING_COMPLETED_KEY}_${userEmail}` : EVENING_COMPLETED_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved.date !== getTodayET()) { localStorage.removeItem(key); return null; }
    return saved;
  } catch { return null; }
}

function markEveningCompletedToday(big3Priorities, scores, notes, userEmail) {
  try {
    const key = userEmail ? `${EVENING_COMPLETED_KEY}_${userEmail}` : EVENING_COMPLETED_KEY;
    localStorage.setItem(key, JSON.stringify({
      date: getTodayET(),
      big3: big3Priorities,
      scores,
      notes,
    }));
  } catch {}
}

function getTodayET() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function getDraftKey(userEmail) {
  return userEmail ? `${DRAFT_KEY}_${userEmail}` : DRAFT_KEY;
}

function loadDraft(userEmail) {
  try {
    const raw = localStorage.getItem(getDraftKey(userEmail));
    if (!raw) return null;
    const draft = JSON.parse(raw);
    if (draft.date !== getTodayET()) {
      localStorage.removeItem(getDraftKey(userEmail));
      return null;
    }
    return draft;
  } catch { return null; }
}

function saveDraft(step, scores, notes, questions, userEmail) {
  try {
    localStorage.setItem(getDraftKey(userEmail), JSON.stringify({
      date: getTodayET(),
      step, scores, notes, questions,
    }));
  } catch {}
}

function clearDraft(userEmail) {
  try { localStorage.removeItem(getDraftKey(userEmail)); } catch {}
}

export default function EveningCheckIn({ onComplete, todayRecord, userEmail, goals = [], isActiveWindow = true, locked = false, opensAtLabel = "", measures = DEFAULT_MEASURES, fallbackMeasures = DEFAULT_MEASURES }) {
  // The organisation the day belongs to, stamped on the record so the org's own
  // check-in reporting can see it. The record itself stays owner-only.
  const activeClientId = useActiveClientId();
  const completedCache = wasEveningCompletedToday(userEmail);
  const alreadyDoneFromCache = !!completedCache;

  const alreadyDone = !!todayRecord?.evening_completed || alreadyDoneFromCache;

  const [step, setStep] = useState(() => alreadyDone ? 7 : 0);
  const [questions, setQuestions] = useState(null);
  const [scores, setScores] = useState(() =>
    completedCache?.scores || { energy: 3, confidence: 3, focus: 3, load: 3, growth: 3 }
  );
  const [notes, setNotes] = useState(() =>
    completedCache?.notes || { energy: "", confidence: "", focus: "", load: "", growth: "" }
  );
  const [localBig3, setLocalBig3] = useState(() => completedCache?.big3 || null);
  const [expanded, setExpanded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [showRetroactive, setShowRetroactive] = useState(false);
  const { questions: customQs, loading: customLoading } = useCustomCheckInQuestions("evening");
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
  const updateCustomNote = (k, v) => setCustomNotes(n => ({ ...n, [k]: v }));
  const [customPending, setCustomPending] = useState(false);

  const fetchInitiatedRef = useRef(false);
  const isMountedRef = useRef(true);
  const stepRef = useRef(0);

  useEffect(() => { return () => { isMountedRef.current = false; }; }, []);
  useEffect(() => { stepRef.current = step; }, [step]);

  useEffect(() => {
    if (step >= 1 && step <= MEASURES.length && !alreadyDone) {
      saveDraft(step, scores, notes, questions, userEmail);
    }
  }, [step, scores, notes, questions, alreadyDone, userEmail]);

  useEffect(() => {
    if (alreadyDone) {
      setStep(prev => (prev >= 6) ? prev : 7);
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
        if (todayRecord.big3_priorities?.length > 0) {
          setLocalBig3(prev => prev && prev.length > 0 ? prev : todayRecord.big3_priorities);
        }
      }
      clearDraft(userEmail);
      return;
    }

    if (stepRef.current >= 6) return;

    // An organization can switch every standard measure off (custom-questions-only
    // check-ins). With nothing standard to answer, the person's own questions are
    // asked before planning tomorrow — and where their role has none, the standard
    // measures are back in play and the normal flow runs.
    if (MEASURES.length === 0) {
      if (customLoading) return;
      // Only mark the flow as started once it is actually open: a card held
      // closed must still fetch its questions the moment it unlocks.
      fetchInitiatedRef.current = isActiveWindow;
      if (isActiveWindow && customQs.length > 0) {
        setStep(1);
        setCustomPending(true);
      } else {
        setStep(6);
      }
      return;
    }

    const draft = loadDraft(userEmail);
    if (draft) {
      setScores(draft.scores);
      setNotes(draft.notes);
      if (draft.questions) setQuestions(draft.questions);
      // A draft can outrun the measures now switched on for this organization.
      setStep(Math.min(draft.step, MEASURES.length));
      fetchInitiatedRef.current = true;
      return;
    }

    if (!isActiveWindow) {
      // Held closed: park on the planning step without marking the flow as
      // started, so unlocking still fetches the evening questions.
      setStep(6);
      return;
    }

    if (fetchInitiatedRef.current) return;
    fetchInitiatedRef.current = true;

    let cancelled = false;
    const timeout = setTimeout(() => { if (!cancelled) setStep(1); }, 8000);
    base44.functions.invoke("saveDailyCheckIn", { action: "get_questions", check_in_type: "evening", client_date: getTodayET(), ...actingAsPayload() })
      .then(res => { clearTimeout(timeout); if (!cancelled) { setQuestions(res.data?.questions || null); setStep(1); } })
      .catch(() => { clearTimeout(timeout); if (!cancelled) setStep(1); });
    return () => { cancelled = true; clearTimeout(timeout); };
  }, [alreadyDone, isActiveWindow, editMode, userEmail, customLoading]);

  const handleMeasureNext = () => {
    if (step < MEASURES.length) { setStep(s => s + 1); return; }
    if (customQs.length > 0 && !customPending) { setCustomPending(true); return; }
    setStep(6); // → Big 3
  };

  const handleBig3Save = (big3Priorities) => {
    const hasPriorities = big3Priorities && big3Priorities.length > 0;
    setLocalBig3(hasPriorities ? big3Priorities : null);
    setStep(7);
    clearDraft(userEmail);
    markEveningCompletedToday(big3Priorities, scores, notes, userEmail);
    const eveningScores = isActiveWindow ? scores : null;
    if (userEmail && eveningScores) {
      saveCheckInToHistory(userEmail, 'evening', eveningScores);
    }
    onComplete?.(hasPriorities ? big3Priorities : null, 'evening', eveningScores);

    const today = getTodayET();
    const entityPayload = {
      evening_completed: true,
      evening_completed_at: new Date().toISOString(),
    };
    if (hasPriorities) {
      entityPayload.big3_priorities = big3Priorities;
    }
    if (isActiveWindow) {
      entityPayload.energy_score = scores.energy; entityPayload.energy_note = notes.energy;
      entityPayload.confidence_score = scores.confidence; entityPayload.confidence_note = notes.confidence;
      entityPayload.focus_score = scores.focus; entityPayload.focus_note = notes.focus;
      entityPayload.load_score = scores.load; entityPayload.load_note = notes.load;
      entityPayload.growth_score = scores.growth; entityPayload.growth_note = notes.growth;
    }
    if (questions || Object.keys(aiQuestionTexts).length) {
      entityPayload.questions_used = { ...(questions || {}), ...aiQuestionTexts };
    }
    if (customQs.length > 0) {
      entityPayload.custom_answers = customAnswers;
      entityPayload.custom_notes = customNotes;
    }

    // While proxying, the day belongs to the person being proxied and this
    // browser holds the administrator's token, so the save goes server-side.
    const acting = actingAsPayload();
    const directSave = acting.acting_as_email
      ? base44.functions.invoke("saveDailyCheckIn", {
          action: "save",
          check_in_type: "evening",
          client_date: today,
          existing_record_id: todayRecord?.id || null,
          ...acting,
          ...entityPayload,
        })
      : todayRecord?.id
        ? base44.entities.DailyCheckIn.update(todayRecord.id, entityPayload)
        : base44.entities.DailyCheckIn.create({ user_email: userEmail, client_id: activeClientId || undefined, check_in_date: today, check_in_type: 'evening', ...entityPayload });

    directSave.catch(err => {
      console.error("Failed to save evening check-in:", err);
    });
  };

  const handleEditSave = async (big3Priorities) => {
    try {
      const scorePayload = {
        evening_completed: true,
        energy_score: scores.energy, energy_note: notes.energy,
        confidence_score: scores.confidence, confidence_note: notes.confidence,
        focus_score: scores.focus, focus_note: notes.focus,
        load_score: scores.load, load_note: notes.load,
        growth_score: scores.growth, growth_note: notes.growth,
        big3_priorities: big3Priorities,
        questions_used: { ...(questions || {}), ...aiQuestionTexts },
      };
      const acting = actingAsPayload();
      if (acting.acting_as_email) {
        // The proxied person's record is owner-only, so it is saved server-side.
        await base44.functions.invoke("saveDailyCheckIn", {
          action: "save",
          check_in_type: "evening",
          client_date: getTodayET(),
          existing_record_id: todayRecord?.id || null,
          ...acting,
          ...scorePayload,
        });
      } else if (todayRecord?.id) {
        await base44.entities.DailyCheckIn.update(todayRecord.id, scorePayload);
      } else {
        await base44.entities.DailyCheckIn.create({ user_email: userEmail, client_id: activeClientId || undefined, check_in_date: getTodayET(), check_in_type: 'evening', ...scorePayload });
      }
      if (isMountedRef.current) {
        setLocalBig3(big3Priorities);
        setEditMode(false); setExpanded(false);
        onComplete?.(big3Priorities, 'evening', scores);
      }
    } catch (err) { console.error(err); }
  };

  // The card is on the page all day, but it only opens at the evening time the
  // organisation set in its check-in schedule.
  if (locked && !alreadyDone) {
    return (
      <div className="ld-card px-5 py-3.5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
          <Lock className="w-4 h-4 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Evening check-in</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {opensAtLabel
              ? `Opens at ${opensAtLabel} — your end-of-day reflection and Big 3 for tomorrow.`
              : "Opens this evening — your end-of-day reflection and Big 3 for tomorrow."}
          </p>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex-shrink-0">
          Locked
        </span>
      </div>
    );
  }

  if (showRetroactive) {
    // While proxying, the day belongs to the person being proxied, so the card
    // reads and writes their record through the server.
    const proxied = impersonatedEmail() || undefined;
    return (
      <RetroactiveCheckInCard
        initialType="evening"
        targetEmail={proxied}
        actingAsEmail={proxied}
        onSaved={() => { setShowRetroactive(false); onComplete?.(null, 'evening', null); }}
        onCancel={() => setShowRetroactive(false)}
      />
    );
  }

  if (step === 0 && !editMode) return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
    </div>
  );

  if (step === 7 && !editMode) {
    const big3 = localBig3 ?? todayRecord?.big3_priorities ?? [];
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 py-3.5 flex items-center gap-3">
          <button
            className="flex items-center gap-3 flex-1 min-w-0 text-left"
            onClick={() => setExpanded(v => !v)}
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Evening check-in done</p>
              <p className="text-xs text-muted-foreground mt-0.5">{big3.length > 0 ? `Big 3 set for tomorrow` : "No Big 3 set"}</p>
            </div>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
          </button>
          <button
            onClick={() => { setEditMode(true); setEditStep(1); }}
            className="text-xs text-[#0202ff] font-medium hover:underline flex-shrink-0 ml-1"
          >
            Edit
          </button>
        </div>
        {expanded && (
          <div className="border-t border-border px-4 py-3 space-y-2">
            {MEASURES.map(m => (
              <div key={m.key} className="flex items-start gap-2">
                <span className="text-sm">{m.emoji}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-foreground">{m.label}</p>
                    <span className="text-xs font-bold text-indigo-500">{scores[m.key]}/5</span>
                  </div>
                  {notes[m.key] && <p className="text-[10px] text-muted-foreground mt-0.5">{notes[m.key]}</p>}
                </div>
              </div>
            ))}
            {big3.length > 0 && (
              <div className="pt-2 border-t border-border space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Big 3 tomorrow</p>
                {big3.map((p, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#0202ff] text-white text-[8px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i+1}</span>
                    <p className="text-xs text-foreground">{p.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Edit mode — re-steps through measures then Big 3
  if (editMode) {
    if (editStep === 6) {
      return (
        <div className="ld-card overflow-hidden">
          <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
            <Moon className="w-4 h-4 text-indigo-400" />
            <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Edit Big 3</p>
          </div>
          <div className="px-5 py-5">
            <Big3Step key={`edit-big3-${editStep}`} goals={goals} onSave={handleEditSave} onSkip={() => { setEditMode(false); setExpanded(false); }} initialPriorities={localBig3 ?? todayRecord?.big3_priorities} />
              <button onClick={() => { setEditMode(false); setExpanded(false); }} className="mt-2 text-xs text-muted-foreground hover:text-foreground w-full text-center">Cancel</button>
          </div>
        </div>
      );
    }
    const measure = MEASURES[editStep - 1];
    const question = questions?.[measure.key] || `Rate your ${measure.label.toLowerCase()} for today.`;
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
          <Moon className="w-4 h-4 text-indigo-400" />
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Edit evening check-in</p>
          <span className="ml-auto text-xs text-muted-foreground">{editStep}/{MEASURES.length}</span>
        </div>
        <div className="h-1 bg-muted"><div className="h-1 bg-indigo-500 transition-all" style={{ width: `${(editStep/MEASURES.length)*100}%` }} /></div>
        <AnimatePresence mode="wait">
          <motion.div key={editStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="px-5 py-5 space-y-4">
            <div className="flex items-center gap-2"><span className="text-xl">{measure.emoji}</span><p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">{measure.label} · {measure.desc}</p></div>
            <p className="text-sm font-medium text-foreground leading-snug">{question}</p>
            <ScorePicker value={scores[measure.key]} onChange={(v) => setScores(s => ({ ...s, [measure.key]: v }))} />
            <OptInNote value={notes[measure.key]} onChange={(v) => setNotes(n => ({ ...n, [measure.key]: v }))} />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-xs" onClick={() => { setEditMode(false); setExpanded(false); }}>Cancel</Button>
              <Button onClick={() => editStep < MEASURES.length ? setEditStep(s => s+1) : setEditStep(6)} className="flex-1 bg-[#0202ff] hover:bg-[#0101dd] text-sm">
                {editStep < MEASURES.length ? <><span>Next</span><ChevronRight className="w-3.5 h-3.5" /></> : "Edit Big 3 →"}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // Custom KPI questions step — either after the standard measures, or as the
  // whole check-in when the organisation runs on questions alone. The questions
  // and the measures resolve separately, so an empty measure list lands here
  // rather than on a blank step.
  if ((customPending || (MEASURES.length === 0 && step >= 1 && step < 6)) && !editMode && customQs.length > 0) {
    const hasRequired = customQs.some(q => q.is_required);
    return (
      <CustomQuestionsCard
        questions={customQs}
        answers={customAnswers}
        notes={customNotes}
        onChange={(k, v) => setCustomAnswers(a => ({ ...a, [k]: v }))}
        onNoteChange={updateCustomNote}
        onComplete={() => { setCustomPending(false); setStep(6); }}
        onSkip={hasRequired ? null : () => { setCustomPending(false); setStep(6); }}
        title="Quick KPI check"
        subtitle="A few operational questions before planning tomorrow"
        accent="#0202ff"
        icon={<Moon className="w-4 h-4 text-indigo-400" />}
      />
    );
  }

  // Big 3 planning step
  if (step === 6) {
    return (
      <div className="ld-card overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
          <Moon className="w-4 h-4 text-indigo-400" />
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
            {isActiveWindow ? "Plan Tomorrow Today" : "Big 3 for Tomorrow"}
          </p>
        </div>
        <div className="px-5 py-5">
          <Big3Step goals={goals} onSave={handleBig3Save} onSkip={() => handleBig3Save([])} isActiveWindow={isActiveWindow} initialPriorities={localBig3 ?? todayRecord?.big3_priorities} />
        </div>
      </div>
    );
  }

  const measure = MEASURES[step - 1];
  if (!measure) return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
    </div>
  );
  const question = questions?.[measure.key] || `Rate your ${measure.label.toLowerCase()} for today.`;

  return (
    <div className="ld-card overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-[var(--ld-border)] flex items-center gap-2">
        <Moon className="w-4 h-4 text-indigo-400" />
        <p className="text-xs font-semibold text-foreground uppercase tracking-wide">Evening check-in</p>
        <span className="ml-auto text-xs text-muted-foreground">{step}/{MEASURES.length}</span>
      </div>

      <div className="h-1 bg-muted">
        <div className="h-1 bg-indigo-500 transition-all duration-300" style={{ width: `${(step / MEASURES.length) * 100}%` }} />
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
          <div className="flex items-center gap-2">
            <span className="text-xl">{measure.emoji}</span>
            <div>
              <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">{measure.label} · {measure.desc}</p>
            </div>
          </div>

          <p className="text-sm font-medium text-foreground leading-snug">{question}</p>

          <ScorePicker
            value={scores[measure.key]}
            onChange={(v) => setScores(s => ({ ...s, [measure.key]: v }))}
          />

          <OptInNote
            value={notes[measure.key]}
            onChange={(v) => setNotes(n => ({ ...n, [measure.key]: v }))}
          />

          <Button onClick={handleMeasureNext} className="w-full bg-[#0202ff] hover:bg-[#0101dd] flex items-center gap-1.5">
            {step < MEASURES.length ? <><span>Next</span><ChevronRight className="w-3.5 h-3.5" /></> : "Plan tomorrow →"}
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