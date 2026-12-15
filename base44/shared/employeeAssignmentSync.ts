/**
 * One employee's customer assignments, reconciled against what is stored.
 *
 * A person may work on several customer accounts, each with the email they use
 * at that customer. This keeps the EmployeeAssignment rows in step with what an
 * administrator saved: rows for customers no longer chosen are removed, rows
 * that changed are updated, new ones are created. The person's account email is
 * never touched here — it stays their identity.
 */

export type IncomingAssignment = {
  client_id?: string;
  customer_account_id?: string;
  customer_name?: string;
  email?: string;
};

export type AssignmentSyncParams = {
  employeeEmail: string;
  employeeName: string;
  employeeType: 'app_user' | 'ic_roster';
  icRosterId?: string | null;
  incoming: IncomingAssignment[];
  isAllowed: (clientId: string) => boolean;
};

export async function syncEmployeeAssignments(base44: any, params: AssignmentSyncParams) {
  const { employeeEmail, employeeName, employeeType, icRosterId, incoming, isAllowed } = params;

  // Roster staff are matched on their roster row, which survives an email edit;
  // registered users are matched on their email, which is their identity.
  const query: any = { employee_type: employeeType };
  if (employeeType === 'ic_roster' && icRosterId) query.ic_roster_id = icRosterId;
  else query.employee_email = employeeEmail;

  const existing = await base44.asServiceRole.entities.EmployeeAssignment.filter(query);

  const wanted = (incoming || [])
    .filter((a) => a && typeof a.customer_account_id === 'string' && a.customer_account_id)
    .map((a) => ({
      client_id: a.client_id || '',
      customer_account_id: a.customer_account_id as string,
      customer_account_name: a.customer_name || '',
      assignment_email: (a.email || '').trim().toLowerCase(),
    }))
    .filter((a) => a.client_id && isAllowed(a.client_id));

  const byCustomer = new Map(existing.map((r: any) => [r.customer_account_id, r]));
  const keep = new Set(wanted.map((a) => a.customer_account_id));

  const removed = existing
    .filter((r: any) => !keep.has(r.customer_account_id))
    .map((r: any) => r.id);
  if (removed.length) {
    await base44.asServiceRole.entities.EmployeeAssignment.deleteMany({ id: { $in: removed } });
  }

  const toCreate: any[] = [];
  const toUpdate: any[] = [];

  for (const a of wanted) {
    const row: any = byCustomer.get(a.customer_account_id);
    const payload: any = {
      client_id: a.client_id,
      employee_email: employeeEmail,
      employee_name: employeeName,
      employee_type: employeeType,
      customer_account_id: a.customer_account_id,
      customer_account_name: a.customer_account_name,
      assignment_email: a.assignment_email,
      is_active: true,
    };
    if (employeeType === 'ic_roster') payload.ic_roster_id = icRosterId || null;

    if (row) {
      if (
        row.client_id !== payload.client_id ||
        row.assignment_email !== payload.assignment_email ||
        row.customer_account_name !== payload.customer_account_name ||
        row.employee_name !== payload.employee_name ||
        row.is_active !== true
      ) {
        toUpdate.push({ id: row.id, ...payload });
      }
    } else {
      toCreate.push(payload);
    }
  }

  if (toCreate.length) await base44.asServiceRole.entities.EmployeeAssignment.bulkCreate(toCreate);
  if (toUpdate.length) await base44.asServiceRole.entities.EmployeeAssignment.bulkUpdate(toUpdate);

  return { created: toCreate.length, updated: toUpdate.length, removed: removed.length };
}