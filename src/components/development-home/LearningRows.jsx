import React from "react";
import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import CourseCard from "@/components/journey-home/CourseCard";
import HomeRow from "@/components/journey-home/HomeRow";
import { DevEmpty, DevRowsSkeleton, SectionLink } from "@/components/development-home/DevSection";

/** Courses, resources and conversations — the learner's learning shelf. */
export default function LearningRows({
  items,
  loading,
  showCompleted,
  onToggleCompleted,
  onOpen,
  onMarkComplete,
  busyId,
}) {
  return (
    <HomeRow
      title="Courses"
      subtitle="Assigned courses, resources and conversations."
      actions={
        <>
          <Link
            to="/LearningLibrary"
            className="text-xs font-bold text-[var(--pf-accent)] transition-colors hover:text-[#E1A45E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]"
          >
            Course library
          </Link>
          <SectionLink onClick={onToggleCompleted}>
            {showCompleted ? "Show active" : "Show completed"}
          </SectionLink>
        </>
      }
    >
      {loading ? (
        <div className="w-full">
          <DevRowsSkeleton />
        </div>
      ) : items.length === 0 ? (
        <div className="w-full">
          <DevEmpty
            icon={GraduationCap}
            title={showCompleted ? "Nothing completed yet" : "Nothing assigned right now"}
            text="When your program team assigns a course, resource or conversation it lands here."
            action={
              <Link
                to="/LearningLibrary"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3B7890] bg-[#3B7890] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#2f6379]"
              >
                Browse the course library
              </Link>
            }
          />
        </div>
      ) : (
        items.map((item) => (
          <CourseCard
            key={item.id}
            item={item}
            onOpen={onOpen}
            onMarkComplete={onMarkComplete}
            busy={busyId === item.id}
          />
        ))
      )}
    </HomeRow>
  );
}