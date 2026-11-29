import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import StatusPill from "@/components/teams/StatusPill";

/**
 * Choosing the person a Teams account belongs to. The list is the tenant's own
 * people; the server re-checks the choice against the tenant before it saves.
 */
export default function MapIdentityDialog({ link, open, onOpenChange, onConfirm, busy }) {
  const [people, setPeople] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!open) return;
    setSelected(link?.app_user_email || null);
    setSearch("");
    base44.entities.User.list("-created_date", 300)
      .then((rows) => setPeople(Array.isArray(rows) ? rows : rows?.items || []))
      .catch(() => setPeople([]));
  }, [open, link]);

  const matches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return people
      .filter((p) => p.email)
      .filter((p) => !term || p.email.toLowerCase().includes(term) || (p.full_name || "").toLowerCase().includes(term))
      .slice(0, 30);
  }, [people, search]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Map this Teams account</DialogTitle>
          <DialogDescription>
            {link?.display_name || "This Teams account"} will act as the person you choose, with that person's own
            permissions.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className="pl-9"
          />
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-[var(--ld-border)]">
          {matches.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-[var(--ld-muted)]">No people match that search.</p>
          )}
          {matches.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setSelected(person.email)}
              className={`flex w-full items-center justify-between gap-3 border-b border-[var(--ld-border)] px-3 py-2.5 text-left last:border-0 transition-colors ${
                selected === person.email ? "bg-[var(--ld-accent-soft)]" : "hover:bg-[var(--ld-panel)]"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--ld-text)]">{person.full_name || person.email}</p>
                <p className="truncate text-xs text-[var(--ld-muted)]">{person.email}</p>
              </div>
              {selected === person.email && <StatusPill tone="active">Selected</StatusPill>}
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            disabled={!selected || busy}
            onClick={() => onConfirm?.(link, selected)}
          >
            {busy ? "Saving…" : "Link account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}