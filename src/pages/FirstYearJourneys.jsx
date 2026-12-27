import React, { useEffect, useState } from "react";
import { PROFILES } from "@/lib/firstYearJourneys";
import FirstYearHero from "@/components/first-year/FirstYearHero";
import ProfileSwitcher from "@/components/first-year/ProfileSwitcher";
import ProfileContext from "@/components/first-year/ProfileContext";
import SupportLegend from "@/components/first-year/SupportLegend";
import PhaseRail from "@/components/first-year/PhaseRail";
import PhasePanel from "@/components/first-year/PhasePanel";
import DemoNotes from "@/components/first-year/DemoNotes";

export default function FirstYearJourneys() {
  const [profileId, setProfileId] = useState(PROFILES[0].id);
  const [phaseIndex, setPhaseIndex] = useState(0);

  const profile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0];

  useEffect(() => {
    document.title = "Curiosity Led — The first year";
    return () => {
      document.title = "Curiosity Led";
    };
  }, []);

  const handleProfileChange = (id) => {
    setProfileId(id);
    setPhaseIndex(0);
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <FirstYearHero />

      <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-10 md:px-8">
        <ProfileSwitcher
          profiles={PROFILES}
          value={profileId}
          onChange={handleProfileChange}
        />

        <ProfileContext profile={profile} />

        <SupportLegend />

        <PhaseRail value={phaseIndex} onChange={setPhaseIndex} />

        <PhasePanel
          profile={profile}
          phaseIndex={phaseIndex}
          onPhaseChange={setPhaseIndex}
        />

        <DemoNotes profile={profile} />
      </main>
    </div>
  );
}