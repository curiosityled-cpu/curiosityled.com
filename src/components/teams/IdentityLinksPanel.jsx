import React from "react";
import { Mail, Fingerprint, Check, X, UserCog } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";
import { Button } from "@/components/ui/button";

const STATUS = {
  active: { tone: "active", label: "Linked" },
  pending: { tone: "pending", label: "Awaiting link" },
  ambiguous: { tone: "pending", label: "Needs review" },
  denied: { tone: "blocked", label: "Denied" },
  revoked: { tone: "blocked", label: "Revoked" },
};

const METHOD = {
  verified_email: "Verified email",
  admin_mapping: "Admin mapping",
  self_signin: "Self sign-in",
};

function identityLabel(link) {
  if (link.app_user_email) return link.app_user_email;
  return link.display_name || "Unmatched Teams account";
}

export default function IdentityLinksPanel({ links = [], onApprove, onMap, onRevoke, busyId }) {
  return (
    <LeadCard padded={false}>
      <div className="flex items-start justify-between gap-4 border-b border-[var(--ld-border)] px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-[var(--ld-text)]">Who is who in Teams</h2>
          <p className="mt-1 text-sm text-[var(--ld-muted)]">
            Every Teams account that has spoken to Atreus, and the Curiosity Led person it resolves to.
          </p>
        </div>
        <StatusPill tone="neutral">{links.length} accounts</StatusPill>
      </div>

      <div className="divide-y divide-[var(--ld-border)]">
        {links.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-[var(--ld-muted)]">
            No Teams accounts have contacted Atreus yet.
          </p>
        )}

        {links.map((link) => {
          const meta = STATUS[link.status] || STATUS.pending;
          const busy = busyId === link.id;
          return (
            <div key={link.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-[var(--ld-text)]">{identityLabel(link)}</p>
                  <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                  {link.verified_email_match ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ld-muted)]">
                      <Mail className="h-3 w-3" /> email verified by tenant
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ld-muted)]">
                      <Fingerprint className="h-3 w-3" /> {METHOD[link.link_method] || link.link_method}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-[var(--ld-muted)]">
                  {link.microsoft_user_id}
                  {link.display_name && link.app_user_email ? ` · ${link.display_name}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {link.status !== "active" && link.status !== "revoked" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => onMap?.(link)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <UserCog className="h-3.5 w-3.5" /> Map to person
                  </Button>
                )}
                {link.status !== "active" && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => onApprove?.(link)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                )}
                {link.status === "active" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => onRevoke?.(link)}
                    className="h-8 gap-1.5 text-xs text-rose-700 hover:text-rose-800"
                  >
                    <X className="h-3.5 w-3.5" /> Revoke
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </LeadCard>
  );
}