import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RoleAlignmentFields from "@/components/users/RoleAlignmentFields";
import ClientEmailRows from "@/components/customers/ClientEmailRows";

export default function EditUserModal({ open, onOpenChange, editingUser, setEditingUser, onSave, clients, partners, addonRoles, isPlatformAdmin, allUsers = [], customerAccounts = [], onCustomerCreated }) {
  if (!editingUser) return null;

  // Users eligible to be a manager: same client, different person
  const potentialManagers = allUsers.filter(u => u.email !== editingUser.email && u.client_id === editingUser.client_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Full Name</Label>
              <Input
                value={editingUser.full_name || ''}
                onChange={(e) => setEditingUser({ ...editingUser, full_name: e.target.value })}
                placeholder="Full name"
              />
              <p className="text-xs text-gray-400 mt-1">Shown across the app. Their sign-in email is unchanged.</p>
            </div>

            <div>
              <Label>Email</Label>
              <Input type="email" value={editingUser.email || ''} disabled className="bg-gray-50 text-gray-500" />
            </div>

            <div>
              <Label>Display Name</Label>
              <Input
                value={editingUser.display_name || ''}
                onChange={(e) => setEditingUser({ ...editingUser, display_name: e.target.value })}
                placeholder="Optional display name"
              />
            </div>

            <div>
              <Label>Platform Role</Label>
              <Select value={editingUser.app_role} onValueChange={(value) => setEditingUser({ ...editingUser, app_role: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="User Level 1">User</SelectItem>
                  <SelectItem value="User Level 2">Team Leader</SelectItem>
                  <SelectItem value="Analyst">Analyst (Read-Only Analytics)</SelectItem>
                  <SelectItem value="Executive">Executive</SelectItem>
                  <SelectItem value="HRBP">HR Business Partner</SelectItem>
                  <SelectItem value="Admin Level 1">Program Administrator</SelectItem>
                  <SelectItem value="Leadership Coach">Leadership Coach</SelectItem>
                  <SelectItem value="Consultant">Consultant</SelectItem>
                  <SelectItem value="Admin Level 2">HR Administrator</SelectItem>
                  <SelectItem value="Partner Business Administrator">Partner Business Administrator</SelectItem>
                  <SelectItem value="Super Administrator">Super Administrator</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <ClientEmailRows
              rows={editingUser.client_memberships || []}
              clients={clients}
              onChange={(next) => setEditingUser((prev) => {
                // One row is one client membership; the first row is the client
                // the rest of the app reads as their primary.
                const ids = [...new Set(next.map((r) => r.client_id).filter(Boolean))];
                const emails = {};
                next.forEach((r) => {
                  if (r.client_id && (r.email || "").trim()) {
                    emails[r.client_id] = r.email.trim().toLowerCase();
                  }
                });
                return {
                  ...prev,
                  client_memberships: next,
                  client_ids: ids,
                  client_id: ids.includes(prev.client_id) ? prev.client_id : (ids[0] || null),
                  client_emails: emails,
                };
              })}
            />

            <div>
              <Label>Partner Organization</Label>
              <Select value={editingUser.partner_id || 'none'} onValueChange={(value) => setEditingUser({ ...editingUser, partner_id: value === 'none' ? null : value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Partner</SelectItem>
                  {partners.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Department</Label>
              <Input value={editingUser.department || ''} onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })} />
            </div>

            <RoleAlignmentFields user={editingUser} onChange={setEditingUser} allUsers={allUsers} />

            <div>
              <Label>Industry Sector</Label>
              <Input value={editingUser.sector || ''} onChange={(e) => setEditingUser({ ...editingUser, sector: e.target.value })} />
            </div>

            <div>
              <Label>Manager</Label>
              {potentialManagers.length > 0 ? (
                <Select
                  value={editingUser.manager_email || 'none'}
                  onValueChange={(value) => setEditingUser({ ...editingUser, manager_email: value === 'none' ? '' : value })}
                >
                  <SelectTrigger><SelectValue placeholder="Select manager..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Manager</SelectItem>
                    {potentialManagers.map(u => (
                      <SelectItem key={u.email} value={u.email}>
                        {u.display_name || u.full_name || u.email}{u.current_role ? ` — ${u.current_role}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input type="email" value={editingUser.manager_email || ''} onChange={(e) => setEditingUser({ ...editingUser, manager_email: e.target.value })} placeholder="manager@company.com" />
              )}
            </div>

            <div>
              <Label>Start Date</Label>
              <Input type="date" value={editingUser.start_date || ''} onChange={(e) => setEditingUser({ ...editingUser, start_date: e.target.value })} />
            </div>

            <div>
              <Label>Leadership Start Date</Label>
              <Input
                type="date"
                value={editingUser.leadership_start_date || ''}
                onChange={(e) => setEditingUser({ ...editingUser, leadership_start_date: e.target.value || null })}
              />
              <p className="text-xs text-gray-500 mt-1">When they became a leader. Falls back to Start Date if empty. Set to the promotion date for newly-promoted leaders.</p>
            </div>

            <div>
              <Label>Leadership Lifecycle Stage</Label>
              <Select
                value={editingUser.leadership_lifecycle_stage || 'auto'}
                onValueChange={(value) => setEditingUser({ ...editingUser, leadership_lifecycle_stage: value === 'auto' ? null : value })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto (derived from date)</SelectItem>
                  <SelectItem value="attraction">Attraction</SelectItem>
                  <SelectItem value="onboarding">Onboarding</SelectItem>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="performance">Performance</SelectItem>
                  <SelectItem value="retention">Retention</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">Override the auto-derived stage for edge cases (e.g. tag a high-potential as Attraction).</p>
            </div>

            <div>
              <Label>Leadership Level</Label>
              <Select
                value={editingUser.leadership_level || 'auto'}
                onValueChange={(value) => setEditingUser({ ...editingUser, leadership_level: value === 'auto' ? null : value })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto (derived from reporting depth)</SelectItem>
                  <SelectItem value="1">Level 1 — Leading Self</SelectItem>
                  <SelectItem value="2">Level 2 — Leading Others</SelectItem>
                  <SelectItem value="3">Level 3 — Leading Managers</SelectItem>
                  <SelectItem value="4">Level 4 — Leading Functions</SelectItem>
                  <SelectItem value="5">Level 5 — Leading Organizations</SelectItem>
                  <SelectItem value="hipo">HiPo Individual Contributor</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">Drives the Team dashboard layout. Leave on Auto to derive from reporting-tree depth. HR Admin or above only.</p>
            </div>

            <div>
              <Label>Addon Role</Label>
              <Select value={editingUser.custom_role_id || 'none'} onValueChange={(value) => setEditingUser({ ...editingUser, custom_role_id: value === 'none' ? null : value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Addon Role</SelectItem>
                  {addonRoles.map(r => <SelectItem key={r.id} value={r.id}>{r.role_name}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">Adds permissions on top of base role</p>
            </div>

            <div className="md:col-span-2">
              <div className="flex items-start gap-3 p-4 border rounded-lg bg-purple-50 border-purple-200">
                <Checkbox
                  id="is_uat_tester"
                  checked={editingUser.is_uat_tester || false}
                  onCheckedChange={(checked) => setEditingUser({ ...editingUser, is_uat_tester: checked })}
                />
                <div>
                  <Label htmlFor="is_uat_tester" className="font-medium cursor-pointer">UAT Tester</Label>
                  <p className="text-xs text-gray-600 mt-1">Enable UAT testing mode for this user.</p>
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
                <Label className="font-medium text-yellow-900">Account Status</Label>
                <p className="text-xs text-yellow-800 mt-1 mb-3">Pending users must activate their account before accessing the platform.</p>
                <Select value={editingUser.account_status || 'pending_activation'} onValueChange={(value) => setEditingUser({ ...editingUser, account_status: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending_activation">Pending Activation</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="locked">Locked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={() => onSave(editingUser.id, editingUser)} className="bg-blue-600 hover:bg-blue-700">Save Changes</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}