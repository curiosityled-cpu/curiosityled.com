/**
 * DemoChrome — the public walkthrough's frame.
 *
 * The product half of this component is a faithful copy of MVPLayout: the same
 * sidebar width, wordmark, navigation labels, Administration group and footer,
 * so a board sees the working app rather than a diagram of it. The presenter bar
 * above it is deliberately outside the product: a dark strip that carries the
 * six acts, the previous/next controls and the exit link.
 */
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Home, Target, Dumbbell, Brain, Users, Layers, BarChart2, UserCog,
  ChevronRight, ChevronLeft, ChevronDown, Bell, User, Menu, X, Check,
  FolderOpen, Sun,
} from "lucide-react";
import { ACTS } from "@/lib/exploreBoardDemo";

const WORDMARK_LIGHT =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/a426953be_CuriosityLedLogoBBW.png";

// Each top-level destination opens the act that lives in it, so the sidebar is
// navigable rather than decorative.
const NAV = [
  { label: "Lead", icon: Home, act: 0 },
  { label: "Perform", icon: Target, act: 2 },
  { label: "Develop", icon: Dumbbell, act: 4 },
];

const ADMIN_CHILDREN = [
  { label: "Leadership Intelligence", icon: Brain },
  { label: "Development Manager", icon: Users },
  { label: "Performance Manager", icon: Target },
  { label: "Talent Manager", icon: Layers },
  { label: "Report Manager", icon: BarChart2 },
  { label: "User Management", icon: UserCog },
];

function NavRow({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
        active ? "bg-[#0202ff] text-white shadow-sm" : "hover:bg-muted"
      }`}
      style={active ? undefined : { color: "hsl(var(--muted-foreground))" }}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {active && <ChevronRight className="h-3 w-3" />}
    </button>
  );
}

function PresenterBar({ act, onAct, onPrev, onNext }) {
  return (
    <div className="fixed inset-x-0 top-0 z-50 h-11 bg-neutral-950 text-white">
      <div className="flex h-full items-center gap-3 px-3 sm:px-4">
        <div className="flex flex-shrink-0 items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/90">
            Board demo
          </span>
          <span className="hidden text-[10px] text-white/40 sm:inline">· Go Flat Bridge</span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ACTS.map((a, i) => {
            const active = i === act;
            const done = i < act;
            return (
              <button
                key={a.id}
                onClick={() => onAct(i)}
                title={`${a.n}. ${a.label}`}
                className={`flex flex-shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  active ? "bg-white text-neutral-900" : "text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold ${
                    done ? "bg-emerald-500 text-white" : active ? "bg-neutral-900 text-white" : "bg-white/15 text-white/70"
                  }`}
                >
                  {done ? <Check className="h-2 w-2" /> : a.n}
                </span>
                <span className="hidden lg:inline">{a.short}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-shrink-0 items-center gap-1">
          <span className="mr-1 hidden text-[10px] font-medium tabular-nums text-white/45 sm:inline">
            {act + 1} / {ACTS.length}
          </span>
          <button
            onClick={onPrev}
            disabled={act === 0}
            aria-label="Previous act"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-25"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={onNext}
            disabled={act === ACTS.length - 1}
            aria-label="Next act"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-25"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <Link
            to="/"
            className="ml-1 rounded-md px-2 py-1 text-[11px] font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            Exit
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function DemoChrome({ act, onAct, onPrev, onNext, children }) {
  const [groupOpen, setGroupOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeNav = ACTS[act]?.nav;

  const navBody = (
    <>
      {NAV.map((item) => (
        <NavRow
          key={item.label}
          item={item}
          active={activeNav === item.label}
          onClick={() => {
            onAct(item.act);
            setMobileOpen(false);
          }}
        />
      ))}

      <div className="pt-2">
        <button
          onClick={() => setGroupOpen((v) => !v)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          <FolderOpen className="h-4 w-4 flex-shrink-0" />
          <span className="flex-1">Administration</span>
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${groupOpen ? "rotate-180" : ""}`} />
        </button>
        {groupOpen && (
          <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-3">
            {ADMIN_CHILDREN.map((child) => {
              const Icon = child.icon;
              return (
                <div
                  key={child.label}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">{child.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="lead-canvas min-h-screen bg-background">
      <PresenterBar act={act} onAct={onAct} onPrev={onPrev} onNext={onNext} />

      {/* Desktop sidebar — mirrors MVPLayout */}
      <aside
        className="fixed bottom-0 left-0 top-11 z-20 hidden w-64 flex-col sm:flex"
        style={{ background: "hsl(var(--sidebar-background))", borderRight: "1px solid hsl(var(--sidebar-border))" }}
      >
        <div
          className="flex min-h-[6rem] items-center px-4 py-3"
          style={{ borderBottom: "1px solid hsl(var(--sidebar-border))" }}
        >
          <img src={WORDMARK_LIGHT} alt="Curiosity Led" className="h-auto w-full object-contain object-left" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">{navBody}</nav>

        <div className="p-2" style={{ borderTop: "1px solid hsl(var(--sidebar-border))" }}>
          <div className="flex items-center gap-1 rounded-lg px-2 py-2">
            <div
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
              style={{ background: "hsl(var(--primary)/0.15)" }}
            >
              <span className="text-xs font-bold" style={{ color: "hsl(var(--ring))" }}>Y</span>
            </div>
            <div className="min-w-0 flex-1 px-1">
              <p className="truncate text-xs font-medium" style={{ color: "hsl(var(--foreground))" }}>
                Yhan Hendricks
              </p>
              <p className="truncate text-[10px]" style={{ color: "hsl(var(--muted-foreground))" }}>
                Super user · COO
              </p>
            </div>
            <Sun className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "hsl(var(--muted-foreground))" }} />
            <Bell className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "hsl(var(--muted-foreground))" }} />
            <User className="h-3.5 w-3.5 flex-shrink-0" style={{ color: "hsl(var(--muted-foreground))" }} />
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header
        className="fixed inset-x-0 top-11 z-30 flex h-14 items-center justify-between px-4 sm:hidden"
        style={{ background: "hsl(var(--card))", borderBottom: "1px solid hsl(var(--sidebar-border))" }}
      >
        <div className="flex items-center gap-2">
          <img
            src="https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png"
            alt="Curiosity Led"
            className="h-7 w-7 object-contain"
          />
          <span className="text-sm font-bold" style={{ color: "hsl(var(--foreground))" }}>
            Curiosity Led
          </span>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="p-2"
          style={{ color: "hsl(var(--muted-foreground))" }}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-x-0 top-[6.25rem] z-20 p-4 sm:hidden" style={{ background: "hsl(var(--card))", borderBottom: "1px solid hsl(var(--sidebar-border))" }}>
          <nav className="space-y-1">{navBody}</nav>
        </div>
      )}

      <main className="min-h-screen pt-[6.25rem] sm:ml-64 sm:pt-11">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</div>
      </main>
    </div>
  );
}