import React from "react";
import {
  SOC2_CRITERIA, SOC2_GROUPS,
  ISO_ANNEX_A, ISO_CLAUSES, ISO_THEMES,
  ISO42001_ANNEX_A, ISO42001_CLAUSES, ISO42001_THEMES,
} from "@/lib/compliance/frameworks";

const CONFIG = {
  soc2: {
    index: "Framework 1",
    label: "SOC 2 Trust Services Criteria",
    note: "A criterion is covered when at least one control in the register maps to it. Coverage is a map, not an assurance that the criterion is met.",
  },
  iso27001: {
    index: "Framework 2",
    label: "ISO/IEC 27001:2022 requirements",
    note: "Annex A controls and management-system clauses covered by at least one mapped control. Applicability is decided in the Statement of Applicability.",
  },
  iso42001: {
    index: "Framework 3",
    label: "ISO/IEC 42001:2023 requirements",
    note: "AI management system clauses and Annex A controls covered by at least one mapped control. Which AI controls apply is decided in its own Statement of Applicability.",
  },
};

function rowsFor(framework, coverage) {
  if (framework === "soc2") {
    return SOC2_GROUPS.map((group) => {
      const total = SOC2_CRITERIA.filter((c) => c.group === group.key).length;
      const covered = SOC2_CRITERIA.filter(
        (c) => c.group === group.key && coverage.coveredRefs.has(c.ref)
      ).length;
      return { key: group.key, label: group.label, covered, total };
    });
  }

  const themes = framework === "iso42001" ? ISO42001_THEMES : ISO_THEMES;
  const annex = framework === "iso42001" ? ISO42001_ANNEX_A : ISO_ANNEX_A;
  const clauses = framework === "iso42001" ? ISO42001_CLAUSES : ISO_CLAUSES;

  const themeRows = themes
    .filter((t) => t.key !== "management_system")
    .map((theme) => {
      const total = annex.filter((c) => c.theme === theme.key).length;
      const covered = annex.filter(
        (c) => c.theme === theme.key && coverage.coveredRefs.has(c.ref)
      ).length;
      return { key: theme.key, label: theme.label, covered, total };
    });

  const clauseCovered = clauses.filter((c) => coverage.coveredRefs.has(c.ref)).length;
  return [
    {
      key: "management_system",
      label: "Management system clauses",
      covered: clauseCovered,
      total: clauses.length,
    },
    ...themeRows,
  ];
}

export default function FrameworkCoverageCard({ framework, coverage }) {
  const config = CONFIG[framework] || CONFIG.soc2;
  const percent = coverage.total ? Math.round((coverage.covered / coverage.total) * 100) : 0;
  const rows = rowsFor(framework, coverage);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-gray-500">
            {config.index}
          </p>
          <h3 className="mt-1 text-[15px] font-bold leading-snug text-gray-900">{config.label}</h3>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-2xl font-extrabold leading-none tabular-nums text-gray-900">{percent}%</p>
          <p className="mt-1 text-[11px] font-medium text-gray-500">
            {coverage.covered} of {coverage.total}
          </p>
        </div>
      </div>

      <p className="mt-2 text-[12px] leading-relaxed text-gray-500">{config.note}</p>

      <div className="mt-3.5 space-y-1.5">
        {rows.map((row) => {
          const rowPercent = row.total ? Math.round((row.covered / row.total) * 100) : 0;
          return (
            <div key={row.key} className="flex items-center gap-2.5">
              <span className="w-[38%] truncate text-[11.5px] font-medium text-gray-600">{row.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#0202ff]"
                  style={{ width: `${rowPercent}%`, opacity: row.covered ? 1 : 0 }}
                />
              </div>
              <span className="w-11 text-right text-[11px] font-semibold tabular-nums text-gray-500">
                {row.covered}/{row.total}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}