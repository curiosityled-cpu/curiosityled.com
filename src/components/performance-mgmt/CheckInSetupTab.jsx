/**
 * CheckInSetupTab — admin surface for defining custom KPI questions that
 * appear in daily check-ins (morning/evening). Tenant-scoped, with optional
 * role targeting, response types (number, text, scale 1-5, yes/no), ordering,
 * required toggle, and active toggle.
 *
 * Lives in Performance Manager as the "Check-In Setup" tab.
 */
import React, { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/components/useAuth";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Loader2,
  Hash,
  Type,
  BarChart3,
  ToggleLeft,
  AlertCircle,
  Sparkles,
  ListChecks,
  Users,
} from "lucide-react";
import CheckInLookbackSetting from "@/components/performance-mgmt/CheckInLookbackSetting";
import CheckInScheduleCard from "@/components/performance-mgmt/CheckInScheduleCard";
import CheckInRhythmCard from "@/components/performance-mgmt/CheckInRhythmCard";
import SendCheckInsCard from "@/components/performance-mgmt/SendCheckInsCard";
import DefaultMeasuresCard from "@/components/performance-mgmt/DefaultMeasuresCard";
import AudienceSelector from "@/components/checkin/AudienceSelector";
import CheckInQuestionList from "@/components/performance-mgmt/checkin/CheckInQuestionList";

const RESPONSE_TYPES = [
  { value: "number", label: "Number", icon: Hash, hint: "Numeric entry (e.g. 42)" },
  { value: "text", label: "Short text", icon: Type, hint: "Free-text answer" },
  { value: "scale_1_5", label: "Scale 1–5", icon: BarChart3, hint: "Same 1–5 picker as the measures" },
  { value: "yes_no", label: "Yes / No", icon: ToggleLeft, hint: "Binary toggle" },
  { value: "anchored_choices", label: "Anchored choices", icon: ListChecks, hint: "Fixed list of labeled options" },
];

const FRONTLINE_STAFF_ROLE = "Frontline staff";

const ROLE_OPTIONS = [
  { value: "__all__", label: "All roles" },
  { value: "User Level 1", label: "User Level 1" },
  { value: "User Level 2", label: "User Level 2" },
  { value: "Admin Level 1", label: "Admin Level 1" },
  { value: "Admin Level 2", label: "Admin Level 2" },
  { value: "Super Administrator", label: "Super Administrator" },
  { value: "Partner Business Administrator", label: "Partner Business Administrator" },
  { value: "Platform Admin", label: "Platform Admin" },
  { value: "Analyst", label: "Analyst" },
  { value: "Leadership Coach", label: "Leadership Coach" },
  { value: "Consultant", label: "Consultant" },
  // Frontline staff are not app users, so they carry no app role — this value
  // targets the staff roster instead.
  { value: FRONTLINE_STAFF_ROLE, label: "Frontline staff" },
];

const APPLIES_OPTIONS = [
  { value: "both", label: "Both morning & evening" },
  { value: "morning", label: "Morning only" },
  { value: "evening", label: "Evening only" },
];

function slugify(text) {
  return (text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

const emptyForm = {
  title: "",
  question_key: "",
  response_type: "number",
  unit_label: "",
  anchored_choices_options: "",
  target_role: "",
  target_tiers: [],
  target_tracks: [],
  target_titles: [],
  applies_to: "both",
  is_required: false,
  display_order: 0,
  is_active: true,
  is_ai_generated: false,
  ai_topic: "",
  is_ic_fixed: false,
};

export default function CheckInSetupTab({ user }) {
  const { user: authUser } = useAuth();
  const currentUser = user || authUser;
  // The organisation this screen is configuring, decided server-side. A platform
  // or partner administrator acting on another client must edit *that* client's
  // questions, so this — not the user's own client field — is the scope.
  const activeClientId = useActiveClientId();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [aiAssistTopic, setAiAssistTopic] = useState("");
  const [aiAssistLoading, setAiAssistLoading] = useState(false);
  // Client-defined tiers/tracks and the titles present on tenant profiles, used
  // by the audience picker.
  const [taxonomy, setTaxonomy] = useState({ tiers: [], tracks: [], title_mappings: [] });
  const [rosterTitles, setRosterTitles] = useState([]);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [all, overviewRes] = await Promise.all([
        // Scoped to the active client. Listing unfiltered returned every client's
        // questions to a platform administrator, mixing tenants into one pool.
        activeClientId
          ? base44.entities.CheckInCustomQuestion.filter(
              { client_id: activeClientId },
              { sort: "display_order", limit: 200 }
            )
          : Promise.resolve([]),
        base44.functions.invoke("getRoleTargetingOverview", {}).catch(() => null),
      ]);
      setQuestions(all?.items || all || []);
      const overview = overviewRes?.data || overviewRes;
      if (overview?.taxonomy) {
        setTaxonomy({
          tiers: overview.taxonomy.tiers || [],
          tracks: overview.taxonomy.tracks || [],
          title_mappings: overview.taxonomy.title_mappings || [],
        });
      }
      setRosterTitles(overview?.roster_titles || []);
    } catch (e) {
      setError(e.message || "Could not load questions");
    } finally {
      setLoading(false);
    }
  }, [activeClientId]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      display_order: questions.length,
    });
    setAiAssistTopic("");
    setFormError(null);
    setDialogOpen(true);
  };

  const handleAiAssist = async () => {
    if (!aiAssistTopic.trim()) return;
    setAiAssistLoading(true);
    setFormError(null);
    try {
      const res = await base44.functions.invoke("aiCheckInQuestion", {
        action: "suggest",
        topic: aiAssistTopic.trim(),
        response_type: form.response_type,
      });
      const s = res.data?.suggestion;
      if (s?.title) {
        setForm((f) => ({
          ...f,
          title: s.title,
          response_type: s.response_type || f.response_type,
          unit_label:
            s.response_type === "number"
              ? s.unit_label || f.unit_label
              : "",
          question_key: f.question_key || slugify(s.title),
        }));
      }
    } catch (e) {
      setFormError(e.message || "AI assist failed");
    } finally {
      setAiAssistLoading(false);
    }
  };

  const openEdit = (q) => {
    setEditingId(q.id);
    setForm({
      title: q.title || "",
      question_key: q.question_key || "",
      response_type: q.response_type || "number",
      unit_label: q.unit_label || "",
      anchored_choices_options: (q.anchored_choices_options || []).join("\n"),
      target_role: q.target_role || "",
      target_tiers: q.target_tiers || [],
      target_tracks: q.target_tracks || [],
      target_titles: q.target_titles || [],
      applies_to: q.applies_to || "both",
      is_required: !!q.is_required,
      display_order: q.display_order ?? 0,
      is_active: q.is_active !== false,
      is_ai_generated: !!q.is_ai_generated,
      ai_topic: q.ai_topic || "",
      is_ic_fixed: !!q.is_ic_fixed,
    });
    setAiAssistTopic("");
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setFormError("Question text is required.");
      return;
    }
    if (form.is_ai_generated && !form.ai_topic.trim()) {
      setFormError("Enter a daily topic for AI-generated questions.");
      return;
    }
    const key = form.question_key.trim() || slugify(form.title);
    if (!key) {
      setFormError("Could not generate a question key from the title.");
      return;
    }
    setFormError(null);
    // A question belongs to one organisation. Without an active client there is
    // no tenant to save it against, so refuse rather than create an orphan that
    // no tenant can see.
    if (!editingId && !activeClientId) {
      setFormError("Select a client before adding a question.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      question_key: key,
      response_type: form.response_type,
      unit_label: form.response_type === "number" ? (form.unit_label || "").trim() : "",
      anchored_choices_options:
        form.response_type === "anchored_choices"
          ? (form.anchored_choices_options || "")
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      target_role: form.target_role || "",
      target_tiers: form.target_tiers || [],
      target_tracks: form.target_tracks || [],
      target_titles: form.target_titles || [],
      applies_to: form.applies_to,
      is_required: form.is_required,
      display_order: Number(form.display_order) || 0,
      is_active: form.is_active,
      is_ai_generated: form.is_ai_generated,
      ai_topic: form.is_ai_generated ? form.ai_topic.trim() : "",
      is_ic_fixed: form.is_ic_fixed,
    };
    try {
      if (editingId) {
        await base44.entities.CheckInCustomQuestion.update(editingId, payload);
      } else {
        await base44.entities.CheckInCustomQuestion.create({
          ...payload,
          client_id: activeClientId || "",
          created_by_email: currentUser?.email || "",
        });
      }
      setDialogOpen(false);
      await loadQuestions();
    } catch (e) {
      setFormError(e.message || "Could not save question");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q) => {
    if (!window.confirm(`Delete "${q.title}"?`)) return;
    try {
      await base44.entities.CheckInCustomQuestion.delete(q.id);
      await loadQuestions();
    } catch (e) {
      setError(e.message || "Could not delete question");
    }
  };

  const toggleActive = async (q) => {
    try {
      await base44.entities.CheckInCustomQuestion.update(q.id, {
        is_active: !q.is_active,
      });
      setQuestions((prev) =>
        prev.map((x) => (x.id === q.id ? { ...x, is_active: !q.is_active } : x))
      );
    } catch (e) {
      setError(e.message || "Could not update question");
    }
  };

  // Reorder within the list the admin is actually looking at. `scopeIds` is the
  // ordered set of questions in the selected role (or shared/org-wide group), so
  // moving up swaps with the neighbour the admin can see rather than with a
  // question belonging to another role.
  const move = async (q, dir, scopeIds = null) => {
    const sorted = [...questions].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
    const indexOf = (x) => sorted.findIndex((s) => s.id === x.id);
    let neighbour;
    if (Array.isArray(scopeIds) && scopeIds.length > 0) {
      const scope = scopeIds
        .map((id) => sorted.find((x) => x.id === id))
        .filter(Boolean);
      const idx = scope.findIndex((x) => x.id === q.id);
      neighbour = scope[idx + dir];
    } else {
      neighbour = sorted[indexOf(q) + dir];
    }
    if (!neighbour) return;

    const aOrder = q.display_order ?? indexOf(q);
    const bOrder = neighbour.display_order ?? indexOf(neighbour);
    try {
      await base44.entities.CheckInCustomQuestion.bulkUpdate([
        // Equal stored orders would make the swap a no-op, so nudge the moved
        // question past its neighbour in the requested direction.
        {
          id: q.id,
          display_order: aOrder === bOrder ? bOrder + dir : bOrder,
        },
        { id: neighbour.id, display_order: aOrder },
      ]);
      await loadQuestions();
    } catch (e) {
      setError(e.message || "Could not reorder");
    }
  };

  // Every title an admin could target: the titles people and staff actually
  // carry, plus the titles defined in Role Profiles (mapped titles stay
  // selectable even when nobody holds them yet).
  const titleOptions = (() => {
    const seen = new Map();
    [...rosterTitles, ...(taxonomy.title_mappings || [])].forEach((t) => {
      const title = String((typeof t === "string" ? t : t?.title) || "").trim();
      if (title && !seen.has(title.toLowerCase())) seen.set(title.toLowerCase(), title);
    });
    return [...seen.values()]
      .sort((a, b) => a.localeCompare(b))
      .map((title) => ({ title }));
  })();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-[#0202ff]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <CheckInScheduleCard />
      <CheckInRhythmCard />
      <CheckInLookbackSetting />
      <DefaultMeasuresCard />
      <SendCheckInsCard user={currentUser} />
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Custom check-in questions</h2>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
            Add KPI or operational questions to your daily check-ins. Questions appear
            after the standard measures for everyone in your organization, optionally
            filtered by role.
          </p>
        </div>
        <Button
          onClick={openAdd}
          className="bg-[#0202ff] hover:bg-[#0101dd] text-xs"
          size="sm"
        >
          <Plus className="w-3.5 h-3.5 mr-1" /> Add question
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {questions.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
              <Plus className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No custom questions yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add questions like “How many loads did you complete today?” to capture
              operational KPIs alongside the wellbeing check-in.
            </p>
            <Button
              onClick={openAdd}
              className="bg-[#0202ff] hover:bg-[#0101dd] text-xs mt-4"
              size="sm"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add your first question
            </Button>
          </CardContent>
        </Card>
      ) : (
        <CheckInQuestionList
          questions={questions}
          taxonomy={taxonomy}
          onMove={move}
          onToggleActive={toggleActive}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Add / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit question" : "Add a custom check-in question"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* AI Assist */}
            <div className="rounded-lg border border-[#0202ff]/20 bg-[#0202ff]/5 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#0202ff]" />
                <p className="text-xs font-medium text-foreground">AI Assist</p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Describe what you want to ask about, and AI will draft the question, pick a response type, and suggest a unit.
              </p>
              <div className="flex gap-2">
                <Input
                  value={aiAssistTopic}
                  onChange={(e) => setAiAssistTopic(e.target.value)}
                  placeholder="e.g. warehouse loads completed per shift"
                  className="text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAiAssist}
                  disabled={aiAssistLoading || !aiAssistTopic.trim()}
                  className="flex-shrink-0"
                >
                  {aiAssistLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 mr-1" />
                  )}
                  Draft
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                {form.is_ai_generated ? "Question label (setup)" : "Question text"}
              </Label>
              <Textarea
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    title: e.target.value,
                    question_key: f.question_key || slugify(e.target.value),
                  }))
                }
                placeholder={
                  form.is_ai_generated
                    ? "Daily safety check (shown in setup)"
                    : "How many loads did you complete today?"
                }
                rows={2}
                className="text-sm resize-none"
              />
              {form.is_ai_generated && (
                <p className="text-[11px] text-muted-foreground">
                  Users see a fresh AI-generated question each day from the topic below. This label is for the setup list and fallback.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#0202ff]" />
                  Regenerate daily with AI
                </p>
                <p className="text-[11px] text-muted-foreground">
                  AI writes a fresh question each day from a topic, just like the standard check-in measures.
                </p>
              </div>
              <Switch
                checked={form.is_ai_generated}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, is_ai_generated: v }))
                }
              />
            </div>

            {form.is_ai_generated && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Daily topic</Label>
                <Textarea
                  value={form.ai_topic}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, ai_topic: e.target.value }))
                  }
                  placeholder="e.g. safety near-misses observed on the warehouse floor"
                  rows={2}
                  className="text-sm resize-none"
                />
                <p className="text-[11px] text-muted-foreground">
                  The AI generates a new question each day from this topic, varied day to day.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Response type</Label>
                <Select
                  value={form.response_type}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, response_type: v }))
                  }
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESPONSE_TYPES.map((r) => {
                      const Icon = r.icon;
                      return (
                        <SelectItem key={r.value} value={r.value}>
                          <span className="flex items-center gap-2">
                            <Icon className="w-3.5 h-3.5" />
                            {r.label}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applies to</Label>
                <Select
                  value={form.applies_to}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, applies_to: v }))
                  }
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLIES_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.response_type === "number" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Unit label (optional)
                </Label>
                <Input
                  value={form.unit_label}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, unit_label: e.target.value }))
                  }
                  placeholder="loads, calls, tickets…"
                  className="text-sm"
                />
              </div>
            )}

            {form.response_type === "anchored_choices" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Choice options (one per line)
                </Label>
                <Textarea
                  value={form.anchored_choices_options}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      anchored_choices_options: e.target.value,
                    }))
                  }
                  placeholder={"None\nLess than half\nAbout half\nMost, but not all\nAll\nMore than planned\nWork was unavailable or blocked"}
                  rows={6}
                  className="text-sm resize-none font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Users pick one option from this list. Order matters — options
                  appear in the order listed above.
                </p>
              </div>
            )}

            <AudienceSelector
              tiers={taxonomy.tiers}
              tracks={taxonomy.tracks}
              titles={titleOptions}
              value={{
                target_tiers: form.target_tiers,
                target_tracks: form.target_tracks,
                target_titles: form.target_titles,
              }}
              onChange={(audience) =>
                setForm((f) => ({
                  ...f,
                  target_tiers: audience.target_tiers,
                  target_tracks: audience.target_tracks,
                  target_titles: audience.target_titles,
                }))
              }
            />

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Target User Roles</Label>
              <Select
                value={form.target_role || "__all__"}
                onValueChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    target_role: v === "__all__" ? "" : v,
                  }))
                }
              >
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">
                Only users with this role will see the question. “Frontline staff”
                targets everyone on your staff roster. Leave on “All roles” for
                everyone in the organization.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Required</p>
                <p className="text-[11px] text-muted-foreground">
                  User must answer to complete the check-in
                </p>
              </div>
              <Switch
                checked={form.is_required}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, is_required: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-[11px] text-muted-foreground">
                  Show this question in check-ins now
                </p>
              </div>
              <Switch
                checked={form.is_active}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, is_active: v }))
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5 text-amber-600" />
                  Fixed operational question
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Marks this as one of the fixed operational questions in a
                  frontline (IC) check-in, distinguishing it from AI-generated
                  wellbeing questions. Informational only — does not change
                  which check-ins it appears in.
                </p>
              </div>
              <Switch
                checked={form.is_ic_fixed}
                onCheckedChange={(v) =>
                  setForm((f) => ({ ...f, is_ic_fixed: v }))
                }
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-[#0202ff] hover:bg-[#0101dd]"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : editingId ? (
                "Save changes"
              ) : (
                "Add question"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}