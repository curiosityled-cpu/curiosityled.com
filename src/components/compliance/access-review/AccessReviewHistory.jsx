import React from "react";
import StatusPill from "@/components/compliance/StatusPill";

export default function AccessReviewHistory({ reviews }) {
  if (!reviews.length) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h3 className="text-[13px] font-semibold text-gray-900">Previous reviews</h3>
        <p className="mt-0.5 text-[11.5px] text-gray-500">
          The history is the evidence: one review proves nothing about whether access is reviewed.
        </p>
      </div>

      {reviews.map((review) => (
        <div key={review.id} className="border-b border-gray-100 px-4 py-3 last:border-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900">{review.review_ref}</p>
              <p className="text-[11.5px] text-gray-500">
                {review.period_start} to {review.period_end}
                {" · "}
                {review.reviewer_name || review.reviewer_email}
                {" · "}
                {review.account_count || 0} accounts
                {review.evidence_ref ? ` · ${review.evidence_ref}` : ""}
              </p>
            </div>
            <div className="flex flex-shrink-0 items-center gap-2">
              <span className="text-[11.5px] tabular-nums text-gray-600">
                {review.retain_count || 0} retain · {review.reduce_count || 0} reduce ·{" "}
                {review.remove_count || 0} remove
              </span>
              <StatusPill value={review.status} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}