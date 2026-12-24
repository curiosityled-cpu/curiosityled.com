import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { seedWalkthroughSurfaces } from '../../shared/demoWalkthroughSeed.ts';

/**
 * seedDemoWalkthrough — one button that makes a synthetic tenant walkthrough-ready.
 *
 * The tenant's own seeder builds the operational truth (accounts, roster,
 * check-ins, seat economics). This then fills the development, review and
 * recognition surfaces on top of it, so a buyer is never shown an empty screen.
 *
 * It runs as the signed-in administrator, so the tenant seeder still sees a
 * legitimate caller and its own synthetic-tenant guard still applies. A real
 * customer tenant is refused here as well, before anything is written.
 */

const SEEDERS = {
  healthco: 'seedHealthcoDemoTenant',
  'summit-freight-demo': 'seedBpoDemoTenant',
};

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    // Only the platform operator rebuilds the synthetic walkthrough tenants.
    if (user.app_role !== 'Platform Admin') {
      return Response.json({ error: 'Platform Admin access is required' }, { status: 403 });
    }

    const payload = await req.json().catch(() => ({}));
    const slug = String(payload?.slug || '').trim();
    const seederName = SEEDERS[slug];
    if (!seederName) {
      return Response.json({ error: `Unknown demo tenant "${slug}"` }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    const found = await svc.entities.Client.filter({ slug }, '-created_date', 1);
    const client = found[0];
    if (!client) return Response.json({ error: `Tenant "${slug}" was not found` }, { status: 404 });
    if (client.settings?.succession_demo !== true) {
      return Response.json(
        { error: 'Refusing to seed: this tenant is not marked synthetic (settings.succession_demo)' },
        { status: 400 }
      );
    }

    const managerEmail = String(payload?.manager_email || user.email).trim().toLowerCase();

    // Step 1 — the tenant's own operational data.
    let operational = null;
    try {
      // The console's button means "make this tenant walkthrough-ready again",
      // so an existing demo tenant is rebuilt rather than left as it was found.
      const seeded = await base44.functions.invoke(seederName, { manager_email: managerEmail, reset: true });
      operational = seeded?.data || null;
    } catch (err) {
      return Response.json(
        { error: `The tenant seeder failed: ${err?.response?.data?.error || err.message}` },
        { status: 502 }
      );
    }

    // Step 2 — the surfaces the walkthrough still needs.
    const walkthrough = await seedWalkthroughSurfaces(svc, {
      clientId: client.id,
      driverEmail: managerEmail,
      tenantLabel: client.name.replace(/\s*\(SYNTHETIC DEMO\)\s*/i, ''),
    });

    return Response.json({ ok: true, tenant: client.name, operational, walkthrough });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}