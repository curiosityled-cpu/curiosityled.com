import React from "react";
import { Wrench, ShieldCheck, Loader2, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * A proposed self-service fix, shown in full before anything runs: what will
 * change, which records it touches, and what the person should expect. Nothing
 * happens until the person confirms here, and the server re-checks permission
 * before it acts.
 */
export default function HelpActionProposal({ action, status, result, onConfirm, onCancel }) {
  const isRunning = status === "running";
  const isDone = status === "done";
  const isFailed = status === "failed";

  return (
    <div className="ml-9 max-w-[85%] overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3.5 py-2">
        <Wrench className="h-3.5 w-3.5 text-primary" />
        <p className="text-xs font-semibold text-foreground">Proposed fix</p>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          <ShieldCheck className="h-2.5 w-2.5" />
          Needs your approval
        </span>
      </div>

      <div className="space-y-2.5 px-3.5 py-3">
        <p className="text-sm font-medium text-foreground">{action.label}</p>
        {action.description && (
          <p className="text-xs leading-relaxed text-muted-foreground">{action.description}</p>
        )}

        <dl className="space-y-1.5 rounded-lg bg-muted/40 px-2.5 py-2">
          {action.scope && (
            <div className="flex gap-2 text-[11px]">
              <dt className="w-20 flex-shrink-0 font-medium text-muted-foreground">Affects</dt>
              <dd className="min-w-0 flex-1 text-foreground">{action.scope}</dd>
            </div>
          )}
          {action.impact && (
            <div className="flex gap-2 text-[11px]">
              <dt className="w-20 flex-shrink-0 font-medium text-muted-foreground">Expected</dt>
              <dd className="min-w-0 flex-1 text-foreground">{action.impact}</dd>
            </div>
          )}
          {action.reversible !== undefined && (
            <div className="flex gap-2 text-[11px]">
              <dt className="w-20 flex-shrink-0 font-medium text-muted-foreground">Undo</dt>
              <dd className="min-w-0 flex-1 text-foreground">
                {action.reversible ? "Can be reversed" : "Cannot be undone"}
              </dd>
            </div>
          )}
        </dl>

        {isDone && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
            <span>{result?.message || "Done — the change has been applied."}</span>
          </div>
        )}

        {isFailed && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-800">
            <XCircle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
            <span>{result?.message || "The change could not be applied."}</span>
          </div>
        )}

        {!isDone && !isFailed && (
          <div className="flex items-center gap-2 pt-0.5">
            <Button size="sm" onClick={onConfirm} disabled={isRunning} className="h-8 gap-1.5">
              {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              {isRunning ? "Applying…" : "Confirm and apply"}
            </Button>
            <Button size="sm" variant="ghost" onClick={onCancel} disabled={isRunning} className="h-8">
              Not now
            </Button>
          </div>
        )}
      </div>

      <div className={cn("border-t border-border px-3.5 py-1.5 text-[10px] text-muted-foreground")}>
        This request, your approval and the result are recorded in the support audit trail.
      </div>
    </div>
  );
}