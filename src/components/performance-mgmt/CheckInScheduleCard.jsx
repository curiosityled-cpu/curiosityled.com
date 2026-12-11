/**
 * CheckInScheduleCard — the one card that controls every check-in the platform
 * sends automatically for this organisation: the staff check-in cards and the
 * app-user reminders.
 *
 * Stored on Client.settings.check_in_config:
 *   ic_automation_enabled   master switch
 *   ic_automation_type      morning | evening | both
 *   check_in_days           [0..6] — 0 = Sunday, default Mon–Fri
 *   morning_send_time       "HH:00" local to the organisation's timezone
 *   evening_send_time       "HH:00" local to the organisation's timezone
 *   use_custom_questions    whether custom questions join the standard measures
 *
 * The scheduled functions read these same fields, so what is saved here is what
 * actually runs.
 */
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarClock, Clock, Loader2, Save, ClipboardList } from "lucide-react";
import { toast } from "sonner";

const DAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

export const DEFAULT_CHECK_IN_DAYS = [1, 2, 3, 4, 5];
export const DEFAULT_MORNING_TIME = "08:00";
export const DEFAULT_EVENING_TIME = "17:00";

const emptyDraft = {
  enabled: false,
  type: "morning",
  days: DEFAULT_CHECK_IN_DAYS,
  morning: DEFAULT_MORNING_TIME,
  evening: DEFAULT_EVENING_TIME,
  customQuestions: true,
};

export default function CheckInScheduleCard() {
  const activeClientId = useActiveClientId();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);

  useEffect(() => {
    if (!activeClientId) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const row = await base44.entities.Client.get(activeClientId);
        if (active) setClient(row);
      } catch {
        if (active) setClient(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeClientId]);

  const cfg = client?.settings?.check_in_config || {};
  const saved = {
    enabled: cfg.ic_automation_enabled === true,
    type: cfg.ic_automation_type || "morning",
    days:
      Array.isArray(cfg.check_in_days) && cfg.check_in_days.length
        ? cfg.check_in_days.map(Number)
        : DEFAULT_CHECK_IN_DAYS,
    morning: cfg.morning_send_time || DEFAULT_MORNING_TIME,
    evening: cfg.evening_send_time || DEFAULT_EVENING_TIME,
    customQuestions: cfg.use_custom_questions !== false,
  };

  // Re-sync the draft whenever the saved settings load or change.
  useEffect(() => {
    setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    client?.id,
    saved.enabled,
    saved.type,
    saved.morning,
    saved.evening,
    saved.customQuestions,
    saved.days.join(","),
  ]);

  const dirty =
    draft.enabled !== saved.enabled ||
    draft.type !== saved.type ||
    draft.morning !== saved.morning ||
    draft.evening !== saved.evening ||
    draft.customQuestions !== saved.customQuestions ||
    draft.days.slice().sort().join(",") !== saved.days.slice().sort().join(",");

  const timezone = client?.business_timezone || "America/New_York";

  const toggleDay = (value) => {
    setDraft((d) => ({
      ...d,
      days: d.days.includes(value)
        ? d.days.filter((x) => x !== value)
        : [...d.days, value].sort((a, b) => a - b),
    }));
  };

  const save = async () => {
    if (!client) return;
    if (draft.enabled && draft.days.length === 0) {
      toast.error("Choose at least one day to send check-ins.");
      return;
    }
    setSaving(true);
    try {
      const settings = { ...(client.settings || {}) };
      settings.check_in_config = {
        ...(settings.check_in_config || {}),
        ic_automation_enabled: draft.enabled,
        ic_automation_type: draft.type,
        check_in_days: draft.days.slice().sort((a, b) => a - b),
        morning_send_time: draft.morning,
        evening_send_time: draft.evening,
        use_custom_questions: draft.customQuestions,
      };
      await base44.entities.Client.update(client.id, { settings });
      setClient({ ...client, settings });
      toast.success("Check-in schedule saved");
    } catch (e) {
      toast.error("Could not save: " + (e.message || ""));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
        </CardContent>
      </Card>
    );
  }

  if (!activeClientId) return null;

  const showsMorning = draft.type === "morning" || draft.type === "both";
  const showsEvening = draft.type === "evening" || draft.type === "both";

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0202ff]/10 flex items-center justify-center flex-shrink-0">
            <CalendarClock className="w-4 h-4 text-[#0202ff]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">Check-in schedule</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
              One place to control every check-in this organisation runs — the check-in cards sent to
              staff and the reminders sent to app users. Times are the organisation's own
              ({timezone}).
            </p>
          </div>
        </div>

        {/* Master switch */}
        <div className="rounded-lg border border-border p-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">Automated check-ins</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              When off, no check-in is sent on a schedule. Sending by hand still works.
            </p>
          </div>
          <Switch checked={draft.enabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, enabled: v }))} disabled={saving} />
        </div>

        <div className={draft.enabled ? "space-y-4" : "space-y-4 opacity-60 pointer-events-none"}>
          {/* Which check-ins */}
          <div className="rounded-lg border border-border p-3 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium text-foreground">Which check-ins</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Morning, evening, or both.
                </p>
              </div>
              <Select
                value={draft.type}
                onValueChange={(v) => setDraft((d) => ({ ...d, type: v }))}
                disabled={saving}
              >
                <SelectTrigger className="h-8 w-40 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning only</SelectItem>
                  <SelectItem value="evening">Evening only</SelectItem>
                  <SelectItem value="both">Both morning &amp; evening</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Days */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div>
              <p className="text-sm font-medium text-foreground">Days of the week</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Check-ins are only sent on the days selected.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DAY_OPTIONS.map((day) => {
                const on = draft.days.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    disabled={saving}
                    className={
                      on
                        ? "rounded-lg bg-[#0202ff] px-3 py-1.5 text-xs font-semibold text-white"
                        : "rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                    }
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Times */}
          <div className="rounded-lg border border-border p-3 space-y-3">
            <div>
              <p className="text-sm font-medium text-foreground">Time of day</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Sent on the hour, in {timezone}.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              {showsMorning && (
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1.5">
                    <Clock className="w-3 h-3" /> Morning check-in
                  </Label>
                  <Input
                    type="time"
                    step={3600}
                    value={draft.morning}
                    onChange={(e) => setDraft((d) => ({ ...d, morning: e.target.value }))}
                    disabled={saving}
                    className="w-32 text-sm"
                  />
                </div>
              )}
              {showsEvening && (
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1.5">
                    <Clock className="w-3 h-3" /> Evening check-in
                  </Label>
                  <Input
                    type="time"
                    step={3600}
                    value={draft.evening}
                    onChange={(e) => setDraft((d) => ({ ...d, evening: e.target.value }))}
                    disabled={saving}
                    className="w-32 text-sm"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Custom questions */}
        <div className="rounded-lg border border-border p-3 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <ClipboardList className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">Include custom questions</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 max-w-xl">
                When on, the custom questions below join each check-in alongside the standard
                measures. Turn it off for a measures-only check-in.
              </p>
            </div>
          </div>
          <Switch
            checked={draft.customQuestions}
            onCheckedChange={(v) => setDraft((d) => ({ ...d, customQuestions: v }))}
            disabled={saving}
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          {dirty && <span className="text-[11px] text-amber-600">Unsaved changes</span>}
          <Button
            size="sm"
            onClick={save}
            disabled={!client || !dirty || saving}
            className="bg-[#0202ff] hover:bg-[#0101dd] text-xs"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 mr-1" />
            )}
            Save schedule
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}