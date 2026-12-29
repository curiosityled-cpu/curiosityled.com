import React from "react";
import { Plus, Star } from "lucide-react";
import ExperienceTile from "@/components/journey-home/ExperienceTile";
import HomeRow from "@/components/journey-home/HomeRow";
import {
  DevEmpty,
  DevRowsSkeleton,
  SectionButton,
  SectionLink,
} from "@/components/development-home/DevSection";

/** Experiences, as their own shelf — coaching, stretch projects and more. */
export default function ExperienceRows({
  experiences,
  loading,
  showCompleted,
  onToggleCompleted,
  onLog,
  onEdit,
  onDelete,
  onAdopt,
}) {
  return (
    <HomeRow
      title="Experiences"
      subtitle="Coaching, stretch projects, mentorship and more."
      actions={
        <>
          <SectionLink onClick={onToggleCompleted}>
            {showCompleted ? "Show active" : "Show completed"}
          </SectionLink>
          <SectionButton onClick={onLog}>
            <Plus className="h-3.5 w-3.5" /> Log experience
          </SectionButton>
        </>
      }
    >
      {loading ? (
        <div className="w-full">
          <DevRowsSkeleton />
        </div>
      ) : experiences.length === 0 ? (
        <div className="w-full">
          <DevEmpty
            icon={Star}
            title={showCompleted ? "No completed experiences yet" : "No active experiences"}
            text="Log coaching, stretch projects, mentorship and more."
            action={
              !showCompleted ? (
                <SectionButton onClick={onLog}>
                  <Plus className="h-3.5 w-3.5" /> Log experience
                </SectionButton>
              ) : null
            }
          />
        </div>
      ) : (
        experiences.map((exp) => (
          <ExperienceTile
            key={exp.id}
            exp={exp}
            onEdit={onEdit}
            onDelete={onDelete}
            onAdopt={onAdopt}
          />
        ))
      )}
    </HomeRow>
  );
}