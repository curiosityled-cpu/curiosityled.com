/**
 * atreusTeamsRouter — Conversational State Machine for Microsoft Teams
 *
 * Receives messages from Microsoft Teams bot webhooks and routes them through
 * a turn-by-turn conversational state machine. Supports multi-step flows
 * (morning/evening check-in, Big 3, weekly reflection, and future Groups 2–6)
 * with persistent state between turns.
 *
 * Teams Bot Setup (Azure):
 *   1. Register a bot in Azure Bot Framework
 *   2. Set the messaging endpoint to this function's URL
 *   3. Store TEAMS_BOT_APP_ID in secrets (TEAMS_BOT_APP_PASSWORD in Azure)
 *
 * Interaction model:
 *   - Freeform message → state machine tries to match a flow trigger or
 *     parse as active-flow step input; falls back to orchestrator if no match
 *   - Adaptive card submit with action: 'flow_start' → starts a flow
 *   - Adaptive card submit with action: 'flow_step' → advances the current step
 *   - Adaptive card submit with action: 'flow_cancel' → abandons active flow
 *   - Adaptive card submit with action: 'menu' → shows the flow menu
 *   - Adaptive card submit with action: 'view_goals' → shows goals summary
 *   - Legacy actions (check_in_morning, check_in_evening) → mapped to flow_start
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { processTurn, renderMenuCard, getAllFlows } from '../../shared/conversationStateMachine.ts';
import { saveICCheckIn, withStandardMeasures, getICQuestions, questionsForIC, buildICCheckInCard } from '../../shared/icCheckIn.ts';
import { resolveTeamsIdentity, identityMessage } from '../../shared/teamsIdentity.ts';
import { loadTaxonomy } from '../../shared/roleTargeting.ts';
import { executeTeamsAction } from '../../shared/teamsActionGateway.ts';

// ── Inline lightweight orchestrator (freeform fallback) ───────────────────
// atreusOrchestrator requires auth.me() which doesn't work in service-role
// cross-function calls. This helper fetches trends + memory directly.

async function _buildTeamsOrchestratorResponse(serviceBase44, userEmail, messageText = '') {
  if (!userEmail) {
    return { opening_message: "I'm here. What's on your mind?", suggested_actions: [] };
  }
  try {
    const [trends, memory, tonePrefs] = await Promise.all([
      serviceBase44.entities.ManagerTrends.filter({ user_email: userEmail }, '-last_trend_computed_at', 1).catch(() => []),
      serviceBase44.entities.ManagerMemory.filter({ user_email: userEmail }, '-last_synthesized_at', 1).catch(() => []),
      serviceBase44.entities.TonePreference.filter({ user_email: userEmail }, null, 1).catch(() => []),
    ]);
    const trend = trends[0] || null;
    const tone = tonePrefs[0]?.tone_mode || 'warm_candid';

    let opening_message = "I'm here. What's on your mind?";
    const suggested_actions = [];

    if (trend?.energy_trend === 'declining') {
      opening_message = tone === 'gentle_observant'
        ? "I've noticed energy has been trending lower lately. How are you doing?"
        : 'Energy has been declining over the past couple of weeks. What\'s been driving that?';
      suggested_actions.push({ label: 'Explore energy pattern', prompt: 'Help me understand why my energy has been declining.' });
    } else if (trend?.overload_pattern_strength >= 60) {
      opening_message = 'An overload pattern is building. Want to look at it together?';
      suggested_actions.push({ label: 'Explore overload pattern', prompt: "Let's explore the overload pattern I've been experiencing." });
    } else if (messageText) {
      opening_message = `You said: "${messageText.slice(0, 100)}". Let me think about that with you.`;
    }

    // Suggest flows from the state machine
    for (const flow of getAllFlows().slice(0, 2)) {
      suggested_actions.push({ label: `${flow.trigger_icon} ${flow.trigger_label}`, prompt: flow.trigger_keywords[0] });
    }

    return { opening_message, suggested_actions };
  } catch {
    return { opening_message: "I'm here. What's on your mind?", suggested_actions: [] };
  }
}

function buildAtreusResponseCard(message, suggestedActions = []) {
  const card = {
    type: 'AdaptiveCard',
    version: '1.4',
    body: [
      { type: 'TextBlock', text: '🧠 Atreus', weight: 'Bolder', color: 'Accent' },
      { type: 'TextBlock', text: message, wrap: true },
    ],
    actions: [],
  };

  suggestedActions.slice(0, 3).forEach(action => {
    card.actions.push({
      type: 'Action.Submit',
      title: action.label,
      data: { action: 'ask_atreus', prompt: action.prompt || action.label },
    });
  });

  card.actions.push({
    type: 'Action.ShowCard',
    title: 'Reply to Atreus',
    card: {
      type: 'AdaptiveCard',
      body: [
        { type: 'Input.Text', id: 'user_message', placeholder: "What's on your mind?", isMultiline: true },
      ],
      actions: [
        { type: 'Action.Submit', title: 'Send', data: { action: 'ask_atreus' } },
      ],
    },
  });

  return card;
}

function buildActionResultCard(result: any, actionKey: string) {
  const body: any[] = [
    { type: 'TextBlock', text: '🧠 Atreus', weight: 'Bolder', color: 'Accent' },
    { type: 'TextBlock', text: result.message, wrap: true },
  ];

  const goals = result?.data?.goals;
  if (Array.isArray(goals)) {
    for (const g of goals.slice(0, 5)) {
      body.push({ type: 'TextBlock', text: `• ${g.title} — ${g.progress || 0}%`, wrap: true });
    }
  }

  const notes = result?.data?.notifications;
  if (Array.isArray(notes)) {
    for (const n of notes.slice(0, 5)) {
      body.push({ type: 'TextBlock', text: `• ${n.title}`, wrap: true });
    }
  }

  const learning = result?.data?.learning;
  if (Array.isArray(learning)) {
    for (const l of learning.slice(0, 5)) {
      body.push({
        type: 'TextBlock',
        text: `• ${l.title}${l.due_date ? ` — due ${l.due_date}` : ''}`,
        wrap: true,
      });
    }
  }

  const actions: any[] = [];
  if (result?.status === 'confirmation_required' && result.confirmationToken) {
    actions.push({
      type: 'Action.Submit',
      title: 'Confirm',
      data: {
        action: 'atreus_action',
        action_key: actionKey,
        confirmation_token: result.confirmationToken,
      },
    });
  }
  actions.push({ type: 'Action.Submit', title: 'Back to Menu', data: { action: 'menu' } });

  return { type: 'AdaptiveCard', version: '1.4', body, actions };
}

function buildGoalsSummaryCard(goals = []) {
  const activeGoals = goals.filter(g => g.status === 'active').slice(0, 5);
  return {
    type: 'AdaptiveCard',
    version: '1.4',
    body: [
      { type: 'TextBlock', text: '🎯 Your Active Goals', weight: 'Bolder', size: 'Medium' },
      ...activeGoals.map(g => ({
        type: 'ColumnSet',
        columns: [
          { type: 'Column', width: 'stretch', items: [{ type: 'TextBlock', text: g.title, wrap: true }] },
          { type: 'Column', width: 'auto', items: [{ type: 'TextBlock', text: `${g.progress || 0}%`, color: g.progress >= 70 ? 'Good' : 'Warning' }] },
        ],
      })),
    ],
    actions: [
      { type: 'Action.Submit', title: 'Back to Menu', data: { action: 'menu' } },
    ],
  };
}

// ── Teams JWT Validation ───────────────────────────────────────────────────
// Verifies the Bot Framework JWT in the Authorization header against the
// published JWKS. Fails closed if TEAMS_BOT_APP_ID is not configured.

const BOT_OPENID_CONFIG_URL = 'https://login.botframework.com/v1/.well-known/openidconfiguration';

let _openIdConfig = null;
let _openIdConfigExpiry = 0;
let _jwks = null;
let _jwksExpiry = 0;

async function _fetchJson(url) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return await resp.json();
}

function _base64UrlDecode(str) {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function _decodeJwt(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(_base64UrlDecode(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(_base64UrlDecode(parts[1])));
    return { header, payload, signature: _base64UrlDecode(parts[2]), signingInput: parts[0] + '.' + parts[1] };
  } catch {
    return null;
  }
}

async function validateTeamsRequest(req) {
  const appId = Deno.env.get('TEAMS_BOT_APP_ID');
  if (!appId) {
    console.error('atreusTeamsRouter: TEAMS_BOT_APP_ID not configured — rejecting request');
    return false;
  }

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;

  const decoded = _decodeJwt(token);
  if (!decoded) return false;
  const { header, payload, signature, signingInput } = decoded;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp && nowSec >= payload.exp) return false;
  if (payload.nbf && nowSec < payload.nbf) return false;
  if (payload.aud !== appId) return false;

  try {
    const now = Date.now();
    if (!_openIdConfig || now >= _openIdConfigExpiry) {
      _openIdConfig = await _fetchJson(BOT_OPENID_CONFIG_URL);
      _openIdConfigExpiry = now + 24 * 60 * 60 * 1000;
    }
    if (payload.iss !== _openIdConfig.issuer) return false;

    if (!_jwks || now >= _jwksExpiry) {
      _jwks = await _fetchJson(_openIdConfig.jwks_uri);
      _jwksExpiry = now + 24 * 60 * 60 * 1000;
    }

    const key = _jwks.keys.find(k => k.kid === header.kid);
    if (!key) return false;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk', key,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false, ['verify']
    );
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5', cryptoKey, signature,
      new TextEncoder().encode(signingInput)
    );
  } catch (e) {
    console.error('atreusTeamsRouter: JWT validation error:', e.message);
    return false;
  }
}

// ── Legacy action mapping (old adaptive cards) ────────────────────────────

const LEGACY_ACTION_MAP: Record<string, string> = {
  check_in_morning: 'morning_checkin',
  check_in_evening: 'evening_checkin',
};

// The menu offers registry actions by key, so the tenant's switches apply to
// every one of them without the card knowing anything about permissions.
const MENU_ACTIONS = [
  { type: 'Action.Submit', title: '🎯 View My Goals', data: { action: 'atreus_action', action_key: 'view_my_goals' } },
  { type: 'Action.Submit', title: '🔔 My Notifications', data: { action: 'atreus_action', action_key: 'view_my_notifications' } },
  { type: 'Action.OpenUrl', title: '🔗 Open Curiosity Led', url: 'https://curiosityled.ai/today' },
];

// ── Main Handler ───────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const bodyText = await req.text();
    const body = JSON.parse(bodyText);

    const isValid = await validateTeamsRequest(req, body);
    if (!isValid) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const base44 = createClientFromRequest(req);
    const serviceBase44 = base44.asServiceRole;

    // ── Identity, resolved server-side ──────────────────────────────────────
    // The Microsoft tenant and the Entra object id decide who is speaking. The
    // email in the payload is only ever a bootstrap hint, and the object id is
    // never treated as an email address.
    const conversationId = body?.conversation?.id || '';
    const teamsTenantId =
      body?.channelData?.tenant?.id || body?.conversation?.tenantId || body?.from?.tenantId || null;
    const teamsUserId = body?.from?.aadObjectId || null;
    const teamsUpn = body?.from?.email || body?.from?.userPrincipalName || null;

    const identity = await resolveTeamsIdentity(serviceBase44, {
      microsoftTenantId: teamsTenantId,
      microsoftUserId: teamsUserId,
      upn: teamsUpn,
      displayName: body?.from?.name || null,
      conversationId,
    });

    // Frontline staff never log in, so they are matched on the roster instead.
    let isIC = false;
    let icRecord: any = null;
    if (identity.status !== 'linked') {
      let icMatches = await serviceBase44.entities.ICRoster.filter({
        email: String(teamsUpn || '').toLowerCase(), is_active: true,
      }).catch(() => []);
      if (icMatches.length === 0 && teamsUserId) {
        icMatches = await serviceBase44.entities.ICRoster.filter({
          teams_user_id: teamsUserId, is_active: true,
        }).catch(() => []);
      }
      if (icMatches.length > 0) {
        isIC = true;
        icRecord = icMatches[0];
        // Capture the conversation id so future prompts can be proactively messaged
        if (conversationId && icRecord.teams_conversation_id !== conversationId) {
          await serviceBase44.entities.ICRoster.update(icRecord.id, { teams_conversation_id: conversationId }).catch(() => {});
        }
      }
    }

    if (!isIC && identity.status !== 'linked') {
      // Neither a Curiosity Led person nor a roster member: say what to do next.
      return Response.json({ type: 'message', text: identityMessage(identity) });
    }

    const userEmail = isIC ? icRecord.email : identity.user?.email || null;
    const activityType = body?.type;
    const action = body?.value?.action;
    const messageText = body?.text || body?.value?.user_message || '';

    // Helper to wrap a card in a Teams message response
    const cardResponse = (card: any) => Response.json({
      type: 'message',
      attachments: [{ contentType: 'application/vnd.microsoft.card.adaptive', content: card }],
    });

    const textResponse = (text: string) => Response.json({ type: 'message', text });

    // ── IC (non-user frontline staff) check-in handling ──────────────────────
    if (isIC && icRecord) {
      if (action === 'ic_checkin_submit') {
        try {
          const answers = body?.value || {};
          const checkInType = answers.check_in_type || 'morning';
          await saveICCheckIn(serviceBase44, icRecord, answers, checkInType);
          return textResponse(`✅ ${checkInType === 'morning' ? 'Morning' : 'Evening'} check-in saved. Thanks, ${icRecord.name?.split(' ')[0] || ''}!`);
        } catch (e) {
          return textResponse('Could not save your check-in. Please try again.');
        }
      }
      // Any other message from an IC — send a fresh check-in card
      try {
        const client = icRecord.client_id ? await serviceBase44.entities.Client.get(icRecord.client_id).catch(() => null) : null;
        // Resolved through the same helper the scheduled send uses, so the
        // organisation's "include custom questions" switch and its morning /
        // evening choice apply to an on-demand card exactly as they do to a
        // scheduled one.
        const configuredType = client?.settings?.check_in_config?.ic_automation_type;
        const checkInType = configuredType === 'evening' ? 'evening' : 'morning';
        const { measures: presetMeasures, customQuestions, questionsUsed } = await getICQuestions(
          serviceBase44,
          client,
          checkInType
        );
        const taxonomy = icRecord.client_id
          ? await loadTaxonomy(serviceBase44, icRecord.client_id)
          : null;
        const icQuestions = questionsForIC(customQuestions, icRecord, taxonomy);
        // Nothing standard switched on and no questions for this role: the
        // standard measures come back so the card is never empty.
        const measures = withStandardMeasures(client, presetMeasures, icQuestions);
        return cardResponse(buildICCheckInCard(icRecord, measures, icQuestions, checkInType, questionsUsed));
      } catch {
        return textResponse('Send "check-in" to start your daily check-in.');
      }
    }

    // ── Freeform message (no action) ───────────────────────────────────────
    if (activityType === 'message' && !action) {
      const turnResponse = await processTurn(
        serviceBase44, userEmail, 'teams', conversationId,
        { type: 'freeform_text', text: messageText }
      );

      if (turnResponse) {
        return cardResponse(turnResponse.card);
      }

      // No flow matched — fall back to orchestrator
      try {
        const orchResponse = await _buildTeamsOrchestratorResponse(serviceBase44, userEmail, messageText);
        const card = buildAtreusResponseCard(
          orchResponse.opening_message || "I'm here. What's on your mind?",
          orchResponse.suggested_actions || []
        );
        return cardResponse(card);
      } catch {
        return textResponse("Atreus is here. Ask me anything about your leadership, check-ins, or goals.");
      }
    }

    // ── Adaptive card submit ───────────────────────────────────────────────
    if (activityType === 'invoke' || action) {
      const activeAction = action || body?.value?.action;

      // ── Registry actions ─────────────────────────────────────────────────
      // A card never decides what is allowed. It only names an action, and the
      // gateway checks the tenant's switch, the person's permission and the
      // reporting relationship before anything happens.
      if (activeAction === 'atreus_action' || activeAction === 'view_goals') {
        const actionKey = activeAction === 'view_goals'
          ? 'view_my_goals'
          : String(body?.value?.action_key || '');

        const result = await executeTeamsAction(serviceBase44, {
          actionKey,
          identity,
          targetEmail: body?.value?.target_email || null,
          confirmationToken: body?.value?.confirmation_token || null,
          idempotencyKey: body?.value?.idempotency_key || null,
          payload: body?.value || {},
          conversationId,
        });

        // The conversational engine owns the check-in flow itself.
        if (result.delegated) {
          const turnResponse = await processTurn(
            serviceBase44, userEmail, 'teams', conversationId,
            { type: 'flow_start', flow_id: 'morning_checkin' }
          );
          if (turnResponse) return cardResponse(turnResponse.card);
        }

        return cardResponse(buildActionResultCard(result, actionKey));
      }

      // Ask Atreus (freeform orchestrator)
      if (activeAction === 'ask_atreus') {
        const prompt = body?.value?.prompt || body?.value?.user_message || messageText;
        try {
          const orchResponse = await _buildTeamsOrchestratorResponse(serviceBase44, userEmail, prompt);
          const card = buildAtreusResponseCard(
            orchResponse.opening_message || "What's on your mind?",
            orchResponse.suggested_actions || []
          );
          return cardResponse(card);
        } catch {
          return textResponse('Atreus encountered an issue. Please try again.');
        }
      }

      // Map legacy actions to flow_start
      let flowId = body?.value?.flow_id;
      let inputType = activeAction;
      if (!flowId && LEGACY_ACTION_MAP[activeAction]) {
        flowId = LEGACY_ACTION_MAP[activeAction];
        inputType = 'flow_start';
      }

      // Flow start
      if (inputType === 'flow_start' || activeAction === 'flow_start') {
        const targetFlowId = flowId || body?.value?.flow_id;
        if (!targetFlowId) {
          return cardResponse(renderMenuCard(getAllFlows(), MENU_ACTIONS));
        }
        const turnResponse = await processTurn(
          serviceBase44, userEmail, 'teams', conversationId,
          { type: 'flow_start', flow_id: targetFlowId }
        );
        if (turnResponse) return cardResponse(turnResponse.card);
        return textResponse('Could not start that flow.');
      }

      // Flow step submit
      if (activeAction === 'flow_step') {
        const turnResponse = await processTurn(
          serviceBase44, userEmail, 'teams', conversationId,
          { type: 'step_submit', step_id: body?.value?.step_id, value: body?.value?.step_value }
        );
        if (turnResponse) return cardResponse(turnResponse.card);
        return textResponse('Something went wrong with that step.');
      }

      // Flow cancel
      if (activeAction === 'flow_cancel') {
        const turnResponse = await processTurn(
          serviceBase44, userEmail, 'teams', conversationId,
          { type: 'flow_cancel' }
        );
        if (turnResponse) return cardResponse(turnResponse.card);
        return textResponse('Flow cancelled.');
      }

      // Menu
      if (activeAction === 'menu') {
        const turnResponse = await processTurn(
          serviceBase44, userEmail, 'teams', conversationId,
          { type: 'menu' }
        );
        if (turnResponse) return cardResponse(turnResponse.card);
      }
    }

    // ── Default: show menu ────────────────────────────────────────────────
    return cardResponse(renderMenuCard(getAllFlows(), MENU_ACTIONS));

  } catch (error) {
    console.error('atreusTeamsRouter error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});