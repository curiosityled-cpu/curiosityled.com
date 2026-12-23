/**
 * CustomQuestionsCard — walks a person through the tenant-configured custom KPI
 * questions, one question per step, exactly like the standard check-in measures:
 * a progress bar, the question, the answer control, an optional note, and
 * Back / Next. Supports number, short text, 1–5 scale, yes/no and anchored
 * choices.
 *
 * Required questions must be answered before moving on; a skip option is
 * offered only when no question is required.
 */
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ChevronRight, ChevronLeft, Plus } from "lucide-react";
import TeamReadLine from "@/components/lead/TeamReadLine";
import useTeamRead from "@/hooks/useTeamRead";

function NumberInput({ q, value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        inputMode="decimal"
        value={value ?? ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? "" : Number(e.target.value))
        }
        placeholder="0"
        className="flex-1 text-sm bg-muted/40 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/50"
      />
      {q.unit_label && (
        <span className="text-xs text-muted-foreground flex-shrink-0">
          {q.unit_label}
        </span>
      )}
    </div>
  );
}

function TextInput({ value, onChange }) {
  return (
    <input
      type="text"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Type your answer…"
      className="w-full text-sm bg-muted/40 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/50"
    />
  );
}

function ScalePicker({ value, onChange, accent }) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            value === n
              ? "text-white shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-muted/70"
          }`}
          style={value === n ? { backgroundColor: accent } : undefined}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function YesNo({ value, onChange, accent }) {
  return (
    <div className="flex gap-2">
      {[
        { v: true, l: "Yes" },
        { v: false, l: "No" },
      ].map((o) => (
        <button
          key={o.l}
          onClick={() => onChange(o.v)}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            value === o.v
              ? "text-white shadow-sm"
              : "bg-muted text-muted-foreground hover:bg-muted/70"
          }`}
          style={value === o.v ? { backgroundColor: accent } : undefined}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

function AnchoredChoices({ options, value, onChange, accent }) {
  return (
    <div className="space-y-1.5">
      {(options || []).map((opt) => {
        const selected = value === opt;
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              selected
                ? "text-white shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
            style={selected ? { backgroundColor: accent } : undefined}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

/** The optional note under an answer, the same affordance the standard
 *  measures offer: a quiet "Add a note" link that opens a textarea. */
function QuestionNote({ value, onChange }) {
  const [open, setOpen] = useState(false);
  if (!open && !value) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-0.5"
      >
        <Plus className="w-3 h-3" /> Add a note
      </button>
    );
  }
  return (
    <textarea
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      rows={2}
      autoFocus={!value}
      placeholder="Anything worth remembering about this answer (optional)"
      className="w-full text-xs bg-muted/40 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[#0202ff]/30 placeholder:text-muted-foreground/50"
    />
  );
}

function isAnswered(value) {
  return value !== undefined && value !== null && value !== "";
}

export default function CustomQuestionsCard({
  questions = [],
  answers = {},
  notes = {},
  onChange,
  onNoteChange,
  onComplete,
  onSkip,
  saving = false,
  title = "Quick KPI check",
  subtitle,
  accent = "#0202ff",
  icon,
}) {
  const [index, setIndex] = useState(0);
  const { teamRead } = useTeamRead();
  if (questions.length === 0) return null;

  const q = questions[Math.min(index, questions.length - 1)];
  const isLast = index >= questions.length - 1;
  const hasRequired = questions.some((item) => item.is_required);
  const currentBlocked = q.is_required && !isAnswered(answers[q.question_key]);
  const allRequiredAnswered = questions.every(
    (item) => !item.is_required || isAnswered(answers[item.question_key])
  );
  const key = q.question_key;

  const advance = () => {
    if (isLast) onComplete?.();
    else setIndex((i) => i + 1);
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
      <div className="px-4 pt-4 pb-3 border-b border-border flex items-center gap-2">
        {icon}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">
            {title}
          </p>
          {subtitle && (
            <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
        <span className="ml-auto text-xs text-muted-foreground">
          {index + 1}/{questions.length}
        </span>
      </div>

      <div className="h-1 bg-muted">
        <div
          className="h-1 transition-all"
          style={{
            width: `${((index + 1) / questions.length) * 100}%`,
            backgroundColor: accent,
          }}
        />
      </div>

      <div className="px-4 py-4 space-y-3">
        <div className="flex items-start gap-2">
          <p className="text-sm font-medium text-foreground flex-1 leading-snug">
            {q.title}
          </p>
          {q.is_required && (
            <span className="text-[10px] font-semibold text-red-500 flex-shrink-0 mt-0.5">
              Required
            </span>
          )}
        </div>

        {q.response_type === "number" && (
          <NumberInput q={q} value={answers[key]} onChange={(v) => onChange(key, v)} />
        )}
        {q.response_type === "text" && (
          <TextInput value={answers[key]} onChange={(v) => onChange(key, v)} />
        )}
        {q.response_type === "scale_1_5" && (
          <ScalePicker value={answers[key]} onChange={(v) => onChange(key, v)} accent={accent} />
        )}
        {q.response_type === "yes_no" && (
          <YesNo value={answers[key]} onChange={(v) => onChange(key, v)} accent={accent} />
        )}
        {q.response_type === "anchored_choices" && (
          <AnchoredChoices
            options={q.anchored_choices_options}
            value={answers[key]}
            onChange={(v) => onChange(key, v)}
            accent={accent}
          />
        )}

        <QuestionNote
          value={notes?.[key]}
          onChange={(v) => onNoteChange?.(key, v)}
        />

        {teamRead && (
          <TeamReadLine
            items={[
              { value: `${teamRead.participation}%`, label: "of team checked in" },
              { value: teamRead.checkins, label: "check-ins" },
            ]}
          />
        )}

        <div className="flex gap-2 pt-1">
          {index > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => setIndex((i) => i - 1)}
              disabled={saving}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </Button>
          )}
          <Button
            onClick={advance}
            disabled={
              saving || currentBlocked || (isLast && hasRequired && !allRequiredAnswered)
            }
            className="flex-1 flex items-center gap-1.5 text-white"
            style={{ backgroundColor: accent }}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isLast ? "Continue" : "Next"}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </>
            )}
          </Button>
        </div>

        {onSkip && (
          <button
            onClick={onSkip}
            className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            Skip
          </button>
        )}
      </div>
    </div>
  );
}