import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useActiveClientId } from "@/components/contexts/ClientContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, X, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import CapturedGoalsEditor from "@/components/development/CapturedGoalsEditor";
import RecommendedLearningEditor from "@/components/development/RecommendedLearningEditor";
import ExperienceDocumentUpload from "@/components/development/ExperienceDocumentUpload";

const EXPERIENCE_TYPES = [
  { value: "leadership_coaching", label: "Leadership Coaching", emoji: "🎯" },
  { value: "team_coaching", label: "Team Coaching", emoji: "👥" },
  { value: "workshop", label: "Workshop", emoji: "🛠️" },
  { value: "consultation", label: "Consultation", emoji: "💬" },
  { value: "assessment", label: "Assessment", emoji: "📋" },
  { value: "stretch_project", label: "Stretch Project", emoji: "🚀" },
  { value: "leadership_opportunity", label: "Leadership Opportunity", emoji: "⭐" },
  { value: "mentorship", label: "Mentorship", emoji: "🤝" },
  { value: "conference_event", label: "Conference / Event", emoji: "🎤" },
  { value: "volunteer_leadership", label: "Volunteer Leadership", emoji: "🌱" },
  { value: "cross_functional_project", label: "Cross-Functional Project", emoji: "🔗" },
  { value: "speaking_opportunity", label: "Speaking Opportunity", emoji: "📢" },
  { value: "other", label: "Other", emoji: "💡" },
];

// Types available to coaches/consultants when logging an experience on behalf of a coachee.
// Leadership Coaches can log all five; Consultants log only Workshop, Consultation, Assessment.
const COACH_TYPE_VALUES = ["leadership_coaching", "team_coaching", "workshop", "consultation", "assessment"];
const CONSULTANT_TYPE_VALUES = ["workshop", "consultation", "assessment"];

const COMPETENCIES = [
  "Situational Intelligence",
  "Decision Making",
  "Communication",
  "Resource Management",
  "Stakeholder Management",
  "Performance Management",
];

export default function ExperienceFormModal({ open, onClose, onSaved, experience, userEmail, coachMode, coachRole }) {
  const activeClientId = useActiveClientId();
  const editing = !!experience?.id;
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "stretch_project",
    competencies: [],
    expected_impact: 5,
    planned_month: "",
    start_date: "",
    end_date: "",
    provider_or_sponsor: "",
    status: "planned",
    captured_goals: [],
    recommended_learning: [],
    documents: [],
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (experience) {
      setForm({
        title: experience.title || "",
        description: experience.description || "",
        type: experience.type || "stretch_project",
        competencies: experience.competencies || [],
        expected_impact: experience.expected_impact ?? 5,
        planned_month: experience.planned_month || "",
        start_date: experience.start_date || "",
        end_date: experience.end_date || "",
        provider_or_sponsor: experience.provider_or_sponsor || "",
        status: experience.status || "planned",
        captured_goals: experience.captured_goals || [],
        recommended_learning: experience.recommended_learning || [],
        documents: experience.documents || [],
        });
        } else {
        setForm({
        title: "", description: "", type: coachMode ? (coachRole === 'consultant' ? 'workshop' : 'leadership_coaching') : "stretch_project", competencies: [],
        expected_impact: 5, planned_month: "", start_date: "", end_date: "",
        provider_or_sponsor: "", status: "planned",
        captured_goals: [], recommended_learning: [], documents: [],
        });
        }
  }, [experience, open]);

  const toggleCompetency = (c) => {
    setForm((f) => ({
      ...f,
      competencies: f.competencies.includes(c)
        ? f.competencies.filter((x) => x !== c)
        : [...f.competencies, c],
    }));
  };

  const handleSave = async () => {
    if (!form.title) { toast.error("Please enter a title."); return; }
    if (form.competencies.length === 0) { toast.error("Please select at least one competency."); return; }
    setSaving(true);
    setSaveError(null);
    try {
      const me = await base44.auth.me();
      const email = userEmail || me?.email;
      if (!email) throw new Error("Could not determine your user account. Please refresh and try again.");
      const clientId = activeClientId || null;
      const data = { ...form, user_email: email, client_id: clientId };
      if (coachMode) data.coach_email = me?.email;
      if (editing) {
        await base44.entities.DevelopmentExperience.update(experience.id, data);
      } else {
        await base44.entities.DevelopmentExperience.create(data);
      }
      toast.success(editing ? "Experience saved!" : "Experience logged!");
      onSaved();
    } catch (err) {
      console.error("ExperienceFormModal save error:", err, JSON.stringify(err));
      setSaveError(err?.response?.data?.message || err?.message || "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, type = "text", placeholder = "") => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
      />
    </div>
  );

  // Coaches/consultants pick from a role-filtered type set; regular users see the full list.
  const allowedCoachTypes = coachRole === 'consultant' ? CONSULTANT_TYPE_VALUES : COACH_TYPE_VALUES;
  const visibleTypes = coachMode
    ? EXPERIENCE_TYPES.filter(t => allowedCoachTypes.includes(t.value) || (editing && t.value === form.type))
    : EXPERIENCE_TYPES;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Experience" : "Add Development Experience"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {field("Title *", "title", "text", "e.g. Executive Coaching with Jane Smith")}

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Type *</label>
            <div className="grid grid-cols-3 gap-2">
              {visibleTypes.map((t) => (
                <button
                  type="button"
                  key={t.value}
                  onClick={() => setForm((f) => ({ ...f, type: t.value }))}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs transition-all
                    ${form.type === t.value
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold"
                      : "border-gray-200 text-gray-600 hover:border-indigo-200"}`}
                >
                  <span className="text-lg">{t.emoji}</span>
                  <span className="leading-tight text-center">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe the experience, goals, and expected outcomes..."
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">
              Target Competencies * <span className="text-gray-400 font-normal">(select all that apply)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {COMPETENCIES.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleCompetency(c)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs transition-all
                    ${form.competencies.includes(c)
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-gray-200 text-gray-600 hover:border-indigo-300"}`}
                >
                  {form.competencies.includes(c) && <Check className="w-3 h-3" />}
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Planned Month</label>
              <input
                type="month"
                value={form.planned_month}
                onChange={(e) => setForm((f) => ({ ...f, planned_month: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {field("Start Date", "start_date", "date")}
            {field("End Date", "end_date", "date")}
          </div>

          {field("Provider / Sponsor", "provider_or_sponsor", "text", "e.g. BetterUp, Internal Manager")}

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Expected Impact <span className="text-gray-400 font-normal">(competency boost %)</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="20"
                value={form.expected_impact}
                onChange={(e) => setForm((f) => ({ ...f, expected_impact: Number(e.target.value) }))}
                className="flex-1"
              />
              <span className="text-sm font-bold text-indigo-600 w-10 text-right">+{form.expected_impact}%</span>
            </div>
          </div>

          {coachMode && (
            <>
              <CapturedGoalsEditor
                value={form.captured_goals}
                onChange={(goals) => setForm((f) => ({ ...f, captured_goals: goals }))}
              />
              <RecommendedLearningEditor
                value={form.recommended_learning}
                onChange={(items) => setForm((f) => ({ ...f, recommended_learning: items }))}
              />
            </>
          )}

          <ExperienceDocumentUpload
            value={form.documents}
            onChange={(documents) => setForm((f) => ({ ...f, documents }))}
          />

          {saveError && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {saveError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
              {editing ? "Save Changes" : "Add Experience"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}