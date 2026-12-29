import { GraduationCap, BookOpen, MessageSquare, ClipboardCheck, Briefcase } from "lucide-react";

/**
 * How each kind of journey step presents itself. Labels and tones are literal so
 * Tailwind keeps them, and every kind reads differently at a glance without
 * relying on colour alone.
 */
export const STEP_KINDS = {
  course: {
    label: "Course",
    Icon: GraduationCap,
    chip: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  resource: {
    label: "Read or task",
    Icon: BookOpen,
    chip: "border-sky-200 bg-sky-50 text-sky-800",
  },
  module: {
    label: "Guided conversation",
    Icon: MessageSquare,
    chip: "border-violet-200 bg-violet-50 text-violet-800",
  },
  signal: {
    label: "Check",
    Icon: ClipboardCheck,
    chip: "border-teal-200 bg-teal-50 text-teal-800",
  },
  experience: {
    label: "In your unit",
    Icon: Briefcase,
    chip: "border-amber-200 bg-amber-50 text-amber-900",
  },
};

export const STEP_STATUS = {
  done: { label: "Done", chip: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  open: { label: "Open now", chip: "border-[#0202ff]/25 bg-[#0202ff]/10 text-[#0202ff]" },
  locked: { label: "Not yet", chip: "border-gray-200 bg-gray-50 text-gray-600" },
};

export const kindMeta = (kind) => STEP_KINDS[kind] || STEP_KINDS.resource;
export const statusMeta = (status) => STEP_STATUS[status] || STEP_STATUS.locked;