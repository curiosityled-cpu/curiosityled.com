import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import LeadCard from "@/components/lead/ui/LeadCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import useHomebase from "@/components/integrations/homebase/useHomebase";
import HomebaseConnectionCard from "@/components/integrations/homebase/HomebaseConnectionCard";
import HomebaseSyncPanel from "@/components/integrations/homebase/HomebaseSyncPanel";
import HomebaseRosterTable from "@/components/integrations/homebase/HomebaseRosterTable";
import HomebaseLaborTable from "@/components/integrations/homebase/HomebaseLaborTable";
import HomebaseSyncHistory from "@/components/integrations/homebase/HomebaseSyncHistory";

const STATUS_PILL = {
  connected: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  attention: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  idle: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

/**
 * Homebase for one client. The connection, the schedule and every record read
 * here belong to the client the caller is working in, resolved on the server.
 */
export default function HomebaseIntegration() {
  const navigate = useNavigate();
  const { data, loading, error, reload, command } = useHomebase();
  const [tab, setTab] = useState("roster");
  const [busy, setBusy] = useState(null);

  const connection = data?.connection || null;
  const locations = connection?.locations || [];
  const statusKey = !connection
    ? "idle"
    : connection.status === "connected"
      ? "connected"
      : "attention";

  const run = async (payload, busyKey) => {
    setBusy(busyKey || payload.action);
    try {
      const result = await command(payload);
      if (payload.action === "sync_now") {
        if (result?.run?.status === "failed") {
          toast.error(result.run.error || "The sync did not finish.");
        } else {
          toast.success(`Sync finished — ${result?.run?.records_written ?? 0} records written.`);
        }
      } else if (payload.action === "test") {
        toast.success(result?.message || "The key works for this account.");
      } else if (payload.action === "disconnect") {
        toast.success("Homebase disconnected for this client.");
      } else if (payload.action === "update_schedule") {
        toast.success("Schedule saved.");
      }
      return result;
    } catch (err) {
      toast.error(err?.response?.data?.message || "That did not go through.");
      return null;
    } finally {
      setBusy(null);
    }
  };

  const saveConnection = async (payload) => {
    setBusy("save");
    try {
      const result = await command({ action: "save_connection", ...payload });
      if (result?.warning) {
        toast(result.warning);
      } else if (result?.run?.status === "failed") {
        toast.error(result.run.error || "Connected, but the first sync did not finish.");
      } else {
        toast.success("Homebase connected for this client.");
      }
      return result;
    } finally {
      setBusy(null);
    }
  };

  const headerAction = (
    <div className="flex items-center gap-2">
      <span
        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_PILL[statusKey]}`}
      >
        {statusKey === "connected" ? "Connected" : statusKey === "attention" ? "Needs attention" : "Not connected"}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 text-xs"
        onClick={reload}
        disabled={loading}
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
      </Button>
    </div>
  );

  if (loading && !data) {
    return (
      <MVPPageLayout title="Homebase" subtitle="Loading this client's connection…" onBack={() => navigate("/integrations")}>
        <LeadCard className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--ld-muted)]" />
        </LeadCard>
      </MVPPageLayout>
    );
  }

  if (error) {
    return (
      <MVPPageLayout title="Homebase" onBack={() => navigate("/integrations")}>
        <LeadCard className="py-10 text-center">
          <ShieldAlert className="mx-auto h-6 w-6 text-rose-600" />
          <p className="mt-3 text-sm font-semibold text-[var(--ld-text)]">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={reload}>
            Try again
          </Button>
        </LeadCard>
      </MVPPageLayout>
    );
  }

  return (
    <MVPPageLayout
      title="Homebase"
      subtitle={`Roster and time & labor for ${data?.client?.name || "this client"}, brought in with its own key.`}
      onBack={() => navigate("/integrations")}
      backLabel="Integration library"
      action={headerAction}
    >
      {!connection ? (
        <HomebaseConnectionCard
          defaults={data?.defaults}
          onSave={saveConnection}
          busy={busy === "save"}
          canManage={data?.canManage}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["People on roster", data?.stats?.employees ?? 0],
              ["Active", data?.stats?.active_employees ?? 0],
              ["Hours (30 days)", Number(data?.stats?.hours_30d || 0).toFixed(1)],
              [
                "Last sync",
                connection.last_sync_at
                  ? new Date(connection.last_sync_at).toLocaleDateString()
                  : "Never",
              ],
            ].map(([label, value]) => (
              <LeadCard key={label} className="py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ld-muted)]">
                  {label}
                </p>
                <p className="mt-0.5 text-xl font-bold text-[var(--ld-text)]">{value}</p>
              </LeadCard>
            ))}
          </div>

          {connection.status === "needs_attention" && connection.last_sync_status === "never" && (
            <LeadCard className="border-amber-200 bg-amber-50/60">
              <p className="text-sm font-semibold text-amber-900">
                The connection check has not passed yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                The key is saved, but Homebase has not confirmed it, so no team members or worked
                hours have come in. Open Sync &amp; schedule and press Test connection to see
                Homebase's exact answer.
              </p>
            </LeadCard>
          )}

          {connection.last_sync_status === "failed" && connection.last_sync_error && (
            <LeadCard className="border-rose-200 bg-rose-50/60">
              <p className="text-sm font-semibold text-rose-800">The last sync did not finish</p>
              <p className="mt-1 text-xs leading-relaxed text-rose-700">{connection.last_sync_error}</p>
              <p className="mt-1 text-[11px] text-rose-700/80">
                Nothing was deleted. Fix the key, location or API path, then run a sync again.
              </p>
            </LeadCard>
          )}

          <Tabs value={tab} onValueChange={setTab} className="space-y-4">
            <TabsList className="h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
              {[
                ["roster", "Roster"],
                ["labor", "Time & labor"],
                ["sync", "Sync & schedule"],
              ].map(([value, label]) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="rounded-full px-3 py-1.5 text-xs font-semibold data-[state=active]:bg-[var(--ld-surface)] data-[state=active]:shadow-sm"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="roster">
              <HomebaseRosterTable />
            </TabsContent>

            <TabsContent value="labor">
              <HomebaseLaborTable locations={locations} />
            </TabsContent>

            <TabsContent value="sync" className="space-y-4">
              <HomebaseSyncPanel
                key={`${connection.id}-${connection.sync_enabled}-${connection.sync_cadence}-${connection.sync_lookback_days}`}
                connection={connection}
                locations={locations}
                busy={busy}
                onCommand={(payload) =>
                  run(
                    payload,
                    payload.action === "sync_now"
                      ? "sync"
                      : payload.action === "test"
                        ? "test"
                        : payload.action
                  )
                }
                canManage={data?.canManage}
              />
              <HomebaseSyncHistory runs={data?.runs || []} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </MVPPageLayout>
  );
}