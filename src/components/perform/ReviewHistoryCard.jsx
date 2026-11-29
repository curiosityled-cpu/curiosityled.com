/**
 * ReviewHistoryCard — every review the signed-in person is part of, newest
 * period first: where it stands, which stage it is on, and the way into the
 * full record or its PDF.
 */
import React from "react";
import { ChevronRight, Download, FileText, Loader2 } from "lucide-react";
import LeadCard from "@/components/lead/ui/LeadCard";
import ReviewStatusChip from "./ReviewStatusChip";
import ReviewStageTrack from "./ReviewStageTrack";
import { buildReviewRecord } from "@/lib/reviewHistory";
import { downloadReviewPdf } from "@/lib/reviewPdf";

function EmptyState() {
  return (
    <div className="px-5 py-8 text-center">
      <FileText className="mx-auto h-6 w-6 text-[var(--ld-muted)]" />
      <p className="mt-2 text-sm font-semibold text-[var(--ld-text)]">No reviews yet</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
        When a review cycle includes you, it appears here with its progress and its full record.
      </p>
    </div>
  );
}

export default function ReviewHistoryCard({ rows = [], loading = false, error, onOpen }) {
  return (
    <LeadCard padded={false} className="overflow-hidden">
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--ld-muted)]" />
        </div>
      ) : error ? (
        <div className="px-5 py-6">
          <p className="text-sm font-semibold text-[var(--ld-text)]">{error}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ld-muted)]">
            Refresh the page to try again.
          </p>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState />
      ) : (
        rows.map((row) => (
          <div
            key={row.id}
            className="flex items-start gap-3 border-b border-[var(--ld-border)] px-5 py-3.5 last:border-0"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold text-[var(--ld-text)]">
                  {row.cycleTitle}
                </p>
                <ReviewStatusChip status={row.status} overdue={row.overdue} />
              </div>
              {row.period && (
                <p className="mt-0.5 text-[11px] text-[var(--ld-muted)]">{row.period}</p>
              )}
              <ReviewStageTrack stages={row.stages} className="mt-2 max-w-[240px]" />
            </div>

            <div className="flex flex-shrink-0 items-center gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => onOpen?.(row)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0202ff] transition-colors hover:bg-black/5"
              >
                Open <ChevronRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => downloadReviewPdf(buildReviewRecord(row))}
                title="Download PDF"
                aria-label={`Download ${row.cycleTitle} as PDF`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ld-muted)] transition-colors hover:bg-black/5 hover:text-[var(--ld-text)]"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </LeadCard>
  );
}