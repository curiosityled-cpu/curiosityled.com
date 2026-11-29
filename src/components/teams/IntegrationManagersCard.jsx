import React, { useEffect, useState } from "react";
import { Mail, Plus, ShieldCheck, Trash2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Who may manage this organisation's Teams connection.
 *
 * The list lives on the tenant record rather than on the person, so it cannot be
 * written from anyone's own session and it cannot reach beyond this tenant. Only
 * the Platform Administrator can change it.
 */
export default function IntegrationManagersCard({ config, onSave, busy, canManageManagers }) {
  const [emails, setEmails] = useState([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    setEmails(config?.integration_manager_emails || []);
  }, [config]);

  const add = () => {
    const value = draft.trim().toLowerCase();
    setDraft("");
    if (!value || !value.includes("@") || emails.includes(value)) return;
    setEmails((prev) => [...prev, value]);
  };

  return (
    <LeadCard>
      <h2 className="text-base font-bold text-[var(--ld-text)]">Who can manage this connection</h2>
      <p className="mt-1 text-sm text-[var(--ld-muted)]">
        Named people can review and change this organisation's Teams connection without holding the Platform
        Administrator role. Their access stops at this tenant, and removing them takes effect immediately.
      </p>

      <div className="mt-4 space-y-2">
        {emails.length === 0 && (
          <p className="rounded-lg border border-dashed border-[var(--ld-border)] px-4 py-5 text-center text-sm text-[var(--ld-muted)]">
            Nobody else can manage this connection. Only the Platform Administrator can open it.
          </p>
        )}

        {emails.map((email) => (
          <div
            key={email}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ld-border)] px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm text-[var(--ld-text)]">
              <Mail className="h-3.5 w-3.5 flex-none text-[var(--ld-muted)]" />
              <span className="truncate">{email}</span>
            </span>
            {canManageManagers && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 flex-none text-rose-600"
                onClick={() => setEmails((prev) => prev.filter((e) => e !== email))}
                aria-label={`Remove ${email}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        ))}
      </div>

      {canManageManagers ? (
        <>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder="person@yourcompany.com"
              className="flex-1"
              type="email"
            />
            <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs" onClick={add}>
              <Plus className="h-3.5 w-3.5" /> Add person
            </Button>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            <span className="mr-auto inline-flex items-center gap-1 text-xs text-[var(--ld-muted)]">
              <ShieldCheck className="h-3.5 w-3.5" /> Changes are recorded against your name.
            </span>
            <Button onClick={() => onSave?.({ integration_manager_emails: emails })} disabled={busy}>
              {busy ? "Saving…" : "Save managers"}
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-4 text-xs text-[var(--ld-muted)]">
          Only the Platform Administrator can add or remove people.
        </p>
      )}
    </LeadCard>
  );
}