import React, { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

/**
 * Sends this journey to the learner's own Teams, when their account has Teams
 * connected. It is a tap the learner makes, never an automatic nudge, so it can
 * never compete with the app's existing reminder budgets.
 */
export default function JourneyTeamsNudge({ journey, nextStep }) {
  const { user } = useAuth();
  const email = user?.email || user?.data?.email;
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!email || !journey?.id) return;
    setBusy(true);
    try {
      const response = await base44.functions.invoke("sendTeamsNotification", {
        user_email: email,
        title: `Your journey: ${journey.title}`,
        message: nextStep
          ? `Next up — ${nextStep.title}. Pick it up whenever you have a few minutes.`
          : `Your path is up to date. Open it to revisit any step.`,
        action_url: `${window.location.origin}/journey/${journey.id}`,
      });
      if (response?.data?.success) {
        toast.success("Sent to your Teams");
      } else {
        toast.error(response?.data?.error || "Teams is not connected for your account yet.");
      }
    } catch (error) {
      console.error("Teams send error:", error);
      toast.error("Teams is not connected for your account yet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={send}
        disabled={busy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--pf-soft-border)] bg-[var(--pf-surface)] px-3.5 py-2.5 text-[12px] font-semibold text-[var(--pf-text)] transition-colors hover:bg-[var(--pf-soft)] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        Send this journey to my Teams
      </button>
      <p className="mt-1.5 px-1 text-[10px] leading-[1.4] text-[var(--pf-muted)]">
        Only sends if your account already has Teams connected.
      </p>
    </div>
  );
}