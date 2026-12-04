/**
 * helpAssistant — the answer engine behind Atreus Help mode.
 *
 * Answers are grounded in two sources and nothing else: the curated HelpArticle
 * library, and the app documentation in shared/helpKnowledge.ts. The model is
 * told to say when neither covers the question, and the sources it used are
 * returned so the person can see what the answer was built from.
 *
 * It can also propose ONE fix, but only by naming a key from the allowlist. The
 * wording, scope and impact the person approves are built here from the
 * registry — never from the model — and a proposal is written to the audit trail
 * before it is ever shown, so approving it later can only apply to the proposal
 * the person actually saw.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  HELP_ACTIONS,
  getHelpAction,
  publicActionView,
  appRoleOf,
  redactSecrets,
} from '../../shared/helpAccess.ts';
import { buildKnowledgeContext } from '../../shared/helpKnowledge.ts';

// Shares the app's one AI budget per person per day with aiAssist.
const DAILY_LIMIT = 200;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'The answer, in markdown, under 160 words.',
    },
    sources: {
      type: 'array',
      items: { type: 'string' },
      description: 'Short names of the material actually used, e.g. "Help library · Check-in visibility".',
    },
    uncertain: {
      type: 'boolean',
      description: 'True when the supplied material does not clearly settle the question.',
    },
    action_key: {
      type: 'string',
      description: 'Exact key of one fix worth offering, or an empty string.',
    },
    escalation_summary: {
      type: 'string',
      description: 'Two or three sentences a support reviewer could act on, written as the person would say it.',
    },
  },
  required: ['reply', 'sources', 'uncertain', 'action_key', 'escalation_summary'],
};

function pickArticles(articles: any[], query: string, pagePath: string, role: string | null) {
  const words = (query || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w: string) => w.length > 3);

  const scored = articles
    .filter((a) => !a.audience_roles?.length || !role || a.audience_roles.includes(role))
    .map((a) => {
      let weight = 0;
      if (pagePath && (a.related_paths || []).some((p: string) => pagePath === p || pagePath.startsWith(p))) {
        weight += 6;
      }
      const haystack = `${a.title} ${a.summary || ''} ${(a.keywords || []).join(' ')} ${a.body || ''}`.toLowerCase();
      for (const word of words) {
        if (haystack.includes(word)) weight += 1;
      }
      return { article: a, weight };
    })
    .sort((a, b) => b.weight - a.weight);

  const relevant = scored.filter((s) => s.weight > 0).slice(0, 4);
  return (relevant.length ? relevant : scored.slice(0, 2)).map((s) => s.article);
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const message = redactSecrets(String(body?.message || '').slice(0, 2000)).trim();
    if (!message) return Response.json({ error: 'message is required' }, { status: 400 });

    const history = Array.isArray(body?.history) ? body.history.slice(-8) : [];
    const pageContext = body?.page_context && typeof body.page_context === 'object' ? body.page_context : {};
    const pagePath = String(pageContext.path || '').slice(0, 200);
    const pageLabel = String(pageContext.page_label || '').slice(0, 120);
    const role = appRoleOf(user);

    // ── Daily allowance, shared with the rest of the app's AI work ────────────
    const day = new Date().toISOString().slice(0, 10);
    const usagePage = await base44.asServiceRole.entities.AiUsageDaily.filter(
      { user_email: user.email, day },
      { limit: 1 }
    );
    const usage = usagePage?.items?.[0] || null;
    const used = usage?.count || 0;
    if (used >= DAILY_LIMIT) {
      return Response.json(
        { error: `You've reached today's limit of ${DAILY_LIMIT} AI requests. It resets tomorrow.` },
        { status: 429 }
      );
    }

    // ── Source 1: the curated library ────────────────────────────────────────
    const articlePage = await base44.asServiceRole.entities.HelpArticle.filter(
      { status: 'published' },
      { limit: 60 }
    ).catch(() => ({ items: [] }));
    const articles = articlePage?.items || [];
    const picked = pickArticles(articles, message, pagePath, role);

    const articleText = picked.length
      ? picked
          .map(
            (a) =>
              `### ${a.title}\nSource name: Help library · ${a.slug}\n${a.summary ? `${a.summary}\n` : ''}${
                a.body || ''
              }`
          )
          .join('\n\n')
      : 'No curated article matched this question.';

    // ── Source 2: the app documentation ──────────────────────────────────────
    const knowledge = buildKnowledgeContext({ pagePath, role, query: message });

    // Only fixes a person may run for themselves can be offered in Help mode.
    const fixes = Object.values(HELP_ACTIONS).filter((action: any) => action.self_service);

    const historyText = history
      .map((m: any) => `${m?.role === 'user' ? 'Person' : 'Atreus'}: ${String(m?.content || '').slice(0, 600)}`)
      .join('\n');

    const prompt = `You are Atreus, working in **Help mode** inside the Curiosity Led product. Your job is to help this person use the app and get unstuck. You are not coaching them about leadership in this mode.

HOW TO ANSWER
- Answer only from the CURATED HELP ARTICLES and APP DOCUMENTATION below. Do not use outside knowledge about how this product works.
- If the material does not settle the question, say so plainly in one sentence and set uncertain to true. Never guess at a menu name, button label or route.
- Be concrete: name the screen they should open and, where the material supports it, the steps in order. Keep it under 160 words.
- Markdown is fine. Use a short numbered list for a procedure, otherwise prose.
- Never ask for, repeat or store a password, sign-in code, API key or token. If the person pasted one, tell them to change it and don't repeat it.
- Do not claim a change has been made. You can only *propose* a fix; the person approves it and the app runs it.

PROPOSING A FIX
You may offer at most one fix, and only by returning its exact key in action_key. Return an empty string when no fix applies, when the person is only asking how something works, or when the fix would not actually solve their problem. Never invent a key.

FIXES AVAILABLE
${fixes.map((a: any) => `- ${a.key} — ${a.label}. ${a.description} Scope: ${a.scope}`).join('\n')}

CURATED HELP ARTICLES
${articleText}

APP DOCUMENTATION
${knowledge}

WHERE THEY ARE
Page: ${pageLabel || 'unknown'} (${pagePath || 'unknown'})
Their role: ${role || 'unknown'}

CONVERSATION SO FAR
${historyText || '(this is the first message)'}

THEIR MESSAGE
${message}`;

    const result: any = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: RESPONSE_SCHEMA,
    });

    if (usage) {
      await base44.asServiceRole.entities.AiUsageDaily.update(usage.id, { count: used + 1 }).catch(() => {});
    } else {
      await base44.asServiceRole.entities.AiUsageDaily
        .create({ user_email: user.email, day, count: 1 })
        .catch(() => {});
    }

    const reply = String(result?.reply || '').trim() ||
      "I couldn't find anything in the help library for that. You can send it to the support team and they'll take a look.";

    const sources = Array.isArray(result?.sources)
      ? result.sources.map((s: any) => String(s).slice(0, 120)).filter(Boolean).slice(0, 4)
      : [];

    // ── A proposed fix is only ever built from the registry ──────────────────
    let actionProposal = null;
    const requestedKey = String(result?.action_key || '').trim();
    const action = requestedKey ? getHelpAction(requestedKey) : null;

    if (action && action.self_service) {
      const requestId = crypto.randomUUID();
      const view = publicActionView(action.key);

      await base44.asServiceRole.entities.SupportActionAudit.create({
        request_id: requestId,
        decision: 'proposed',
        action_key: action.key,
        action_label: action.label,
        actor_email: user.email,
        actor_role: role,
        target_user_email: user.email,
        source: 'user_self_service',
        authorized: true,
        authorization_basis: 'self-service action on the person\u2019s own records',
        target_scope: action.scope,
        conversation_id: String(body?.conversation_id || '') || undefined,
        client_id: user.data?.client_id || undefined,
        proposed_at: new Date().toISOString(),
      });

      actionProposal = { ...view, request_id: requestId };
    }

    return Response.json({
      content: reply,
      sources,
      uncertain: !!result?.uncertain,
      action_proposal: actionProposal,
      can_escalate: true,
      escalation_summary: redactSecrets(String(result?.escalation_summary || message)).slice(0, 1500),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}