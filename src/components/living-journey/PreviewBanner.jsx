import React from "react";
import { useNavigate } from "react-router-dom";
import { Eye, X } from "lucide-react";
import { disableLivingJourneyPreview } from "@/lib/livingJourney/flag";

/**
 * The bar that never lets anyone mistake the prototype for their real journey.
 * Exiting turns the preview off and returns to the learner's own development.
 */
export default function PreviewBanner({ onExit }) {
  const navigate = useNavigate();

  const exit = () => {
    disableLivingJourneyPreview();
    if (onExit) onExit();
    navigate("/my-development");
  };

  return (
    <div className="sticky top-0 z-30 border-b border-amber-300/60 bg-amber-50/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
        <Eye className="h-4 w-4 flex-shrink-0 text-amber-700" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[12px] font-semibold text-amber-900">
          Preview of the new journey experience
          <span className="ml-1.5 font-normal text-amber-800">
            Sample data only. Nothing here is saved and no progress is recorded.
          </span>
        </p>
        <button
          type="button"
          onClick={exit}
          className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Exit preview
        </button>
      </div>
    </div>
  );
}