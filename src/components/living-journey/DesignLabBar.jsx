import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileJson, FlaskConical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The Design Lab's own chrome: which synthetic journey is loaded, which world it is
 * drawn in, and the way out. Deliberately small — it is a testing control, not part
 * of the learner experience.
 *
 * The theme and layout controls are presentation-only. Switching either one changes
 * no fixture, no progress and no gate.
 */
const LAYOUT_OPTIONS = [
  ["", "Layout test: off"],
  ["0", "Layout test: 0 chapters"],
  ["1", "Layout test: 1 chapter"],
  ["3", "Layout test: 3 chapters"],
  ["6", "Layout test: 6 chapters"],
  ["10", "Layout test: 10 chapters"],
  ["20", "Layout test: 20 chapters"],
];

const ACTIVITY_OPTIONS = [
  ["", "Activities: as authored"],
  ["0", "0 activities"],
  ["1", "1 activity"],
  ["3", "3 activities"],
  ["6", "6 activities"],
  ["10", "10 activities"],
  ["12", "12 activities"],
  ["15", "15 activities"],
  ["24", "24 activities"],
  ["40", "40 activities"],
  ["60", "60 activities"],
  ["100", "100 activities"],
];

/**
 * Which plate a chapter is drawn on. `crop` is the framed view of the approved
 * overview; `standin` swaps in a second image so the two-asset transition can be
 * validated before the real interiors exist. Lab-only: it changes no fixture.
 */
const PLATE_OPTIONS = [
  ["crop", "Plate: overview crop"],
  ["standin", "Plate: stand-in second image"],
];

export default function DesignLabBar({
  fixtures,
  fixtureId,
  onFixtureChange,
  onReset,
  disabled,
  themes,
  themeId,
  onThemeChange,
  layoutValue,
  onLayoutChange,
  activitiesValue,
  onActivitiesChange,
  plateValue,
  onPlateChange,
}) {
  const navigate = useNavigate();
  const fixture = fixtures.find((f) => f.id === fixtureId);

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0202ff]/10 text-[#0202ff]">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-extrabold tracking-tight">Living Journey Design Lab</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              P1 prototype · synthetic data
            </p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label htmlFor="lj-fixture" className="sr-only">
            Synthetic journey fixture
          </label>
          <select
            id="lj-fixture"
            value={fixtureId}
            disabled={disabled}
            onChange={(e) => onFixtureChange(e.target.value)}
            className="h-9 max-w-[15rem] rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
          >
            {[
              { key: "primary", label: "Primary demonstration journey" },
              { key: "alternate", label: "Alternate test journeys" },
            ].map((group) => {
              const items = fixtures.filter((f) => (f.group || "alternate") === group.key);
              if (items.length === 0) return null;
              return (
                <optgroup key={group.key} label={group.label}>
                  {items.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.scenario}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>

          {themes && (
            <>
              <label htmlFor="lj-theme" className="sr-only">
                Living World theme
              </label>
              <select
                id="lj-theme"
                value={themeId}
                disabled={disabled}
                onChange={(e) => onThemeChange(e.target.value)}
                title="Presentation only: the world this journey is drawn in. Progress and gates are unchanged."
                className="h-9 max-w-[13rem] rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
              >
                {themes.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.label}
                  </option>
                ))}
              </select>

              <label htmlFor="lj-layout" className="sr-only">
                Layout test
              </label>
              <select
                id="lj-layout"
                value={layoutValue}
                disabled={disabled}
                onChange={(e) => onLayoutChange(e.target.value)}
                title="Check the composition at other chapter counts. Synthetic: no fixture, progress or gate changes."
                className="h-9 max-w-[12rem] rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
              >
                {LAYOUT_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <label htmlFor="lj-activities" className="sr-only">
                Activity count in the open chapter
              </label>
              <select
                id="lj-activities"
                value={activitiesValue}
                disabled={disabled}
                onChange={(e) => onActivitiesChange(e.target.value)}
                title="Check how the open chapter lays out at other activity counts. Synthetic: the fixture, progress and gates are unchanged."
                className="h-9 max-w-[13rem] rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
              >
                {ACTIVITY_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              {onPlateChange && (
                <>
                  <label htmlFor="lj-plate" className="sr-only">
                    Chapter plate
                  </label>
                  <select
                    id="lj-plate"
                    value={plateValue}
                    disabled={disabled}
                    onChange={(e) => onPlateChange(e.target.value)}
                    title="Draw a chapter as a framed view of the overview, or on a separate second image. The stand-in is a placeholder used to prove the transition."
                    className="h-9 max-w-[15rem] rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0202ff]"
                  >
                    {PLATE_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate("/living-journey-blueprints")}
            className="h-9 gap-1.5 text-xs"
            title="The asset blueprint for each chapter environment: manifests and annotated diagrams"
          >
            <FileJson className="h-3.5 w-3.5" />
            Blueprints
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
            disabled={disabled}
            className="h-9 gap-1.5 text-xs"
            title="Reset the prototype's mock progress to this fixture's starting point"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => navigate("/DevelopmentManager")}
            className="h-9 gap-1.5 bg-foreground text-xs text-background hover:bg-foreground/90"
            title="Leave the prototype and return to the application"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit to app
          </Button>
        </div>
      </div>

      {fixture && (
        <div className="border-t border-border/70 bg-muted/40">
          <p className="mx-auto max-w-[1400px] px-4 py-1.5 text-[11px] text-muted-foreground sm:px-6">
            <span className="font-semibold text-foreground/80">{fixture.scenario}:</span>{" "}
            {fixture.demonstrates}
          </p>
        </div>
      )}
    </div>
  );
}