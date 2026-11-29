/**
 * ReviewDetailSheet — the full record of one review, opened from either review
 * card. It renders exactly what `buildReviewRecord` produced, which is also
 * what the PDF writes, so the download matches the screen.
 *
 * The panel is portaled out of the Lead canvas, so it uses the app's theme
 * tokens rather than the canvas palette.
 */
import React, { useMemo } from "react";
import { Download } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import ReviewStatusChip from "./ReviewStatusChip";
import ReviewStageList from "./ReviewStageList";
import { buildReviewRecord } from "@/lib/reviewHistory";
import { downloadReviewPdf } from "@/lib/reviewPdf";

function Entry({ label, value }) {
  const long = String(value ?? "").length > 90;
  return (
    <div className={long ? "space-y-0.5" : "flex items-baseline gap-3"}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={
          long
            ? "whitespace-pre-line text-sm leading-relaxed text-foreground"
            : "text-sm text-foreground"
        }
      >
        {value || "—"}
      </p>
    </div>
  );
}

export default function ReviewDetailSheet({ entry, onClose }) {
  const record = useMemo(() => buildReviewRecord(entry), [entry]);

  return (
    <Sheet open={!!entry} onOpenChange={(open) => !open && onClose?.()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto bg-background p-0 sm:max-w-xl"
      >
        {record && (
          <>
            <div className="border-b border-border px-5 pb-4 pt-5">
              <SheetHeader className="space-y-1 text-left">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Performance review
                </p>
                <SheetTitle className="pr-8 text-base font-semibold leading-snug text-foreground">
                  {record.heading}
                </SheetTitle>
                {record.person && (
                  <p className="text-sm font-medium text-foreground">{record.person}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <ReviewStatusChip status={record.status} />
                  {record.period && (
                    <span className="text-[11px] text-muted-foreground">{record.period}</span>
                  )}
                </div>
              </SheetHeader>
            </div>

            <div className="flex-1 space-y-5 px-5 py-4">
              <section className="rounded-xl border border-border bg-muted/40 p-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Where it stands
                </p>
                <ReviewStageList stages={record.stages} />
              </section>

              {record.sections.map((section) => (
                <section key={section.heading} className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                    {section.heading}
                  </p>
                  <div className="space-y-2 rounded-xl border border-border p-3.5">
                    {section.entries.map((item, index) => (
                      <Entry key={`${item.label}-${index}`} label={item.label} value={item.value} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-border bg-background px-5 py-3">
              <p className="text-[11px] leading-snug text-muted-foreground">
                The PDF holds this same record.
              </p>
              <Button size="sm" onClick={() => downloadReviewPdf(record)}>
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download PDF
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}