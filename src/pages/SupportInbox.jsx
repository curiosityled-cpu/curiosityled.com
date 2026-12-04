import React, { useState, useEffect, useCallback } from "react";
import { LifeBuoy, Search, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SupportCaseList from "@/components/support/SupportCaseList";
import SupportCaseDetail from "@/components/support/SupportCaseDetail";
import SupportConversationList from "@/components/support/SupportConversationList";
import SupportTranscript from "@/components/support/SupportTranscript";

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "waiting_on_user", label: "Waiting on user" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

/**
 * The support inbox. Every call goes through the server, which decides whether
 * this person may review support at all — the page is a view, not the gate.
 */
export default function SupportInbox() {
  const [cases, setCases] = useState([]);
  const [casesLoading, setCasesLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationQuery, setConversationQuery] = useState("");
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  const [denied, setDenied] = useState(false);

  const call = useCallback(async (payload) => {
    const response = await base44.functions.invoke("helpSupportConsole", payload);
    const data = response?.data || {};
    if (data.error) {
      if (response?.status === 403) setDenied(true);
      throw new Error(data.error);
    }
    return data;
  }, []);

  // Cases, debounced so typing doesn't fire a request per keystroke.
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setCasesLoading(true);
      try {
        const data = await call({
          action: "list_cases",
          query,
          status: statusFilter === "all" ? undefined : statusFilter,
        });
        if (!active) return;
        setCases(data.items || []);
        setSelectedCaseId((current) => {
          const stillThere = (data.items || []).some((c) => c.id === current);
          return stillThere ? current : data.items?.[0]?.id || null;
        });
      } catch (error) {
        if (active) toast.error(error.message || "Could not load cases");
      } finally {
        if (active) setCasesLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, statusFilter, call]);

  const loadDetail = useCallback(
    async (caseId) => {
      if (!caseId) {
        setDetail(null);
        return;
      }
      setDetailLoading(true);
      try {
        const data = await call({ action: "get_case", case_id: caseId });
        setDetail(data);
      } catch (error) {
        toast.error(error.message || "Could not load that case");
      } finally {
        setDetailLoading(false);
      }
    },
    [call]
  );

  useEffect(() => {
    loadDetail(selectedCaseId);
  }, [selectedCaseId, loadDetail]);

  // Conversations
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setConversationsLoading(true);
      try {
        const data = await call({ action: "list_conversations", query: conversationQuery });
        if (!active) return;
        setConversations(data.items || []);
        setSelectedConversationId((current) => {
          const stillThere = (data.items || []).some((c) => c.id === current);
          return stillThere ? current : data.items?.[0]?.id || null;
        });
      } catch (error) {
        if (active) toast.error(error.message || "Could not load conversations");
      } finally {
        if (active) setConversationsLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [conversationQuery, call]);

  useEffect(() => {
    let active = true;
    if (!selectedConversationId) {
      setTranscript(null);
      return () => {
        active = false;
      };
    }
    setTranscriptLoading(true);
    call({ action: "get_conversation", conversation_id: selectedConversationId })
      .then((data) => {
        if (active) setTranscript(data.conversation || null);
      })
      .catch((error) => {
        if (active) toast.error(error.message || "Could not load that transcript");
      })
      .finally(() => {
        if (active) setTranscriptLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedConversationId, call]);

  const handleUpdate = async (patch) => {
    if (!selectedCaseId) return;
    setBusy(true);
    try {
      await call({ action: "update_case", case_id: selectedCaseId, ...patch });
      toast.success("Case updated and the person notified");
      await loadDetail(selectedCaseId);
      const data = await call({
        action: "list_cases",
        query,
        status: statusFilter === "all" ? undefined : statusFilter,
      });
      setCases(data.items || []);
    } catch (error) {
      toast.error(error.message || "Could not update the case");
    } finally {
      setBusy(false);
    }
  };

  const handleRepair = async (actionKey) => {
    if (!selectedCaseId) return;
    setBusy(true);
    try {
      const result = await call({
        action: "run_repair",
        case_id: selectedCaseId,
        action_key: actionKey,
      });
      if (result.ok) toast.success(result.message || "Repair applied");
      else toast.error(result.message || "The repair did not apply");
      await loadDetail(selectedCaseId);
    } catch (error) {
      toast.error(error.message || "Could not run that repair");
    } finally {
      setBusy(false);
    }
  };

  if (denied) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <ShieldCheck className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
        <h1 className="text-lg font-bold text-foreground">Support inbox is restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Reviewing support conversations is limited to the platform administrator role.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <div className="mb-1.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <LifeBuoy className="h-4 w-4 text-primary" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Support inbox</h1>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Every escalated request and help conversation, with the fixes that were offered, who approved
          them and what happened. Changes made here are recorded the same way.
        </p>
      </div>

      <Tabs defaultValue="cases" className="space-y-3">
        <TabsList className="w-full justify-start sm:w-auto">
          <TabsTrigger value="cases">Cases</TabsTrigger>
          <TabsTrigger value="conversations">Conversations</TabsTrigger>
        </TabsList>

        <TabsContent value="cases" className="mt-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reference, person, page or wording…"
                className="h-9 pl-8 text-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[170px] text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((s) => (
                  <SelectItem key={s.value} value={s.value} className="text-sm">
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
            <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-card">
              <SupportCaseList
                cases={cases}
                selectedId={selectedCaseId}
                onSelect={setSelectedCaseId}
                loading={casesLoading}
              />
            </div>

            <div className="min-h-[420px] rounded-xl border border-border bg-card">
              {detailLoading ? (
                <div className="flex h-full items-center justify-center py-20 text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Loading case…
                </div>
              ) : detail ? (
                <SupportCaseDetail
                  detail={detail}
                  repairs={detail.repairs || []}
                  onUpdate={handleUpdate}
                  onRepair={handleRepair}
                  busy={busy}
                />
              ) : (
                <div className="flex h-full items-center justify-center px-6 py-20 text-center text-xs text-muted-foreground">
                  Select a case to see what the person reported and what has been done about it.
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="conversations" className="mt-0">
          <div className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={conversationQuery}
                onChange={(e) => setConversationQuery(e.target.value)}
                placeholder="Search by person, page or opening question…"
                className="h-9 pl-8 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[300px_1fr]">
            <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-card">
              <SupportConversationList
                conversations={conversations}
                selectedId={selectedConversationId}
                onSelect={setSelectedConversationId}
                loading={conversationsLoading}
              />
            </div>

            <div className="min-h-[420px] rounded-xl border border-border bg-card">
              <SupportTranscript conversation={transcript} loading={transcriptLoading} />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}