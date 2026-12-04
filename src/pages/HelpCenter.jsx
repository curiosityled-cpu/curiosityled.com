import React, { useState, useEffect, useCallback } from "react";
import { LifeBuoy, MessageSquare, Inbox, ShieldCheck, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import HelpChat from "@/components/help/HelpChat";
import MyRequestsPanel from "@/components/help/MyRequestsPanel";
import useHelpSession from "@/components/help/useHelpSession";

/**
 * Help & troubleshooting. The person asks, gets an answer grounded in the help
 * library and the app documentation, approves any fix before it runs, and can
 * send the problem to support and follow it under My requests.
 */
export default function HelpCenter() {
  const { user } = useAuth();
  const help = useHelpSession();
  const [cases, setCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [casesError, setCasesError] = useState(null);

  const loadCases = useCallback(async () => {
    if (!user?.email) {
      setLoadingCases(false);
      return;
    }
    try {
      const page = await base44.entities.SupportCase.filter(
        { user_email: user.email },
        { sort: "-created_date", limit: 50 }
      );
      setCases(page?.items || []);
      setCasesError(null);
    } catch (error) {
      setCasesError("We couldn't load your requests just now.");
    } finally {
      setLoadingCases(false);
    }
  }, [user?.email]);

  useEffect(() => {
    loadCases();
  }, [loadCases]);

  const escalate = async (summary, history) => {
    const result = await help.escalate(summary, history);
    if (result.ok) loadCases();
    return result;
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl flex-col px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <LifeBuoy className="h-4 w-4 text-primary" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Help &amp; troubleshooting</h1>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Ask Atreus how something works, get walked through a fix, or send it to the support team.
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[10px] text-muted-foreground">
          <ShieldCheck className="h-3 w-3" />
          Support conversations can be reviewed by authorised administrators
        </div>
      </div>

      <Tabs defaultValue="ask" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mb-3 w-full justify-start sm:w-auto">
          <TabsTrigger value="ask" className="gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" />
            Ask Atreus
          </TabsTrigger>
          <TabsTrigger value="requests" className="gap-1.5">
            <Inbox className="h-3.5 w-3.5" />
            My requests
            {cases.length > 0 && (
              <span className="ml-0.5 rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">
                {cases.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ask" className="mt-0 flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-[520px] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <HelpChat
              context={help.context}
              ask={help.ask}
              confirmAction={help.confirmAction}
              escalate={escalate}
            />
          </div>
        </TabsContent>

        <TabsContent value="requests" className="mt-0 flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            {loadingCases ? (
              <div className="flex flex-1 items-center justify-center py-16 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading your requests…
              </div>
            ) : (
              <MyRequestsPanel cases={cases} error={casesError} />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}