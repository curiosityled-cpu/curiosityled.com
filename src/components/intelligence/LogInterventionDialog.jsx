import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { useAuth } from "@/components/useAuth";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { INTERVENTION_TYPE_LABEL } from "@/lib/exposureFormat";

/**
 * Logging an intervention is the moment a decision becomes measurable. The
 * expected effect is captured before the result is known, so an unmet
 * expectation stays visible instead of being quietly reframed later.
 */
export default function LogInterventionDialog({ open, onOpenChange }) {
  const clientId = useActiveClientId();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const { data: accounts = [] } = useQuery({
    queryKey: ["customer-accounts", clientId],
    queryFn: async () => {
      const rows = await base44.entities.CustomerAccount.filter({ client_id: clientId }, "-created_date", 200);
      return Array.isArray(rows) ? rows : rows?.items || [];
    },
    enabled: open && !!clientId,
  });

  const [form, setForm] = useState({
    title: "",
    intervention_type: "one_on_one_cadence",
    scope: "account",
    account_id: "",
    manager_email: "",
    start_date: today,
    end_date: "",
    expected_effect_pct: "",
    metric_key: "participation",
    hypothesis: "",
    owner_email: "",
  });

  useEffect(() => {
    if (!open) return;
    setForm((prev) => ({
      ...prev,
      start_date: today,
      owner_email: user?.email || "",
      title: "",
      hypothesis: "",
      expected_effect_pct: "",
      account_id: "",
      manager_email: "",
      end_date: "",
    }));
  }, [open]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("Give the intervention a title.");
      return;
    }
    if (!form.start_date) {
      toast.error("A start date is required — it sets the before window.");
      return;
    }
    if (!form.owner_email.trim()) {
      toast.error("Name the person accountable.");
      return;
    }
    if (form.scope === "account" && !form.account_id) {
      toast.error("Select the account this applies to.");
      return;
    }
    if (form.scope === "team" && !form.manager_email.trim()) {
      toast.error("Enter the manager whose team this applies to.");
      return;
    }

    setSaving(true);
    try {
      const account = accounts.find((a) => a.id === form.account_id);
      const payload = {
        client_id: clientId,
        title: form.title.trim(),
        intervention_type: form.intervention_type,
        scope: form.scope,
        start_date: form.start_date,
        status: form.start_date > today ? "planned" : "active",
        metric_key: form.metric_key,
        owner_email: form.owner_email.trim(),
        created_by_email: user?.email || null,
      };
      if (form.scope === "account") {
        payload.account_id = form.account_id;
        payload.account_name = account?.name || null;
      }
      if (form.scope === "team") payload.manager_email = form.manager_email.trim().toLowerCase();
      if (form.end_date) payload.end_date = form.end_date;
      if (form.expected_effect_pct !== "") payload.expected_effect_pct = Number(form.expected_effect_pct);
      if (form.hypothesis.trim()) payload.hypothesis = form.hypothesis.trim();

      await base44.entities.InterventionRecord.create(payload);
      await queryClient.invalidateQueries({ queryKey: ["intervention-ledger"] });
      await queryClient.invalidateQueries({ queryKey: ["workforce-exposure"] });
      toast.success("Intervention logged — its effect will be measured against the window.");
      onOpenChange?.(false);
    } catch (error) {
      toast.error(error?.message || "Could not log the intervention.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log an intervention</DialogTitle>
          <DialogDescription className="text-xs text-gray-500 leading-relaxed">
            What was done, on which population, and what you expect to move. The ledger compares the 14 days before
            it started with the 14 days after it ended.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1">
            <Label className="text-xs">What was done</Label>
            <Input value={form.title} onChange={set("title")} placeholder="Weekly 1:1 cadence reset with Shift A team leads" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={form.intervention_type} onValueChange={(v) => setForm((p) => ({ ...p, intervention_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(INTERVENTION_TYPE_LABEL).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Measured on</Label>
              <Select value={form.metric_key} onValueChange={(v) => setForm((p) => ({ ...p, metric_key: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="participation">Check-in participation</SelectItem>
                  <SelectItem value="high_load">High-load share</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Applies to</Label>
              <Select value={form.scope} onValueChange={(v) => setForm((p) => ({ ...p, scope: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="account">One customer account</SelectItem>
                  <SelectItem value="team">One manager's team</SelectItem>
                  <SelectItem value="org">Whole organisation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.scope === "account" ? (
              <div className="space-y-1">
                <Label className="text-xs">Account</Label>
                <Select value={form.account_id || undefined} onValueChange={(v) => setForm((p) => ({ ...p, account_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select an account" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : form.scope === "team" ? (
              <div className="space-y-1">
                <Label className="text-xs">Manager email</Label>
                <Input value={form.manager_email} onChange={set("manager_email")} placeholder="teamlead@example.com" />
              </div>
            ) : (
              <div className="space-y-1">
                <Label className="text-xs">Owner</Label>
                <Input value={form.owner_email} onChange={set("owner_email")} />
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Start date</Label>
              <Input type="date" value={form.start_date} onChange={set("start_date")} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">End date</Label>
              <Input type="date" value={form.end_date} onChange={set("end_date")} />
              <p className="text-[10px] text-gray-500">Leave empty while it is still running.</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Expected change (pts)</Label>
              <Input type="number" value={form.expected_effect_pct} onChange={set("expected_effect_pct")} placeholder="10" />
            </div>
            {form.scope !== "org" ? (
              <div className="space-y-1">
                <Label className="text-xs">Accountable owner</Label>
                <Input value={form.owner_email} onChange={set("owner_email")} />
              </div>
            ) : null}
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Hypothesis</Label>
            <Textarea
              value={form.hypothesis}
              onChange={set("hypothesis")}
              rows={2}
              placeholder="Why this should move participation: team leads had no protected time for 1:1s."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange?.(false)} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Log intervention
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}