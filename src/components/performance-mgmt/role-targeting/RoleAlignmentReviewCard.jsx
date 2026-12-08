import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, Loader2, Users, AlertTriangle } from "lucide-react";
import { statusMeta } from "@/lib/roleAlignment";

const NONE = "none";

/**
 * RoleAlignmentReviewCard — the people whose role profile is not confirmed yet.
 * "Suggested" rows already match their job title and need one click; "Needs
 * review" rows have no mapped title, so the administrator picks a profile.
 */
export default function RoleAlignmentReviewCard({ alignment, taxonomy, onConfirm, onConfirmAll, busyKey }) {
  const queue = alignment?.queue || [];
  const counts = alignment?.counts || {};
  const [picks, setPicks] = useState({});

  const pickFor = (person) => picks[person.email] || {
    tier_id: person.suggested_tier_id || person.tier_id || "",
    track_id: person.suggested_track_id || person.track_id || "",
  };

  const setPick = (email, patch) =>
    setPicks((prev) => ({ ...prev, [email]: { ...(prev[email] || {}), ...patch } }));

  const suggestedCount = counts.suggested || 0;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0202ff]" /> Role alignment
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
            Everyone should sit on a confirmed role profile. Suggested matches follow the job title
            and need one click; anything unmapped needs a profile chosen.
          </p>
        </div>
        {suggestedCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            onClick={onConfirmAll}
            disabled={!!busyKey}
          >
            {busyKey === "all" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5 mr-1" />
            )}
            Confirm {suggestedCount} suggested
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
        {[
          { label: "Confirmed", value: counts.confirmed || 0, tone: "text-emerald-600" },
          { label: "Suggested", value: counts.suggested || 0, tone: "text-blue-600" },
          { label: "Needs review", value: counts.needs_review || 0, tone: "text-amber-600" },
          { label: "No profile", value: counts.unassigned || 0, tone: "text-muted-foreground" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border px-3 py-2">
            <p className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground">
              {stat.label}
            </p>
            <p className={`text-lg font-bold ${stat.tone}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {queue.length === 0 ? (
        <p className="text-xs text-muted-foreground mt-3">
          Everyone in this organisation has a confirmed role profile.
        </p>
      ) : (
        <div className="mt-3 divide-y divide-border">
          {queue.map((person) => {
            const meta = statusMeta(person.status);
            const pick = pickFor(person);
            const busy = busyKey === person.email;
            return (
              <div key={person.email || person.id} className="py-2.5 flex items-center gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate">
                    {person.name || person.email}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {person.title || "No job title"}
                    {person.status === "needs_review" && person.reason ? ` · ${person.reason}` : ""}
                  </p>
                </div>

                <span className={`inline-flex items-center px-1.5 py-0 rounded text-[10px] font-medium border ${meta.className}`}>
                  {person.status === "needs_review" && <AlertTriangle className="w-2.5 h-2.5 mr-1" />}
                  {meta.label}
                </span>

                <div className="flex items-center gap-1.5">
                  <Select
                    value={pick.tier_id || NONE}
                    onValueChange={(value) => setPick(person.email, { tier_id: value === NONE ? "" : value })}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                      <SelectValue placeholder="Tier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No tier</SelectItem>
                      {(taxonomy?.tiers || []).map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={pick.track_id || NONE}
                    onValueChange={(value) => setPick(person.email, { track_id: value === NONE ? "" : value })}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                      <SelectValue placeholder="Track" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No track</SelectItem>
                      {(taxonomy?.tracks || []).map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-[#0202ff] hover:bg-[#0101dd]"
                    disabled={busy || (!pick.tier_id && !pick.track_id)}
                    onClick={() => onConfirm(person, pick)}
                  >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Confirm"}
                  </Button>
                </div>
              </div>
            );
          })}
          {alignment?.total_pending > queue.length && (
            <p className="text-[11px] text-muted-foreground pt-2">
              Showing {queue.length} of {alignment.total_pending} people waiting for alignment.
            </p>
          )}
        </div>
      )}

      {queue.length > 0 && (
        <p className="text-[11px] text-muted-foreground mt-2">
          A title that is not mapped can be mapped once for everyone under Title mapping above.
        </p>
      )}
    </div>
  );
}