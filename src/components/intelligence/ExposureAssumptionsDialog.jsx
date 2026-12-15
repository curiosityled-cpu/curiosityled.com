import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/components/useAuth";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

/**
 * The tenant's own seat economics. Every cost in the Hub comes from these five
 * numbers, so they are editable and attributed rather than buried in code. An
 * assumption nobody can see is an assumption nobody can challenge.
 */
export default function ExposureAssumptionsDialog({ open, onOpenChange, assumptions, clientId }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    currency: "USD",
    replacement_cost: "15000",
    baseline_annual_attrition_pct: "30",
    ramp_months: "3",
    productivity_loss_pct: "40",
    contract_attrition_threshold_pct: "",
  });

  useEffect(() => {
    if (!open || !assumptions) return;
    setForm({
      currency: assumptions.currency || "USD",
      replacement_cost: String(assumptions.replacement_cost ?? 15000),
      baseline_annual_attrition_pct: String(assumptions.baseline_annual_attrition_pct ?? 30),
      ramp_months: String(assumptions.ramp_months ?? 3),
      productivity_loss_pct: String(assumptions.productivity_loss_pct ?? 40),
      contract_attrition_threshold_pct:
        assumptions.contract_attrition_threshold_pct == null
          ? ""
          : String(assumptions.contract_attrition_threshold_pct),
    });
  }, [open, assumptions]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const save = async () => {
    const replacement = Number(form.replacement_cost);
    const baseline = Number(form.baseline_annual_attrition_pct);
    if (!Number.isFinite(replacement) || replacement <= 0) {
      toast.error("Replacement cost must be a number above zero.");
      return;
    }
    if (!Number.isFinite(baseline) || baseline < 0 || baseline > 100) {
      toast.error("Baseline attrition must be between 0 and 100.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        client_id: clientId,
        currency: form.currency,
        replacement_cost: replacement,
        baseline_annual_attrition_pct: baseline,
        ramp_months: Number(form.ramp_months) || 0,
        productivity_loss_pct: Number(form.productivity_loss_pct) || 0,
        updated_by_email: user?.email || null,
        updated_at: new Date().toISOString(),
      };
      if (form.contract_attrition_threshold_pct !== "") {
        payload.contract_attrition_threshold_pct = Number(form.contract_attrition_threshold_pct);
      }

      if (assumptions?.record_id) {
        await base44.entities.WorkforceAssumption.update(assumptions.record_id, payload);
      } else {
        await base44.entities.WorkforceAssumption.create(payload);
      }

      await queryClient.invalidateQueries({ queryKey: ["workforce-exposure"] });
      toast.success("Assumptions saved — every exposure figure now uses them.");
      onOpenChange?.(false);
    } catch (error) {
      toast.error(error?.message || "Could not save the assumptions.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Seat-economics assumptions</DialogTitle>
          <DialogDescription className="text-xs text-gray-500 leading-relaxed">
            These numbers turn a participation signal into a cost. They are yours to set — a modelled figure is only
            as credible as the assumptions behind it.
          </DialogDescription>
        </DialogHeader>

        <div className="grid sm:grid-cols-2 gap-3 py-1">
          <div className="space-y-1">
            <Label htmlFor="replacement_cost" className="text-xs">Cost per replacement</Label>
            <Input id="replacement_cost" type="number" value={form.replacement_cost} onChange={set("replacement_cost")} />
            <p className="text-[10px] text-gray-500">Recruitment, onboarding, training and ramp for one seat.</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="baseline" className="text-xs">Baseline annual attrition (%)</Label>
            <Input id="baseline" type="number" value={form.baseline_annual_attrition_pct} onChange={set("baseline_annual_attrition_pct")} />
            <p className="text-[10px] text-gray-500">Your own rate, before any risk adjustment.</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="ramp" className="text-xs">Ramp (months)</Label>
            <Input id="ramp" type="number" value={form.ramp_months} onChange={set("ramp_months")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="productivity" className="text-xs">Productivity lost in ramp (%)</Label>
            <Input id="productivity" type="number" value={form.productivity_loss_pct} onChange={set("productivity_loss_pct")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="threshold" className="text-xs">Contract attrition ceiling (%)</Label>
            <Input id="threshold" type="number" value={form.contract_attrition_threshold_pct} onChange={set("contract_attrition_threshold_pct")} placeholder="Optional" />
            <p className="text-[10px] text-gray-500">Default for accounts that do not set their own.</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Currency</Label>
            <Select value={form.currency} onValueChange={(v) => setForm((prev) => ({ ...prev, currency: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["USD", "EUR", "GBP", "CAD", "AUD"].map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange?.(false)} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Save assumptions
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}