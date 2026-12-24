import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BookOpen, GraduationCap, MessageSquare, HelpCircle, Target, Users,
  PenLine, BarChart3, Clock, Bell, BellOff, Pencil, Undo2, X,
} from "lucide-react";

const KINDS = {
  resource: { label: "Read", icon: BookOpen },
  course: { label: "Course", icon: GraduationCap },
  conversation: { label: "Conversation", icon: MessageSquare },
  knowledge_check: { label: "Check", icon: HelpCircle },
  practice: { label: "Practice", icon: Target },
  offline_experience: { label: "In person", icon: Users },
  reflection: { label: "Reflection", icon: PenLine },
  assessment: { label: "Assessment", icon: BarChart3 },
};

const BASIS = {
  library: { label: "From your library", className: "bg-green-50 text-green-800 border-green-200" },
  supplied_source: { label: "From your material", className: "bg-blue-50 text-blue-800 border-blue-200" },
  ai_suggested: { label: "Atreus's suggestion", className: "bg-amber-50 text-amber-800 border-amber-200" },
};

/**
 * One step of a proposed journey. The person can change its wording, take it
 * out, put it back, or turn its reminder on — and every one of those is a patch
 * on the draft, never a commitment.
 */
export default function JourneyStepRow({ step, busy, onPatch }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(step.title);
  const [description, setDescription] = useState(step.description || "");

  const kind = KINDS[step.kind] || KINDS.resource;
  const Icon = kind.icon;
  const basis = BASIS[step.evidence_basis] || BASIS.ai_suggested;

  const save = () => {
    onPatch(step.id, { title: title.trim() || step.title, description });
    setEditing(false);
  };

  if (step.removed) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-2">
        <span className="flex-1 truncate text-sm text-gray-500 line-through">{step.title}</span>
        <Button variant="ghost" size="sm" onClick={() => onPatch(step.id, { removed: false })} disabled={busy}>
          <Undo2 className="mr-1 h-3.5 w-3.5" />
          Put back
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gray-100">
          <Icon className="h-3.5 w-3.5 text-gray-700" />
        </div>

        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="space-y-2">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-sm" />
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="resize-none text-sm"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={save} disabled={busy} className="text-white" style={{ backgroundColor: "#0202ff" }}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500">{kind.label}</span>
                <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${basis.className}`}>
                  {basis.label}
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <Clock className="h-3 w-3" />
                  {step.duration_minutes || 30} min
                </span>
                {step.edited && <span className="text-[11px] text-gray-400">edited</span>}
              </div>
              <p className="mt-1 text-sm font-medium text-gray-900">{step.title}</p>
              {step.description && <p className="mt-1 text-sm text-gray-600">{step.description}</p>}
              {step.why && (
                <p className="mt-1.5 text-xs italic text-gray-500">Why: {step.why}</p>
              )}
            </>
          )}
        </div>

        {!editing && (
          <div className="flex flex-shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              title={step.reminder ? "Reminder on" : "Add a reminder"}
              onClick={() => onPatch(step.id, { reminder: !step.reminder })}
              disabled={busy}
            >
              {step.reminder ? <Bell className="h-3.5 w-3.5 text-[#0202ff]" /> : <BellOff className="h-3.5 w-3.5 text-gray-400" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit this step" onClick={() => setEditing(true)} disabled={busy}>
              <Pencil className="h-3.5 w-3.5 text-gray-500" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" title="Remove this step" onClick={() => onPatch(step.id, { removed: true })} disabled={busy}>
              <X className="h-3.5 w-3.5 text-gray-400" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}