import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronRight,
  Home,
  Target,
  Dumbbell,
  Brain,
  Users,
  FolderOpen,
  BarChart2,
  Layers,
  UserCog,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Lock,
  Check,
} from "lucide-react";

const WORDMARK_LIGHT =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/a426953be_CuriosityLedLogoBBW.png";
const MARK =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png";

const NAV = [
  { label: "Lead", icon: Home },
  { label: "Perform", icon: Target },
  { label: "Develop", icon: Dumbbell },
];

const ADMIN_CHILDREN = [
  { label: "Leadership Intelligence", icon: Brain },
  { label: "Development Manager", icon: Users },
  { label: "Performance Manager", icon: Target },
  { label: "Talent Manager", icon: Layers },
  { label: "Report Manager", icon: BarChart2 },
  { label: "User Management", icon: UserCog },
];

/**
 * DemoShell — the working app's shell, reproduced for the public demo:
 * same sidebar, same nav order, same footer. Navigation is inert on purpose;
 * the story rail is what moves the visitor.
 */
export default function DemoShell({
  role,
  story,
  step,
  onStep,
  onSwitchRole,
  children,
}) {
  const [groupOpen, setGroupOpen] = useState(true);
  const current = story[step] || {};
  const activeNav = current.nav || "Lead";
  const isAdmin = role.nav === "admin";
  const isLast = step === story.length - 1;

  return (
    <div className="lead-canvas min-h-screen flex bg-background">
      {/* Sidebar — the app's own */}
      <aside
        className="hidden sm:flex flex-col w-64 fixed inset-y-0 left-0 z-20"
        style={{
          background: "hsl(var(--sidebar-background))",
          borderRight: "1px solid hsl(var(--sidebar-border))",
        }}
      >
        <div
          className="flex items-center px-4 min-h-[6rem] py-3"
          style={{ borderBottom: "1px solid hsl(var(--sidebar-border))" }}
        >
          <Link to="/" title="Curiosity Led">
            <img
              src={WORDMARK_LIGHT}
              alt="Curiosity Led"
              className="w-full h-auto object-contain object-left"
            />
          </Link>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.label;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-[#0202ff] text-white shadow-sm" : ""
                }`}
                style={active ? undefined : { color: "hsl(var(--muted-foreground))" }}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {active && <ChevronRight className="w-3 h-3" />}
              </div>
            );
          })}

          {isAdmin && (
            <div className="pt-2">
              <button
                onClick={() => setGroupOpen((v) => !v)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium"
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                <FolderOpen className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 text-left">Administration</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${groupOpen ? "rotate-180" : ""}`}
                />
              </button>
              {groupOpen && (
                <div className="mt-0.5 ml-3 pl-3 border-l border-border space-y-0.5">
                  {ADMIN_CHILDREN.map((child) => {
                    const Icon = child.icon;
                    const active = activeNav === child.label;
                    return (
                      <div
                        key={child.label}
                        className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                          active ? "bg-[#0202ff] text-white shadow-sm" : ""
                        }`}
                        style={
                          active ? undefined : { color: "hsl(var(--muted-foreground))" }
                        }
                      >
                        <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{child.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        <div
          className="p-2 space-y-1"
          style={{ borderTop: "1px solid hsl(var(--sidebar-border))" }}
        >
          <div className="flex items-center gap-1 px-2 py-2 rounded-lg">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: "hsl(var(--primary)/0.15)" }}
            >
              <span className="text-[10px] font-bold" style={{ color: "hsl(var(--ring))" }}>
                {role.initials}
              </span>
            </div>
            <div className="flex-1 min-w-0 px-1">
              <p
                className="text-xs font-medium truncate"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {role.person}
              </p>
              <p
                className="text-[10px] truncate"
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                {role.label} · demo seat
              </p>
            </div>
            <Lock
              className="w-3 h-3 flex-shrink-0"
              style={{ color: "hsl(var(--muted-foreground))" }}
            />
          </div>
          <button
            onClick={onSwitchRole}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors"
            style={{ color: "hsl(var(--muted-foreground))" }}
          >
            <RotateCcw className="w-3 h-3" />
            Switch role
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header
        className="sm:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 h-14"
        style={{
          background: "hsl(var(--card))",
          borderBottom: "1px solid hsl(var(--sidebar-border))",
        }}
      >
        <div className="flex items-center gap-2">
          <img src={MARK} alt="Curiosity Led" className="w-7 h-7 object-contain" />
          <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>
            Curiosity Led
          </span>
        </div>
        <button
          onClick={onSwitchRole}
          className="flex items-center gap-1 text-[11px] font-semibold"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          <RotateCcw className="w-3 h-3" />
          Switch role
        </button>
      </header>

      <main className="flex-1 min-w-0 overflow-hidden sm:ml-64 pt-14 sm:pt-0 min-h-screen">
        {/* Demo strip */}
        <div
          className="border-b"
          style={{
            background: "hsl(var(--card))",
            borderColor: "hsl(var(--sidebar-border))",
          }}
        >
          <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider text-[9px] font-bold flex-shrink-0">
                Demo
              </span>
              <span className="text-[11px] truncate" style={{ color: "hsl(var(--muted-foreground))" }}>
                {role.label} · {role.person}
              </span>
              <span className="text-[11px] hidden md:inline" style={{ color: "hsl(var(--muted-foreground))" }}>
                · fictional data, nothing is saved
              </span>
            </div>
            <Link
              to="/"
              className="text-xs font-semibold whitespace-nowrap"
              style={{ color: "hsl(var(--muted-foreground))" }}
            >
              Exit
            </Link>
          </div>
        </div>

        {/* Story rail — the guided part of the walkthrough */}
        <div
          className="border-b"
          style={{
            background: "var(--ld-panel)",
            borderColor: "var(--ld-border)",
          }}
        >
          <div className="max-w-6xl mx-auto px-4 py-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ background: "var(--ld-accent-soft)", color: "var(--ld-accent-hover)" }}
                  >
                    Step {step + 1} of {story.length}
                  </span>
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: "var(--ld-muted)" }}
                  >
                    {current.label}
                  </span>
                </div>
                <p
                  className="mt-1 text-[15px] font-bold leading-snug"
                  style={{ color: "var(--ld-text)" }}
                >
                  {current.title}
                </p>
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: "var(--ld-muted)" }}
                >
                  {current.narrative}
                </p>
              </div>

              <div className="flex flex-shrink-0 items-center gap-1.5 pt-1">
                <button
                  onClick={() => onStep(step - 1)}
                  disabled={step === 0}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:opacity-30"
                  style={{ borderColor: "var(--ld-border)", color: "var(--ld-text)" }}
                  aria-label="Previous step"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => (isLast ? onSwitchRole() : onStep(step + 1))}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0202ff] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0101dd]"
                >
                  {isLast ? "Choose another role" : "Next"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1">
              {story.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => onStep(i)}
                  title={s.title}
                  className="group flex items-center gap-1"
                  aria-label={s.title}
                >
                  <span
                    className={`h-1.5 rounded-full transition-all ${
                      i === step ? "w-7 bg-[#0202ff]" : "w-4 bg-[var(--ld-border)]"
                    }`}
                  />
                </button>
              ))}
              <span
                className="ml-auto hidden items-center gap-1 text-[10px] font-medium sm:inline-flex"
                style={{ color: "var(--ld-muted)" }}
              >
                <Check className="w-3 h-3" />
                Guided story
              </span>
            </div>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}