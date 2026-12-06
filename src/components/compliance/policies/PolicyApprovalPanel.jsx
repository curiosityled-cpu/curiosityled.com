import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, BadgeCheck } from "lucide-react";

const iso = (date) => date.toISOString().slice(0, 10);

/**
 * Approves a policy as the signed-in person. The approver is taken from the
 * session, never typed, so the record shows who actually approved it.
 */
export default function PolicyApprovalPanel({ policy, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const unfilled = (policy.open_facts || []).filter((fact) => !fact.value);
  const approved = policy.status === "approved";

  const approve = async () => {
    setBusy(true);
    setError("");
    try {
      const me = await base44.auth.me();
      if (policy.owner_email && policy.owner_email.toLowerCase() === me.email.toLowerCase()) {
        const ok = window.confirm(
          "You are also named as this policy's owner. Approving your own policy is weaker evidence than a second person approving it. Continue?"
        );
        if (!ok) {
          setBusy(false);
          return;
        }
      }

      const now = new Date();
      const nextReview = new Date(now);
      nextReview.setFullYear(nextReview.getFullYear() + 1);
      const history = Array.isArray(policy.revision_history) ? policy.revision_history : [];

      await base44.entities.CompliancePolicy.update(policy.id, {
        status: "approved",
        version: "1.0",
        approver_email: me.email,
        approved_at: now.toISOString(),
        effective_date: iso(now),
        next_review_at: iso(nextReview),
        revision_history: [
          ...history,
          {
            version: "1.0",
            date: iso(now),
            author: me.email,
            summary: `Approved by ${me.full_name || me.email}.`,
          },
        ],
      });

      const all = (await base44.entities.CompliancePolicy.list({ limit: 200 }))?.items || [];
      const allApproved = all.length > 0 && all.every((p) => p.status === "approved");
      if (allApproved) {
        const gap = (await base44.entities.ComplianceGap.filter({ gap_ref: "GAP-08" }))[0];
        if (gap) {
          await base44.entities.ComplianceGap.update(gap.id, {
            status: "resolved",
            resolved_at: now.toISOString(),
            resolution_note: `All ${all.length} policies approved by ${me.email}; last approval ${iso(now)}. Annual review due ${iso(nextReview)}.`,
          });
        }
      }

      toast.success(allApproved ? "Policy approved. Every policy is now approved." : "Policy approved");
      onDone();
    } catch (err) {
      setError(err?.message || "The policy could not be approved.");
    } finally {
      setBusy(false);
    }
  };

  if (approved) {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12.5px] text-emerald-800">
        <BadgeCheck className="mt-0.5 h-4 w-4 flex-shrink-0" />
        Approved by {policy.approver_email || "an approver"}
        {policy.approved_at ? ` on ${policy.approved_at.slice(0, 10)}` : ""}.
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3">
      <p className="text-[12.5px] leading-relaxed text-gray-700">
        Approving records <span className="font-semibold">you</span> as approver, today as the effective date,
        version 1.0, and a review one year from now. Save any edits first; read the policy text above before
        approving.
      </p>
      {unfilled.length > 0 && (
        <p className="mt-2 text-[12px] font-medium text-amber-800">
          {unfilled.length} fact{unfilled.length === 1 ? "" : "s"} still unconfirmed. Fill the confirmed value for each
          under "Facts to confirm", save, then approve.
        </p>
      )}
      {error && <p className="mt-2 text-[12px] font-medium text-rose-600">{error}</p>}
      <Button
        onClick={approve}
        disabled={busy || unfilled.length > 0}
        className="mt-2 bg-[#0202ff] hover:bg-[#0101dd]"
      >
        {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
        Approve this policy
      </Button>
    </div>
  );
}