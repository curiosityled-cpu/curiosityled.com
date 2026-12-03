/**
 * processICCheckInSubmission — persists a single IC (non-user) check-in
 * submission into DailyCheckIn.
 *
 * Called by the Teams router (internal) when an IC submits an Adaptive Card,
 * or by an admin/manual flow. Accepts the IC roster ID plus the raw card
 * answers (m_<measure> and c_<question_key> keys) and a check-in type.
 *
 * POST body: { ic_id, answers, check_in_type?, date?, questions_used? }
 *
 * questions_used: optional map of question_key → AI-generated text, passed
 * through from the Adaptive Card's submit data so the exact wording shown
 * to the IC is preserved on the DailyCheckIn record.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { isInternalCall } from '../../shared/urlValidation.ts';
import { saveICCheckIn } from '../../shared/icCheckIn.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    const internalCall = isInternalCall(req);

    if (!user && !internalCall) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await req.json().catch(() => ({}));
    const { ic_id, answers, check_in_type, date, questions_used } = payload;

    if (!ic_id) {
      return Response.json({ error: 'ic_id is required' }, { status: 400 });
    }
    if (!answers || typeof answers !== 'object') {
      return Response.json({ error: 'answers object is required' }, { status: 400 });
    }

    const serviceBase44 = base44.asServiceRole;
    const icRows = await serviceBase44.entities.ICRoster.filter({ id: ic_id }, null, 1).catch(() => []);
    if (!icRows[0]) {
      return Response.json({ error: 'IC roster entry not found' }, { status: 404 });
    }
    const ic = icRows[0];

    // A user session may only submit for an IC it is responsible for: that IC's own
    // manager, a tenant administrator of the IC's organization, or a platform
    // administrator. The Teams router calls with the internal secret and skips this.
    if (!internalCall) {
      const callerEmail = String(user?.email || '').toLowerCase().trim();
      const managerEmail = String(ic.manager_email || '').toLowerCase().trim();
      const callerClient = user?.data?.client_id || null;
      const isManager = !!managerEmail && managerEmail === callerEmail;
      const isTenantAdmin =
        ['Admin Level 1', 'Admin Level 2', 'Super Administrator'].includes(user?.app_role) &&
        !!callerClient &&
        ic.client_id === callerClient;
      const isPlatformAdmin = user?.app_role === 'Platform Admin';
      if (!isManager && !isTenantAdmin && !isPlatformAdmin) {
        return Response.json(
          { error: 'Forbidden — you are not responsible for this check-in' },
          { status: 403 }
        );
      }
    }

    // Fetch the client to get the tenant business timezone for date computation
    let timezone: string | undefined;
    if (ic.client_id) {
      const client = await serviceBase44.entities.Client.get(ic.client_id).catch(() => null);
      timezone = client?.business_timezone;
    }

    const record = await saveICCheckIn(
      serviceBase44,
      ic,
      answers,
      check_in_type || 'morning',
      date,
      timezone,
      questions_used
    );

    return Response.json({
      success: true,
      record_id: record?.id,
      check_in_date: record?.check_in_date || date,
    });
  } catch (error) {
    console.error('[processICCheckInSubmission] error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});