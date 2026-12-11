import React, { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Users,
  Search,
} from "lucide-react";

const RESPONSE_META = {
  number: { label: "Number", icon: Hash },
  text: { label: "Short text", icon: Type },
  scale_1_5: { label: "Scale 1–5", icon: BarChart3 },
  yes_no: { label: "Yes / No", icon: ToggleLeft },
  anchored_choices: { label: "Anchored choices", icon: ListChecks },
};

const ORG = "__org__";
const SHARED = "__shared__";

const APPLIES_LABEL = {
  both: "Morning & evening",
  morning: "Morning only",
  evening: "Evening only",
};

/** The destination a question belongs to: one role, the shared set, or org-wide. */
function destinationOf(q) {
  const titles = (q.target_titles || []).filter(Boolean);
  // A question aimed by app role, tier or track is targeted even when it names
  // no title, so it must never be presented as organisation-wide.
  const targetedByRoleOrLevel =
    !!q.target_role ||
    (q.target_tiers || []).length > 0 ||
    (q.target_tracks || []).length > 0;
  if (titles.length === 0) return targetedByRoleOrLevel ? SHARED : ORG;
  if (titles.length > 1) return SHARED;
  return titles[0];
}

function buildDestinations(questions) {
  const counts = new Map();
  questions.forEach((q) => {
    const key = destinationOf(q);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const titles = [...counts.keys()]
    .filter((k) => k !== ORG && k !== SHARED)
    .sort((a, b) => a.localeCompare(b));

  return [
    { value: ORG, label: "Organisation-wide", count: counts.get(ORG) || 0 },
    { value: SHARED, label: "Shared across roles", count: counts.get(SHARED) || 0 },
    ...titles.map((t) => ({ value: t, label: t, count: counts.get(t) || 0 })),
  ];
}

/**
 * CheckInQuestionList — the configured check-in questions, shown one role at a
 * time. A role selector replaces the long stack of role cards, so a large
 * organisation never scrolls through every role to reach one of them.
 */
export default function CheckInQuestionList({
  questions,
  taxonomy,
  onMove,
  onToggleActive,
  onEdit,
  onDelete,
}) {
  const destinations = useMemo(() => buildDestinations(questions), [questions]);

  const [selected, setSelected] = useState(() => {
    const first = buildDestinations(questions).find((d) => d.count > 0);
    return first?.value || ORG;
  });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // A role disappears from the selector once its last question is deleted or
  // retargeted, so fall back to the organisation-wide view rather than leaving
  // the selector on a value that no longer exists.
  React.useEffect(() => {
    if (!destinations.some((d) => d.value === selected)) setSelected(ORG);
  }, [destinations, selected]);

  const sorted = useMemo(
    () =>
      [...questions].sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
      ),
    [questions]
  );

  const matchesStatus = (q) =>
    statusFilter === "all"
      ? true
      : statusFilter === "active"
      ? q.is_active !== false
      : q.is_active === false;

  const searching = query.trim().length > 0;

  const searchResults = useMemo(() => {
    if (!searching) return [];
    const term = query.trim().toLowerCase();
    return sorted.filter(
      (q) =>
        matchesStatus(q) &&
        [q.title, q.description, q.unit_label]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(term))
    );
  }, [sorted, query, statusFilter, searching]);

  const currentItems = useMemo(
    () => sorted.filter((q) => destinationOf(q) === selected && matchesStatus(q)),
    [sorted, selected, statusFilter]
  );

  const scopeIds = useMemo(
    () => sorted.filter((q) => destinationOf(q) === selected).map((q) => q.id),
    [sorted, selected]
  );

  const mappingFor = (title) =>
    (taxonomy?.title_mappings || []).find(
      (m) =>
        String(m.title || "").toLowerCase() === String(title || "").toLowerCase()
    ) || null;

  const tierLabel = (id) =>
    (taxonomy?.tiers || []).find((t) => t.id === id)?.label || id;
  const trackLabel = (id) =>
    (taxonomy?.tracks || []).find((t) => t.id === id)?.label || id;

  const renderRow = (q, { showDestination = false, showReorder = true } = {}) => {
    const meta = RESPONSE_META[q.response_type] || RESPONSE_META.number;
    const Icon = meta.icon;
    const dest = destinationOf(q);
    const destLabel =
      dest === ORG
        ? "Organisation-wide"
        : dest === SHARED
        ? "Shared across roles"
        : dest;
    const scopeIdx = scopeIds.indexOf(q.id);

    return (
      <div
        key={q.id}
        className={`flex items-start gap-3 px-3 py-2 hover:bg-muted/40 ${
          q.is_active === false ? "opacity-60" : ""
        }`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-[13px] font-medium text-foreground truncate">
              {q.title}
            </p>
            {q.is_required && (
              <span className="text-[10px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded px-1.5 py-px">
                Required
              </span>
            )}
            {q.is_active === false && (
              <span className="text-[10px] font-semibold text-muted-foreground bg-muted border border-border rounded px-1.5 py-px">
                Inactive
              </span>
            )}
            {q.is_ai_generated && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0202ff] bg-[#0202ff]/10 border border-[#0202ff]/20 rounded px-1.5 py-px">
                <Sparkles className="w-2.5 h-2.5" />
                AI daily
              </span>
            )}
            {q.is_ic_fixed && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-px">
                <ListChecks className="w-2.5 h-2.5" />
                Fixed
              </span>
            )}
            {showDestination && (
              <button
                type="button"
                onClick={() => {
                  setSelected(dest);
                  setQuery("");
                }}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground border border-border rounded px-1.5 py-px hover:text-foreground hover:border-foreground/30"
                title="Open this group"
              >
                <Building2 className="w-2.5 h-2.5" />
                {destLabel}
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
            <span className="inline-flex items-center gap-1 align-middle">
              <Icon className="w-3 h-3" />
              {meta.label}
              {q.unit_label && q.response_type === "number"
                ? ` · ${q.unit_label}`
                : ""}
            </span>
            {" · "}
            {APPLIES_LABEL[q.applies_to] || "Morning & evening"}
            {q.description ? ` · ${q.description}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          {showReorder && (
            <>
              <button
                onClick={() => onMove(q, -1, scopeIds)}
                disabled={scopeIdx <= 0}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30"
                title="Move up"
                aria-label={`Move ${q.title} up`}
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onMove(q, 1, scopeIds)}
                disabled={scopeIdx < 0 || scopeIdx >= scopeIds.length - 1}
                className="p-1.5 rounded-md hover:bg-muted text-muted-foreground disabled:opacity-30"
                title="Move down"
                aria-label={`Move ${q.title} down`}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            onClick={() => onToggleActive(q)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
            title={q.is_active === false ? "Activate" : "Deactivate"}
            aria-label={
              q.is_active === false
                ? `Activate ${q.title}`
                : `Deactivate ${q.title}`
            }
          >
            <ToggleLeft
              className={`w-3.5 h-3.5 ${
                q.is_active !== false ? "text-[#0202ff]" : ""
              }`}
            />
          </button>
          <button
            onClick={() => onEdit(q)}
            className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
            title="Edit"
            aria-label={`Edit ${q.title}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(q)}
            className="p-1.5 rounded-md hover:bg-red-50 text-red-500"
            title="Delete"
            aria-label={`Delete ${q.title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const section = (label, toneClass, icon, items, options) =>
    items.length > 0 && (
      <div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 border-y border-border">
          {icon}
          <span
            className={`text-[10px] uppercase tracking-wide font-semibold ${toneClass}`}
          >
            {label}
          </span>
          <span className="text-[10px] text-muted-foreground">
            · {items.length}
          </span>
        </div>
        <div className="divide-y divide-border">{items.map((q) => renderRow(q, options))}</div>
      </div>
    );

  const currentDestination =
    destinations.find((d) => d.value === selected) || destinations[0];
  const mapping = selected !== ORG && selected !== SHARED ? mappingFor(selected) : null;
  const sharedTitles = [
    ...new Set(
      sorted
        .filter((q) => destinationOf(q) === SHARED)
        .flatMap((q) => q.target_titles || [])
    ),
  ];
  const kpis = currentItems.filter((q) => !q.is_ai_generated);
  const wellbeing = currentItems.filter((q) => q.is_ai_generated);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 border-b border-border">
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger className="text-sm sm:w-[280px]" aria-label="Choose a role">
            <SelectValue>{currentDestination?.label || "Choose a role"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {destinations.map((d) => (
              <SelectItem key={d.value} value={d.value}>
                <span className="flex items-center gap-2">
                  {d.value === ORG ? (
                    <Users className="w-3.5 h-3.5" />
                  ) : d.value === SHARED ? (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  ) : (
                    <Building2 className="w-3.5 h-3.5" />
                  )}
                  <span className="truncate">{d.label}</span>
                  <span className="text-muted-foreground">· {d.count}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all questions…"
            className="text-sm pl-8"
            aria-label="Search questions"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="text-sm sm:w-[130px]" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active only</SelectItem>
            <SelectItem value="inactive">Inactive only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Body */}
      {searching ? (
        <div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/40 border-b border-border">
            <Search className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] uppercase tracking-wide font-semibold text-foreground">
              {searchResults.length} result{searchResults.length === 1 ? "" : "s"}
            </span>
            <span className="text-[10px] text-muted-foreground">
              across all roles
            </span>
          </div>
          {searchResults.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              No questions match “{query.trim()}”.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {searchResults.map((q) =>
                renderRow(q, { showDestination: true, showReorder: false })
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* Destination header */}
          <div className="flex items-start justify-between gap-3 flex-wrap px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                {selected === ORG ? (
                  <Users className="w-3.5 h-3.5 text-[#0202ff]" />
                ) : selected === SHARED ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0202ff]" />
                ) : (
                  <Building2 className="w-3.5 h-3.5 text-[#0202ff]" />
                )}
                {currentDestination?.label}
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
                {selected === ORG && (
                  <span className="text-[10px] text-muted-foreground">
                    Shown to everyone in the organisation
                  </span>
                )}
                {selected === SHARED && (
                  <span className="text-[10px] text-muted-foreground">
                    {sharedTitles.length > 0
                      ? sharedTitles.slice(0, 4).join(", ") +
                        (sharedTitles.length > 4 ? ` +${sharedTitles.length - 4}` : "")
                      : "Targets a role, tier or track rather than a named title"}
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

          {currentItems.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              {statusFilter === "all"
                ? "No questions for this group yet. Add one, or target an existing question at it."
                : "No questions match this status in this group."}
            </p>
          ) : (
            <>
              {section(
                "KPI questions",
                "text-[#0202ff]",
                <Hash className="w-3 h-3 text-[#0202ff]" />,
                kpis
              )}
              {section(
                "Private well-being — optional, never scored",
                "text-emerald-700",
                <ShieldCheck className="w-3 h-3 text-emerald-600" />,
                wellbeing
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}