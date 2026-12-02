/**
 * SourceChip — how a data source stands today.
 *
 * The board will ask what is real. Every source is labelled in place: live,
 * in pilot, a manual step, or planned, with the reason.
 */
import React from "react";
import { STATUS_TONE } from "@/lib/exploreBoardDemo";

export default function SourceChip({ status }) {
  const tone = STATUS_TONE[status] || STATUS_TONE.planned;
  return (
    <span
      className={`inline-flex flex-shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${tone.className}`}
    >
      {tone.label}
    </span>
  );
}