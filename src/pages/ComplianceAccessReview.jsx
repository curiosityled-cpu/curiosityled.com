import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, UserCheck } from "lucide-react";
import ComplianceShell from "@/components/compliance/ComplianceShell";
import ComplianceGate from "@/components/compliance/ComplianceGate";
import EmptyState from "@/components/compliance/EmptyState";
import { Field, TextArea, TextInput } from "@/components/compliance/fields";
import AccessReviewTable from "@/components/compliance/access-review/AccessReviewTable";
import AccessReviewHistory from "@/components/compliance/access-review/AccessReviewHistory";

const ADMIN_ROLES = [
  "Platform Admin",
  "Super Administrator",
  "Admin Level 1",
  "Admin Level 2",
  "Partner Business Administrator",
];

const iso = (date) => date.toISOString().slice(0, 10);
const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
const roleOf = (account) =>
  account.app_role || account.data?.app_role || (account.role === "admin" ? "App admin" : "");
const isPrivileged = (account) => ADMIN_ROLES.includes(roleOf(account)) || account.role === "admin";

function ReviewBody() {
  const [me, setMe] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [decisions, setDecisions] = useState({});
  const [period, setPeriod] = useState(() => ({
    start: iso(addDays(new Date(), -90)),
    end: iso(new Date()),
  }));
  const [scopeNote, setScopeNote] = useState("");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoadError("");
    setError("");
    try {
      const [user, allUsers, previous] = await Promise.all([
        base44.auth.me(),
        base44.entities.User.list(),
        base44.entities.ComplianceAccessReview.list({ sort: "-created_date", limit: 24 }),
      ]);
      const privileged = (allUsers || [])
        .filter(isPrivileged)
        .sort(
          (a, b) =>
            roleOf(a).localeCompare(roleOf(b)) ||
            (a.full_name || a.email).localeCompare(b.full_name || b.email)
        );
      setMe(user);
      setAccounts(privileged);
      setReviews(previous?.items || []);
      setDecisions(
        Object.fromEntries(privileged.map((account) => [account.email, { decision: "pending", rationale: "" }]))
      );
    } catch (err) {
      setAccounts([]);
      setLoadError(err?.message || "The account list could not be read.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = (email, patch) =>
    setDecisions((prev) => ({ ...prev, [email]: { ...prev[email], ...patch } }));

  const pending = accounts
    ? accounts.filter((account) => (decisions[account.email]?.decision || "pending") === "pending").length
    : 0;

  const submit = async () => {
    if (!accounts?.length) return;
    if (pending > 0) {
      setError(`Decide every account before completing the review — ${pending} still undecided.`);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const items = accounts.map((account) => ({
        user_email: account.email,
        user_name: account.full_name || "",
        app_role: roleOf(account),
        decision: decisions[account.email].decision,
        rationale: decisions[account.email].rationale || "",
        decided_at: new Date().toISOString(),
      }));

      const counts = { retain: 0, reduce: 0, remove: 0 };
      items.forEach((item) => {
        counts[item.decision] = (counts[item.decision] || 0) + 1;
      });

      const year = period.end.slice(0, 4);
      const quarter = Math.ceil(Number(period.end.slice(5, 7)) / 3);
      const reviewRef = `AR-${year}-Q${quarter}`;
      const today = iso(new Date());
      const evidenceRef = `EV-AC-03-${today.replace(/-/g, "")}`;
      const summary = `${counts.retain} retained, ${counts.reduce} reduced, ${counts.remove} to remove`;

      await base44.entities.ComplianceEvidence.create({
        evidence_ref: evidenceRef,
        title: `Privileged access review ${period.start} to ${period.end}`,
        control_refs: ["CL-AC-03"],
        evidence_type: "approval_record",
        source: "app",
        period_start: period.start,
        period_end: period.end,
        collected_at: today,
        owner_email: me?.email || "",
        location: `Compliance → Access review, ${reviewRef} (${items.length} administrator accounts)`,
        access_restriction: "internal",
        verification_status: "verified",
        verified_by_email: me?.email || "",
        verified_at: new Date().toISOString(),
        notes: summary,
      });

      await base44.entities.ComplianceAccessReview.create({
        review_ref: reviewRef,
        period_start: period.start,
        period_end: period.end,
        reviewer_email: me?.email || "",
        reviewer_name: me?.full_name || "",
        scope_description:
          scopeNote.trim() ||
          `Administrator-level roles in the Curiosity Led application: ${ADMIN_ROLES.join(", ")}.`,
        status: "completed",
        items,
        account_count: items.length,
        retain_count: counts.retain,
        reduce_count: counts.reduce,
        remove_count: counts.remove,
        completed_at: new Date().toISOString(),
        control_refs: ["CL-AC-03"],
        evidence_ref: evidenceRef,
      });

      const control = (await base44.entities.ComplianceControl.filter({ control_ref: "CL-AC-03" }))[0];
      if (control) {
        await base44.entities.ComplianceControl.update(control.id, {
          implementation_status: "operating",
          verification_status: "owner_confirmed",
          last_reviewed_at: today,
          next_review_at: iso(addDays(new Date(), 90)),
        });
      }

      const gap = (await base44.entities.ComplianceGap.filter({ gap_ref: "GAP-02" }))[0];
      if (gap) {
        await base44.entities.ComplianceGap.update(gap.id, {
          status: "resolved",
          resolved_at: new Date().toISOString(),
          resolution_note: `Review ${reviewRef} completed ${today} over ${items.length} administrator accounts (${summary}). Evidence ${evidenceRef}. The review must recur quarterly; next due ${iso(addDays(new Date(), 90))}.`,
        });
      }

      toast.success(`Review ${reviewRef} recorded`);
      setScopeNote("");
      await load();
    } catch (err) {
      setError(err?.message || "The review could not be recorded.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ComplianceShell
      title="Privileged access review"
      subtitle="Every account holding an administrator-level role, decided one by one. The completed review is the operating evidence for the access review control."
      action={
        <Button variant="outline" onClick={load} disabled={saving}>
          <RefreshCw className="mr-1.5 h-4 w-4" />
          Reload accounts
        </Button>
      }
    >
      {loadError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-800">
          {loadError}
        </p>
      )}

      {accounts === null ? (
        <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-16">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : accounts.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No administrator accounts found"
          description="Either every administrator role has been withdrawn, or the account list could not be read for this user."
        />
      ) : (
        <>
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Period start">
                <TextInput
                  type="date"
                  value={period.start}
                  onChange={(event) => setPeriod((prev) => ({ ...prev, start: event.target.value }))}
                />
              </Field>
              <Field label="Period end">
                <TextInput
                  type="date"
                  value={period.end}
                  onChange={(event) => setPeriod((prev) => ({ ...prev, end: event.target.value }))}
                />
              </Field>
            </div>
            <Field label="What this review covers" className="mt-3">
              <TextArea
                rows={2}
                value={scopeNote}
                onChange={(event) => setScopeNote(event.target.value)}
                placeholder={`Administrator-level roles: ${ADMIN_ROLES.join(", ")}`}
              />
            </Field>
            <p className="mt-2 text-[12px] text-gray-500">
              {accounts.length} accounts hold an administrator-level role
              {" · "}
              {accounts.length - pending} decided
              {" · "}
              {pending} outstanding
            </p>
          </div>

          <AccessReviewTable accounts={accounts} decisions={decisions} onDecide={decide} />

          {error && <p className="text-[12.5px] font-medium text-rose-600">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3">
            <p className="max-w-xl text-[12px] leading-relaxed text-gray-500">
              Completing the review records the decisions as evidence and moves the access review control to
              operating. It does not change anyone's role — a "reduce" or "remove" decision is carried out
              separately in user management, and the review record is what shows it was decided.
            </p>
            <Button
              onClick={submit}
              disabled={saving || pending > 0}
              className="bg-[#0202ff] hover:bg-[#0101dd]"
            >
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Complete review
            </Button>
          </div>
        </>
      )}

      <AccessReviewHistory reviews={reviews} />
    </ComplianceShell>
  );
}

export default function ComplianceAccessReview() {
  return (
    <ComplianceGate>
      <ReviewBody />
    </ComplianceGate>
  );
}