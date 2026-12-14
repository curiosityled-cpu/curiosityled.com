import React, { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { toast } from "sonner";

/**
 * FirstLoginLinker
 *
 * Links a Base44 user id to a pre-provisioned UserProfile on first login.
 *
 * This is bookkeeping, not a gate. The tenant a screen reads comes from the
 * user record and is resolved server-side, never from this link — so a failure
 * here must never stand between a person and their app. Every outcome is
 * handled quietly: nothing to link is normal for a self-signup, and a real
 * integrity problem is reported once as a toast while the app keeps working.
 * The only state that blocks a person is an account with no organisation, and
 * that is decided by ClientSelectionGate, not here.
 */
export default function FirstLoginLinker() {
  const { user } = useAuth();
  const attemptedFor = useRef(null);

  useEffect(() => {
    if (!user?.email || !user?.id) return;
    if (attemptedFor.current === user.id) return;
    attemptedFor.current = user.id;

    let cancelled = false;

    const link = async () => {
      try {
        const response = await base44.functions.invoke("provisioningLink", {
          email: user.email,
          base44UserId: user.id,
        });

        if (!cancelled && response.data?.linked && !response.data.alreadyLinked) {
          toast.success("Welcome! Your profile has been linked.");
        }
      } catch (err) {
        if (cancelled) return;

        const errorData = err?.response?.data || {};
        const message = String(errorData.error || err?.message || "");

        // Nothing pre-provisioned for this address: a normal sign-up, so there
        // is nothing to link and nothing to tell the person.
        const nothingToLink =
          message.includes("PROFILE_NOT_PROVISIONED") ||
          message.includes("No provisioned profile found") ||
          message.includes("No UserProfile found");

        if (nothingToLink) return;

        // These need a person to act, and no amount of retrying from the
        // browser will clear them, so say so once and carry on.
        if (message.includes("AMBIGUOUS_TENANT") || message.includes("Multiple profiles found")) {
          toast.warning("Your profile is recorded more than once. Ask your administrator to resolve it.");
        } else if (message.includes("DUPLICATE_PROFILE_RECORDS")) {
          toast.warning("Your profile has a data integrity issue. Ask your administrator to resolve it.");
        } else if (message.includes("PROFILE_ALREADY_LINKED_TO_DIFFERENT_USER")) {
          toast.warning("Your profile is linked to another account. Contact your administrator.");
        }
        // Anything else is transient. It is retried on the next sign-in and is
        // never surfaced as a blocker.
      }
    };

    link();

    return () => {
      cancelled = true;
    };
  }, [user?.email, user?.id]);

  return null;
}