import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

/**
 * Customer assignments for one person.
 *
 * One row is one customer plus the email they use there. The customer list is
 * the source of truth for which client the assignment belongs to, so adding a
 * customer is all an administrator has to do.
 */
export default function ClientCustomerAssignments({
  clients = [],
  customerAccounts = [],
  clientIds = [],
  assignments = [],
  onChange,
  onCustomerCreated,
}) {
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newClientId, setNewClientId] = useState("");
  const [saving, setSaving] = useState(false);

  const sortedAccounts = [...customerAccounts].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "")
  );

  const clientName = (id) => clients.find((c) => c.id === id)?.name || "";

  // Membership follows the customers chosen: a person belongs to the clients
  // their customers sit under. With no customers chosen, their existing
  // membership is left exactly as it was.
  const commit = (next) => {
    const derived = [...new Set(next.map((a) => a.client_id).filter(Boolean))];
    onChange({ clientIds: derived.length ? derived : clientIds, assignments: next });
  };

  const addRow = () =>
    commit([...assignments, { client_id: "", customer_account_id: "", customer_name: "", email: "" }]);

  const removeRow = (index) => commit(assignments.filter((_, i) => i !== index));

  const setRow = (index, patch) =>
    commit(assignments.map((a, i) => (i === index ? { ...a, ...patch } : a)));

  const pickCustomer = (index, customerId) => {
    const account = sortedAccounts.find((a) => a.id === customerId);
    setRow(index, {
      customer_account_id: account?.id || "",
      customer_name: account?.name || "",
      client_id: account?.client_id || "",
    });
  };

  const addCustomer = async () => {
    const name = newName.trim();
    if (!name || !newClientId) return;
    setSaving(true);
    try {
      const created = await base44.entities.CustomerAccount.create({
        client_id: newClientId,
        name,
      });
      commit([
        ...assignments,
        {
          client_id: newClientId,
          customer_account_id: created.id,
          customer_name: created.name,
          email: "",
        },
      ]);
      setNewName("");
      setShowNew(false);
      onCustomerCreated?.();
      toast.success(`${name} added`);
    } catch (e) {
      toast.error(e.message || "Could not add customer");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="md:col-span-2 rounded-xl border border-gray-200 p-4 space-y-3">
      <div>
        <Label className="font-medium">Customers</Label>
        <p className="text-xs text-gray-500 mt-1">
          Add each customer this person works with, and the email they use there. Their sign-in
          email is never changed.
        </p>
      </div>

      {assignments.length === 0 ? (
        <p className="text-sm text-gray-400">No customers assigned yet.</p>
      ) : (
        <div className="space-y-2">
          {assignments.map((row, index) => (
            <div key={row.customer_account_id || index} className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <Select
                  value={row.customer_account_id || ""}
                  onValueChange={(value) => pickCustomer(index, value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {sortedAccounts.length === 0 && (
                      <div className="px-2 py-3 text-xs text-gray-500">No customers yet.</div>
                    )}
                    {sortedAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name}
                        {clients.length > 1 && account.client_id
                          ? ` · ${clientName(account.client_id)}`
                          : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-0">
                <Input
                  type="email"
                  value={row.email || ""}
                  onChange={(e) => setRow(index, { email: e.target.value })}
                  placeholder="Email at this customer"
                />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-gray-400 hover:text-red-600"
                onClick={() => removeRow(index)}
                aria-label="Remove customer"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          <Plus className="w-4 h-4 mr-1" />
          Add customer
        </Button>
        <button
          type="button"
          className="text-xs text-gray-500 hover:text-gray-900 hover:underline"
          onClick={() => setShowNew((v) => !v)}
        >
          New customer not on the list?
        </button>
      </div>

      {showNew && (
        <div className="rounded-lg border border-gray-200 p-3 space-y-2 bg-gray-50">
          <p className="text-xs text-gray-600">
            Add a customer to the list. It becomes available for every person at that client.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Customer name"
              className="flex-1"
            />
            <Select value={newClientId} onValueChange={setNewClientId}>
              <SelectTrigger className="sm:w-56">
                <SelectValue placeholder="Client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={addCustomer}
              disabled={saving || !newName.trim() || !newClientId}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}