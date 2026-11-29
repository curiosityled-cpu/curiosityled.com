import React, { useState } from "react";
import { RefreshCw, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import LeadCard from "@/components/lead/ui/LeadCard";
import StatusPill from "@/components/teams/StatusPill";
import TeamsStatusStrip from "@/components/teams/TeamsStatusStrip";
import IdentityLinksPanel from "@/components/teams/IdentityLinksPanel";
import TenantConfigPanel from "@/components/teams/TenantConfigPanel";
import TenantSetupCard from "@/components/teams/TenantSetupCard";
import ActionCataloguePanel from "@/components/teams/ActionCataloguePanel";
import SyncHealthPanel from "@/components/teams/SyncHealthPanel";
import SyncSystemsCard from "@/components/teams/SyncSystemsCard";
import ContextSourcesCard from "@/components/teams/ContextSourcesCard";
import IntegrationManagersCard from "@/components/teams/IntegrationManagersCard";
import OutlookConnectionCard from "@/components/teams/OutlookConnectionCard";
import ActionAuditPanel from "@/components/teams/ActionAuditPanel";
import RolloutStageCard from "@/components/teams/RolloutStageCard";
import MapIdentityDialog from "@/components/teams/MapIdentityDialog";
import useTeamsIntegration from "@/components/teams/useTeamsIntegration";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

/**
 * Atreus in Teams — where a client administrator governs what Atreus may do
 * inside their Microsoft tenant.
 *
 * Every panel reads one server response, and every change goes back through one
 * command endpoint that re-checks the tenant before it writes.
 */
export default function TeamsIntegration() {
  const { data, loading, error, reload, command } = useTeamsIntegration();
  const [tab, setTab] = useState("identity");
  const [busyId, setBusyId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [mapLink, setMapLink] = useState(null);
  const [revokeLink, setRevokeLink] = useState(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingSystems, setSavingSystems] = useState(false);

  const run = async (id, payload, successMessage) => {
    setBusyId(id);
    try {
      await command(payload);
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err?.response?.data?.message || "That did not go through.");
    } finally {
      setBusyId(null);
    }
  };

  const saveConfig = async (patch) => {
    setSavingConfig(true);
    try {
      await command({ action: "upsert_config", ...patch });
      toast.success("Tenant settings saved.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the tenant settings.");
    } finally {
      setSavingConfig(false);
    }
  };

  const saveSystems = async (sync_systems) => {
    setSavingSystems(true);
    try {
      await command({
        action: "upsert_config",
        microsoft_tenant_id: data?.config?.microsoft_tenant_id,
        sync_systems,
      });
      toast.success("Systems saved.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save the systems.");
    } finally {
      setSavingSystems(false);
    }
  };

  const rotateToken = async () => {
    try {
      const result = await command({ action: "rotate_token" });
      return result;
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not issue a token.");
      return null;
    }
  };

  const approve = (link) => {
    if (!link.app_user_email) {
      setMapLink(link);
      return;
    }
    run(link.id, { action: "approve", link_id: link.id, app_user_email: link.app_user_email }, "Identity approved.");
  };

  const mapConfirm = async (link, email) => {
    await run(link.id, { action: "map", link_id: link.id, app_user_email: email }, "Identity linked.");
    setMapLink(null);
  };

  const headerAction = (
    <div className="flex items-center gap-2">
      <StatusPill tone={data?.config?.status === "active" ? "active" : "pending"}>
        {data?.config?.status === "active" ? "Tenant active" : "Tenant not active"}
      </StatusPill>
      <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={reload} disabled={loading}>
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
      </Button>
    </div>
  );

  if (loading && !data) {
    return (
      <MVPPageLayout title="Atreus in Teams" subtitle="Loading the tenant connection…">
        <LeadCard className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--ld-muted)]" />
        </LeadCard>
      </MVPPageLayout>
    );
  }

  if (error) {
    return (
      <MVPPageLayout title="Atreus in Teams">
        <LeadCard className="py-10 text-center">
          <ShieldAlert className="mx-auto h-6 w-6 text-rose-600" />
          <p className="mt-3 text-sm font-semibold text-[var(--ld-text)]">{error}</p>
          <p className="mt-1 text-xs text-[var(--ld-muted)]">
            Only the Platform Administrator or a named manager of this organisation can review this connection.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={reload}>
            Try again
          </Button>
        </LeadCard>
      </MVPPageLayout>
    );
  }

  return (
    <MVPPageLayout
      title="Atreus in Teams"
      subtitle="Who Atreus is speaking to, what it may do, and what it is allowed to read."
      action={headerAction}
    >
      {!data?.configured ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <TenantSetupCard config={null} onSave={saveConfig} busy={savingConfig} canConfigure={data?.canConfigure} />
          <RolloutStageCard currentStage={1} />
        </div>
      ) : (
        <>
          <TeamsStatusStrip stats={data.stats} />

          <Tabs value={tab} onValueChange={setTab} className="space-y-4">
            <TabsList className="h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
              {[
                ["identity", "Identity"],
                ["tenant", "Tenant"],
                ["actions", "Actions"],
                ["sync", "Sync"],
                ["audit", "Audit"],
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

            <TabsContent value="identity" className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                <IdentityLinksPanel
                  links={data.links}
                  busyId={busyId}
                  onApprove={approve}
                  onMap={(link) => setMapLink(link)}
                  onRevoke={(link) => setRevokeLink(link)}
                />
                <RolloutStageCard currentStage={data.config?.rollout_stage || 1} />
              </div>
            </TabsContent>

            <TabsContent value="tenant" className="space-y-4">
              <TenantConfigPanel config={data.config} />
              <TenantSetupCard
                config={data.config}
                onSave={saveConfig}
                busy={savingConfig}
                canConfigure={data.canConfigure}
              />
              <ContextSourcesCard
                config={data.config}
                onSave={saveConfig}
                busy={savingConfig}
                canConfigure={data.canConfigure}
              />
              <OutlookConnectionCard config={data.config} />
              <IntegrationManagersCard
                config={data.config}
                onSave={saveConfig}
                busy={savingConfig}
                canManageManagers={data.canManageManagers}
              />
            </TabsContent>

            <TabsContent value="actions">
              <ActionCataloguePanel
                actions={data.actions}
                busyKey={busyKey}
                onToggle={async (action, enabled) => {
                  setBusyKey(action.key);
                  try {
                    await command({ action: "set_action", key: action.key, enabled });
                    toast.success(
                      enabled ? `${action.label} is live in Teams.` : `${action.label} is off in Teams.`
                    );
                  } catch (err) {
                    toast.error(err?.response?.data?.message || "Could not change that action.");
                  } finally {
                    setBusyKey(null);
                  }
                }}
              />
            </TabsContent>

            <TabsContent value="sync" className="space-y-4">
              <SyncHealthPanel
                systems={data.systems}
                conflicts={data.conflicts}
                busyId={busyId}
                onResolve={(conflict, resolution) =>
                  run(
                    conflict.id,
                    { action: "resolve_conflict", conflict_id: conflict.id, resolution },
                    "Conflict settled."
                  )
                }
              />
              <SyncSystemsCard
                config={data.config}
                onSave={saveSystems}
                onRotate={rotateToken}
                busy={savingSystems}
                canConfigure={data.canConfigure}
              />
            </TabsContent>

            <TabsContent value="audit">
              <ActionAuditPanel entries={data.audit} />
            </TabsContent>
          </Tabs>
        </>
      )}

      <MapIdentityDialog
        link={mapLink}
        open={!!mapLink}
        onOpenChange={(open) => !open && setMapLink(null)}
        onConfirm={mapConfirm}
        busy={busyId === mapLink?.id}
      />

      <ConfirmDialog
        isOpen={!!revokeLink}
        onClose={() => setRevokeLink(null)}
        onConfirm={() => {
          run(revokeLink.id, { action: "revoke", link_id: revokeLink.id }, "Access revoked.");
          setRevokeLink(null);
        }}
        title="Revoke this Teams account?"
        description={`${revokeLink?.display_name || revokeLink?.app_user_email || "This account"} will lose access to Curiosity Led from Teams immediately. You can link it again later.`}
        confirmText="Revoke access"
      />
    </MVPPageLayout>
  );
}