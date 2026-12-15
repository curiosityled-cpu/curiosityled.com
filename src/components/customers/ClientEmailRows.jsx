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

/**
 * ClientEmailRows — the clients a person belongs to, one row each: the client
 * they work in, plus the email they use at that client. Their account email is
 * never replaced by it; it stays their sign-in identity.
 *
 * One row is one client membership, so adding a second row is how a person
 * belongs to more than one client at once.
 */
export default function ClientEmailRows({ rows = [], clients = [], onChange }) {
  const update = (index, patch) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const add = () => onChange([...rows, { client_id: "", email: "" }]);

  const remove = (index) => onChange(rows.filter((_, i) => i !== index));

  const optionsFor = (row) => {
    const taken = new Set(
      rows.map((r) => r.client_id).filter((id) => id && id !== row.client_id)
    );
    return clients
      .filter((c) => !taken.has(c.id))
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  };

  return (
    <div className="md:col-span-2 rounded-lg border border-gray-200 p-3">
      <Label className="text-sm font-medium">Clients</Label>
      <p className="text-xs text-gray-500 mt-0.5">
        One row per client this person belongs to, with the email they use there.
        Add another row to give them a second client.
      </p>

      {rows.length === 0 && (
        <p className="text-xs text-gray-400 mt-3">
          Not in any client yet. Add a row to assign one.
        </p>
      )}

      <div className="mt-2 space-y-2">
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-[1fr,1fr,auto] gap-2 items-center"
          >
            <Select
              value={row.client_id || undefined}
              onValueChange={(value) => update(index, { client_id: value })}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Choose client" />
              </SelectTrigger>
              <SelectContent>
                {optionsFor(row).map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="email"
              value={row.email || ""}
              onChange={(e) => update(index, { email: e.target.value })}
              placeholder="Email at this client"
              className="h-9 text-sm"
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(index)}
              aria-label="Remove this client"
            >
              <X className="w-4 h-4 text-gray-400" />
            </Button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={add} className="mt-3">
        <Plus className="w-3.5 h-3.5 mr-1" />
        Add client
      </Button>
    </div>
  );
}