import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Clock, Loader2, LogOut, RefreshCw } from "lucide-react";
import { useClient } from "@/components/contexts/ClientContext";

const LOGO =
  "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/be036d547_CuriosityLedIcon_20241030_085533_0000.png";

/**
 * The context is still being resolved. Nothing is released while we wait: an
 * unresolved tenant is not the same as "no organisation", and showing the app
 * in the meantime is exactly the bypass this gate exists to prevent.
 */
export function CheckingClient() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

/**
 * WaitingForClient — the one screen a signed-in person sees when their account
 * is not yet linked to an organisation. It offers only the two ways forward:
 * check again, or sign out. Nothing else in the app is reachable from here.
 */
export function WaitingForClient({ onRetry }) {
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      if (onRetry) await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-background px-6 py-10">
      <img src={LOGO} alt="Curiosity Led" className="mb-8 h-14 w-14 object-contain" />

      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#0202ff]/10">
          <Clock className="h-7 w-7 text-[#0202ff]" />
        </div>

        <h1 className="mb-2 text-xl font-bold text-foreground">Waiting for approval</h1>
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          Your account has been created, but it is not yet linked to an organisation. An
          administrator needs to assign you to a client — once that's done, you'll be able to
          access your dashboard.
        </p>

        <div className="mb-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Waiting for organisation assignment…
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            onClick={retry}
            disabled={retrying}
            className="bg-[#0202ff] hover:bg-[#0101dd]"
          >
            {retrying ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-1.5 h-4 w-4" />
            )}
            Check again
          </Button>
          <Button variant="outline" onClick={() => base44.auth.logout("/")}>
            <LogOut className="mr-1.5 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Need help? Contact your administrator.
      </p>
    </div>
  );
}

/**
 * ClientAssignmentGate — holds back every protected screen until the server has
 * resolved an organisation for the person.
 *
 * The tenant comes from getClientContext (base44/shared/tenantContext.ts), never
 * from browser state, so an account that has not been linked to a client cannot
 * reach a screen by typing its URL. A failed lookup resolves to no client, which
 * lands on the waiting screen rather than releasing the person into an empty app.
 */
export default function ClientAssignmentGate({ children }) {
  const {
    loading,
    client,
    isPlatform,
    needsSelection,
    authorizedClients,
    refreshContext,
  } = useClient();

  if (loading) return <CheckingClient />;
  if (isPlatform) return children;
  if (client) return children;

  // A principal who spans several organisations is asked to choose one by
  // ClientSelectionGate, not held here.
  if (needsSelection && (authorizedClients || []).length) return children;

  return <WaitingForClient onRetry={refreshContext} />;
}