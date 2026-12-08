import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  ChevronUp,
  ChevronDown,
  ToggleLeft,
  Pencil,
  Trash2,
  Hash,
  Type,
  BarChart3,
  ListChecks,
  Sparkles,
  ShieldCheck,
  Building2,
} from "lucide-react";

const RESPONSE_META = {
  number: { label: "Number", icon: Hash },
  text: { label: "Short text", icon: Type },
  scale_1_5: { label: "Scale 1–5", icon: BarChart3 },
  yes_no: { label: "Yes / No", icon: ToggleLeft },
  anchored_choices: { label: "Anchored choices", icon: ListChecks },
};

const UNGROUPED = "Everyone in the organisation";

/**
 * CheckInQuestionList — the configured check-in questions, grouped by the role
 * they are for so a large role-specific set stays navigable, with the
 * quantitative KPI prompts kept visibly apart from the optional private
 * well-being prompts.
 */
export default function CheckInQuestionList({
  questions,
  taxonomy,
  onMove,
  onToggleActive,
  onEdit,
  onDelete,
}) {
  const sorted = [...questions].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
  );

  const groups = [];
  const index = new Map();
  sorted.forEach((q) => {
    const key =
      (q.target_titles || []).length > 0
        ? q.target_titles[0]
        : UNGROUPED;
    if (!index.has(key)) {
      const group = { title: key, order: q.display_order ?? 0, items: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).items.push(q);
  });
  groups.sort((a, b) => a.order - b.order);

  const mappingFor = (title) =>
    (taxonomy?.title_mappings || []).find(
      (m) => String(m.title || "").toLowerCase() === String(title || "").toLowerCase()
    ) || null;

  const tierLabel = (id) => (taxonomy?.tiers || []).find((t) => t.id === id)?.label || id;
  const trackLabel = (id) => (taxonomy?.tracks || []).find((t) => t.id === id)?.label || id;

  const renderRow = (q) => {
    const meta = RESPONSE_META[q.response_type] || RESPONSE_META.number;
    const Icon = meta.icon;
    const globalIdx = sorted.findIndex((x) => x.id === q.id);

    return (
      <Card key={q.id} className={!q.is_active ? "opacity-60" : ""}>
        <CardContent className="p-3">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-medium text-foreground">{q.title}</p>
                {q.is_required && (
                  <span className="text-[10px] font-semibold text-red-500 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
                    Required
                  </span>
                )}
                {!q.is_active && (
                  <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5">
                    Inactive
                  </span>
                )}
                {q.is_ai_generated && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0202ff] bg-[#0202ff]/10 border border-[#0202ff]/20 rounded px-1.5 py-0.5">
                    <Sparkles className="w-2.5 h-2.5" />
                    AI daily
                  </span>
                )}
                {q.is_ic_fixed && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                    <ListChecks className="w-2.5 h-2.5" />
                    Fixed
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap mt-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5">
                  <Icon className="w-3 h-3" />
                  {meta.label}
                </span>
                {q.unit_label && q.response_type === "number" && (
                  <span className="text-[10px] text-gray-500">unit: {q.unit_label}</span>
                )}
                <span className="text-[10px] text-gray-500">
                  {q.applies_to === "both"
                    ? "Morning & evening"
                    : q.applies_to === "morning"
                    ? "Morning only"
                    : "Evening only"}
                </span>
                {q.description && (
                  <span className="text-[10px] text-gray-500 truncate max-w-[420px]">
                    · {q.description}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => onMove(q, -1)}
                disabled={globalIdx === 0}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30"
                title="Move up"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                onClick={() => onMove(q, 1)}
                disabled={globalIdx === sorted.length - 1}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30"
                title="Move down"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                onClick={() => onToggleActive(q)}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
                title={q.is_active ? "Deactivate" : "Activate"}
              >
                <ToggleLeft className={`w-4 h-4 ${q.is_active ? "text-[#0202ff]" : ""}`} />
              </button>
              <button
                onClick={() => onEdit(q)}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
                title="Edit"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(q)}
                className="p-1.5 rounded-md hover:bg-red-50 text-red-500"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const section = (label, toneClass, items) =>
    items.length > 0 && (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] uppercase tracking-wide font-semibold ${toneClass}`}>
            {label}
          </span>
          <span className="text-[10px] text-muted-foreground">· {items.length}</span>
        </div>
        {items.map(renderRow)}
      </div>
    );

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const mapping = mappingFor(group.title);
        const kpis = group.items.filter((q) => !q.is_ai_generated);
        const wellbeing = group.items.filter((q) => q.is_ai_generated);

        return (
          <div
            key={group.title}
            className="rounded-xl border border-border bg-card p-3 space-y-3"
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#0202ff]" />
                  {group.title}
                </p>
                <div className="flex items-center gap-1.5 flex-wrap mt-1">
                  {mapping?.tier_id && (
                    <span className="text-[10px] font-medium text-foreground bg-muted border border-border rounded px-1.5 py-0.5">
                      {tierLabel(mapping.tier_id)}
                    </span>
                  )}
                  {mapping?.track_id && (
                    <span className="text-[10px] font-medium text-foreground bg-muted border border-border rounded px-1.5 py-0.5">
                      {trackLabel(mapping.track_id)}
                    </span>
                  )}
                  {mapping?.reports_to && (
                    <span className="text-[10px] text-muted-foreground">
                      Reports to {mapping.reports_to}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className="font-semibold text-foreground">{kpis.length}</span> KPI
                <span className="text-border">|</span>
                <span className="font-semibold text-foreground">{wellbeing.length}</span>
                <ShieldCheck className="w-3 h-3" />
                well-being
              </div>
            </div>

            {section("KPI questions", "text-[#0202ff]", kpis)}
            {section("Private well-being — optional, never scored", "text-emerald-700", wellbeing)}
          </div>
        );
      })}
    </div>
  );
}