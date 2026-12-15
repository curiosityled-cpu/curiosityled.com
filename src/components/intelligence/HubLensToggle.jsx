import React from "react";
import { Building2, Shield, Users, Heart, Briefcase } from "lucide-react";

/**
 * Segmented lens toggle for the Leadership Intelligence Hub.
 * Groups the Hub's cards into focused views so only one group renders at a time.
 * The HRBP lens is gated to Head-of-HR / HRBP roles via showHRBPLens.
 */
const LENSES = [
  { id: "hrbp", label: "HRBP", icon: Shield, hint: "HRBP / Head-of-HR management health", gated: true },
  { id: "enterprise", label: "Enterprise", icon: Building2, hint: "Org-wide leadership capability & trends" },
  { id: "talent", label: "Talent", icon: Users, hint: "Succession pipeline & leader triage" },
  { id: "workforce", label: "Workforce", icon: Heart, hint: "Retention, stability & engagement" },
  { id: "account", label: "By account", icon: Briefcase, hint: "Leadership signals by customer account and workload" },
];

export default function HubLensToggle({ activeLens, onLensChange, showHRBPLens, showAccountLens = true }) {
  const lenses = LENSES.filter((l) => {
    if (l.gated) return !!showHRBPLens;
    // Account-level reads are org-wide, so a portfolio-scoped viewer (HRBP)
    // does not get this lens: their every other view is limited to their
    // portfolio, and this one would quietly widen it.
    if (l.id === "account") return showAccountLens;
    return true;
  });
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-1.5 flex flex-wrap items-center gap-1">
      {lenses.map((lens) => {
        const Icon = lens.icon;
        const active = activeLens === lens.id;
        return (
          <button
            key={lens.id}
            onClick={() => onLensChange(lens.id)}
            title={lens.hint}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all select-none ${
              active
                ? "bg-[#0202ff] text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{lens.label}</span>
          </button>
        );
      })}
    </div>
  );
}