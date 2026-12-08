/**
 * roleAlignment — one person's confirmed role-profile assignment.
 *
 * A job title is matched against the tenant's title mappings to suggest a role
 * profile (tier + track). An administrator confirms the match; until they do the
 * assignment is only a suggestion. A title that is not mapped, or that changed
 * after the profile was confirmed, is flagged for review rather than silently
 * re-pointed at a different profile.
 *
 * The assignment is deliberately separate from the app access role: a job title
 * never changes what a person is allowed to do in the platform.
 */
import { findTitleMapping, normalizeTitle, type RoleTaxonomy } from "./roleTargeting.ts";

export type AlignmentStatus = "unassigned" | "suggested" | "confirmed" | "needs_review";

export interface AlignmentState {
  status: AlignmentStatus;
  reason: string;
  title: string;
  tier_id: string;
  track_id: string;
  suggested_tier_id: string;
  suggested_track_id: string;
  confirmed_title: string;
  confirmed_by: string;
  confirmed_at: string;
}

function read(user: any, key: string): string {
  return String(user?.[key] ?? user?.data?.[key] ?? "").trim();
}

/** The alignment of one person, derived from their stored profile and the taxonomy. */
export function deriveAlignment(user: any, taxonomy: RoleTaxonomy): AlignmentState {
  const title = read(user, "current_role");
  const tierId = read(user, "role_tier");
  const trackId = read(user, "role_track");
  const stored = read(user, "role_alignment_status");
  const confirmedTitle = read(user, "role_alignment_confirmed_title");
  const confirmedBy = read(user, "role_alignment_confirmed_by");
  const confirmedAt = read(user, "role_alignment_confirmed_at");

  const mapping = findTitleMapping(taxonomy, title);
  const suggestedTier = mapping?.tier_id || "";
  const suggestedTrack = mapping?.track_id || "";

  const base = {
    title,
    tier_id: tierId,
    track_id: trackId,
    suggested_tier_id: suggestedTier,
    suggested_track_id: suggestedTrack,
    confirmed_title: confirmedTitle,
    confirmed_by: confirmedBy,
    confirmed_at: confirmedAt,
  };

  if (stored === "confirmed") {
    // A confirmation is only valid for the title it was given for. When the
    // title moved, the person is surfaced again instead of being re-pointed.
    if (confirmedTitle && normalizeTitle(title) !== normalizeTitle(confirmedTitle)) {
      return { ...base, status: "needs_review", reason: "Job title changed since this profile was confirmed" };
    }
    // The taxonomy itself moved under a confirmed profile.
    if (mapping && ((suggestedTier && suggestedTier !== tierId) || (suggestedTrack && suggestedTrack !== trackId))) {
      return { ...base, status: "needs_review", reason: "The title mapping now points at a different profile" };
    }
    return { ...base, status: "confirmed", reason: "" };
  }

  if (!title && !tierId && !trackId) {
    return { ...base, status: "unassigned", reason: "No job title on this person" };
  }
  if (mapping) {
    return { ...base, status: "suggested", reason: "Suggested from the job title" };
  }
  return { ...base, status: "needs_review", reason: "This job title is not mapped to a role profile" };
}

/** Fields written when an administrator confirms a profile. */
export function confirmationPayload(
  target: any,
  tierId: string,
  trackId: string,
  actorEmail: string
) {
  return {
    role_tier: tierId || "",
    role_track: trackId || "",
    role_alignment_status: "confirmed",
    role_alignment_confirmed_title: String(target?.current_role || target?.data?.current_role || "").trim(),
    role_alignment_confirmed_by: actorEmail || "",
    role_alignment_confirmed_at: new Date().toISOString(),
    profile_source: "manual",
  };
}