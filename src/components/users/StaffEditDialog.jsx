import React, { useState, useEffect } from "react";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import useRoleTaxonomy from "@/hooks/useRoleTaxonomy";
import CustomerEmailRows from "@/components/customers/CustomerEmailRows";

const emptyForm = {
  name: "",
  email: "",
  job_title: "",
  role_tier: "",
  role_track: "",
  teams_user_id: "",
  team: "",
  department: "",
  industry: "",
  manager_email: "",
  hris_employee_id: "",
  preferred_channel: "both",
  is_active: true,
  check_in_enabled: true,
};

const OTHER = "__other__";

/**
 * StaffEditDialog — add or edit a non-user frontline staff member (ICRoster).
 * Staff are roster records: they check in via Teams or a private web link and
 * are never invited into the platform.
 */
export default function StaffEditDialog({
  open,
  onOpenChange,
  editingIC,
  clientId,
  client = null,
  clients = [],
  createdByEmail,
  onSaved,
  users = [],
  customerAccounts = [],
}) {
  const [form, setForm] = useState(emptyForm);
  const [orgId, setOrgId] = useState(clientId || "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [typingTitle, setTypingTitle] = useState(false);
  // Customer accounts this staff member works on, each with their email there.
  const [assignments, setAssignments] = useState([]);
  const [initialAssignments, setInitialAssignments] = useState([]);

  const selectedClient = clients.find((c) => c.id === orgId) || (orgId === clientId ? client : null);

  // Staff carry the same role identifiers as users, from the same taxonomy, so a
  // question aimed at a tier or track reaches a frontline worker too.
  const { tiers, tracks, mappingForTitle, taxonomy } = useRoleTaxonomy(clientId);

  // Titles the organisation already uses — the ones mapped to a profile, plus the
  // titles its people carry — so a staff member is chosen from the same list as
  // everyone else instead of being typed from memory and drifting from it.
  const approvedTitles = (() => {
    const seen = new Map();
    const add = (raw) => {
      const title = String(raw || "").trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (!seen.has(key)) seen.set(key, title);
    };
    (taxonomy.title_mappings || []).forEach((m) => add(m.title));
    (users || []).forEach((u) => add(u.current_role || u.job_title));
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  })();

  const titleIsListed = (title) =>
    approvedTitles.some((t) => t.toLowerCase() === String(title || "").trim().toLowerCase());

  const handleTitleChange = (value) => {
    const mapping = mappingForTitle(value);
    setForm((f) => ({
      ...f,
      job_title: value,
      // A mapped title fills the tier/track the organisation already defined for
      // it; an unmapped one leaves whatever was chosen by hand.
      ...(mapping ? { role_tier: mapping.tier_id || "", role_track: mapping.track_id || "" } : {}),
    }));
  };

  // Managers are the client's own people — same picker the other roles get, so a
  // staff member is tied to a real account and their check-ins reach that manager.
  const managerCandidates = (users || [])
    .filter((u) => u?.email && u.email.toLowerCase() !== form.email.trim().toLowerCase())
    .filter((u) => !orgId || (u.client_id || u.data?.client_id) === orgId)
    .sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));

  const handleOrgChange = (value) => {
    setOrgId(value);
    const org = clients.find((c) => c.id === value);
    // A staff member follows the organization chosen here, including its
    // industry, unless their own site differs.
    setForm((f) => (f.industry.trim() ? f : { ...f, industry: org?.industry || "" }));
  };

  // Existing customer assignments for this staff member, so the rows open filled.
  useEffect(() => {
    if (!open || !editingIC?.id) {
      setAssignments([]);
      setInitialAssignments([]);
      return;
    }
    let cancelled = false;
    base44.entities.EmployeeAssignment.filter({ ic_roster_id: editingIC.id })
      .then((rows) => {
        if (cancelled) return;
        const mapped = (rows || []).map((r) => ({
          customer_account_id: r.customer_account_id,
          client_id: r.client_id,
          customer_name: r.customer_account_name || "",
          email: r.assignment_email || "",
        }));
        setAssignments(mapped);
        setInitialAssignments(mapped);
      })
      .catch(() => {
        if (cancelled) return;
        setAssignments([]);
        setInitialAssignments([]);
      });
    return () => { cancelled = true; };
  }, [open, editingIC?.id]);

  useEffect(() => {
    if (open) {
      setFormError(null);
      setTypingTitle(false);
      setOrgId(editingIC?.client_id || clientId || "");
      if (editingIC) {
        setForm({
          name: editingIC.name || "",
          email: editingIC.email || "",
          job_title: editingIC.job_title || "",
          role_tier: editingIC.role_tier || "",
          role_track: editingIC.role_track || "",
          teams_user_id: editingIC.teams_user_id || "",
          team: editingIC.team || "",
          department: editingIC.department || "",
          industry: editingIC.industry || "",
          manager_email: editingIC.manager_email || "",
          hris_employee_id: editingIC.hris_employee_id || "",
          preferred_channel: editingIC.preferred_channel || "both",
          is_active: editingIC.is_active !== false,
          check_in_enabled: editingIC.check_in_enabled !== false,
        });
      } else {
        // A new staff member starts aligned to the organization being worked in,
        // carrying that organization's industry unless their site differs.
        setForm({ ...emptyForm, industry: client?.industry || "" });
      }
    }
  }, [open, editingIC, client?.industry]);

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Name and email are required.");
      return;
    }
    setSaving(true);
    setFormError(null);
    // An unmapped title leaves the chosen values alone; a mapped one fills the
    // gaps so the record always carries a tier and track like a user record.
    const mapping = mappingForTitle(form.job_title);
    const payload = {
      client_id: orgId || clientId,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      job_title: form.job_title.trim(),
      role_tier: form.role_tier || mapping?.tier_id || "",
      role_track: form.role_track || mapping?.track_id || "",
      profile_source: editingIC?.profile_source || "manual",
      teams_user_id: form.teams_user_id.trim(),
      team: form.team.trim(),
      department: form.department.trim(),
      industry: form.industry.trim(),
      manager_email: form.manager_email.trim().toLowerCase(),
      hris_employee_id: form.hris_employee_id.trim(),
      preferred_channel: form.preferred_channel,
      is_active: form.is_active,
      check_in_enabled: form.check_in_enabled,
    };
    try {
      let rosterId = editingIC?.id;
      if (editingIC) {
        await base44.entities.ICRoster.update(editingIC.id, payload);
        toast.success("Staff updated");
      } else {
        const created = await base44.entities.ICRoster.create({
          ...payload,
          created_by_email: createdByEmail || "",
          source_system: "manual",
          web_access_token: crypto.randomUUID(),
        });
        rosterId = created?.id;
        toast.success("Staff added");
      }
      // Customer assignments are saved once the staff record exists, so a new
      // person's rows attach to their roster id.
      if (rosterId && (assignments.length || initialAssignments.length)) {
        const resp = await base44.functions.invoke("staffCustomerAssignments", {
          roster_id: rosterId,
          customer_assignments: assignments,
        });
        if (resp.data?.error) throw new Error(resp.data.error);
      }
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      setFormError(e.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingIC ? "Edit staff" : "Add staff"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Jordan Rivera"
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Email (Teams account)</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="jordan@company.com"
              className="text-sm"
            />
            <p className="text-[11px] text-muted-foreground">
              Must match the Teams account email so the bot can identify them.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Job title</Label>
            <Select
              value={
                typingTitle || (form.job_title && !titleIsListed(form.job_title))
                  ? OTHER
                  : form.job_title || undefined
              }
              onValueChange={(value) => {
                if (value === OTHER) {
                  setTypingTitle(true);
                  return;
                }
                setTypingTitle(false);
                handleTitleChange(value);
              }}
            >
              <SelectTrigger className="text-sm h-9">
                <SelectValue placeholder="Choose a job title" />
              </SelectTrigger>
              <SelectContent>
                {approvedTitles.map((title) => (
                  <SelectItem key={title} value={title}>
                    {title}
                  </SelectItem>
                ))}
                <SelectItem value={OTHER}>Enter a different title…</SelectItem>
              </SelectContent>
            </Select>
            {(typingTitle || (form.job_title && !titleIsListed(form.job_title))) && (
              <Input
                value={form.job_title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Warehouse Associate"
                className="text-sm mt-2"
              />
            )}
            <p className="text-[11px] text-muted-foreground">
              The title this person's work is known by, used for reporting and role targeting.
              A title from the list fills in its tier and track automatically.
            </p>
          </div>
          <div className="space-y-3 rounded-lg border border-border px-3 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Organization</Label>
              {clients.length > 0 ? (
                <Select value={orgId || "none"} onValueChange={handleOrgChange}>
                  <SelectTrigger className="text-sm h-9">
                    <SelectValue placeholder="Select organization..." />
                  </SelectTrigger>
                  <SelectContent>
                    {[...clients]
                      .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm font-medium">{selectedClient?.name || "Current organization"}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Department</Label>
                <Input
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  placeholder="Operations"
                  className="text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Industry</Label>
                <Input
                  value={form.industry}
                  onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                  placeholder={client?.industry || "Logistics"}
                  className="text-sm"
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Staff are only ever shown inside their own organization. Department and
              industry let you report on them without moving them between tenants.
            </p>
          </div>
          <CustomerEmailRows
            rows={assignments}
            customerAccounts={customerAccounts.filter((a) => !orgId || a.client_id === orgId)}
            onChange={setAssignments}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Tier</Label>
              <Select
                value={form.role_tier || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, role_tier: v === "none" ? "" : v }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Select tier..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not set</SelectItem>
                  {tiers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Track</Label>
              <Select
                value={form.role_track || "none"}
                onValueChange={(v) => setForm((f) => ({ ...f, role_track: v === "none" ? "" : v }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue placeholder="Select track..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not set</SelectItem>
                  {tracks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {tiers.length > 0 && (
            <p className="text-[11px] text-muted-foreground -mt-2">
              Same tiers and tracks as your people, so role-targeted check-in questions
              reach staff as well. A mapped job title fills them in automatically.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Team / shift</Label>
              <Input
                value={form.team}
                onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))}
                placeholder="Warehouse - Shift A"
                className="text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Manager</Label>
              {managerCandidates.length > 0 ? (
                <Select
                  value={form.manager_email || "none"}
                  onValueChange={(v) => setForm((f) => ({ ...f, manager_email: v === "none" ? "" : v }))}
                >
                  <SelectTrigger className="text-sm h-9">
                    <SelectValue placeholder="Select manager..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No manager</SelectItem>
                    {managerCandidates.map((u) => (
                      <SelectItem key={u.email} value={u.email}>
                        {u.display_name || u.full_name || u.email}
                        {u.current_role ? ` — ${u.current_role}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  type="email"
                  value={form.manager_email}
                  onChange={(e) => setForm((f) => ({ ...f, manager_email: e.target.value }))}
                  placeholder="manager@company.com"
                  className="text-sm"
                />
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Teams user ID (optional)</Label>
            <Input
              value={form.teams_user_id}
              onChange={(e) => setForm((f) => ({ ...f, teams_user_id: e.target.value }))}
              placeholder="AAD object ID or UPN"
              className="text-sm"
            />
            <p className="text-[11px] text-muted-foreground">
              Fallback identity match if the Teams email differs. Usually left blank.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">HRIS employee ID</Label>
              <Input
                value={form.hris_employee_id}
                onChange={(e) => setForm((f) => ({ ...f, hris_employee_id: e.target.value }))}
                placeholder="Reconcile with HRIS"
                className="text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Notify via</Label>
              <Select
                value={form.preferred_channel}
                onValueChange={(v) => setForm((f) => ({ ...f, preferred_channel: v }))}
              >
                <SelectTrigger className="text-sm h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Teams + Email</SelectItem>
                  <SelectItem value="teams">Teams only</SelectItem>
                  <SelectItem value="email">Email only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">Receives check-in cards</p>
              <p className="text-[11px] text-muted-foreground">
                Include this staff member in daily check-in sends
              </p>
            </div>
            <Switch
              checked={form.check_in_enabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, check_in_enabled: v }))}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">Active</p>
              <p className="text-[11px] text-muted-foreground">
                Inactive staff are hidden from sends
              </p>
            </div>
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
            />
          </div>
          {formError && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="bg-[#0202ff] hover:bg-[#0101dd]"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingIC ? (
              "Save changes"
            ) : (
              "Add staff"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}