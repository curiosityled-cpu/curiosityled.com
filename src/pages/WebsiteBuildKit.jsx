import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Code2,
  FileText,
  HelpCircle,
  Search,
  Target,
  Type,
} from "lucide-react";
import CopyBlock from "@/components/buildkit/CopyBlock";
import {
  howToUse,
  masterPrompt,
  pageCopy,
  seoRows,
  research,
  positioning,
  buyerVoice,
  liveToday,
  roadmap,
  screenshotChecklist,
  openQuestions,
  PRODUCT_URL,
} from "@/components/buildkit/kitContent";

const TABS = [
  { id: "plan", label: "Plan", icon: ClipboardList },
  { id: "prompt", label: "Master prompt", icon: Code2 },
  { id: "positioning", label: "Positioning", icon: Target },
  { id: "copy", label: "Page copy", icon: Type },
  { id: "seo", label: "SEO", icon: Search },
  { id: "research", label: "Research", icon: FileText },
  { id: "screenshots", label: "Screenshots", icon: CheckCircle2 },
  { id: "questions", label: "Open questions", icon: HelpCircle },
];

function SectionTitle({ children, kicker }) {
  return (
    <div className="mb-6">
      {kicker && (
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6c727f]">
          {kicker}
        </p>
      )}
      <h2 className="text-xl font-bold tracking-tight text-[#0f1115]">{children}</h2>
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`rounded-xl border border-[#e4e1da] bg-white p-5 ${className}`}>{children}</div>
  );
}

export default function WebsiteBuildKit() {
  const [tab, setTab] = useState("plan");

  return (
    <div className="min-h-screen bg-[#fbfaf7]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0202ff]">
            Separate app handoff
          </p>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0f1115] sm:text-4xl">
            Curiosity Led marketing website build kit
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#3b414d]">
            Everything needed to stand up the public site in a brand-new Base44 app: the plan, the
            prompt to paste, the copy per page, SEO metadata, the research brief and the screenshot
            checklist. Nothing here changes the product app.
          </p>
        </header>

        <nav className="mb-8 flex flex-wrap gap-1.5 rounded-xl border border-[#e4e1da] bg-white p-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#0202ff] text-white"
                    : "text-[#3b414d] hover:bg-[#fbfaf7] hover:text-[#0f1115]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {tab === "plan" && (
          <section>
            <SectionTitle kicker="Sequence">How to run this</SectionTitle>
            <div className="space-y-3">
              {howToUse.map((s) => (
                <Card key={s.step} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0202ff]/10 text-[13px] font-bold text-[#0202ff]">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-[15px] font-bold text-[#0f1115]">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#3b414d]">{s.body}</p>
                  </div>
                </Card>
              ))}
            </div>

            <div className="mt-8">
              <SectionTitle kicker="Sitemap">Pages the new app will build</SectionTitle>
              <div className="grid gap-2 sm:grid-cols-2">
                {pageCopy.map((p) => (
                  <div
                    key={p.route}
                    className="flex items-start gap-3 rounded-lg border border-[#e4e1da] bg-white px-4 py-3"
                  >
                    <code className="mt-0.5 shrink-0 rounded bg-[#fbfaf7] px-1.5 py-0.5 text-[11px] font-semibold text-[#0202ff]">
                      {p.route}
                    </code>
                    <div>
                      <p className="text-[13px] font-semibold text-[#0f1115]">{p.name}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#6c727f]">{p.purpose}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Card className="mt-8 border-[#0202ff]/25 bg-[#0202ff]/[0.04]">
              <p className="text-sm leading-relaxed text-[#3b414d]">
                <span className="font-bold text-[#0f1115]">Access stays where it is.</span> The site
                has no login, no registration and no account creation. The only account action is a
                sign-in link to{" "}
                <a href={PRODUCT_URL} className="font-semibold text-[#0202ff] underline">
                  {PRODUCT_URL}
                </a>
                , which keeps the product app invite-only.
              </p>
            </Card>
          </section>
        )}

        {tab === "prompt" && (
          <section>
            <SectionTitle kicker="Paste this first">Master build prompt</SectionTitle>
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#3b414d]">
              Send this as the opening message in the new app. It carries the positioning, the
              sitemap, the copy rules, the brand tokens and the SEO requirements, so the build does
              not have to be re-explained.
            </p>
            <CopyBlock text={masterPrompt} label="Master prompt" />
          </section>
        )}

        {tab === "positioning" && (
          <section>
            <SectionTitle kicker={positioning.source}>Positioning brief</SectionTitle>
            <Card className="mb-5 border-[#0202ff]/25 bg-[#0202ff]/[0.04]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6c727f]">Core statement</p>
              <p className="mt-1.5 text-[15px] font-semibold leading-relaxed text-[#0f1115]">{positioning.statement}</p>
              <p className="mt-3 text-[13px] leading-relaxed text-[#3b414d]">{positioning.shift}</p>
            </Card>

            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <Card>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6c727f]">Becoming table stakes</p>
                {positioning.declining.map((d) => (
                  <p key={d} className="py-1 text-[13px] text-[#3b414d]">{d}</p>
                ))}
              </Card>
              <Card>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0202ff]">Strong potential to lead with</p>
                {positioning.strong.map((d) => (
                  <p key={d} className="py-1 text-[13px] font-medium text-[#0f1115]">{d}</p>
                ))}
              </Card>
            </div>

            <Card className="mb-5 overflow-x-auto">
              <div className="grid min-w-[520px] grid-cols-3 gap-x-4 gap-y-2 text-[13px]">
                <p className="font-bold text-[#6c727f]">Dimension</p>
                <p className="font-bold text-[#6c727f]">Workday's direction</p>
                <p className="font-bold text-[#0202ff]">Curiosity Led's opportunity</p>
                {positioning.vs.map((r) => (
                  <React.Fragment key={r.dim}>
                    <p className="font-semibold text-[#0f1115]">{r.dim}</p>
                    <p className="text-[#3b414d]">{r.them}</p>
                    <p className="text-[#0f1115]">{r.us}</p>
                  </React.Fragment>
                ))}
              </div>
            </Card>

            <div className="mb-5 flex flex-wrap items-center gap-2">
              {positioning.loop.map((s, i) => (
                <React.Fragment key={s}>
                  <span className="rounded-full border border-[#0202ff]/30 bg-white px-3 py-1 text-[12.5px] font-semibold text-[#0202ff]">{s}</span>
                  {i < positioning.loop.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-[#6c727f]" />}
                </React.Fragment>
              ))}
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">In the buyer's words</h3>
            <p className="mb-3 max-w-2xl text-[12.5px] leading-relaxed text-[#6c727f]">
              Verbatim from the December 2026 sessions. Borrow the phrasing; do not publish the
              sentences without written permission.
            </p>
            <div className="mb-6 space-y-2">
              {buyerVoice.map((q) => (
                <div
                  key={q.quote}
                  className="rounded-xl border-l-2 border-[#0202ff] bg-white px-4 py-3"
                >
                  <p className="text-[13.5px] italic leading-relaxed text-[#0f1115]">“{q.quote}”</p>
                  <p className="mt-1.5 text-[11.5px] text-[#6c727f]">
                    {q.who} — {q.context}
                  </p>
                </div>
              ))}
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">Messaging rules</h3>
            <ul className="mb-6 space-y-1.5">
              {positioning.messagingRules.map((r) => (
                <li key={r} className="flex gap-2 text-[13px] leading-relaxed text-[#3b414d]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0202ff]" />{r}
                </li>
              ))}
            </ul>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">Do not claim</h3>
            <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <ul className="space-y-2">
                {positioning.doNotClaim.map((c) => (
                  <li key={c} className="flex gap-2 text-[13px] leading-relaxed text-amber-900">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />{c}
                  </li>
                ))}
              </ul>
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">Live today vs roadmap</h3>
            <div className="mb-6 grid gap-3 sm:grid-cols-2">
              <Card>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0202ff]">
                  Demonstrated in the pilot
                </p>
                {liveToday.map((l) => (
                  <p key={l} className="flex gap-2 py-1 text-[12.5px] leading-relaxed text-[#3b414d]">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#0202ff]" />
                    {l}
                  </p>
                ))}
              </Card>
              <Card>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6c727f]">
                  Discussed, not built
                </p>
                {roadmap.map((r) => (
                  <p key={r} className="flex gap-2 py-1 text-[12.5px] leading-relaxed text-[#6c727f]">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#6c727f]" />
                    {r}
                  </p>
                ))}
              </Card>
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">Decisions for you</h3>
            <div className="space-y-2">
              {positioning.tensions.map((t) => (
                <div key={t} className="flex gap-3 rounded-lg border border-[#e4e1da] bg-white px-4 py-3">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0202ff]" />
                  <p className="text-[13px] leading-relaxed text-[#3b414d]">{t}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "copy" && (
          <section>
            <SectionTitle kicker="Per page">Copy and structure</SectionTitle>
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#3b414d]">
              Working copy for every page. Placeholders are deliberate: they mark the facts only you
              can supply, so nothing gets invented.
            </p>
            <div className="space-y-5">
              {pageCopy.map((p) => (
                <Card key={p.route}>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <code className="rounded bg-[#fbfaf7] px-1.5 py-0.5 text-[11px] font-semibold text-[#0202ff]">
                      {p.route}
                    </code>
                    <h3 className="text-[15px] font-bold text-[#0f1115]">{p.name}</h3>
                  </div>
                  <div className="divide-y divide-[#f0ede6]">
                    {p.blocks.map((b, i) => (
                      <div key={i} className="grid gap-1 py-2.5 sm:grid-cols-[160px_1fr] sm:gap-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6c727f]">
                          {b.h}
                        </p>
                        <p className="text-[13.5px] leading-relaxed text-[#3b414d]">{b.p}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {tab === "seo" && (
          <section>
            <SectionTitle kicker="Per page">Titles, descriptions and intent</SectionTitle>
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#3b414d]">
              One primary intent per page, no cannibalisation. Enter these in the new app's own SEO
              settings rather than hand-writing meta tags.
            </p>
            <div className="space-y-3">
              {seoRows.map((r) => (
                <Card key={r.page}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <code className="rounded bg-[#fbfaf7] px-1.5 py-0.5 text-[11px] font-semibold text-[#0202ff]">
                      {r.page}
                    </code>
                    <span className="rounded-full bg-[#fbfaf7] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6c727f]">
                      {r.intent}
                    </span>
                  </div>
                  <p className="text-[13.5px] font-semibold text-[#0f1115]">{r.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#3b414d]">{r.desc}</p>
                  <p className="mt-2 text-[11.5px] text-[#6c727f]">
                    <span className="font-semibold">Target terms:</span> {r.kw}
                  </p>
                </Card>
              ))}
            </div>
          </section>
        )}

        {tab === "research" && (
          <section>
            <SectionTitle kicker="What to check, and what to prove">Research brief</SectionTitle>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">
              Competitors to compare against
            </h3>
            <div className="mb-7 space-y-2">
              {research.competitors.map((c) => (
                <div key={c.name} className="rounded-lg border border-[#e4e1da] bg-white px-4 py-3">
                  <p className="text-[13px] font-semibold text-[#0f1115]">{c.name}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#3b414d]">{c.angle}</p>
                </div>
              ))}
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">
              Keyword themes
            </h3>
            <ul className="mb-7 space-y-1.5">
              {research.keywords.map((k) => (
                <li key={k} className="flex gap-2 text-[13px] leading-relaxed text-[#3b414d]">
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0202ff]" />
                  {k}
                </li>
              ))}
            </ul>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">
              Claims that need a citation before publishing
            </h3>
            <div className="mb-7 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <ul className="space-y-2">
                {research.claimsToVerify.map((c) => (
                  <li key={c} className="flex gap-2 text-[13px] leading-relaxed text-amber-900">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <h3 className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#6c727f]">
              Inputs still needed from you
            </h3>
            <ul className="space-y-1.5">
              {research.inputsNeeded.map((i) => (
                <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-[#3b414d]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0202ff]" />
                  {i}
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "screenshots" && (
          <section>
            <SectionTitle kicker="Capture before building">Screenshot checklist</SectionTitle>
            <p className="mb-4 max-w-2xl text-sm leading-relaxed text-[#3b414d]">
              Take these in this order. Capture at a consistent width, with the browser chrome hidden
              and any real client or person name removed, so the new site inherits your branding
              rather than an invented one.
            </p>
            <div className="space-y-2">
              {screenshotChecklist.map((s) => (
                <div
                  key={s.page}
                  className="rounded-xl border border-[#e4e1da] bg-white px-4 py-3.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-bold text-[#0f1115]">{s.page}</p>
                    <code className="rounded bg-[#fbfaf7] px-1.5 py-0.5 text-[11px] text-[#0202ff]">
                      {s.route}
                    </code>
                    <span className="text-[11px] text-[#6c727f]">{s.viewport}</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3b414d]">
                    <span className="font-semibold">Capture:</span> {s.capture}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#6c727f]">
                    <span className="font-semibold">Why:</span> {s.why}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "questions" && (
          <section>
            <SectionTitle kicker="Decide before the domain moves">Open questions</SectionTitle>
            <div className="space-y-2">
              {openQuestions.map((q) => (
                <div
                  key={q}
                  className="flex gap-3 rounded-lg border border-[#e4e1da] bg-white px-4 py-3"
                >
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0202ff]" />
                  <p className="text-[13px] leading-relaxed text-[#3b414d]">{q}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}