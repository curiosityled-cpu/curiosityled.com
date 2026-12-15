import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X } from "lucide-react";

const emailOf = (row) => row.email ?? row.assignment_email ?? "";

/**
 * CustomerEmailRows — the customer accounts a person works on, one row each:
 * a customer chosen from the accounts that already exist, plus the email this
 * person uses at that customer. The account email is never replaced by it.
 *
 * Rows are emitted enriched with the customer's client and name so the caller
 * can save them without looking anything up again.
 */
export default function CustomerEmailRows({ rows = [], customerAccounts = [], onChange }) {
  const emit = (next) =>
    onChange(
      next.map((row) => {
        const account = customerAccounts.find((c) => c.id === row.customer_account_id);
        return {
          customer_account_id: row.customer_account_id,
          client_id: account?.client_id || row.client_id || "",
          customer_name: account?.name || row.customer_name || "",
          email: emailOf(row),
        };
      })
    );

  const update = (index, patch) =>
    emit(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const add = () => emit([...rows, { customer_account_id: "", email: "" }]);

  const remove = (index) => emit(rows.filter((_, i) => i !== index));

  const optionsFor = (row) => {
    const taken = new Set(
      rows.map((r) => r.customer_account_id).filter((id) => id && id !== row.customer_account_id)
    );
    return customerAccounts
      .filter((c) => !taken.has(c.id))
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  };

  return (
    <div className="md:col-span-2 rounded-lg border border-gray-200 p-3">
      <Label className="text-sm font-medium">Customer accounts</Label>
      <p className="text-xs text-gray-500 mt-0.5">
        One row per customer this person works on, with the email they use there.
      </p>

      {rows.length === 0 && (
        <p className="text-xs text-gray-400 mt-3">
          No customer accounts yet. Add a row to assign one.
        </p>
      )}

      <div className="mt-2 space-y-2">
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-[1fr,1fr,auto] gap-2 items-center"
          >
            <Select
              value={row.customer_account_id || undefined}
              onValueChange={(value) => update(index, { customer_account_id: value })}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Choose customer" />
              </SelectTrigger>
              <SelectContent>
                {optionsFor(row).map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="email"
              value={emailOf(row)}
              onChange={(e) => update(index, { email: e.target.value })}
              placeholder="Email at this customer"
              className="h-9 text-sm"
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(index)}
              aria-label="Remove this customer"
            >
              <X className="w-4 h-4 text-gray-400" />
            </Button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={add} className="mt-3">
        <Plus className="w-3.5 h-3.5 mr-1" />
        Add customer
      </Button>
    </div>
  );
}