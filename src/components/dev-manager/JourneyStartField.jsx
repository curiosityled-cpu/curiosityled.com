import React from "react";
import { CalendarClock } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

/**
 * When a journey opens. A new-hire journey opens from the person's hire date, so
 * its first week starts by itself — the administrator sets the rule once, here.
 */
export default function JourneyStartField({ value, onChange }) {
  const mode = value?.mode || "on_assignment";
  const offset = value?.offset_days ?? 0;
  const set = (patch) => onChange({ ...value, mode, offset_days: offset, ...patch });

  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold flex items-center gap-1.5">
        <CalendarClock className="w-4 h-4" /> When this journey opens
      </Label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          value={mode}
          onChange={(e) => set({ mode: e.target.value })}
          className="w-full h-9 text-sm border border-gray-200 rounded-lg px-3 bg-white focus:outline-none focus:ring-1 focus:ring-[#0202ff]/30"
        >
          <option value="on_assignment">When it is assigned</option>
          <option value="on_hire_date">On the hire date</option>
        </select>
        {mode === "on_hire_date" && (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={365}
              value={offset}
              onChange={(e) => set({ offset_days: Math.max(0, Number(e.target.value) || 0) })}
              className="h-9 text-sm w-24"
            />
            <span className="text-xs text-gray-500">days after hire</span>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-500">
        {mode === "on_hire_date"
          ? "The journey opens on each person's hire date plus the offset, so the first week starts without anyone pressing send."
          : "The journey opens as soon as it is assigned."}
      </p>
    </div>
  );
}