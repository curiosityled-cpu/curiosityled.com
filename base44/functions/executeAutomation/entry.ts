import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { resolveActiveClient } from '../../shared/tenantContext.ts';
import { enforceModule } from '../../shared/moduleGate.ts';
import { escapeHtml } from '../../shared/safeResponses.ts';

// Security: a stored automation's email and notification actions may only reach
// members of the automation's own organization. The typed address is resolved to
// a real account instead of being used as given.
async function resolveOrgMember(base44, email, clientId) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return null;
  const users = await base44.asServiceRole.entities.User.filter({ email: target }).catch(() => []);
  const member = users?.[0] || null;
  if (!member) return null;
  const memberClient = member.client_id || member.data?.client_id || null;
  if (clientId && memberClient !== clientId) return null;
  return member;
}

// Security: a stored action's payload must never decide the tenant. The
// organization is decided by the automation the action belongs to, so a payload
// naming a different one is refused outright and the field is always removed
// before the service-role write. System fields are removed too, so a stored
// payload cannot claim an id or rewrite creation metadata.
const PROTECTED_PAYLOAD_FIELDS = ['id', 'created_by_id', 'created_by', 'created_date', 'updated_date'];

function sanitizeActionPayload(payload, automationClientId, errorMessage) {
  const source = payload && typeof payload === 'object' ? payload : {};
  const requested = source.client_id;
  if (automationClientId && requested && requested !== automationClientId) {
    throw new Error(errorMessage);
  }
  const clean = { ...source };
  delete clean.client_id;
  for (const field of PROTECTED_PAYLOAD_FIELDS) delete clean[field];
  return clean;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    // Tenant comes from the server resolver (selected client, else the caller's
    // home client), never from a membership field that may be stale.
    const callerClientId = user ? (await resolveActiveClient(base44, user)).client_id : null;
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { automation_id, trigger_data } = await req.json();

    if (!automation_id) {
      return Response.json({ error: 'Automation ID is required' }, { status: 400 });
    }

    // Fetch the automation
    const automations = await base44.asServiceRole.entities.Automation.filter({ id: automation_id });
    
    if (!automations || automations.length === 0) {
      return Response.json({ error: 'Automation not found' }, { status: 404 });
    }

    const automation = automations[0];

    if (automation.status !== 'active') {
      return Response.json({ error: 'Automation is not active' }, { status: 400 });
    }

    // Security: Only admins may execute automations. The previous owner-or-admin
    // check let any user fire privileged actions (entity writes, function
    // invocations, emails) stored in automations they own, using the service
    // role to bypass entity RLS and user-update permission checks.
    const adminRoles = ['Admin Level 2', 'Super Administrator', 'Partner Business Administrator', 'Platform Admin'];
    if (!adminRoles.includes(user.app_role)) {
      return Response.json({ error: 'Forbidden — only administrators may execute automations.' }, { status: 403 });
    }

    // Security: an automation belongs to one organization, and its stored actions
    // run with the service role. Executing another tenant's automation by id would
    // let a tenant administrator write records and notify people inside that other
    // organization. Platform Admin is the only cross-tenant operator.
    if (user.app_role !== 'Platform Admin') {
      if (!automation.client_id || automation.client_id !== callerClientId) {
        return Response.json({ error: 'Forbidden — this automation belongs to another organization' }, { status: 403 });
      }
    }
    const automationClientId = automation.client_id || null;

    // Package boundary: configurable automations are a Growth module. Standard
    // reminders run outside this function and stay available to every package.
    const gate = await enforceModule(
      base44,
      automation.client_id || callerClientId || null,
      'custom_automations',
      { actorEmail: user.email, source: 'executeAutomation' }
    );
    if (gate) return gate;

    // Security: Entity allowlist — only safe, non-privilege-bearing entities
    // may be written via automation. The User entity (and any entity with
    // role/permission fields) is explicitly excluded.
    const ALLOWED_ENTITIES = ['Notification', 'AssignedLearning', 'Goal', 'MeetingRecord', 'DevelopmentRequest'];

    const results = [];
    let allSuccessful = true;

    // Execute each action
    for (const action of automation.actions || []) {
      try {
        let actionResult;

        switch (action.action_type) {
          case 'update_entity':
            if (action.action_config?.entity_name && action.action_config?.entity_id && action.action_config?.data) {
              if (!ALLOWED_ENTITIES.includes(action.action_config.entity_name)) {
                throw new Error(`Entity "${action.action_config.entity_name}" is not permitted in automations`);
              }
              const Entity = base44.asServiceRole.entities[action.action_config.entity_name];
              if (Entity) {
                // Security: the stored id must resolve inside the automation's own
                // organization — a service-role write must not reach across tenants.
                const target = await Entity.get(action.action_config.entity_id).catch(() => null);
                if (!target) throw new Error('Target record not found');
                if (automationClientId && target.client_id && target.client_id !== automationClientId) {
                  throw new Error('Target record belongs to another organization');
                }
                // Security: the patch cannot re-stamp the record into another tenant.
                const patch = sanitizeActionPayload(
                  action.action_config.data,
                  automationClientId,
                  'Cannot move a record into another organization'
                );
                actionResult = await Entity.update(action.action_config.entity_id, patch);
              }
            }
            break;

          case 'create_entity':
            if (action.action_config?.entity_name && action.action_config?.data) {
              if (!ALLOWED_ENTITIES.includes(action.action_config.entity_name)) {
                throw new Error(`Entity "${action.action_config.entity_name}" is not permitted in automations`);
              }
              const Entity = base44.asServiceRole.entities[action.action_config.entity_name];
              if (Entity) {
                // Security: a created record cannot be stamped into another tenant.
                // The payload is cleaned first and the automation's organization is
                // then applied by this function, so it always wins.
                const data = sanitizeActionPayload(
                  action.action_config.data,
                  automationClientId,
                  'Cannot create a record in another organization'
                );
                if (automationClientId) data.client_id = automationClientId;
                actionResult = await Entity.create(data);
              }
            }
            break;

          case 'send_notification': {
            if (action.action_config?.user_email && action.action_config?.title && action.action_config?.message) {
              // Security: recipient must be a member of this automation's organization,
              // and the content is escaped so it cannot impersonate a platform notice.
              const member = await resolveOrgMember(base44, action.action_config.user_email, automationClientId);
              if (!member) throw new Error('Notification recipient is not a member of this organization');
              actionResult = await base44.asServiceRole.entities.Notification.create({
                user_email: member.email,
                type: action.action_config.type || 'reminder',
                title: escapeHtml(action.action_config.title),
                message: escapeHtml(action.action_config.message),
                scheduled_for: new Date().toISOString(),
                priority: action.action_config.priority || 'medium'
              });
            }
            break;
          }

          case 'send_email': {
            if (action.action_config?.to && action.action_config?.subject && action.action_config?.body) {
              // Security: the recipient must be a registered member of this
              // automation's organization — never an arbitrary outside address —
              // and the subject is escaped so it cannot carry markup.
              const member = await resolveOrgMember(base44, action.action_config.to, automationClientId);
              if (!member) throw new Error('Email recipient is not a member of this organization');
              const safeBody = String(action.action_config.body)
                .slice(0, 20000)
                .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
              actionResult = await base44.asServiceRole.integrations.Core.SendEmail({
                to: member.email,
                subject: escapeHtml(action.action_config.subject),
                body: safeBody,
                from_name: action.action_config.from_name || 'Curiosity Led'
              });
            }
            break;
          }

          case 'assign_learning':
            if (action.action_config?.user_email && action.action_config?.learning_resource_id) {
              // Security: the person assigned learning must belong to this
              // automation's organization, exactly as the email and notification
              // actions require — the stored address is resolved, not trusted.
              const member = await resolveOrgMember(base44, action.action_config.user_email, automationClientId);
              if (!member) throw new Error('Learning assignment recipient is not a member of this organization');
              actionResult = await base44.asServiceRole.entities.AssignedLearning.create({
                user_email: member.email,
                learning_resource_id: action.action_config.learning_resource_id,
                assigned_by: user.email,
                title: action.action_config.title || 'Learning Assignment',
                description: action.action_config.description || '',
                priority: action.action_config.priority || 'medium',
                client_id: callerClientId
              });
            }
            break;

          case 'create_goal':
            if (action.action_config?.title) {
              // Security: the stored config is cleaned of any tenant stamp and of
              // system fields, then the organization is applied last — a payload
              // naming another organization is refused, never written.
              const config = sanitizeActionPayload(
                action.action_config,
                automationClientId,
                'Cannot create a goal in another organization'
              );
              // Security: a goal's owner and assignees must also be members of
              // this automation's organization, so a stored action cannot hand
              // work to someone in another tenant.
              const goalEmails = [
                config.user_email,
                ...(Array.isArray(config.assigned_to_emails) ? config.assigned_to_emails : []),
              ].filter(Boolean);
              for (const email of goalEmails) {
                const member = await resolveOrgMember(base44, email, automationClientId);
                if (!member) throw new Error('Goal recipient is not a member of this organization');
              }
              actionResult = await base44.asServiceRole.entities.Goal.create({
                ...config,
                title: action.action_config.title,
                description: config.description || '',
                status: config.status || 'active',
                client_id: automationClientId || callerClientId
              });
            }
            break;

          case 'invoke_function': {
            // Security: only the fixed set of prompt-trigger functions below may be
            // called from a stored automation. Invoking an arbitrary function with
            // the service role would let a stored action bypass that function's own
            // admin checks (awarding badges, sending mail, writing any entity).
            const AUTOMATION_SAFE_FUNCTIONS = [
              'triggerPostMeetingDebrief',
              'triggerPreMeetingPrompt',
              'triggerCalendarBasedPrompt',
            ];
            const functionName = String(action.action_config?.function_name || '');
            if (!AUTOMATION_SAFE_FUNCTIONS.includes(functionName)) {
              throw new Error(`Function "${functionName}" is not permitted in automations`);
            }
            const storedPayload = action.action_config?.payload;
            actionResult = await base44.asServiceRole.functions.invoke(functionName, {
              ...(storedPayload && typeof storedPayload === 'object' ? storedPayload : {}),
              invoked_by_email: user.email,
            });
            break;
          }

          default:
            throw new Error(`Unknown action type: ${action.action_type}`);
        }

        results.push({
          action_type: action.action_type,
          status: 'success',
          result: actionResult
        });

      } catch (actionError) {
        console.error(`Action ${action.action_type} failed:`, actionError);
        allSuccessful = false;
        results.push({
          action_type: action.action_type,
          status: 'failed',
          error: actionError.message
        });
      }
    }

    // Update automation execution stats
    await base44.asServiceRole.entities.Automation.update(automation_id, {
      execution_count: (automation.execution_count || 0) + 1,
      last_execution_date: new Date().toISOString(),
      last_execution_status: allSuccessful ? 'success' : (results.some(r => r.status === 'success') ? 'partial' : 'failed'),
      last_execution_error: allSuccessful ? null : results.filter(r => r.status === 'failed').map(r => r.error).join('; ')
    });

    return Response.json({
      success: allSuccessful,
      results,
      execution_summary: {
        total_actions: automation.actions.length,
        successful: results.filter(r => r.status === 'success').length,
        failed: results.filter(r => r.status === 'failed').length
      }
    });

  } catch (error) {
    console.error('Error executing automation:', error);
    return Response.json({ 
      error: 'Failed to execute automation',
      details: error.message 
    }, { status: 500 });
  }
});