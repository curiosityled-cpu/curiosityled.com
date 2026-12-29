import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Download, Loader2, Medal } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { downloadCertificate } from "@/components/learning/certificate/downloadCertificate";

const asArray = (value) => (Array.isArray(value) ? value : value?.items || []);

/**
 * The journey's rewards: the certificate it leads to and the medals already
 * earned. Nothing is awarded here — both come from records the platform holds.
 */
export default function JourneyRewards({ journeyId, isComplete }) {
  const { user } = useAuth();
  const email = user?.email || user?.data?.email;
  const [certificate, setCertificate] = useState(null);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!email) {
      setLoading(false);
      return undefined;
    }
    (async () => {
      try {
        const [certRows, badgeRows, templates] = await Promise.all([
          base44.entities.LearningCertificate
            .filter({ user_email: email, journey_id: journeyId }, "-issued_date")
            .catch(() => []),
          base44.entities.UserBadge.filter({ user_email: email }, "-earned_date", 30).catch(() => []),
          base44.entities.BadgeTemplate.list().catch(() => []),
        ]);
        if (cancelled) return;
        setCertificate(asArray(certRows)[0] || null);
        const byId = new Map(asArray(templates).map((t) => [t.id, t]));
        setBadges(
          asArray(badgeRows).map((row) => ({
            ...row,
            name: byId.get(row.badge_template_id)?.badge_name || row.description || "Medal",
            icon_url: byId.get(row.badge_template_id)?.icon_url || null,
          }))
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [email, journeyId]);

  const handleDownload = async () => {
    if (!certificate) return;
    setDownloading(true);
    try {
      await downloadCertificate(certificate, certificate.metadata?.learner_name || user?.full_name || email);
    } catch {
      toast.error("Could not download the certificate. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--pf-muted)]" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
        <h3 className="text-[13px] font-bold text-[var(--pf-text)]">Rewards</h3>
      </div>

      <div className="mt-2.5 rounded-xl border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-3 py-2.5">
        {certificate ? (
          <div className="flex items-start gap-2">
            <Award className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-300" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-bold text-[var(--pf-text)]">
                {certificate.title}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--pf-muted)]">
                {certificate.status === "revoked"
                  ? "Revoked"
                  : `Issued ${new Date(certificate.issued_date).toLocaleDateString()}`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || certificate.status === "revoked"}
              aria-label="Download certificate"
              className="rounded-md p-1 text-[var(--pf-muted)] transition-colors hover:text-[var(--pf-text)] disabled:opacity-40"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <Award className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--pf-muted)]" />
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-[var(--pf-text)]">Certificate not issued yet</p>
              <p className="mt-0.5 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
                {isComplete
                  ? "Every required step is done. It appears here once your program team issues it."
                  : "It is issued once every required step in this journey is complete."}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2.5">
        <div className="flex items-center justify-between">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--pf-muted)]">
            <Medal className="h-3 w-3" /> Medals earned
          </p>
          <Link
            to="/Achievements?tab=badges"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--pf-accent)] hover:underline"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {badges.length === 0 ? (
          <p className="mt-1.5 text-[11px] leading-[1.45] text-[var(--pf-muted)]">
            No medals yet. They are awarded as you complete learning across the platform.
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {badges.slice(0, 4).map((badge) => (
              <li
                key={badge.id}
                title={`${badge.name} · earned ${new Date(badge.earned_date).toLocaleDateString()}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pf-soft-border)] bg-[var(--pf-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--pf-text)]"
              >
                {badge.icon_url ? (
                  <img src={badge.icon_url} alt="" className="h-3.5 w-3.5 rounded object-contain" />
                ) : (
                  <Medal className="h-3 w-3 text-violet-600 dark:text-violet-300" />
                )}
                <span className="max-w-[110px] truncate">{badge.name}</span>
              </li>
            ))}
            {badges.length > 4 && (
              <li className="self-center text-[11px] text-[var(--pf-muted)]">
                +{badges.length - 4}
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}