import React, { useCallback, useEffect, useState } from "react";
import MVPPageLayout from "@/components/mvp/MVPPageLayout";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, RefreshCw, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import DemoTenantCard from "@/components/admin/demo/DemoTenantCard";
import { useAuth } from "@/components/useAuth";

/**
 * Demonstration console.
 *
 * The walkthrough depends on every surface having something in it. This is the
 * operator's view of that promise: live record counts per feature for the two
 * synthetic tenants, the button that rebuilds them, and the card configuration
 * each story is told with.
 *
 * It never invents a count — everything on screen is read from the database
 * after each run, so an empty surface shows as empty rather than being assumed
 * populated.
 */

// The two synthetic tenants the platform is demonstrated on. Seed functions are
// named here rather than derived, so a new tenant is a deliberate addition.
const DEMO_TENANTS = [
  {
    slug: "healthco",
    name: "HealthCo",
    blurb: "A regional health system: four service lines, a frontline roster, clinical seat economics.",
  },
  {
    slug: "summit-freight-demo",
    name: "Summit Freight Partners",
    blurb: "A logistics BPO: four customer accounts, shift-based frontline staff, contract attrition ceilings.",
  },
];

export default function DemoConsole() {
  const { user } = useAuth();
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busySlug, setBusySlug] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await base44.functions.invoke("demoConsole", { action: "overview" });
      const rows = response.data?.tenants || [];
      setTenants(
        DEMO_TENANTS.map((definition) => {
          const found = rows.find((row) => row.slug === definition.slug);
          return { ...definition, ...(found || {}), counts: found?.counts || {} };
        })
      );
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "The console could not read the demo tenants");
      setTenants(DEMO_TENANTS.map((definition) => ({ ...definition, counts: {} })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const seed = async (tenant) => {
    setBusySlug(tenant.slug);
    try {
      await base44.functions.invoke("seedDemoWalkthrough", {
        slug: tenant.slug,
        manager_email: user?.email,
      });
      toast.success(`${tenant.name} rebuilt — every surface re-counted below`);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.error || `Could not rebuild ${tenant.name}`);
    } finally {
      setBusySlug(null);
    }
  };

  const setPreset = async (tenant, presetKey) => {
    setBusySlug(tenant.slug);
    try {
      await base44.functions.invoke("demoConsole", {
        action: "set_preset",
        client_id: tenant.id,
        preset_key: presetKey,
      });
      setTenants((prev) =>
        prev.map((row) => (row.slug === tenant.slug ? { ...row, preset_key: presetKey } : row))
      );
      toast.success(`${tenant.name} now shows the ${presetKey.replace(/_/g, " ")} cards`);
    } catch (err) {
      toast.error(err?.response?.data?.error || "Could not change the card configuration");
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <MVPPageLayout
      title="Demonstration console"
      subtitle="Rebuild the synthetic tenants and choose which cards each walkthrough shows."
      action={
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
          Re-read coverage
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-[#0202ff]/20 bg-[#0202ff]/5 p-4">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0202ff]" />
          <div className="text-xs leading-relaxed text-foreground">
            <p className="font-semibold">These tenants are synthetic and marked as such.</p>
            <p className="mt-1 text-muted-foreground">
              Rebuilding replaces only the demo tenant's own records. A real customer tenant is never touched,
              and no logins are created. Seeding the walkthrough does not affect anyone else signed in.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            {error}
          </div>
        )}

        {loading && tenants.length === 0 && (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Reading demonstration coverage…
          </div>
        )}

        {tenants.map((tenant) => (
          <div key={tenant.slug}>
            <DemoTenantCard
              tenant={tenant}
              busy={busySlug === tenant.slug}
              onSeed={seed}
              onPresetChange={setPreset}
            />
            {tenant.blurb && (
              <p className="mt-2 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
                <FlaskConical className="h-3 w-3" />
                {tenant.blurb}
              </p>
            )}
          </div>
        ))}
      </div>
    </MVPPageLayout>
  );
}