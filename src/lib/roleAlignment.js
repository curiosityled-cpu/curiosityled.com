/**
 * Client-side view of a person's role alignment. Mirrors the server derivation in
 * base44/shared/roleAlignment.ts so a screen can show the same status without a
 * round trip.
 */

const normalize = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");

const findMapping = (taxonomy, title) => {
  const wanted = normalize(title);
  if (!wanted) return null;
  return (
    (taxonomy?.title_mappings || []).find((m) => normalize(m.title) === wanted) || null
  );
};

const read = (user, key) => String(user?.[key] ?? user?.data?.[key] ?? "").trim();

export function deriveAlignment(user, taxonomy) {
  const title = read(user, "current_role");
  const tierId = read(user, "role_tier");
  const trackId = read(user, "role_track");
  const stored = read(user, "role_alignment_status");
  const confirmedTitle = read(user, "role_alignment_confirmed_title");

  const mapping = findMapping(taxonomy || {}, title);
  const suggestedTier = mapping?.tier_id || "";
  const suggestedTrack = mapping?.track_id || "";

  const base = {
    title,
    tier_id: tierId,
    track_id: trackId,
    suggested_tier_id: suggestedTier,
    suggested_track_id: suggestedTrack,
    confirmed_title: confirmedTitle,
    confirmed_by: read(user, "role_alignment_confirmed_by"),
    confirmed_at: read(user, "role_alignment_confirmed_at"),
  };

  if (stored === "confirmed") {
    if (confirmedTitle && normalize(title) !== normalize(confirmedTitle)) {
      return { ...base, status: "needs_review", reason: "Job title changed since this profile was confirmed" };
    }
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

/** Badge copy and colours. Class names are literal so Tailwind keeps them. */
export const ALIGNMENT_STATUS = {
  confirmed: {
    label: "Confirmed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  suggested: {
    label: "Suggested",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  needs_review: {
    label: "Needs review",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  unassigned: {
    label: "No profile",
    className: "bg-gray-100 text-gray-600 border-gray-200",
  },
};

export const statusMeta = (status) => ALIGNMENT_STATUS[status] || ALIGNMENT_STATUS.unassigned;

export const labelFor = (values, id) => (values || []).find((v) => v.id === id)?.label || "";

/** Human summary of a role profile, e.g. "Tier 3 — Team Lead · Client". */
export function profileSummary(taxonomy, tierId, trackId) {
  const parts = [labelFor(taxonomy?.tiers, tierId), labelFor(taxonomy?.tracks, trackId)].filter(Boolean);
  return parts.join(" · ");
}