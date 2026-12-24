import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight } from "lucide-react";

/**
 * What approving actually created — read back from the server, not from what we
 * hoped would happen.
 */
export default function JourneyApplied({ applied, journeyId, onClose }) {
  const rows = [
    { label: "Steps committed", value: applied?.steps_committed },
    { label: "Added to your learning", value: applied?.assigned_learning },
    { label: "Offline commitments", value: applied?.offline_commitments },
    { label: "Reminders scheduled", value: applied?.reminders_scheduled },
  ].filter((row) => row.value > 0);

  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">
      <div className="w-full max-w-md space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" />
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Your journey is live</h3>
          <p className="mt-1 text-sm text-gray-600">
            {applied?.journey_title || "Your journey"} is now part of your development. It'll show
            up where you already work.
          </p>
        </div>

        {rows.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50 p-3 text-left">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between text-sm">
                <span className="text-gray-600">{row.label}</span>
                <span className="font-medium text-gray-900">{row.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {journeyId && (
            <Button asChild className="text-white" style={{ backgroundColor: "#0202ff" }}>
              <Link to={`/journey/${journeyId}`}>
                Open the journey
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Back to Atreus
          </Button>
        </div>
      </div>
    </div>
  );
}