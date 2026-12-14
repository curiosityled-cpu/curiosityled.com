import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, LogOut, RefreshCw } from "lucide-react";

/**
 * ProfileRecoveryScreen — the one screen a signed-in person sees when their
 * account has no usable profile or organisation.
 *
 * It is deliberately not dismissible and offers only the two ways forward:
 * retry the platform-owned lookup, or sign out. Nothing else in the app is
 * reachable from here, so nobody is stranded behind an error with no way out.
 */
export default function ProfileRecoveryScreen({
  title = "Profile not available",
  message,
  onRetry,
}) {
  const { checkAppState } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      if (onRetry) await onRetry();
      else await checkAppState();
    } finally {
      setRetrying(false);
    }
  };

  const signOut = () => {
    base44.auth.logout("/");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50">
          <AlertCircle className="h-6 w-6 text-amber-600" />
        </div>
        <h1 className="text-xl font-bold text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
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
            Retry
          </Button>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="mr-1.5 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}