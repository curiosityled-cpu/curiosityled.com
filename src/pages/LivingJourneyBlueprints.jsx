import React from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SpatialBlueprint from "@/components/living-journey/spatial/SpatialBlueprint";

/**
 * The asset blueprint for the three Continuum chapter environments. Platform
 * admins only, and read-only: it renders the manifests the engine plans with and
 * offers them as a diagram and as JSON. Nothing here is used by a learner.
 */
export default function LivingJourneyBlueprints() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-10">
      <div className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="leading-tight">
            <p className="text-[13px] font-extrabold tracking-tight">Living Journey Design Lab</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Asset blueprints · synthetic data
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/living-journey-preview")}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold transition-colors hover:bg-muted/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the lab
          </button>
        </div>
      </div>

      <SpatialBlueprint />
    </div>
  );
}