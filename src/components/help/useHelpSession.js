import { useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { getFriendlyRoleLabel } from "@/components/mvp/MVPLayout";

const PAGE_LABELS = {
  "/today": "Lead — Today",
  "/team": "Perform",
  "/my-development": "Develop",
  "/Insights": "Leadership Intelligence",
  "/DevelopmentManager": "Development Manager",
  "/PerformanceManager": "Performance Manager",
  "/talent-manager": "Talent Manager",
  "/report-builder-mvp": "Report Manager",
  "/UserManagement": "User Management",
  "/help": "Help & troubleshooting",
};

export const pageLabelFor = (path) =>
  PAGE_LABELS[path] || (path || "/").replace(/^\//, "").replace(/-/g, " ") || "this page";

/**
 * One Help session: the page context it answers against, and the three calls it
 * makes. The transcript is written to HelpConversation as it goes, so a support
 * reviewer can read exactly what the person was told.
 *
 * Every decision that matters is made by the server — this hook only passes the
 * person's own words, and never a record id, a filter or a permission.
 */
export default function useHelpSession() {
  const location = useLocation();
  const { user } = useAuth();
  const conversationRef = useRef(null);

  const context = {
    path: location.pathname,
    pageLabel: pageLabelFor(location.pathname),
    userRole: getFriendlyRoleLabel(user?.app_role || user?.data?.app_role || user?.role),
    userEmail: user?.email,
  };

  const ensureConversation = async (firstMessage) => {
    if (conversationRef.current) return conversationRef.current;
    try {
      const created = await base44.entities.HelpConversation.create({
        user_email: user?.email,
        title: String(firstMessage || "Help request").slice(0, 90),
        status: "active",
        messages: [],
        message_count: 0,
        page_context: { path: context.path, page_label: context.pageLabel, role: context.userRole },
        started_at: new Date().toISOString(),
        last_activity: new Date().toISOString(),
        review_notice_shown_at: new Date().toISOString(),
      });
      conversationRef.current = created?.id || null;
    } catch {
      conversationRef.current = null;
    }
    return conversationRef.current;
  };

  const persist = useCallback(async (history) => {
    const id = conversationRef.current;
    if (!id) return;
    const messages = (history || []).map((m) => ({
      role: m.role,
      content: String(m.content || "").slice(0, 6000),
      timestamp: new Date().toISOString(),
      sources: m.sources || [],
      uncertain: !!m.uncertain,
      action_key: m.action_proposal?.key,
      action_status: m.action_status,
    }));
    await base44.entities.HelpConversation
      .update(id, {
        messages,
        message_count: messages.length,
        last_activity: new Date().toISOString(),
      })
      .catch(() => {});
  }, []);

  const ask = useCallback(
    async (message, history) => {
      const conversationId = await ensureConversation(message);
      const response = await base44.functions.invoke("helpAssistant", {
        message,
        history: (history || []).slice(-8),
        page_context: context,
        conversation_id: conversationId,
      });
      const data = response?.data || {};
      if (data.error) throw new Error(data.error);

      await persist([
        ...(history || []),
        {
          role: "assistant",
          content: data.content,
          sources: data.sources,
          uncertain: data.uncertain,
          action_proposal: data.action_proposal,
          action_status: data.action_proposal ? "idle" : undefined,
        },
      ]);

      return data;
    },
    [persist, context.path, context.pageLabel, context.userRole]
  );

  const confirmAction = useCallback(async (proposal) => {
    if (!proposal?.request_id) return { ok: false, message: "That fix is no longer available." };
    const response = await base44.functions.invoke("helpRunAction", {
      request_id: proposal.request_id,
    });
    const data = response?.data || {};
    if (data.error) return { ok: false, message: data.error };
    return { ok: !!data.ok, message: data.message };
  }, []);

  const escalate = useCallback(
    async (summary, history) => {
      const response = await base44.functions.invoke("helpEscalate", {
        summary,
        conversation_id: conversationRef.current || undefined,
        page_context: context,
      });
      const data = response?.data || {};
      if (data.error) return { ok: false, message: data.error };
      await persist(history);
      return { ok: true, case_reference: data.case_reference };
    },
    [persist, context.path, context.pageLabel, context.userRole]
  );

  return { context, ask, confirmAction, escalate };
}