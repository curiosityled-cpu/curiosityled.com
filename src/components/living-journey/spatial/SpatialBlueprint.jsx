import React, { useState } from "react";
import { Check, Copy, Download, FileJson, Info } from "lucide-react";
import { ARCHETYPE_IDS, CONTINUUM_ARCHETYPES } from "@/lib/living-journey/spatial/environments";
import {
  blueprintFilename,
  blueprintSvg,
  manifestFilename,
  manifestFor,
} from "@/lib/living-journey/spatial/blueprint";

/**
 * The three Continuum environment blueprints.
 *
 * Each is generated from the manifest the engine actually plans with, so the
 * diagram an artist works from cannot drift from the environment the app draws.
 * Everything is downloadable: the annotated SVG for the artwork, the JSON for the
 * build.
 */
function saveFile(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function BlueprintCard({ environment }) {
  const [copied, setCopied] = useState(false);
  const manifest = manifestFor(environment);
  const json = JSON.stringify(manifest, null, 2);
  const svg = blueprintSvg(environment);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the download button always works.
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
            {environment.archetype}
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-tight">{environment.label}</h2>
          <p className="mt-1 max-w-[70ch] text-[12.5px] leading-relaxed text-muted-foreground">
            {environment.caption} · {manifest.zones.length} rooms · {manifest.capacity.perRoom} activities per
            room at {manifest.capacity.referenceViewport}px · hit box {manifest.capacity.hitBoxPx}px
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => saveFile(blueprintFilename(environment), svg, "image/svg+xml")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold transition-colors hover:bg-muted/60"
          >
            <Download className="h-3.5 w-3.5" /> Diagram (SVG)
          </button>
          <button
            type="button"
            onClick={() => saveFile(manifestFilename(environment), json, "application/json")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold transition-colors hover:bg-muted/60"
          >
            <FileJson className="h-3.5 w-3.5" /> Manifest (JSON)
          </button>
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold transition-colors hover:bg-muted/60"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy JSON"}
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-border bg-slate-900">
        <div
          className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>

      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] font-semibold text-muted-foreground hover:text-foreground">
          Manifest JSON
        </summary>
        <pre className="mt-2 max-h-80 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-[10.5px] leading-relaxed">
          {json}
        </pre>
      </details>
    </section>
  );
}

export default function SpatialBlueprint() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-3 px-4 py-4 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-3 sm:p-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Continuum · environment asset blueprint
        </p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight">What each interior contains</h1>
        <p className="mt-1.5 max-w-[80ch] text-[13px] leading-relaxed text-muted-foreground">
          Every number below is read by the spatial engine at runtime. Coordinates are percentages of the
          plate measured from the top-left corner: x grows to the right, y downwards, so (0,0) is the top-left
          and (100,100) the bottom-right. Each diagram is the delivered environment plate with the safe
          regions, route spine, anchors, entry and exit, and the camera crop for every room drawn over it —
          all recalibrated against that image rather than inherited from the blueprint.
        </p>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
          <Info className="mt-px h-3 w-3 shrink-0" />
          The three 3200 × 1800 plates are hosted and attached to their manifests; the approved overview is
          unchanged and still draws the journey world above them. Masters are served as delivered: this build
          has no image pipeline, so no downscaled derivatives exist yet.
        </p>
      </div>

      {ARCHETYPE_IDS.map((id) => (
        <BlueprintCard key={id} environment={CONTINUUM_ARCHETYPES[id]} />
      ))}
    </div>
  );
}