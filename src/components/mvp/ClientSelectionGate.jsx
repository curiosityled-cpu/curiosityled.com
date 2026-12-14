import React from 'react';
import { Building2, Loader2, ArrowRight } from 'lucide-react';
import { useClient } from '@/components/contexts/ClientContext';
import ProfileRecoveryScreen from '@/components/ProfileRecoveryScreen';

/**
 * Holds back a partner administrator's screens until they have chosen which
 * organisation they are working in. Nothing is loaded against a guessed tenant:
 * the server returns `needs_selection` and no active client for exactly this case.
 */
export default function ClientSelectionGate({ children }) {
  const {
    needsSelection,
    blockedReason,
    authorizedClients,
    selectClient,
    switching,
    refreshContext,
  } = useClient();

  // Nothing to choose from is the same dead end as no organisation at all.
  const hasPortfolio = (authorizedClients || []).length > 0;

  if (needsSelection && hasPortfolio) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-20">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0202ff]/10">
          <Building2 className="h-6 w-6 text-[#0202ff]" />
        </div>
        <h1 className="mb-2 text-center text-2xl font-bold text-gray-900 dark:text-gray-100">
          Choose an organisation
        </h1>
        <p className="mb-8 max-w-md text-center text-sm text-gray-500 dark:text-gray-400">
          You oversee several organisations. Pick the one you want to work in; you can switch at any
          time from the header.
        </p>
        <div className="w-full space-y-2">
          {authorizedClients.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={switching}
              onClick={() => selectClient(option.id)}
              className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-5 py-4 text-left transition-colors hover:border-[#0202ff]/40 hover:bg-[#0202ff]/5 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800"
            >
              <span>
                <span className="block font-semibold text-gray-900 dark:text-gray-100">
                  {option.name}
                </span>
                {option.slug && (
                  <span className="block text-xs text-gray-500 dark:text-gray-400">{option.slug}</span>
                )}
              </span>
              {switching ? (
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              ) : (
                <ArrowRight className="h-4 w-4 text-gray-400" />
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // No organisation — or a portfolio that resolved to nothing — is a recovery
  // state with two ways out, never an empty app with an unresponsive shell.
  if (blockedReason === 'TENANT_NOT_ASSIGNED' || (needsSelection && !hasPortfolio)) {
    return (
      <ProfileRecoveryScreen
        title="No organisation assigned"
        message="Your account is not linked to an organisation yet. Ask your administrator to assign one, then retry — or sign out and use another account."
        onRetry={refreshContext}
      />
    );
  }

  return children;
}