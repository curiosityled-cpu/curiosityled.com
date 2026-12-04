import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { parse } from 'npm:csv-parse/sync';
import { sendInvite } from '../../shared/userInvites.ts';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import {
  evaluateCapacityAdd,
  loadCapacityContext,
  logCapacityOverage,
  poolForRole,
} from '../../shared/capacityGate.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Tenant comes from the server resolver (selected client, else the caller's
    // home client), never from a membership field that may be stale.
    const callerClientId = user ? (await resolveActiveClient(base44, user)).client_id : null;

    if (!user || user.app_role !== 'Platform Admin') {
      return Response.json({ error: 'Unauthorized - Platform Admin only' }, { status: 403 });
    }

    const { fileUrl } = await req.json();

    if (!fileUrl) {
      return Response.json({ error: 'Missing fileUrl in request payload' }, { status: 400 });
    }

    // Validate the URL to prevent SSRF using the shared helper (blocks IPv6
    // loopback/ULA, CGNAT, hex/integer-encoded IPs, and internal hostnames).
    const { validateExternalUrlResolved } = await import('../../shared/urlValidation.ts');
    const urlCheck = await validateExternalUrlResolved(fileUrl);
    if (!urlCheck.valid) {
      return Response.json({ error: `Invalid fileUrl: ${urlCheck.error}` }, { status: 400 });
    }

    // Fetch the CSV content from the provided URL (no redirect following)
    const csvResponse = await fetch(fileUrl, { redirect: 'error' });
    if (!csvResponse.ok) {
      return Response.json({ error: `Failed to fetch CSV: ${csvResponse.statusText}` }, { status: csvResponse.status });
    }
    const csvContent = await csvResponse.text();

    // Parse the CSV content
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const results = [];
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Capacity: checked per row against the tenant allowance, counting the
    // people already invited in this run. Warn mode lets the row through and
    // records one overage entry for the whole batch; block mode fails the row.
    const capacity = callerClientId ? await loadCapacityContext(base44, callerClientId) : null;
    const capacityWarnings = [];
    let invitedThisRun = 0;

    for (const record of records) {
      const email = record.email?.trim();
      const role = record.app_role?.trim() || 'User Level 1';

      if (!email) {
        results.push({ email: 'N/A', role, status: 'failed', message: 'Email missing' });
        continue;
      }

      if (!emailRegex.test(email)) {
        results.push({ email, role, status: 'failed', message: 'Invalid email format' });
        continue;
      }

      const pool = poolForRole(role);
      if (capacity) {
        const gate = evaluateCapacityAdd({ ...capacity, pool, count: invitedThisRun + 1 });
        if (!gate.allowed) {
          results.push({ email, role, status: 'failed', message: gate.message });
          continue;
        }
        if (gate.warning) capacityWarnings.push(gate.message);
      }

      try {
        await sendInvite(base44, {
          email,
          app_role: role,
          client_id: callerClientId || '',
          invited_by_email: user.email,
        });
        invitedThisRun += 1;
        results.push({ email, role, status: 'success', message: 'Invitation sent' });
      } catch (inviteError) {
        results.push({ email, role, status: 'failed', message: inviteError.message });
      }
    }

    if (capacity && capacityWarnings.length > 0) {
      await logCapacityOverage(base44, {
        clientId: callerClientId,
        pool: 'participant',
        count: invitedThisRun,
        actorEmail: user.email,
        message: capacityWarnings[0],
        source: 'bulk_invite',
        position: null,
      });
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const failedCount = results.filter(r => r.status === 'failed').length;

    return Response.json({
      success: true,
      message: `Processed ${records.length} users. ${successCount} invited, ${failedCount} failed.`,
      successCount,
      failedCount,
      details: results,
    });

  } catch (error) {
    console.error('Error in bulkInviteUsers function:', error);
    return Response.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
});