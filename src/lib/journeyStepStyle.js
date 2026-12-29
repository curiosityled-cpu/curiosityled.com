import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  MessagesSquare,
  Sparkles,
} from "lucide-react";

/**
 * Each kind of step keeps its own colour, label and icon, so a path reads by
 * shape before it is read by text. One map for every journey surface.
 */
export const STEP_STYLE = {
  resource: {
    label: "Learn",
    icon: BookOpen,
    dot: "bg-sky-500",
    ring: "border-sky-300",
    soft: "border-sky-200 bg-sky-50 text-sky-700",
  },
  course: {
    label: "Course",
    icon: GraduationCap,
    dot: "bg-indigo-500",
    ring: "border-indigo-300",
    soft: "border-indigo-200 bg-indigo-50 text-indigo-700",
  },
  module: {
    label: "Conversation",
    icon: MessagesSquare,
    dot: "bg-violet-500",
    ring: "border-violet-300",
    soft: "border-violet-200 bg-violet-50 text-violet-700",
  },
  signal: {
    label: "Reflect",
    icon: ClipboardCheck,
    dot: "bg-amber-500",
    ring: "border-amber-300",
    soft: "border-amber-200 bg-amber-50 text-amber-700",
  },
  experience: {
    label: "Experience",
    icon: Sparkles,
    dot: "bg-emerald-500",
    ring: "border-emerald-300",
    soft: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

export const stepStyle = (kind) => STEP_STYLE[kind] || STEP_STYLE.resource;