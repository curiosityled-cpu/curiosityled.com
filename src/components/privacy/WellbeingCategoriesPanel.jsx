import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Info, Shield, MessageSquare } from "lucide-react";

/**
 * WellbeingCategoriesPanel — the wellbeing section reports on the questions the
 * organisation actually asks.
 *
 * One card per active category: each standard measure the tenant has switched
 * on, plus each of its own active custom questions. A category is described
 * only once enough people have answered it, and a retired question or a
 * switched-off measure never appears.
 */

function Bars({ rows }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <div className="space-y-1.5 mt-3">
      {rows.map((row) => {
        const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
        return (
          <div key={row.label} className="flex items-center gap-3">
            <span className="text-[11px] text-gray-500 w-24 flex-shrink-0 truncate" title={row.label}>
              {row.label}
            </span>
            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-[#0202ff]/70" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] text-gray-400 w-14 text-right flex-shrink-0">
              {row.count} ({pct}%)
            </span>
          </div>
        );
      })}
    </div>
  );
}

function CategoryCard({ category }) {
  const isCustom = category.kind === "custom";
  const unit = category.unit_label ? ` ${category.unit_label}` : "";

  const scaleRows = category.distribution
    ? ["1", "2", "3", "4", "5"]
        .filter((score) => category.distribution[score])
        .map((score) => ({ label: `Score ${score}`, count: category.distribution[score] }))
    : [];

  const choiceRows =
    category.response_type === "anchored_choices" && category.distribution
      ? (category.options?.length
          ? category.options
          : Object.keys(category.distribution)
        ).map((option) => ({
          label: option,
          count: category.distribution[option] || 0,
        }))
      : [];

  return (
    <Card className="shadow-sm border border-gray-100 bg-white rounded-2xl">
      <CardContent className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold text-gray-900 leading-snug">{category.label}</p>
          <Badge variant="outline" className="text-[10px] shrink-0">
            {isCustom ? "Custom" : "Measure"}
          </Badge>
        </div>

        {category.suppressed ? (
          <p className="text-xs text-gray-500 italic mt-2 leading-relaxed">
            {category.suppressed_reason || "Withheld to protect the group."}
          </p>
        ) : (
          <>
            {(category.response_type === "scale_1_5" || category.response_type === "number") && (
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-bold text-gray-900 leading-none">
                  {category.average ?? "—"}
                </span>
                <span className="text-xs text-gray-500">
                  {category.response_type === "scale_1_5" ? "avg (1–5)" : `avg${unit}`}
                </span>
              </div>
            )}

            {category.response_type === "yes_no" && (
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-bold text-gray-900 leading-none">
                  {category.yes_pct ?? 0}%
                </span>
                <span className="text-xs text-gray-500">answered yes</span>
              </div>
            )}

            {category.response_type === "text" && (
              <div className="flex items-center gap-2 mt-2 text-xs text-gray-600">
                <MessageSquare className="w-3.5 h-3.5 text-gray-400" />
                {category.text_responses ?? category.respondents} written responses
              </div>
            )}

            {category.response_type === "scale_1_5" && scaleRows.length > 0 && (
              <Bars rows={scaleRows} />
            )}

            {choiceRows.length > 0 && <Bars rows={choiceRows} />}

            <p className="text-[11px] text-gray-400 mt-2">
              {category.respondents} {category.respondents === 1 ? "response" : "responses"} in the last 14 days
            </p>
          </>
        )}

        {category.note && (
          <p className="text-[10px] text-gray-400 mt-2 leading-relaxed border-t border-gray-50 pt-1.5">
            {category.note}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function WellbeingCategoriesPanel({ categories = [], minimumGroupSize = 5 }) {
  if (categories.length === 0) {
    return (
      <Card className="shadow-sm border border-gray-200 bg-white rounded-2xl">
        <CardContent className="px-5 py-6">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-gray-800">No wellbeing question categories are active</p>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                This section reports only the questions this organisation currently asks in its check-ins.
                Switch on measures or add custom questions in Performance Manager → Check-In Setup and they
                will be reported here.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <Shield className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-gray-500 leading-relaxed">
          Only the categories this organisation currently asks in its check-ins are reported, including its own
          custom questions. A category is described once {minimumGroupSize} or more people have answered it.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {categories.map((category) => (
          <CategoryCard key={`${category.kind}-${category.key}`} category={category} />
        ))}
      </div>
    </div>
  );
}