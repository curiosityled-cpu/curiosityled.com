/**
 * CheckInRhythmCard — the organisation's check-in rhythm (question preset,
 * default cadence, weekly reflection day and Atreus proactivity), saved from
 * the Check-Ins tab in Performance Manager.
 *
 * It reuses the same section the organization settings used to render, so the
 * fields and their stored keys are unchanged — only the place an administrator
 * edits them moved here.
 */
import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Button } from "@/components/ui/button";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import CheckInRhythmSection from "@/components/settings/org/CheckInRhythmSection";

const RHYTHM_FIELDS = [
  "preset_id",
  "default_cadence",
  "weekly_reflection_day",
  "proactivity_level",
];

export default function CheckInRhythmCard() {
  const activeClientId = useActiveClientId();
  const [client, setClient] = useState(null);
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!activeClientId) {
      setClient(null);
      setSettings(null);
      return;
    }
    let active = true;
    (async () => {
      try {
        const row = await base44.entities.Client.get(activeClientId);
        if (!active) return;
        setClient(row);
        setSettings(row?.settings || {});
      } catch {
        if (!active) return;
        setClient(null);
        setSettings(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [activeClientId]);

  const update = (section, field, value) =>
    setSettings((prev) => ({
      ...prev,
      [section]: { ...(prev?.[section] || {}), [field]: value },
    }));

  if (!settings) return null;

  const savedConfig = client?.settings?.check_in_config || {};
  const currentConfig = settings.check_in_config || {};
  const dirty = RHYTHM_FIELDS.some(
    (field) => (currentConfig[field] ?? "") !== (savedConfig[field] ?? "")
  );

  const save = async () => {
    if (!client) return;
    setSaving(true);
    try {
      await base44.entities.Client.update(client.id, { settings });
      setClient({ ...client, settings });
      toast.success("Check-in rhythm saved");
    } catch (e) {
      toast.error("Could not save: " + (e.message || ""));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <CheckInRhythmSection
        settings={settings}
        update={update}
        locks={{}}
        toggleLock={() => {}}
        canLock={false}
      />
      <div className="flex items-center justify-end gap-3">
        {dirty && <span className="text-[11px] text-amber-600">Unsaved changes</span>}
        <Button
          size="sm"
          onClick={save}
          disabled={!dirty || saving}
          className="bg-[#0202ff] hover:bg-[#0101dd] text-xs"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5 mr-1" />
          )}
          Save rhythm
        </Button>
      </div>
    </div>
  );
}