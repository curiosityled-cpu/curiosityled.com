import { createClientFromRequest } from 'npm:@base44/sdk@0.8.49';
import { resolveActiveClient, tenantBlockedResponse } from '../../shared/tenantContext.ts';

/**
 * Fetches the participant roster for a review cycle, enriched with submission status.
 * For each participant, checks whether self-assessment, manager review, and peer feedback
 * have been submitted.
 *
 * Payload: { review_cycle_id: string }
 * Returns: { roster: EnrichedParticipant[], total: number, completion_stats: {...} }
 */
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { review_cycle_id } = body;

    if (!review_cycle_id) return Response.json({ error: "review_cycle_id required" }, { status: 400 });

    // Tenant guard: the cycle and everything hanging off it belong to one client.
    // Without this, any signed-in user could name a cycle id from another tenant
    // and read its roster and submission status with the service role.
    //
    // The client comes from the shared resolver, so a partner administrator's
    // selected client is honoured (and validated) instead of being replaced by
    // whichever client field happens to sit on their own user record.
    const tenant = await resolveActiveClient(base44, user, body.client_id || null);
    if (tenant.blocked) return tenantBlockedResponse(tenant);
    const activeClientId = tenant.client_id || "";
    const platformWide = !activeClientId && tenant.is_platform;

    const cycle = await base44.asServiceRole.entities.CustomForm.get(review_cycle_id).catch(() => null);
    if (!cycle) return Response.json({ error: "Review cycle not found" }, { status: 404 });
    if (!platformWide && cycle.client_id && cycle.client_id !== activeClientId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch roster and submissions in parallel
    const [roster, submissions] = await Promise.all([
      base44.asServiceRole.entities.ReviewParticipant.filter({ review_cycle_id }),
      base44.asServiceRole.entities.CustomFormSubmission.filter({ review_cycle_id }, "-submitted_at"),
    ]);

    // Enrich each roster entry with submission status
    const enriched = roster.map((p: any) => {
      const selfSub = submissions.find((s: any) =>
        s.linked_employee_email === p.employee_email && s.submitter_role === "self"
      );
      const managerSub = submissions.find((s: any) =>
        s.linked_employee_email === p.employee_email && s.submitter_role === "manager"
      );
      const peerSubs = submissions.filter((s: any) =>
        s.linked_employee_email === p.employee_email && s.submitter_role === "peer"
      );
      const acknowledged = submissions.find((s: any) =>
        s.linked_employee_email === p.employee_email && s.acknowledged_at
      );

      const selfDone = !!selfSub;
      const mgrDone = !!managerSub;
      const peerDone = peerSubs.length >= (p.peer_emails?.length || 0);

      let status = "assigned";
      if (acknowledged) status = "acknowledged";
      else if (selfDone && mgrDone) status = "completed";
      else if (mgrDone) status = "manager_submitted";
      else if (selfDone) status = "self_submitted";

      return {
        ...p,
        self_assessment_submitted: selfDone,
        manager_review_submitted: mgrDone,
        peer_reviews_submitted: peerSubs.length,
        peer_reviews_expected: p.peer_emails?.length || 0,
        peer_reviews_complete: peerDone,
        acknowledged: !!acknowledged,
        status,
      };
    });

    // Visibility: administrators see the whole cycle, a manager sees the rows of
    // the people they manage, and everyone else sees only their own row. Who is
    // reviewing whom is confidential process metadata, not tenant-wide reading.
    const REVIEW_ADMIN_ROLES = [
      "Platform Admin",
      "Super Administrator",
      "Admin Level 1",
      "Admin Level 2",
      "Partner Business Administrator",
    ];
    const role = user?.app_role || user?.data?.app_role;
    const callerEmail = String(user.email || "").toLowerCase();
    const visible = REVIEW_ADMIN_ROLES.includes(role)
      ? enriched
      : enriched.filter(
          (p: any) =>
            String(p.employee_email || "").toLowerCase() === callerEmail ||
            String(p.manager_email || "").toLowerCase() === callerEmail
        );

    if (visible.length === 0) {
      return Response.json({ error: "You are not part of this review cycle" }, { status: 403 });
    }

    // Compute completion stats
    const stats = {
      total: visible.length,
      self_submitted: visible.filter(p => p.self_assessment_submitted).length,
      manager_submitted: visible.filter(p => p.manager_review_submitted).length,
      completed: visible.filter(p => p.status === "completed").length,
      acknowledged: visible.filter(p => p.acknowledged).length,
    };

    return Response.json({ roster: visible, total: visible.length, completion_stats: stats });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}