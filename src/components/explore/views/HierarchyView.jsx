import React, { useState } from "react";
import { ChevronDown, Eye, EyeOff, Network } from "lucide-react";
import { HIERARCHY, DEMO_ORG, HERO_IMAGES } from "@/lib/exploreDemoData";
import DemoHeroBand from "@/components/explore/DemoHeroBand";
import LeadSection from "@/components/lead/ui/LeadSection";

export default function HierarchyView({ role }) {
  const [openId, setOpenId] = useState(role.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <DemoHeroBand
        image={HERO_IMAGES.perform}
        eyebrow={`${DEMO_ORG.name} · ${DEMO_ORG.unit}`}
        headline="One organization, five levels of visibility"
        sub="The platform mirrors the reporting line. A person's view is set by where they sit in it, not by what they ask for."
        pill="Organization & visibility"
        pillIcon={Network}
        stats={[
          { label: "People", value: DEMO_ORG.people },
          { label: "Sites", value: DEMO_ORG.sites },
          { label: "Levels", value: 5 },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <LeadSection
            label="The hierarchy"
            description="Tap a level to see what it reads and what it never receives."
          >
            <div className="divide-y" style={{ borderColor: "var(--ld-border)" }}>
              {HIERARCHY.map((node) => {
                const isOpen = openId === node.id;
                const isYou = node.id === role.id;
                return (
                  <div key={node.id}>
                    <button
                      onClick={() => setOpenId(isOpen ? null : node.id)}
                      className="flex w-full items-center gap-3 px-5 py-3.5 text-left"
                    >
                      <div
                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                        style={{
                          background: isYou ? "#0202ff" : "var(--ld-panel)",
                          color: isYou ? "#ffffff" : "var(--ld-muted)",
                        }}
                      >
                        {node.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold" style={{ color: "var(--ld-text)" }}>
                            {node.level}
                          </p>
                          {isYou && (
                            <span className="rounded-full bg-[#0202ff]/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0202ff]">
                              You
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px]" style={{ color: "var(--ld-muted)" }}>
                          {node.person} · {node.title}
                        </p>
                      </div>
                      <div className="hidden flex-shrink-0 text-right sm:block">
                        <p className="text-[10px] font-medium uppercase tracking-wider" style={{ color: "var(--ld-muted)" }}>
                          Scope
                        </p>
                        <p className="text-[11px] font-semibold" style={{ color: "var(--ld-text)" }}>
                          {node.people} {node.people === 1 ? "person" : "people"}
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        style={{ color: "var(--ld-muted)" }}
                      />
                    </button>

                    {isOpen && (
                      <div className="grid gap-4 px-5 pb-4 sm:grid-cols-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Eye className="h-3 w-3 text-emerald-600" />
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                              Sees
                            </p>
                          </div>
                          <ul className="mt-1.5 space-y-1">
                            {node.sees.map((line) => (
                              <li
                                key={line}
                                className="flex items-start gap-1.5 text-[11px] leading-relaxed"
                                style={{ color: "var(--ld-muted)" }}
                              >
                                <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-emerald-500" />
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <EyeOff className="h-3 w-3 text-[var(--ld-muted)]" />
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--ld-muted)" }}>
                              Never receives
                            </p>
                          </div>
                          <ul className="mt-1.5 space-y-1">
                            {node.staysLocal.map((line) => (
                              <li
                                key={line}
                                className="flex items-start gap-1.5 text-[11px] leading-relaxed"
                                style={{ color: "var(--ld-muted)" }}
                              >
                                <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-[var(--ld-border)]" />
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </LeadSection>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="ld-card p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              The rule
            </p>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Visibility follows the reporting line. It is not a setting somebody can turn up
              because they are curious.
            </p>
            <div className="mt-3 space-y-2">
              {[
                { label: "Own record", body: "Everything you submit, and what it builds." },
                { label: "Direct reports", body: "Activity and trend, per person, at your level." },
                { label: "Above that", body: "Subtree rollups. Individuals are not named." },
                { label: "Enterprise", body: "Participation, trend and attention only." },
              ].map((row, i) => (
                <div key={row.label} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                    style={{ background: "var(--ld-panel)", color: "var(--ld-muted)" }}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[11px] font-bold" style={{ color: "var(--ld-text)" }}>
                      {row.label}
                    </p>
                    <p className="text-[11px] leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                      {row.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--ld-border)", background: "var(--ld-panel)" }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              Why it matters here
            </p>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              People answer honestly when the answer is not read by everybody. The director
              gets the shape of the week; the supervisor gets the detail they must act on.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}