import React, { useMemo, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Layers, GitBranch, Sparkles, AlertTriangle } from "lucide-react";
import useRoleTaxonomy from "@/hooks/useRoleTaxonomy";
import { deriveAlignment, statusMeta, profileSummary } from "@/lib/roleAlignment";

const OTHER = "__other__";

/**
 * RoleAlignmentFields — the one place an administrator aligns a person to a role
 * profile. The job title is chosen from the titles the organisation already uses
 * (or typed when it is genuinely new); the profile is suggested from that title
 * and the administrator confirms or corrects it.
 */
export default function RoleAlignmentFields({ user, onChange, allUsers = [] }) {
  const { tiers, tracks, loading, hasTaxonomy, taxonomy, mappingForTitle } = useRoleTaxonomy(user?.client_id);
  const state = deriveAlignment(user, taxonomy);
  const meta = statusMeta(state.status);
  const [typingTitle, setTypingTitle] = useState(false);

  const approvedTitles = useMemo(() => {
    const seen = new Map();
    const add = (raw) => {
      const title = String(raw || "").trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (!seen.has(key)) seen.set(key, title);
    };
    (taxonomy?.title_mappings || []).forEach((m) => add(m.title));
    allUsers
      .filter((u) => u.client_id === user?.client_id)
      .forEach((u) => add(u.current_role));
    // The person's own title is deliberately not added: an unmapped title must
    // fall through to the free-text field, where it is visibly awaiting a map.
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [taxonomy, allUsers, user?.client_id, user?.current_role]);

  const currentTitle = String(user?.current_role || "").trim();
  const titleInList = approvedTitles.some((t) => t.toLowerCase() === currentTitle.toLowerCase());
  const showInput = typingTitle || (!titleInList && !!currentTitle);
  const suggestedProfile = profileSummary(taxonomy, state.suggested_tier_id, state.suggested_track_id);

  const set = (patch) => onChange({ ...user, ...patch, profile_source: "manual" });

  // Picking a title the organisation has already mapped fills the profile that
  // title belongs to, so a saved person can never carry a title and a profile
  // that point at different things. An unmapped title leaves the tier and track
  // the administrator chose by hand untouched.
  const chooseTitle = (value) => {
    const mapping = mappingForTitle(value);
    set({
      current_role: value,
      ...(mapping
        ? { role_tier: mapping.tier_id || "", role_track: mapping.track_id || "" }
        : {}),
    });
  };

  return (
    <div className="md:col-span-2 rounded-lg border border-border bg-muted/40 p-4">
      <div className="flex items-center gap-2 flex-wrap">
        <Sparkles className="w-3.5 h-3.5 text-[#0202ff]" />
        <p className="text-sm font-medium text-foreground">Role alignment</p>
        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${meta.className}`}>
          {meta.label}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Decides which check-ins, learning and assignments reach this person — not their access role
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-3">
        <div className="md:col-span-2">
          <Label className="flex items-center gap-1.5 mb-2">
            <Briefcase className="w-3.5 h-3.5" /> Job title
          </Label>
          <Select
            value={showInput ? OTHER : currentTitle || undefined}
            onValueChange={(value) => {
              if (value === OTHER) {
                setTypingTitle(true);
                return;
              }
              setTypingTitle(false);
              chooseTitle(value);
            }}
            disabled={loading}
          >
            <SelectTrigger>
              <SelectValue placeholder={loading ? "Loading titles…" : "Choose a job title"} />
            </SelectTrigger>
            <SelectContent>
              {approvedTitles.map((title) => (
                <SelectItem key={title} value={title}>
                  {title}
                </SelectItem>
              ))}
              <SelectItem value={OTHER}>Enter a different title…</SelectItem>
            </SelectContent>
          </Select>
          {showInput && (
            <Input
              className="mt-2"
              value={user?.current_role || ""}
              onChange={(e) => chooseTitle(e.target.value)}
              placeholder="e.g. Head of Operations"
            />
          )}
          {!loading && !hasTaxonomy && (
            <p className="text-xs text-muted-foreground mt-1">
              No role profiles defined yet — create tiers and tracks under Role Profiles first.
            </p>
          )}
          {hasTaxonomy && state.suggested_tier_id && (
            <p className="text-xs text-muted-foreground mt-1">
              &ldquo;{currentTitle}&rdquo; is mapped to{" "}
              <span className="text-foreground font-medium">
                {profileSummary(taxonomy, state.suggested_tier_id, state.suggested_track_id)}
              </span>{" "}
              — choosing it fills this profile in.
            </p>
          )}
          {hasTaxonomy && !state.suggested_tier_id && currentTitle && (
            <p className="text-xs text-amber-700 mt-1">
              &ldquo;{currentTitle}&rdquo; is not mapped yet — map it under Role Profiles so
              everyone with it is covered at once.
            </p>
          )}
        </div>

        <div>
          <Label className="flex items-center gap-1.5 mb-2">
            <Layers className="w-3.5 h-3.5" /> Tier
          </Label>
          <Select
            value={user?.role_tier || "none"}
            onValueChange={(value) => set({ role_tier: value === "none" ? "" : value })}
            disabled={loading || tiers.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder={loading ? "Loading…" : "Not set"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not set</SelectItem>
              {tiers.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="flex items-center gap-1.5 mb-2">
            <GitBranch className="w-3.5 h-3.5" /> Track
          </Label>
          <Select
            value={user?.role_track || "none"}
            onValueChange={(value) => set({ role_track: value === "none" ? "" : value })}
            disabled={loading || tracks.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder={loading ? "Loading…" : "Not set"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not set</SelectItem>
              {tracks.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3 flex-wrap">
        <div className="text-xs text-muted-foreground space-y-0.5">
          {state.status === "suggested" && suggestedProfile && (
            <p>Suggested from the job title: <span className="text-foreground font-medium">{suggestedProfile}</span></p>
          )}
          {state.status === "needs_review" && (
            <p className="flex items-center gap-1 text-amber-700">
              <AlertTriangle className="w-3 h-3" /> {state.reason} — choose a tier or track, or map the title under Role Profiles.
            </p>
          )}
          {state.status === "unassigned" && <p>Add a job title to suggest a role profile.</p>}
          {state.status === "confirmed" && (
            <p>Saving this form confirms the profile against the job title.</p>
          )}
        </div>
        {state.status === "suggested" && (state.suggested_tier_id || state.suggested_track_id) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() =>
              set({ role_tier: state.suggested_tier_id, role_track: state.suggested_track_id })
            }
          >
            Use suggested profile
          </Button>
        )}
      </div>
    </div>
  );
}