/**
 * CheckInScheduleCard — the one card that controls every check-in the platform
 * runs for this organisation: the staff check-in cards and the app-user
 * reminders, plus the standard measures, cadence, weekly reflection day and
 * retroactive window.
 *
 * Everything on the card is saved together by a single "Save changes" button,
 * and the scheduled functions read these same fields — so what is saved here is
 * what actually runs.
 *
 * Stored on Client.settings.check_in_config:
 *   ic_automation_enabled      master switch
 *   ic_automation_type         morning | evening | both
 *   check_in_days              [1..5] — Mon–Fri only
 *   morning_send_time          "HH:00" local to the organisation's timezone
 *   evening_send_time          "HH:00" local to the organisation's timezone
 *   evening_lock_enabled       whether the evening card waits for its lock time
 *   evening_lock_time          "HH:MM" local to the organisation's timezone
 *   use_custom_questions       whether custom questions join the standard measures
 *   default_cadence            daily | every_other_day | important_only | paused
 *   weekly_reflection_day      monday … friday
 *   retroactive_lookback_days  how far back a missed check-in can be completed
 *   enabled_measures           which standard measures appear
 */
import React, { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import {
  CalendarClock,
  Clock,
  Loader2,
  Save,
  ClipboardList,
  AlertCircle,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import {
  getPreset,
  getEnabledMeasureKeys,
  DEFAULT_PRESET_ID,
} from "@/lib/checkInPresets";

const DAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
];

const REFLECTION_DAYS = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
];

export const DEFAULT_CHECK_IN_DAYS = [1, 2, 3, 4, 5];
export const DEFAULT_MORNING_TIME = "08:00";
export const DEFAULT_EVENING_TIME = "17:00";

/**
 * The reminders run once an hour, so a saved time only ever means its hour. A
 * value of 16:30 would be stored and then sent at 16:00, so the minutes are
 * cleared: what the card shows is what actually runs.
 */
function toWholeHour(value) {
  const match = /^(\d{2}):\d{2}$/.exec(value || "");
  return match ? `${match[1]}:00` : value;
}

const emptyDraft = {
  enabled: false,
  type: "morning",
  days: DEFAULT_CHECK_IN_DAYS,
  morning: DEFAULT_MORNING_TIME,
  evening: DEFAULT_EVENING_TIME,
  lockEnabled: true,
  lockTime: DEFAULT_EVENING_TIME,
  customQuestions: true,
  cadence: "daily",
  reflectionDay: "friday",
  lookback: 7,
  measures: [],
};

export default function CheckInScheduleCard() {
  const activeClientId = useActiveClientId();
  const queryClient = useQueryClient();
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

        // This card is the source of truth for the organisation's check-in
        // schedule, so the stored value is kept equal to what it shows: a time
        // saved with minutes (before the card rounded to the hour) is written
        // back as the whole hour it actually sends on.
        const cfgNow = row?.settings?.check_in_config || {};
        const fixes = {};
        for (const key of ["morning_send_time", "evening_send_time"]) {
          const stored = cfgNow[key];
          if (stored && toWholeHour(stored) !== stored) fixes[key] = toWholeHour(stored);
        }
        if (Object.keys(fixes).length) {
          const settings = { ...(row.settings || {}) };
          settings.check_in_config = { ...cfgNow, ...fixes };
          try {
            await base44.entities.Client.update(row.id, { settings });
            row.settings = settings;
          } catch {
            // Display still rounds to the hour; the next save writes it back.
          }
        }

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
  const presetId = cfg.preset_id || DEFAULT_PRESET_ID;
  const measures = getPreset(presetId).measures;

  // Weekends are not part of the rhythm any more: a stored Saturday/Sunday is
  // dropped on load so the saved value matches what the card shows.
  const storedDays = (Array.isArray(cfg.check_in_days) ? cfg.check_in_days : [])
    .map(Number)
    .filter((d) => DAY_OPTIONS.some((o) => o.value === d));

  const saved = {
    enabled: cfg.ic_automation_enabled === true,
    type: cfg.ic_automation_type || "morning",
    days: storedDays.length ? storedDays : DEFAULT_CHECK_IN_DAYS,
    morning: toWholeHour(cfg.morning_send_time || DEFAULT_MORNING_TIME),
    evening: toWholeHour(cfg.evening_send_time || DEFAULT_EVENING_TIME),
    lockEnabled: cfg.evening_lock_enabled !== false,
    // The lock is a card gate, not a send time, so its minutes are kept as set.
    lockTime: cfg.evening_lock_time || cfg.evening_send_time || DEFAULT_EVENING_TIME,
    customQuestions: cfg.use_custom_questions !== false,
    cadence: cfg.default_cadence || "daily",
    reflectionDay: REFLECTION_DAYS.some((d) => d.value === cfg.weekly_reflection_day)
      ? cfg.weekly_reflection_day
      : "friday",
    lookback: cfg.retroactive_lookback_days ?? 7,
    measures: getEnabledMeasureKeys(cfg),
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
    saved.lockEnabled,
    saved.lockTime,
    saved.customQuestions,
    saved.cadence,
    saved.reflectionDay,
    String(saved.lookback),
    saved.measures.join(","),
    saved.days.join(","),
  ]);

  const dirty =
    draft.enabled !== saved.enabled ||
    draft.type !== saved.type ||
    draft.morning !== saved.morning ||
    draft.evening !== saved.evening ||
    draft.lockEnabled !== saved.lockEnabled ||
    draft.lockTime !== saved.lockTime ||
    draft.customQuestions !== saved.customQuestions ||
    draft.cadence !== saved.cadence ||
    draft.reflectionDay !== saved.reflectionDay ||
    Number(draft.lookback) !== Number(saved.lookback) ||
    draft.measures.slice().sort().join(",") !== saved.measures.slice().sort().join(",") ||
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

  const toggleMeasure = (key) => {
    setDraft((d) => ({
      ...d,
      measures: d.measures.includes(key)
        ? d.measures.filter((k) => k !== key)
        : [...d.measures, key],
    }));
  };

  const orderedKeys = (keys) =>
    measures.map((m) => m.key).filter((k) => keys.includes(k));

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
        evening_lock_enabled: draft.lockEnabled,
        evening_lock_time: draft.lockTime,
        use_custom_questions: draft.customQuestions,
        default_cadence: draft.cadence,
        weekly_reflection_day: draft.reflectionDay,
        retroactive_lookback_days: Number(draft.lookback) || 0,
        enabled_measures: orderedKeys(draft.measures),
      };
      await base44.entities.Client.update(client.id, { settings });
      setClient({ ...client, settings });
      // The check-in screens resolve their measures from this cache, so drop it
      // and they pick the new settings up on the next check-in.
      queryClient.invalidateQueries({ queryKey: ["manager-preferences"] });
      toast.success("Check-in settings saved");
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
                    onChange={(e) => setDraft((d) => ({ ...d, morning: toWholeHour(e.target.value) }))}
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
                    onChange={(e) => setDraft((d) => ({ ...d, evening: toWholeHour(e.target.value) }))}
                    disabled={saving}
                    className="w-32 text-sm"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Evening lock */}
          {showsEvening && (
            <div className="rounded-lg border border-border p-3 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-medium text-foreground">Lock the evening check-in</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 max-w-lg">
                    When on, the evening card stays closed until the time below, so the end-of-day
                    reflection cannot be filled in first thing in the morning. Turn it off and the
                    card is open all day.
                  </p>
                </div>
                <Switch
                  checked={draft.lockEnabled}
                  onCheckedChange={(v) => setDraft((d) => ({ ...d, lockEnabled: v }))}
                  disabled={saving}
                />
              </div>
              {draft.lockEnabled && (
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1.5">
                    <Lock className="w-3 h-3" /> Card opens at
                  </Label>
                  <Input
                    type="time"
                    value={draft.lockTime}
                    onChange={(e) => setDraft((d) => ({ ...d, lockTime: e.target.value }))}
                    disabled={saving}
                    className="w-32 text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">In {timezone}.</p>
                </div>
              )}
            </div>
          )}

          {/* Cadence and weekly reflection */}
          <div className="rounded-lg border border-border p-3 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Default cadence</Label>
              <Select
                value={draft.cadence}
                onValueChange={(v) => setDraft((d) => ({ ...d, cadence: v }))}
                disabled={saving}
              >
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="every_other_day">Every other day</SelectItem>
                  <SelectItem value="important_only">Only when it matters</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                How often people are prompted to check in.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Weekly reflection day</Label>
              <Select
                value={draft.reflectionDay}
                onValueChange={(v) => setDraft((d) => ({ ...d, reflectionDay: v }))}
                disabled={saving}
              >
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REFLECTION_DAYS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                Default day for the weekly rhythm reflection.
              </p>
            </div>
          </div>

          {/* Standard measures */}
          <div className="rounded-lg border border-border p-3 space-y-2">
            <div>
              <p className="text-sm font-medium text-foreground">Standard measures</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Choose any combination of the five measures, or none at all when your custom
                questions replace them. Custom questions are controlled below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {measures.map((m) => {
                const on = draft.measures.includes(m.key);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleMeasure(m.key)}
                    disabled={saving}
                    aria-pressed={on}
                    className={`flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition-colors disabled:opacity-60 ${
                      on
                        ? "border-[#0202ff] bg-[#0202ff]/5 text-foreground"
                        : "border-border bg-card text-muted-foreground"
                    }`}
                  >
                    <span className="text-base leading-none">{m.emoji}</span>
                    <span className={on ? "font-medium" : ""}>{m.label}</span>
                  </button>
                );
              })}
            </div>
            {draft.measures.length === 0 && (
              <div className="flex items-start gap-2 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>
                  No standard measures — check-ins show only the custom questions. Anyone whose role
                  has no custom questions still gets the standard measures, so no one is left with
                  an empty check-in.
                </span>
              </div>
            )}
          </div>

          {/* Retroactive window */}
          <div className="rounded-lg border border-border p-3 flex items-end justify-between gap-3 flex-wrap">
            <div>
              <p className="text-sm font-medium text-foreground">Retroactive check-in window</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 max-w-md">
                How many days back users can complete a missed check-in. Set to 0 to disable
                retroactive check-ins.
              </p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Days back</Label>
              <Input
                type="number"
                min={0}
                max={90}
                value={draft.lookback}
                onChange={(e) => setDraft((d) => ({ ...d, lookback: e.target.value }))}
                disabled={saving}
                className="w-28 text-sm"
              />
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
            Save changes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}