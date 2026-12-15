import React, { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SlidersHorizontal, Save, Loader2 } from "lucide-react";

const EDITABLE_KEYS = [
  "me_benchmark_pct",
  "me_watch_pct",
  "min_assessments_for_briefing",
  "minimum_group_size",
  "context_note",
];

function NumberField({ id, label, help, value, onChange, min, max, suffix, disabled }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-gray-700">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          min={min}
          max={max}
          value={value ?? ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-24 text-sm"
        />
        {suffix && <span className="text-xs text-gray-500">{suffix}</span>}
      </div>
      <p className="text-[11px] text-gray-500 leading-relaxed">{help}</p>
    </div>
  );
}

/**
 * LihInterpretationForm — the client's own thresholds for reading Hub results.
 * A draft is held locally so a half-typed value never reaches the server, and
 * Save is only offered when something actually changed.
 */
export default function LihInterpretationForm({ config, canEdit, saving, onSave }) {
  const [draft, setDraft] = useState(config);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

  const dirty = useMemo(
    () => EDITABLE_KEYS.some((key) => String(draft?.[key] ?? "") !== String(config?.[key] ?? "")),
    [draft, config]
  );

  return (
    <Card className="border border-gray-200 shadow-sm rounded-2xl">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0202ff]" />
              Interpretation thresholds
            </CardTitle>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              These values decide how a result is worded and when a figure is withheld. They never change a
              measurement.
            </p>
          </div>
          {!canEdit && (
            <Badge variant="outline" className="text-[10px] flex-shrink-0">
              Read only
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
          <NumberField
            id="me_benchmark_pct"
            label="Above benchmark at"
            value={draft.me_benchmark_pct}
            onChange={(v) => set("me_benchmark_pct", v)}
            min={50}
            max={100}
            suffix="% ME Index"
            disabled={!canEdit}
            help="Manager Effectiveness Index at or above this figure is described as above benchmark."
          />
          <NumberField
            id="me_watch_pct"
            label="Needs attention below"
            value={draft.me_watch_pct}
            onChange={(v) => set("me_watch_pct", v)}
            min={20}
            max={99}
            suffix="% ME Index"
            disabled={!canEdit}
            help="Below this figure capability is described as needing attention. Must sit under the benchmark."
          />
          <NumberField
            id="min_assessments_for_briefing"
            label="Briefing needs at least"
            value={draft.min_assessments_for_briefing}
            onChange={(v) => set("min_assessments_for_briefing", v)}
            min={1}
            max={50}
            suffix="assessments"
            disabled={!canEdit}
            help="Below this many completed assessments the Hub states that evidence is insufficient instead of writing a briefing."
          />
          <NumberField
            id="minimum_group_size"
            label="Wellbeing groups of at least"
            value={draft.minimum_group_size}
            onChange={(v) => set("minimum_group_size", v)}
            min={5}
            max={50}
            suffix="people"
            disabled={!canEdit}
            help="Groups smaller than this are never described. The platform privacy floor is 5 and cannot be lowered."
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="context_note" className="text-xs font-semibold text-gray-700">
            Operating context
          </Label>
          <Textarea
            id="context_note"
            value={draft.context_note || ""}
            onChange={(e) => set("context_note", e.target.value)}
            maxLength={1000}
            rows={3}
            disabled={!canEdit}
            placeholder="For example: shift-based delivery across three accounts, with a peak season from November to January."
            className="text-sm"
          />
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Passed to the strategic briefing as client-provided context and labelled as such — never merged with
            measured results.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-gray-400">
            {config.updated_at
              ? `Last saved by ${config.updated_by_email || "an administrator"} on ${format(
                  new Date(config.updated_at),
                  "d MMM yyyy, h:mm a"
                )}`
              : "Using platform defaults — not yet configured for this organisation."}
          </p>
          {canEdit && (
            <Button
              onClick={() => onSave(draft)}
              disabled={saving || !dirty}
              className="bg-[#0202ff] hover:bg-[#0101dd] text-white h-9"
            >
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save settings
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}