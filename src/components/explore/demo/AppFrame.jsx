import React from "react";
import { Home, Target, Dumbbell, Bell, User, Sun } from "lucide-react";

/**
 * The working app's shell, rebuilt from MVPLayout so the walkthrough happens
 * inside the product rather than on a slide about it: same wordmark, same
 * Lead / Perform / Develop rail, same warm ground, same content width.
 */

const WORDMARK_LIGHT =
  "https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/a426953be_CuriosityLedLogoBBW.png";

const NAV = [
  { label: "Lead", icon: Home },
  { label: "Perform", icon: Target },
  { label: "Develop", icon: Dumbbell },
];

export default function AppFrame({ nav = "Lead", canvas = "lead", guide = null, children }) {
  return (
    <div className="lead-canvas min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className="fixed bottom-0 left-0 top-10 z-20 hidden w-64 flex-col sm:flex"
        style={{
          background: "hsl(var(--sidebar-background))",
          borderRight: "1px solid hsl(var(--sidebar-border))",
        }}
      >
        <div
          className="flex min-h-[6rem] items-center px-4 py-3"
          style={{ borderBottom: "1px solid hsl(var(--sidebar-border))" }}
        >
          <img
            src={WORDMARK_LIGHT}
            alt="Curiosity Led"
            className="h-auto w-full object-contain object-left"
          />
        </div>

        <nav className="flex-1 space-y-1 px-2 py-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.label === nav;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-[#0202ff] text-white shadow-sm" : ""
                }`}
                style={active ? undefined : { color: "hsl(var(--muted-foreground))" }}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
              </div>
            );
          })}
        </nav>

        <div className="p-2" style={{ borderTop: "1px solid hsl(var(--sidebar-border))" }}>
          <div className="flex items-center gap-1 rounded-lg px-2 py-2">
            <div
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
              style={{ background: "hsl(var(--primary)/0.15)" }}
            >
              <span className="text-xs font-bold" style={{ color: "hsl(var(--ring))" }}>
                D
              </span>
            </div>
            <div className="min-w-0 flex-1 px-1">
              <p className="truncate text-xs font-medium" style={{ color: "hsl(var(--foreground))" }}>
                Priya Whitfield
              </p>
            </div>
            <span className="text-muted-foreground">
              <Sun className="h-3.5 w-3.5" />
            </span>
            <span className="text-muted-foreground">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <span className="text-muted-foreground">
              <User className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile header */}
      <header
        className="fixed inset-x-0 top-10 z-20 flex h-14 items-center gap-2 px-4 sm:hidden"
        style={{
          background: "hsl(var(--card))",
          borderBottom: "1px solid hsl(var(--sidebar-border))",
        }}
      >
        <img
          src="https://media.base44.com/images/public/69d4650b54be3dc79a1fd0b9/5761758bf_CuriosityLegLogo.png"
          alt=""
          className="h-7 w-7 object-contain"
        />
        <span className="text-sm font-bold">Curiosity Led</span>
      </header>

      <main className="min-h-screen pt-14 sm:ml-64 sm:pt-0">
        {/* The guide is part of the page, not a floating panel: it can never
            cover the screen the visitor is being asked to work in. */}
        {guide && <div className="z-30 sm:sticky sm:top-10">{guide}</div>}

        {canvas === "pf" ? (
          <div className="pf-canvas min-h-screen">
            <div className="mx-auto w-full max-w-[1240px] px-4 pb-14 pt-5 sm:px-6 lg:px-8">
              {children}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
        )}
      </main>
    </div>
  );
}