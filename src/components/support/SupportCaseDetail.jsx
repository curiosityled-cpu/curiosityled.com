import React, { useState, useEffect } from "react";
import { Loader2, Wrench, MessageSquare, ShieldCheck, User } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SupportAuditTrail from "./SupportAuditTrail";
import HelpMessageBubble from "@/components/help/HelpMessageBubble";

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "waiting_on_user", label: "Waiting on user" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const RESOLUTIONS = [
  { value: "guidance", label: "Shown the way" },
  { value: "self_service", label: "User ran a fix" },
  { value: "support_fix", label: "Support applied a fix" },
  { value: "no_action", label: "Nothing needed changing" },
];

export default function SupportCaseDetail({ detail, repairs = [], onUpdate, onRepair, busy }) {
  const supportCase = detail?.case;
  const [status, setStatus] = useState("open");
  const [resolutionType, setResolutionType] = useState("");
  const [note, setNote] = useState("");
  const [pendingRepair, setPendingRepair] = useState(null);

  useEffect(() => {
    if (!supportCase) return;
    setStatus(supportCase.status || "open");
    setResolutionType(supportCase.resolution_type || "");
    setNote(supportCase.resolution_note || "");
    setPendingRepair(null);
  }, [supportCase?.id]);

  if (!supportCase) return null;

  const messages = detail?.conversation?.messages || [];

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-shrink-0 border-b border-border px-4 py-3">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-muted-foreground">
            {supportCase.case_reference}
          </span>
          {supportCase.page_label && (
            <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] text-muted-foreground">
              {supportCase.page_label}
            </span>
          )}
        </div>
        <h2 className="text-base font-bold leading-tight text-foreground">{supportCase.subject}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <User className="h-3 w-3" />
          {supportCase.user_name || supportCase.user_email}
          <span>·</span>
          {supportCase.user_email}
          {supportCase.user_role && (
            <>
              <span>·</span>
              {supportCase.user_role}
            </>
          )}
          {supportCase.created_date && (
            <>
              <span>·</span>
              {format(new Date(supportCase.created_date), "d MMM yyyy, HH:mm")}
            </>
          )}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
        <section>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            What they reported
          </p>
          <p className="whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 text-sm leading-relaxed text-foreground">
            {supportCase.summary}
          </p>
        </section>

        {messages.length > 0 && (
          <section>
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <MessageSquare className="h-3 w-3" />
              Help conversation
            </p>
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 px-3 py-3">
              {messages.map((message, index) => (
                <HelpMessageBubble key={index} message={message} />
              ))}
            </div>
          </section>
        )}

        {repairs.length > 0 && (
          <section>
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Wrench className="h-3 w-3" />
              Permitted repairs
            </p>
            <div className="space-y-2">
              {repairs.map((repair) => (
                <div key={repair.key} className="rounded-lg border border-border bg-card px-3 py-2">
                  <p className="text-xs font-medium text-foreground">{repair.label}</p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                    {repair.description}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">Scope: {repair.scope}</p>

                  {pendingRepair === repair.key ? (
                    <div className="mt-2 flex items-center gap-2">
                      <Button
                        size="sm"
                        className="h-7 text-[11px]"
                        disabled={busy}
                        onClick={() => {
                          onRepair(repair.key);
                          setPendingRepair(null);
                        }}
                      >
                        {busy ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}
                        Confirm and run
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-[11px]"
                        onClick={() => setPendingRepair(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 h-7 text-[11px]"
                      onClick={() => setPendingRepair(repair.key)}
                    >
                      Run for this person
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <ShieldCheck className="h-3 w-3" />
            Audit trail
          </p>
          <SupportAuditTrail rows={detail?.audit || []} />
        </section>

        <section className="rounded-lg border border-border bg-card px-3 py-2.5">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Case status
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value} className="text-xs">
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={resolutionType} onValueChange={setResolutionType}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="How it was resolved" />
              </SelectTrigger>
              <SelectContent>
                {RESOLUTIONS.map((r) => (
                  <SelectItem key={r.value} value={r.value} className="text-xs">
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="What was done, written for the next person who reads this case."
            className="mt-2 resize-none text-xs"
          />

          <div className="mt-2 flex items-center gap-2">
            <Button
              size="sm"
              className="h-8 text-xs"
              disabled={busy}
              onClick={() =>
                onUpdate({
                  status,
                  resolution_type: resolutionType || undefined,
                  resolution_note: note,
                })
              }
            >
              {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Save and notify
            </Button>
            <p className="text-[10px] text-muted-foreground">
              The person is notified and this is recorded in the audit trail.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}