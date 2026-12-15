import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Building2, Plus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

/**
 * Client and customer assignments for one person.
 *
 * Membership is shared, not a switch: a person can belong to several clients at
 * once. Within a client they are either assigned to the client itself
 * (administrative staff who work across every customer) or to the specific
 * customers it serves — and each customer assignment can carry the optional
 * email they use there.
 */
export default function ClientCustomerAssignments({
  clients = [],
  customerAccounts = [],
  clientIds = [],
  assignments = [],
  onChange,
  onCustomerCreated,
}) {
  const [modes, setModes] = useState({});
  const [newCustomer, setNewCustomer] = useState({});
  const [creatingFor, setCreatingFor] = useState(null);

  const modeFor = (clientId) =>
    modes[clientId] ||
    (assignments.some((a) => a.client_id === clientId) ? "customers" : "client");

  const accountsFor = (clientId) =>
    customerAccounts
      .filter((a) => a.client_id === clientId)
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  const toggleClient = (clientId, checked) => {
    if (checked) {
      onChange({ clientIds: [...clientIds, clientId], assignments });
    } else {
      onChange({
        clientIds: clientIds.filter((id) => id !== clientId),
        assignments: assignments.filter((a) => a.client_id !== clientId),
      });
    }
  };

  const setMode = (clientId, mode) => {
    setModes((m) => ({ ...m, [clientId]: mode }));
    if (mode === "client") {
      onChange({
        clientIds,
        assignments: assignments.filter((a) => a.client_id !== clientId),
      });
    }
  };

  const toggleCustomer = (clientId, account, checked) => {
    if (checked) {
      onChange({
        clientIds: clientIds.includes(clientId) ? clientIds : [...clientIds, clientId],
        assignments: [
          ...assignments.filter((a) => a.customer_account_id !== account.id),
          {
            client_id: clientId,
            customer_account_id: account.id,
            customer_name: account.name,
            email: "",
          },
        ],
      });
    } else {
      onChange({
        clientIds,
        assignments: assignments.filter((a) => a.customer_account_id !== account.id),
      });
    }
  };

  const setEmail = (accountId, email) => {
    onChange({
      clientIds,
      assignments: assignments.map((a) =>
        a.customer_account_id === accountId ? { ...a, email } : a
      ),
    });
  };

  const addCustomer = async (clientId) => {
    const name = (newCustomer[clientId] || "").trim();
    if (!name) return;
    setCreatingFor(clientId);
    try {
      const created = await base44.entities.CustomerAccount.create({ client_id: clientId, name });
      setNewCustomer((n) => ({ ...n, [clientId]: "" }));
      onChange({
        clientIds: clientIds.includes(clientId) ? clientIds : [...clientIds, clientId],
        assignments: [
          ...assignments,
          {
            client_id: clientId,
            customer_account_id: created.id,
            customer_name: created.name,
            email: "",
          },
        ],
      });
      setModes((m) => ({ ...m, [clientId]: "customers" }));
      onCustomerCreated?.();
      toast.success(`${name} added`);
    } catch (e) {
      toast.error(e.message || "Could not add customer");
    } finally {
      setCreatingFor(null);
    }
  };

  return (
    <div className="md:col-span-2 rounded-xl border border-gray-200 p-4 space-y-3">
      <div>
        <Label className="font-medium">Client &amp; customer assignments</Label>
        <p className="text-xs text-gray-500 mt-1">
          A person can belong to several clients at once. Assign them to the client itself for
          administrative staff (HR, ops lead), or to the specific customers it serves.
        </p>
      </div>

      {clients.length === 0 ? (
        <p className="text-sm text-gray-400">No client organizations available.</p>
      ) : (
        <div className="space-y-2">
          {[...clients]
            .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
            .map((client) => {
              const selected = clientIds.includes(client.id);
              const mode = modeFor(client.id);
              const accounts = accountsFor(client.id);
              return (
                <div
                  key={client.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    selected ? "border-[#0202ff]/40 bg-[#0202ff]/5" : "border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      id={`client-${client.id}`}
                      checked={selected}
                      onCheckedChange={(c) => toggleClient(client.id, c)}
                    />
                    <Building2 className="w-4 h-4 text-gray-400" />
                    <label
                      htmlFor={`client-${client.id}`}
                      className="text-sm font-medium text-gray-900 cursor-pointer"
                    >
                      {client.name}
                    </label>
                  </div>

                  {selected && (
                    <div className="mt-3 ml-6 space-y-2">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setMode(client.id, "client")}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                            mode === "client"
                              ? "border-[#0202ff] bg-[#0202ff]/5 text-[#0202ff]"
                              : "border-gray-200 text-gray-600 hover:border-gray-300"
                          }`}
                        >
                          The client itself
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode(client.id, "customers")}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                            mode === "customers"
                              ? "border-[#0202ff] bg-[#0202ff]/5 text-[#0202ff]"
                              : "border-gray-200 text-gray-600 hover:border-gray-300"
                          }`}
                        >
                          Specific customers
                        </button>
                      </div>

                      {mode === "client" ? (
                        <p className="text-xs text-gray-500">
                          Administrative membership — the whole client, no customer split.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {accounts.length === 0 && (
                            <p className="text-xs text-gray-400">
                              No customers yet for this client.
                            </p>
                          )}
                          {accounts.map((account) => {
                            const row = assignments.find(
                              (a) => a.customer_account_id === account.id
                            );
                            return (
                              <div key={account.id} className="flex items-center gap-2">
                                <Checkbox
                                  id={`cust-${account.id}`}
                                  checked={!!row}
                                  onCheckedChange={(c) => toggleCustomer(client.id, account, c)}
                                />
                                <label
                                  htmlFor={`cust-${account.id}`}
                                  className="text-xs text-gray-800 flex-1 cursor-pointer truncate"
                                >
                                  {account.name}
                                </label>
                                {row && (
                                  <Input
                                    type="email"
                                    value={row.email || ""}
                                    onChange={(e) => setEmail(account.id, e.target.value)}
                                    placeholder="email at this customer (optional)"
                                    className="h-7 text-xs w-56"
                                  />
                                )}
                              </div>
                            );
                          })}

                          <div className="flex items-center gap-1.5 pt-1">
                            <Input
                              value={newCustomer[client.id] || ""}
                              onChange={(e) =>
                                setNewCustomer((n) => ({ ...n, [client.id]: e.target.value }))
                              }
                              placeholder="Add a customer…"
                              className="h-7 text-xs w-48"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs"
                              onClick={() => addCustomer(client.id)}
                              disabled={creatingFor === client.id}
                            >
                              {creatingFor === client.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Plus className="w-3 h-3 mr-1" />
                              )}
                              Add
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}