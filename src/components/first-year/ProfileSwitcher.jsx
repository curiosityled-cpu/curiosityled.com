import React from "react";
import { Stethoscope, Building2, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  stethoscope: Stethoscope,
  building: Building2,
  truck: Truck,
};

export default function ProfileSwitcher({ profiles, value, onChange }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {profiles.map((profile) => {
        const Icon = ICONS[profile.icon] ?? Building2;
        const active = profile.id === value;
        return (
          <button
            key={profile.id}
            type="button"
            onClick={() => onChange(profile.id)}
            aria-pressed={active}
            className={cn(
              "group flex items-start gap-3 rounded-2xl border p-4 text-left transition-all",
              active
                ? "border-[#0202ff] bg-white shadow-[0_10px_30px_-20px_rgba(2,2,255,0.5)]"
                : "border-stone-200 bg-white/60 hover:border-stone-300 hover:bg-white"
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                active
                  ? "border-[#0202ff]/20 bg-[#0202ff]/[0.06] text-[#0202ff]"
                  : "border-stone-200 bg-stone-50 text-stone-500"
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500">
                {profile.tenant} · {profile.tenantNote}
              </span>
              <span className="mt-1 block text-[15px] font-bold leading-tight text-stone-900">
                {profile.role}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}