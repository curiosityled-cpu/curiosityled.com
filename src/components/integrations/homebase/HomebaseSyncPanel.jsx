import React, { useState } from "react";
import { Loader2, Play, RefreshCw, Trash2, KeyRound, CalendarClock } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const CADENCES = [
  { value: "daily", label: "Every day" },
  { value: "weekly", label: "Every week" },
];

/** Sync schedule, credential and connection state for this client's Homebase. */
export default function HomebaseSyncPanel({ connection, locations, busy, onCommand, canManage }) {
  const [syncEnabled, setSyncEnabled] = useState(!!connection.sync_enabled);
  const [cadence, setCadence] = useState(connection.sync_cadence || "daily");
  const [lookback, setLookback] = useState(connection.sync_lookback_days || 30);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [keyDialog, setKeyDialog] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [keyError, setKeyError] = useState(null);
  const [savingKey, setSavingKey] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const saveSchedule = async () => {
    setSavingSchedule(true);
    try {
      await onCommand({
        action: "update_schedule",
        sync_enabled: syncEnabled,
        sync_cadence: cadence,
        sync_lookback_days: Number(lookback) || 30,
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  const replaceKey = async () => {
    setKeyError(null);
    if (!newKey.trim()) {
      setKeyError("Enter the replacement key.");
      return;
    }
    setSavingKey(true);
    try {
      await onCommand({ action: "save_connection", api_key: newKey.trim() });
      setNewKey("");
      setKeyDialog(false);
    } catch (err) {
      setKeyError(err?.response?.data?.message || "The key could not be replaced.");
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <LeadCard className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--ld-text)]">Scheduled sync</p>
              <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
                Each client syncs on its own schedule with its own key.
              </p>
            </div>
            <Switch checked={syncEnabled} onCheckedChange={setSyncEnabled} disabled={!canManage} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold">Cadence</Label>
              <select
                value={cadence}
                onChange={(event) => setCadence(event.target.value)}
                disabled={!canManage}
                className="h-9 w-full rounded-md border border-[var(--ld-border)] bg-[var(--ld-surface)] px-2 text-sm text-[var(--ld-text)]"
              >
                {CADENCES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold">Labor window (days)</Label>
              <Input
                type="number"
                min={1}
                max={90}
                value={lookback}
                onChange={(event) => setLookback(event.target.value)}
                disabled={!canManage}
                className="h-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="h-8 text-xs" onClick={saveSchedule} disabled={!canManage || savingSchedule}>
              {savingSchedule ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Save schedule
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => onCommand({ action: "sync_now" })}
              disabled={!canManage || busy === "sync"}
            >
              {busy === "sync" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Sync now
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => onCommand({ action: "test" })}
              disabled={!canManage || busy === "test"}
            >
              {busy === "test" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Test connection
            </Button>
          </div>

          <p className="rounded-lg bg-[var(--ld-panel)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ld-muted)]">
            A manual sync runs immediately and does not change the schedule. Scheduled runs only
            touch clients whose schedule is on and whose cadence is due.
          </p>
        </LeadCard>

        <LeadCard className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-[var(--ld-text)]">Connection</p>
            <p className="mt-0.5 text-xs text-[var(--ld-muted)]">
              The key itself is never shown, here or anywhere else.
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--ld-muted)]">API key</span>
              <span className="font-mono text-xs font-semibold text-[var(--ld-text)]">
                {connection.credential_hint || "stored"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--ld-muted)]">Last updated</span>
              <span className="text-xs text-[var(--ld-text)]">
                {connection.credential_updated_at
                  ? new Date(connection.credential_updated_at).toLocaleDateString()
                  : "—"}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--ld-muted)]">Locations</span>
              <span className="text-right text-xs text-[var(--ld-text)]">
                {locations.length
                  ? locations.map((location) => location.name || location.uuid).join(", ")
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--ld-muted)]">API address</span>
              <span className="max-w-[60%] truncate text-right font-mono text-[11px] text-[var(--ld-text)]">
                {connection.api_base_url || "—"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--ld-border)] pt-3">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setKeyDialog(true)}
              disabled={!canManage}
            >
              <KeyRound className="h-3.5 w-3.5" /> Replace key
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs text-rose-600 hover:bg-rose-50"
              onClick={() => setConfirmDisconnect(true)}
              disabled={!canManage}
            >
              <Trash2 className="h-3.5 w-3.5" /> Disconnect
            </Button>
          </div>

          {connection.last_sync_at && (
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--ld-muted)]">
              <CalendarClock className="h-3 w-3" />
              Last sync {new Date(connection.last_sync_at).toLocaleString()}
            </p>
          )}
        </LeadCard>
      </div>

      <Dialog open={keyDialog} onOpenChange={setKeyDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Replace this client's key</DialogTitle>
            <DialogDescription>
              The current key is discarded. Locations and schedule stay as they are.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              type="password"
              autoComplete="off"
              value={newKey}
              onChange={(event) => setNewKey(event.target.value)}
              placeholder="New Homebase API key"
            />
            {keyError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {keyError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setKeyDialog(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={replaceKey} disabled={savingKey}>
                {savingKey ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Save key
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmDisconnect}
        onClose={() => setConfirmDisconnect(false)}
        onConfirm={() => {
          onCommand({ action: "disconnect" });
          setConfirmDisconnect(false);
        }}
        title="Disconnect Homebase for this client?"
        description="The stored key is deleted and scheduled sync stops. Imported roster and labor records stay in Curiosity Led for reporting. Other clients are unaffected."
        confirmText="Disconnect"
      />
    </>
  );
}