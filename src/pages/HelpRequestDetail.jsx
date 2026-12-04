import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2, MessageSquare, CheckCircle2, Clock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Needs your reply",
  resolved: "Resolved",
  closed: "Closed",
};

const STATUS_STYLE = {
  open: "bg-amber-100 text-amber-800 border-amber-200",
  in_progress: "bg-blue-100 text-blue-800 border-blue-200",
  waiting_on_user: "bg-purple-100 text-purple-800 border-purple-200",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  closed: "bg-gray-100 text-gray-700 border-gray-200",
};

/**
 * One of the person's own support requests. Reads only their own case, so the
 * status they see is theirs and nobody else's.
 */
export default function HelpRequestDetail() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const found = await base44.entities.SupportCase.get(id);
        if (active) setRecord(found);
      } catch {
        if (active) setMissing(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!loading && missing) {
      const meta = document.createElement("meta");
      meta.name = "prerender-status-code";
      meta.content = "404";
      document.head.appendChild(meta);
      return () => meta.remove();
    }
  }, [loading, missing]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your request…
      </div>
    );
  }

  if (missing || !record) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-lg font-bold text-foreground">This request isn't available</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been raised by someone else, or the link is out of date.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/help">Back to Help</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 gap-1.5 text-muted-foreground">
        <Link to="/help">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Help
        </Link>
      </Button>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-muted-foreground">
            {record.case_reference}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
              STATUS_STYLE[record.status] || STATUS_STYLE.open
            }`}
          >
            {STATUS_LABEL[record.status] || record.status}
          </span>
        </div>

        <h1 className="text-lg font-bold tracking-tight text-foreground">{record.subject}</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Sent {record.created_date ? format(new Date(record.created_date), "d MMM yyyy, HH:mm") : ""}
          {record.page_label ? ` · from ${record.page_label}` : ""}
        </p>

        <div className="mt-4 whitespace-pre-wrap rounded-lg bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
          {record.summary}
        </div>

        {record.resolution_note && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              <CheckCircle2 className="h-3 w-3" />
              What support did
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-emerald-900">
              {record.resolution_note}
            </p>
          </div>
        )}

        {record.status === "waiting_on_user" && (
          <div className="mt-4 rounded-lg border border-purple-200 bg-purple-50 px-3 py-2.5">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-purple-800">
              <Clock className="h-3 w-3" />
              Support needs an answer from you
            </p>
            <p className="text-sm leading-relaxed text-purple-900">
              Open Help and describe what you're seeing now — it will be added to this request.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <Button asChild size="sm" className="gap-1.5">
            <Link to="/help">
              <MessageSquare className="h-3.5 w-3.5" />
              Ask Atreus
            </Link>
          </Button>
        </div>
      </div>

      {record.last_response_at && (
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Last updated {format(new Date(record.last_response_at), "d MMM yyyy, HH:mm")}
        </p>
      )}
    </div>
  );
}