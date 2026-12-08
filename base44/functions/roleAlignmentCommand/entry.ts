/**
 * roleAlignmentCommand — records an administrator's confirmation of one
 * person's role profile, or confirms every suggested match in the tenant.
 *
 * Body:
 *   { action: "confirm", user_id | user_email, tier_id?, track_id? }
 *   { action: "confirm_all" }
 *
 * Confirming with no tier/track uses the profile the job title maps to. The
 * app access role is never touched: this writes the role profile only.
 */
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { resolveActiveClient } from "../../shared/tenantContext.ts";
import {
  isTenantAdmin,
  clientIdOf,
  loadTaxonomy,
  resolveValueId,
} from "../../shared/roleTargeting.ts";
import { deriveAlignment, confirmationPayload } from "../../shared/roleAlignment.ts";

const BULK_LIMIT = 500;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (!isTenantAdmin(user)) {
      return Response.json({ error: "You do not have access to role alignment" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const ctx = await resolveActiveClient(
      base44,
      user,
      String(body.client_id || "").trim() || null
    );
    const clientId: string = ctx.client_id;
    if (!clientId) {
      return Response.json({ error: "No client linked to your account" }, { status: 403 });
    }

    const svc = base44.asServiceRole;
    const taxonomy = await loadTaxonomy(svc, clientId);
    const action = String(body.action || "confirm").trim();

    if (action === "confirm_all") {
      const res = await svc.entities.User.filter({ client_id: clientId }, null, 2000).catch(() => []);
      const people = (Array.isArray(res) ? res : res?.items || []).filter(
        (p: any) => clientIdOf(p) === clientId && p?.email
      );

      const updates = people
        .map((person: any) => {
          const state = deriveAlignment(person, taxonomy);
          if (state.status !== "suggested") return null;
          return {
            id: person.id,
            ...confirmationPayload(person, state.suggested_tier_id, state.suggested_track_id, user.email),
          };
        })
        .filter(Boolean)
        .slice(0, BULK_LIMIT);

      if (updates.length > 0) await svc.entities.User.bulkUpdate(updates);

      return Response.json({
        success: true,
        confirmed: updates.length,
        remaining: people.filter((p: any) => deriveAlignment(p, taxonomy).status === "suggested").length - updates.length,
      });
    }

    // ── Single person ─────────────────────────────────────────────────────
    const wantedEmail = String(body.user_email || "").trim().toLowerCase();
    const userId = String(body.user_id || "").trim();
    if (!userId && !wantedEmail) {
      return Response.json({ error: "A person is required" }, { status: 400 });
    }

    const found = userId
      ? await svc.entities.User.filter({ id: userId }).catch(() => [])
      : await svc.entities.User.filter({ email: wantedEmail }).catch(() => []);
    const rows = Array.isArray(found) ? found : found?.items || [];
    const target = rows[0];
    if (!target) return Response.json({ error: "Person not found" }, { status: 404 });
    if (clientIdOf(target) !== clientId) {
      return Response.json({ error: "That person is not in this organisation" }, { status: 403 });
    }

    const state = deriveAlignment(target, taxonomy);
    // An explicit value wins, including an explicit clear; only a request that
    // omits the field falls back to the suggestion.
    const hasTier = Object.prototype.hasOwnProperty.call(body, "tier_id");
    const hasTrack = Object.prototype.hasOwnProperty.call(body, "track_id");
    const tierId = hasTier
      ? resolveValueId(taxonomy.tiers, body.tier_id)
      : state.suggested_tier_id || state.tier_id || "";
    const trackId = hasTrack
      ? resolveValueId(taxonomy.tracks, body.track_id)
      : state.suggested_track_id || state.track_id || "";

    if (!tierId && !trackId) {
      return Response.json(
        { error: "Choose a tier or track, or map this job title to a profile first" },
        { status: 400 }
      );
    }

    await svc.entities.User.update(
      target.id,
      confirmationPayload(target, tierId, trackId, user.email)
    );

    return Response.json({
      success: true,
      user_email: target.email,
      tier_id: tierId,
      track_id: trackId,
    });
  } catch (error) {
    console.error("[roleAlignmentCommand] error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}