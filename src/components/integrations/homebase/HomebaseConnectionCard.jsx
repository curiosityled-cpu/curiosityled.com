import React, { useState } from "react";
import { KeyRound, Loader2, MapPin, Plus, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import LeadCard from "@/components/lead/ui/LeadCard";

const EMPTY_LOCATION = { uuid: "", name: "" };

/**
 * First connection for a client: its own Homebase API key and the locations
 * that key is allowed to read. The key is sent once, encrypted on the server.
 */
export default function HomebaseConnectionCard({ defaults, onSave, busy, canManage }) {
  const [apiKey, setApiKey] = useState("");
  const [locations, setLocations] = useState([{ ...EMPTY_LOCATION }]);
  const [baseUrl, setBaseUrl] = useState(defaults?.api_base_url || "");
  const [paths, setPaths] = useState(defaults?.paths || {});
  const [authStyle, setAuthStyle] = useState(defaults?.auth_style || "bearer");
  const [advanced, setAdvanced] = useState(false);
  const [formError, setFormError] = useState(null);

  const setLocation = (index, patch) =>
    setLocations((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const submit = async (event) => {
    event.preventDefault();
    setFormError(null);

    const cleanLocations = locations
      .map((row) => ({ uuid: row.uuid.trim(), name: row.name.trim() }))
      .filter((row) => row.uuid);

    if (!apiKey.trim()) {
      setFormError("Enter the client's Homebase API key.");
      return;
    }
    if (!cleanLocations.length) {
      setFormError("Add at least one Homebase location UUID.");
      return;
    }

    try {
      await onSave({
        api_key: apiKey.trim(),
        locations: cleanLocations,
        api_base_url: baseUrl.trim() || undefined,
        auth_style: authStyle,
        paths,
      });
      setApiKey("");
    } catch (err) {
      setFormError(err?.response?.data?.message || "The connection could not be saved.");
    }
  };

  if (!canManage) {
    return (
      <LeadCard className="py-10 text-center">
        <KeyRound className="mx-auto h-6 w-6 text-[var(--ld-muted)]" />
        <p className="mt-3 text-sm font-semibold text-[var(--ld-text)]">
          Only an administrator can connect Homebase
        </p>
        <p className="mt-1 text-xs text-[var(--ld-muted)]">
          Ask an HR administrator, super administrator or the platform administrator for this client.
        </p>
      </LeadCard>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <LeadCard className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[var(--ld-text)]">Connect this client's Homebase</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--ld-muted)]">
            The key is stored encrypted against this client only. It is never displayed again
            and never used for another organisation.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="homebase-key" className="text-xs font-semibold">
            API key
          </Label>
          <Input
            id="homebase-key"
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder="Paste the read-only Homebase API key"
          />
          <p className="text-[11px] text-[var(--ld-muted)]">
            The account owner finds it in Homebase under Settings → API Access.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold">Locations</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-xs"
              onClick={() => setLocations((prev) => [...prev, { ...EMPTY_LOCATION }])}
            >
              <Plus className="h-3.5 w-3.5" /> Add location
            </Button>
          </div>
          <p className="text-[11px] text-[var(--ld-muted)]">
            Homebase scopes roster and labor to a location. Copy each location's UUID from
            Homebase → Settings → API Access.
          </p>

          {locations.map((row, index) => (
            <div key={index} className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={row.uuid}
                onChange={(event) => setLocation(index, { uuid: event.target.value })}
                placeholder="Location UUID"
                className="font-mono text-xs sm:flex-1"
              />
              <Input
                value={row.name}
                onChange={(event) => setLocation(index, { name: event.target.value })}
                placeholder="Label (optional)"
                className="sm:w-44"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 flex-shrink-0 text-[var(--ld-muted)]"
                onClick={() =>
                  setLocations((prev) =>
                    prev.length === 1 ? [{ ...EMPTY_LOCATION }] : prev.filter((_, i) => i !== index)
                  )
                }
                aria-label="Remove location"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAdvanced((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ld-muted)]"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${advanced ? "rotate-180" : ""}`} />
          Advanced: API address and paths
        </button>

        {advanced && (
          <div className="space-y-3 rounded-xl border border-[var(--ld-border)] bg-[var(--ld-panel)] p-3">
            <p className="text-[11px] leading-relaxed text-[var(--ld-muted)]">
              Confirm these with Homebase when your key is issued. If the account uses different
              paths, set them here — no code change is needed.
            </p>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold">API address</Label>
              <Input
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder={defaults?.api_base_url}
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold">How the key is sent</Label>
              <select
                value={authStyle}
                onChange={(event) => setAuthStyle(event.target.value)}
                className="h-9 w-full rounded-md border border-[var(--ld-border)] bg-[var(--ld-surface)] px-2 font-mono text-xs text-[var(--ld-text)]"
              >
                <option value="bearer">Authorization: Bearer &lt;key&gt;</option>
                <option value="header">x-api-key: &lt;key&gt;</option>
                <option value="query">?api_key=&lt;key&gt;</option>
              </select>
            </div>
            {[
              ["employees", "Roster path"],
              ["timecards", "Time & labor path"],
              ["locations", "Locations path"],
            ].map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-[11px] font-semibold">{label}</Label>
                <Input
                  value={paths?.[key] || ""}
                  onChange={(event) => setPaths((prev) => ({ ...prev, [key]: event.target.value }))}
                  placeholder={defaults?.paths?.[key]}
                  className="font-mono text-xs"
                />
              </div>
            ))}
            <p className="text-[11px] text-[var(--ld-muted)]">
              Use <code className="font-mono">{"{location_uuid}"}</code> where the location id belongs.
            </p>
          </div>
        )}

        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {formError}
          </p>
        )}

        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Validate and connect
        </Button>
      </LeadCard>

      <LeadCard className="space-y-4">
        <p className="text-sm font-semibold text-[var(--ld-text)]">Before you connect</p>
        <ul className="space-y-3 text-sm text-[var(--ld-muted)]">
          <li className="flex gap-2">
            <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0" />
            Homebase issues a read-only key on the plan that includes API access. The account owner
            requests it under Settings → API Access.
          </li>
          <li className="flex gap-2">
            <KeyRound className="mt-0.5 h-4 w-4 flex-shrink-0" />
            The key stays server-side. Curiosity Led never sends it to a browser, a report or an
            export.
          </li>
        </ul>
        <p className="rounded-lg bg-[var(--ld-panel)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ld-muted)]">
          Once connected, a manual sync runs immediately so you can see the roster and labor
          before turning on the schedule.
        </p>
      </LeadCard>
    </form>
  );
}