import React from "react";
import { Layers, Plus } from "lucide-react";
import JourneyCard from "@/components/journey-home/JourneyCard";
import HomeRow from "@/components/journey-home/HomeRow";
import { DevEmpty, SectionButton } from "@/components/development-home/DevSection";

/** Journeys, as their own shelf on the Journey Home. */
export default function JourneyPreviewRow({
  items,
  onOpen,
  onEdit,
  onDelete,
  canManage,
  onNewJourney,
}) {
  const manage = (item, handler) => (canManage && !canManage(item) ? undefined : handler);

  return (
    <HomeRow
      title="Journeys"
      subtitle="Multi-step paths — resume where you left off."
      actions={
        <SectionButton onClick={onNewJourney}>
          <Plus className="h-3.5 w-3.5" /> New journey
        </SectionButton>
      }
    >
      {items.length === 0 ? (
        <div className="w-full">
          <DevEmpty
            icon={Layers}
            title="No journeys yet"
            text="Journeys combine coaching, projects and learning into one path. Create one, or wait for your program team to assign one."
            action={
              <SectionButton onClick={onNewJourney}>
                <Plus className="h-3.5 w-3.5" /> New journey
              </SectionButton>
            }
          />
        </div>
      ) : (
        items.map((item) => (
          <div key={item.id} className="w-[300px] flex-shrink-0 snap-start">
            <JourneyCard
              item={item}
              onOpen={onOpen}
              onEdit={manage(item, onEdit)}
              onDelete={manage(item, onDelete)}
            />
          </div>
        ))
      )}
    </HomeRow>
  );
}