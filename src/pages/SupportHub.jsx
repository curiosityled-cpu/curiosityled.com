/**
 * Support Hub — one Platform Admin surface for the three things support work
 * needs: the support inbox, the compliance file, and the integration library
 * (where a tenant's systems, including the Microsoft tenant, are connected).
 * Each area keeps its own screen; this page is the way in.
 */
import React from "react";
import { Link, useLocation } from "react-router-dom";
import { LifeBuoy, ShieldCheck, Plug } from "lucide-react";
import SupportInbox from "@/pages/SupportInbox";
import ComplianceHub from "@/pages/ComplianceHub";
import IntegrationLibrary from "@/pages/IntegrationLibrary";

const TABS = [
  { key: "support", label: "Support", icon: LifeBuoy },
  { key: "compliance", label: "Compliance", icon: ShieldCheck },
  { key: "integrations", label: "Integration library", icon: Plug },
];

export default function SupportHub() {
  const { search } = useLocation();
  const requested = new URLSearchParams(search).get("tab");
  const tab = TABS.some((t) => t.key === requested) ? requested : "support";

  return (
    <div className="min-h-screen">
      <div className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <LifeBuoy className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-foreground">Support Hub</h1>
              <p className="text-[11px] text-muted-foreground">
                Support, compliance and the integration library in one place
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = item.key === tab;
              return (
                <Link
                  key={item.key}
                  to={`/support-hub?tab=${item.key}`}
                  className={
                    active
                      ? "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0202ff] px-3 py-1.5 text-[12.5px] font-semibold text-white shadow-sm"
                      : "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {tab === "support" && <SupportInbox />}
      {tab === "compliance" && <ComplianceHub />}
      {tab === "integrations" && <IntegrationLibrary />}
    </div>
  );
}