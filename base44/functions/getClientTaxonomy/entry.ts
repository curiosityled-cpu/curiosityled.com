/**
 * getClientTaxonomy — the tenant's role taxonomy (tiers, tracks, title
 * mappings) for any screen that shows or edits one person's role profile.
 *
 * Read here rather than from the entity directly, so the person editor sees
 * exactly the taxonomy the Role Profiles screen saves. The entity's own read
 * rule resolves the tenant from `user.data.client_id`, which is not the field
 * every account carries; when it is missing the read silently returns nothing
 * and the editor claims the organisation has no role profiles at all.
 *
 * A tenant administrator may open a person from another client in their
 * portfolio; a member only ever reads their own organisation's taxonomy.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { isTenantAdmin, loadTaxonomy } from "../../shared/roleTargeting.ts";
import { resolveActiveClient } from "../../shared/tenantContext.ts";

const EMPTY = { tiers: [], tracks: [], title_mappings: [] };

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const requested = isTenantAdmin(user)
      ? String(body.client_id || "").trim() || null
      : null;

    const ctx = await resolveActiveClient(base44, user, requested);
    if (!ctx?.client_id) {
      return Response.json({ client_id: null, taxonomy: EMPTY });
    }

    const taxonomy = await loadTaxonomy(base44.asServiceRole, ctx.client_id);
    return Response.json({ client_id: ctx.client_id, taxonomy });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}