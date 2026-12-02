import React from "react";
import { Info, Clock, Plug } from "lucide-react";
import { HERO_IMAGES, PLANNED } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

const TONE = {
  Planned: "border-amber-200 bg-amber-50 text-amber-700",
  Interim: "border-sky-200 bg-sky-50 text-sky-700",
  "In build": "border-violet-200 bg-violet-50 text-violet-700",
};

export default function PlannedView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.perform}
        eyebrow="Roadmap · as discussed on the call"
        headline="What is live, and what is honestly planned"
        sub="A board will ask what is missing. The answer is better delivered plainly than discovered later."
        pill="Planned integrations"
        pillIcon={Plug}
        stats={[{ label: "Live", value: "3" }, { label: "Planned", value: "3" }]}
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
        <p className="text-xs leading-relaxed text-amber-900/85">
          Nothing on this page is connected in the demo, and none of it is presented as working
          data anywhere else in this walkthrough. Each item says what it will do and what
          happens until it exists.
        </p>
      </div>

      <LeadSection label="On the roadmap" description="Three items, in the order they were discussed.">
        <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
          {PLANNED.map((item) => (
            <div key={item.title} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[13px] font-bold" style={{ color: "var(--ld-text)" }}>
                  {item.title}
                </p>
                <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${TONE[item.status]}`}>
                  {item.status}
                </span>
              </div>
              <p className="mt-1.5 max-w-[70ch] text-[12px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                {item.detail}
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "var(--ld-panel)" }}>
                <Clock className="h-3 w-3" style={{ color: "var(--ld-muted)" }} />
                <span className="text-[10px] font-semibold" style={{ color: "var(--ld-muted)" }}>
                  {item.note}
                </span>
              </div>
            </div>
          ))}
        </div>
      </LeadSection>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="ld-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
            What this means for the pilot
          </p>
          <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
            The first two weeks prove the check-in rhythm and the reporting line. Attendance is
            the third measure, and it arrives when the Homebase feed is tested, not before.
          </p>
          <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
            Learning completion follows the same pattern: the Academy journey works today, and
            the weekly report upload covers anything that happens outside it.
          </p>
        </div>

        <div className="ld-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
            How the demo labels things
          </p>
          <div className="mt-2.5 space-y-2">
            {[
              { tag: "Live", cls: "border-emerald-200 bg-emerald-50 text-emerald-700", body: "Works in the product today, shown with fictional data here." },
              { tag: "Planned", cls: "border-amber-200 bg-amber-50 text-amber-700", body: "Agreed direction, not built or not connected." },
              { tag: "Illustrative", cls: "border-slate-200 bg-slate-50 text-slate-700", body: "A proposal, such as milestone thresholds or reward types." },
            ].map((row) => (
              <div key={row.tag} className="flex items-start gap-2">
                <span className={`mt-0.5 flex-shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${row.cls}`}>
                  {row.tag}
                </span>
                <p className="text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                  {row.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}