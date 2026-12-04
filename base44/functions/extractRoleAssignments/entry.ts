import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { validateExternalUrlResolved } from '../../shared/urlValidation.ts';
import { roleTier } from '../../shared/userScope.ts';

/**
 * Reads a bulk role-assignment CSV into rows of { user_email, role_name }.
 *
 * The schema is fixed here, on the server, and the caller only supplies the URL
 * of the file it uploaded. The browser never reaches the extraction integration
 * itself, so this cannot be used as a general-purpose file reader, and only an
 * administrator may call it.
 */
const ASSIGNMENT_SCHEMA = {
  type: 'object',
  properties: {
    assignments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          user_email: { type: 'string' },
          role_name: { type: 'string' },
        },
      },
    },
  },
};

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = user.role === 'admin' || roleTier(user.app_role || '') >= roleTier('Admin Level 1');
    if (!isAdmin) {
      return Response.json({ error: 'Only administrators can assign roles in bulk' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const fileUrl = String(body.file_url || '').trim();
    if (!fileUrl) return Response.json({ error: 'A file is required' }, { status: 400 });

    const check = await validateExternalUrlResolved(fileUrl);
    if (!check.valid) {
      return Response.json({ error: `Invalid file URL: ${check.error}` }, { status: 400 });
    }

    const extracted = await base44.asServiceRole.integrations.Core.ExtractDataFromUploadedFile({
      file_url: fileUrl,
      json_schema: ASSIGNMENT_SCHEMA,
    });

    if (extracted?.status !== 'success' || !extracted.output) {
      return Response.json(
        { error: extracted?.details || 'The file could not be read' },
        { status: 400 }
      );
    }

    const output = extracted.output;
    const rows = Array.isArray(output) ? output : output.assignments || [];

    const assignments = rows
      .map((row: any) => ({
        user_email: String(row?.user_email || '').trim().toLowerCase(),
        role_name: String(row?.role_name || '').trim(),
      }))
      .filter((row: any) => row.user_email.includes('@') && row.role_name);

    return Response.json({ success: true, assignments });
  } catch (error) {
    console.error('extractRoleAssignments failed:', error);
    return Response.json({ error: 'The file could not be read' }, { status: 500 });
  }
}