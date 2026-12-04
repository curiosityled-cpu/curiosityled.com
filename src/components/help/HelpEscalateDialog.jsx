import React, { useState, useEffect } from "react";
import { Loader2, Send, ShieldCheck, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/**
 * The person reviews exactly what will be shared before anything leaves the app.
 * Nothing is sent until they confirm here, and the summary is theirs to edit.
 */
export default function HelpEscalateDialog({ open, onOpenChange, summary, context, onConfirm, submitting }) {
  const [text, setText] = useState(summary || "");

  useEffect(() => {
    if (open) setText(summary || "");
  }, [open, summary]);

  const pageLabel = context?.pageLabel || context?.path || "this page";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send this to the support team</DialogTitle>
          <DialogDescription>
            Review what will be shared. You can edit the summary before sending.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-foreground">Summary</label>
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              className="resize-none text-sm"
              placeholder="Describe what you were trying to do and what happened."
            />
          </div>

          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              <Eye className="h-3 w-3" />
              Also included
            </p>
            <ul className="space-y-1 text-[11px] text-muted-foreground">
              <li>Page you were on: {pageLabel}</li>
              <li>Your role in the app</li>
              <li>The help conversation so far</li>
            </ul>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
            Never include passwords, sign-in codes or API keys. Support conversations can be reviewed by
            authorised administrators.
          </p>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(text.trim())}
            disabled={submitting || text.trim().length < 10}
            className="gap-1.5"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? "Sending…" : "Send to support"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}