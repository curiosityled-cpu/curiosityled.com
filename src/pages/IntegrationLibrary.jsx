import React from "react";
import { Link } from "react-router-dom";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import IntegrationCard from "@/components/integrations/IntegrationCard";
import { INTEGRATION_CATALOG } from "@/lib/integrationCatalog";
import useHomebase from "@/components/integrations/homebase/useHomebase";

/**
 * The integration library: every system Curiosity Led can bring data in from,
 * with each client's connection held separately behind the server.
 */
export default function IntegrationLibrary() {
  const { data, loading, reload } = useHomebase();

  const homebaseStatus = !data?.connection
    ? "idle"
    : data.connection.status === "connected"
      ? "connected"
      : "attention";

  const statusFor = (key) => {
    if (key === "homebase") return homebaseStatus;
    const entry = INTEGRATION_CATALOG.find((item) => item.key === key);
    return entry?.status === "live" ? "idle" : entry?.status || "idle";
  };

  const noteFor = (key) => {
    if (key === "calendars") return "Connected in each person's account";
    if (key === "slack") return "Ask us to enable";
    if (key !== "homebase") return null;
    if (loading && !data) return "Loading";
    return homebaseStatus === "idle" ? "Connect" : "Manage";
  };

  return (
    <MVPPageLayout
      title="Integration library"
      subtitle="Connect the systems your organisation already runs on. Each client keeps its own credentials."
      action={
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={reload}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      }
    >
      <LeadCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--ld-accent-soft)] text-[var(--ld-accent)]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--ld-text)]">
              One connection per client, always separate
            </p>
            <p className="mt-0.5 max-w-3xl text-sm leading-relaxed text-[var(--ld-muted)]">
              Every API key belongs to a single client tenant and is encrypted on the server.
              Keys are never shown again after they are saved, never sent to the browser, and
              never used for another client's data.
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ld-muted)]">
            Working in
          </p>
          <p className="text-sm font-semibold text-[var(--ld-text)]">
            {data?.client?.name || (loading ? "…" : "Your organisation")}
          </p>
        </div>
      </LeadCard>

      {loading && !data ? (
        <LeadCard className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--ld-muted)]" />
        </LeadCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {INTEGRATION_CATALOG.map((entry) => (
            <IntegrationCard
              key={entry.key}
              entry={entry}
              statusKey={statusFor(entry.key)}
              statusNote={noteFor(entry.key)}
            />
          ))}
        </div>
      )}

      <LeadCard className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--ld-text)]">Need another system?</p>
          <p className="mt-0.5 text-sm text-[var(--ld-muted)]">
            Tell us which system holds the data and we will add it to the library.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="h-8 text-xs">
          <Link to="/help">Ask for an integration</Link>
        </Button>
      </LeadCard>
    </MVPPageLayout>
  );
}