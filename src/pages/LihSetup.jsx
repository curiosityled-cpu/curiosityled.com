import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, Info, ShieldCheck } from "lucide-react";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import useLihConfiguration from "@/hooks/useLihConfiguration";
import LihInterpretationForm from "@/components/intelligence/setup/LihInterpretationForm";
import LihExistingSettingsReview from "@/components/intelligence/setup/LihExistingSettingsReview";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * LihSetup — the Leadership Intelligence Hub's client setup.
 *
 * Only the settings that actually change how the Hub reads this organisation's
 * data live here. Everything already owned by another record is shown, not
 * copied, so a figure always has exactly one place to be changed.
 */
export default function LihSetup() {
  const navigate = useNavigate();
  const activeClientId = useActiveClientId();
  const { config, review, synthetic, canEdit, clientName, loading, save } = useLihConfiguration(activeClientId);
  const [saving, setSaving] = useState(false);

  const handleSave = async (draft) => {
    setSaving(true);
    try {
      await save(draft);
      toast.success("Hub setup saved");
    } catch (e) {
      toast.error(e?.message || "Could not save Hub setup");
    } finally {
      setSaving(false);
    }
  };

  return (
    <MVPPageLayout
      title="Leadership Intelligence Hub setup"
      subtitle={
        clientName
          ? `How the Hub reads ${clientName}'s data — thresholds, evidence and context.`
          : "How the Hub reads this organisation's data — thresholds, evidence and context."
      }
      onBack={() => navigate("/Insights?tab=org")}
      backLabel="Back to the Hub"
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      ) : !activeClientId ? (
        <Card className="border border-dashed border-gray-200 shadow-sm rounded-2xl">
          <CardContent className="py-12 text-center">
            <Info className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-800">No organisation selected</p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Setup belongs to one organisation at a time. Select an organisation first, then return here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4 max-w-4xl">
          {synthetic && (
            <div className="flex items-start gap-2 bg-purple-50 border border-purple-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-purple-800 leading-relaxed">
                <span className="font-semibold">Synthetic demo organisation.</span> This organisation is flagged
                as demonstration data, so any figures the Hub shows for it are seeded examples rather than real
                measurements.
              </p>
            </div>
          )}

          {!canEdit && (
            <div className="flex items-start gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
              <Info className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-gray-700 leading-relaxed">
                These settings can be changed by this organisation's Super Administrator or a Platform Admin.
                You can review what is in force.
              </p>
            </div>
          )}

          <LihInterpretationForm
            config={config}
            canEdit={canEdit}
            saving={saving}
            onSave={handleSave}
          />

          <LihExistingSettingsReview review={review} onOpenHub={() => navigate("/Insights?tab=org")} />

          <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-800 leading-relaxed">
              Two boundaries hold whatever is set here. A wellbeing aggregate is never described for a group
              smaller than 5 people, and no threshold changes a measured result — it only changes the wording
              around it. Individual check-in answers, notes and confidence history stay private to each person.
            </p>
          </div>
        </div>
      )}
    </MVPPageLayout>
  );
}