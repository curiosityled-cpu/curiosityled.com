import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Users, Info } from "lucide-react";
import { ROLES, DEMO_ORG, HERO_IMAGES } from "@/lib/exploreDemoData";

const MARK =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png";

const COVERS = [
  "The org hierarchy, and who sees what at each level",
  "A frontline KPI and wellbeing check-in",
  "What a manager and a director actually receive",
  "A year of evidence, next to the March review",
  "Role-appropriate milestone recognition",
  "Flatbridge Academy: lesson, knowledge check, practice",
];

export default function RolePicker({ onPick }) {
  return (
    <div className="lead-canvas min-h-screen">
      {/* Top bar */}
      <header
        className="sticky top-0 z-20"
        style={{
          background: "hsl(var(--card))",
          borderBottom: "1px solid hsl(var(--sidebar-border))",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <img src={MARK} alt="Curiosity Led" className="w-7 h-7 object-contain" />
            <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>
              Curiosity Led
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider text-[9px] font-bold">
              Interactive demo
            </span>
            <Link
              to="/"
              className="text-xs font-semibold"
              style={{ color: "hsl(var(--muted-foreground))" }}
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6">
        {/* Hero band */}
        <section
          className="relative overflow-hidden rounded-2xl shadow-lg mb-6"
          style={{ minHeight: "230px" }}
        >
          <div className="absolute inset-0" style={{ animation: "hero-breathe 22s ease-in-out infinite" }}>
            <img src={HERO_IMAGES.perform} alt="" className="h-full w-full object-cover" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/25" />
          <div className="relative z-10 flex min-h-[230px] flex-col justify-end px-6 py-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
              {DEMO_ORG.name} · {DEMO_ORG.unit} · {DEMO_ORG.people} people
            </p>
            <h1 className="mt-1.5 max-w-[640px] text-[28px] font-extrabold leading-[1.05] tracking-[-0.02em] text-white sm:text-[38px]">
              Walk the platform the way the board will.
            </h1>
            <p className="mt-2 max-w-[560px] text-[13px] leading-[1.6] text-white/75">
              Choose a seat and follow one person's week from the dock to the director's page.
              Same screens as the product, fictional data throughout.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm">
              <Sparkles className="h-3 w-3 flex-shrink-0 text-amber-300" />
              Five seats · guided story · nothing is saved
            </div>
          </div>
        </section>

        {/* Role choice */}
        <div className="flex items-end justify-between gap-3 mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              Choose a seat
            </p>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
              Each seat gets its own guided story, in the order Yhan described.
            </p>
          </div>
          <Users className="w-4 h-4 flex-shrink-0" style={{ color: "var(--ld-muted)" }} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((role) => (
            <button
              key={role.id}
              onClick={() => onPick(role.id)}
              className="ld-card group p-5 text-left transition-shadow hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "var(--ld-accent-soft)" }}
                >
                  <span className="text-[11px] font-bold" style={{ color: "var(--ld-accent-hover)" }}>
                    {role.initials}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--ld-muted)" }}>
                    {role.label}
                  </p>
                  <p className="mt-0.5 text-sm font-bold" style={{ color: "var(--ld-text)" }}>
                    {role.person}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--ld-muted)" }}>
                    {role.title}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                {role.blurb}
              </p>

              <div
                className="mt-3 flex items-center justify-between border-t pt-2.5"
                style={{ borderColor: "var(--ld-border)" }}
              >
                <span className="text-[10px] font-medium" style={{ color: "var(--ld-muted)" }}>
                  {role.focus}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0202ff]">
                  Enter
                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* What the demo covers */}
        <div className="mt-6 grid gap-3 lg:grid-cols-3">
          <div className="ld-card p-5 lg:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--ld-text)" }}>
              What you will see
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {COVERS.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0202ff] flex-shrink-0" />
                  <span className="text-xs leading-relaxed" style={{ color: "var(--ld-muted)" }}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="rounded-2xl border p-5"
            style={{ borderColor: "#f3d9b5", background: "#fffaf2" }}
          >
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 flex-shrink-0 text-amber-600" />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
                Read this first
              </p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
              Every name, number and event here is fictional. Nothing on these screens reads
              or changes real records, and no sign-in is required.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-amber-900/80">
              Anything not yet live, such as Homebase attendance, is labelled{" "}
              <span className="font-semibold">planned</span> rather than shown as working data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}