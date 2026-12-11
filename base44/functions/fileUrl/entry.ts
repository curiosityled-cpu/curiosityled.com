import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getTenantScope } from '../../shared/orgScope.ts';

/**
 * Creates a short-lived signed link to a private file the app owns.
 *
 * The storage integration is server-only, so the browser asks here instead of
 * calling it directly.
 *
 * Authorization: a caller may only sign a file that a record they can already
 * read points at — their own upload, or content of their own organisation (as
 * owner, direct manager, or administrator of that tenant). A path on its own is
 * never enough, so knowing a private URI does not grant access to it.
 *
 * A file that is not attached to a record yet (an author previewing an upload
 * before saving it) can only be signed by Platform Admin, because nothing
 * records which organisation it belongs to.
 */

const ADMIN_ROLES = [
  'Admin Level 1',
  'Admin Level 2',
  'Super Administrator',
  'Platform Admin',
  'Partner Business Administrator',
];

function rows(result: any): any[] {
  return Array.isArray(result) ? result : result?.items || [];
}

function emailOf(value: any): string {
  return String(value || '').toLowerCase().trim();
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { file_uri, expires_in } = await req.json().catch(() => ({}));
    if (!file_uri || typeof file_uri !== 'string' || !file_uri.startsWith('private/')) {
      return Response.json({ error: 'Not a private file of this app' }, { status: 400 });
    }

    const role = user.app_role || user.data?.app_role || user.role;
    const isAdmin = ADMIN_ROLES.includes(role);
    const callerEmail = emailOf(user.email);

    // Tenant and team come from the server resolver, never from the browser.
    const scope = role === 'Platform Admin'
      ? { clientId: null, isPlatform: true, users: [] as any[] }
      : await getTenantScope(base44, user);
    const clientId = scope.clientId;
    const teamEmails = new Set(scope.users.map((u: any) => emailOf(u.email)));
    const directReportEmails = new Set(
      scope.users
        .filter((u: any) => emailOf(u.manager_email) === callerEmail)
        .map((u: any) => emailOf(u.email))
    );

    // ── Which record holds this file? ────────────────────────────────────────
    const [resourcesByFile, resourcesByDoc, certs, external, reports, courses] = await Promise.all([
      base44.asServiceRole.entities.LearningResource.filter({ uploaded_file_uri: file_uri }).catch(() => []),
      base44.asServiceRole.entities.LearningResource.filter({ document_url: file_uri }).catch(() => []),
      base44.asServiceRole.entities.Certification.filter({ document_uri: file_uri }).catch(() => []),
      base44.asServiceRole.entities.ExternalAssessmentResult.filter({ document_uri: file_uri }).catch(() => []),
      base44.asServiceRole.entities.ScheduledReport.filter({ last_file_uri: file_uri }).catch(() => []),
      base44.asServiceRole.entities.Course.list().catch(() => []),
    ]);

    const courseRefs = rows(courses).filter((course: any) =>
      (course.modules || []).some((mod: any) =>
        (mod.lessons || []).some((lesson: any) => lesson.captions_url === file_uri)
      )
    );

    /**
     * `tenantWide` is for content the whole organisation reads (learning
     * resources, courses, reports). Personal documents are only readable by
     * their owner, that person's manager, or an administrator of the tenant.
     * `unscopedContent` covers content published to every tenant.
     */
    const readable = (
      record: any,
      opts: { tenantWide?: boolean; unscopedContent?: boolean } = {}
    ): boolean => {
      if (scope.isPlatform) return true;
      const recordClient = record?.client_id ?? record?.data?.client_id ?? null;
      const owner = emailOf(
        record?.user_email || record?.created_by_email || record?.created_by
      );

      if (owner && owner === callerEmail) return true;
      if (opts.tenantWide && recordClient && clientId && recordClient === clientId) return true;
      if (opts.unscopedContent && !recordClient) return true;

      // Managers and administrators acting on someone in their own team/tenant.
      if (owner && teamEmails.has(owner) && (isAdmin || directReportEmails.has(owner))) return true;
      return false;
    };

    /**
     * A scheduled report is personal output: it is not tenant-wide content just
     * because it carries the tenant id. This mirrors the entity's own read rule
     * — its creator, anyone it was explicitly shared with, its tenant when it is
     * team-shared, its creator's manager, and administrators/analysts of the
     * tenant — so knowing the storage path never widens who can open it.
     */
    const readableReport = (record: any): boolean => {
      if (scope.isPlatform) return true;
      const recordClient = record?.client_id ?? null;
      const creator = emailOf(record?.created_by_email || record?.created_by);
      const sameTenant = !!recordClient && !!clientId && recordClient === clientId;

      if (creator && creator === callerEmail) return true;
      if (
        (Array.isArray(record?.shared_with) ? record.shared_with : []).some(
          (entry: any) => emailOf(entry?.user_email || entry) === callerEmail
        )
      ) return true;
      if (record?.is_team_shared === true && sameTenant) return true;
      // Direct reports come from the authoritative manager_email edge, never
      // from a self-editable list.
      if (creator && directReportEmails.has(creator)) return true;
      if (sameTenant && (isAdmin || role === 'Analyst')) return true;
      return false;
    };

    const sharedContent = { tenantWide: true, unscopedContent: true };
    const authorized =
      rows(resourcesByFile).some((r: any) => readable(r, sharedContent)) ||
      rows(resourcesByDoc).some((r: any) => readable(r, sharedContent)) ||
      courseRefs.some((r: any) => readable(r, sharedContent)) ||
      rows(certs).some((r: any) => readable(r)) ||
      rows(external).some((r: any) => readable(r)) ||
      rows(reports).some((r: any) => readableReport(r));

    // A file nothing references yet (an author previewing an upload before
    // saving it) carries no record that says who may read it, so only Platform
    // Admin may sign it — a tenant administrator could otherwise sign an
    // unreferenced upload that belongs to another organisation. Once a record
    // points at the file, only that record's own rule decides.
    const referenced =
      rows(resourcesByFile).length +
      rows(resourcesByDoc).length +
      courseRefs.length +
      rows(certs).length +
      rows(external).length +
      rows(reports).length > 0;

    if (!authorized && (referenced || !scope.isPlatform)) {
      return Response.json({ error: 'You do not have access to this file' }, { status: 403 });
    }

    const ttl = Math.min(Math.max(Number(expires_in) || 300, 60), 3600);

    let signed: any;
    try {
      signed = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
        file_uri,
        expires_in: ttl,
      });
    } catch (error: any) {
      // Storage refuses a path that is not in this app's storage — a deleted
      // upload, or an address typed by hand. Say plainly that the file is not
      // there instead of passing a generic failure back to the page.
      const message = String(error?.message || '');
      if (/invalid private file path|not found|404/i.test(message)) {
        return Response.json({ error: 'File not found' }, { status: 404 });
      }
      throw error;
    }

    return Response.json({ signed_url: signed?.signed_url });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}