import React from "react";
import { useAuth } from "@/lib/AuthContext";
import { AccessDeniedPage } from "@/components/AccessDeniedPage";

const ALLOWED_ROLES = ["Platform Admin", "Super Administrator"];

/**
 * Compliance documentation describes the security posture, open weaknesses and
 * vendor risk. It is restricted to the roles that are accountable for it, and the
 * entity rules restrict the same way, so the screen and the data agree.
 */
export default function ComplianceGate({ children }) {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  const appRole = user?.app_role || user?.data?.app_role || null;
  if (!ALLOWED_ROLES.includes(appRole)) {
    return <AccessDeniedPage />;
  }

  return <>{children}</>;
}