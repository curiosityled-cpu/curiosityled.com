import { createClientFromRequest } from 'npm:@base44/sdk@0.7.1';
import {
  canActOnClient,
  readAppRole,
  resolveTenantContext,
  tenantBlockedResponse,
} from '../../shared/tenantContext.ts';

// Commercial and entitlement terms the platform team owns. A tenant
// administrator configures their own organization, but never what it pays for:
// these fields decide seat capacity, which modules are unlocked and where money
// is billed. Mirrors the field split createClient already applies.
const COMMERCIAL_FIELDS = [
  'package',
  'enforcement_mode',
  'license_count',
  'seats_used',
  'manager_allowance',
  'manager_addon_blocks',
  'participant_allowance',
  'participant_addon_blocks',
  'implementation_fee',
  'annual_contract_value',
  'payment_terms',
  'contract_start_date',
  'contract_end_date',
  'billing_start_date',
  'partner_id',
  'stripe_customer_id',
  'stripe_subscription_id',
  'status',
  'slug',
];

// Settings keys that gate a paid module rather than describe how the tenant
// works. succession_enabled unlocks the Talent module outside its package.
const ENTITLEMENT_SETTINGS = ['succession_enabled'];

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || !['Super Administrator', 'Platform Admin'].includes(readAppRole(user))) {
      return Response.json({ error: 'Unauthorized - Super Administrator or Platform Admin only' }, { status: 403 });
    }

    const { client_id, updates: rawUpdates } = await req.json();

    if (!client_id) {
      return Response.json({ error: 'Missing client_id' }, { status: 400 });
    }

    // Which organization may be touched is decided by the shared resolver: a
    // Super Administrator is held to their own client, Platform Admin spans all.
    const tenant = await resolveTenantContext(base44, user, client_id);
    if (tenant.blocked) return tenantBlockedResponse(tenant);
    if (!canActOnClient(tenant, client_id)) {
      return Response.json({ error: 'Forbidden - you can only modify your own organization' }, { status: 403 });
    }

    // Security: strip commercial terms from a tenant administrator's write. Without
    // this the body was applied verbatim, so a tenant admin could raise their own
    // license_count, set package 'internal' (permissive) and enforcement_mode
    // 'warn', unlocking every paid module without an upgrade.
    const updates = { ...(rawUpdates || {}) };
    const ignoredFields = [];
    if (readAppRole(user) !== 'Platform Admin') {
      for (const field of COMMERCIAL_FIELDS) {
        if (field in updates) {
          delete updates[field];
          ignoredFields.push(field);
        }
      }
      if (updates.settings && typeof updates.settings === 'object') {
        const settings = { ...updates.settings };
        for (const key of ENTITLEMENT_SETTINGS) {
          if (key in settings) {
            delete settings[key];
            ignoredFields.push(`settings.${key}`);
          }
        }
        updates.settings = settings;
      }
    }

    // Check if subdomain is being changed and if it's unique
    if (updates.subdomain) {
      const existing = await base44.asServiceRole.entities.Client.filter({ 
        subdomain: updates.subdomain 
      });
      if (existing.length > 0 && existing[0].id !== client_id) {
        return Response.json({ error: 'Subdomain already exists' }, { status: 400 });
      }
    }

    const client = await base44.asServiceRole.entities.Client.update(client_id, updates);

    return Response.json({
      success: true,
      client,
      ...(ignoredFields.length > 0 ? { ignored_fields: ignoredFields } : {}),
    });

  } catch (error) {
    console.error('Error updating client:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});