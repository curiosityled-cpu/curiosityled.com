import React, { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import DemoShell from "@/components/explore/demo/DemoShell";
import NarrationBubble from "@/components/explore/demo/NarrationBubble";
import DemoOutcome from "@/components/explore/demo/DemoOutcome";
import useDemoRun from "@/components/explore/demo/useDemoRun";
import { SCREENS } from "@/components/explore/demo/screens";
import useNarration from "@/hooks/useNarration";

/**
 * Mode 3 — choose what happens next. Two or three plausible moves per step,
 * and the narration says whether that move actually reaches the outcome.
 */
export default function GuidedChoicesMode({ outcome, mode, onExit, onAnother, onMode }) {
  const total = outcome.steps.length;
  const { index, next, reset, atEnd } = useDemoRun(total);
  const narration = useNarration();
  const [chosen, setChosen] = useState(null);

  const step = outcome.steps[Math.min(index, total - 1)];
  const screen = step ? SCREENS[step.screen] : null;

  useEffect(() => {
    setChosen(null);
    if (atEnd || !step) return;
    narration.speak(step.narration);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, atEnd]);

  const restart = () => {
    narration.stop();
    reset();
  };

  if (atEnd || !screen) {
    return (
      <DemoOutcome
        outcome={outcome}
        mode={mode}
        onRestart={restart}
        onAnother={onAnother}
        onMode={onMode}
      />
    );
  }

  const Screen = screen.component;
  const choices = step.choices || [];

  const choose = (choice) => {
    setChosen(choice);
    narration.speak(choice.reply);
  };

  const advance = () => {
    narration.stop();
    next();
  };

  return (
    <DemoShell
      nav={screen.nav}
      outcome={outcome}
      mode={mode}
      stepIndex={index}
      total={total}
      onRestart={restart}
      onExit={onExit}
    >
      <Screen step={step} activeAction={null} />

      <NarrationBubble
        text={chosen ? chosen.reply : step.narration}
        caption={chosen ? "What that does" : `What would you do? · ${index + 1} of ${total}`}
        speaking={narration.speaking}
        voiceOn={narration.voiceOn}
        supported={narration.supported}
        onReplay={() => narration.speak(chosen ? chosen.reply : step.narration)}
        onToggleVoice={() => {
          if (narration.voiceOn) narration.stop();
          narration.setVoiceOn(!narration.voiceOn);
        }}
        action={Boolean(chosen)}
        actionLabel={index === total - 1 ? "Finish" : "Carry on"}
        onAction={advance}
      >
        {!chosen && (
          <div className="mt-2.5 space-y-1.5">
            {choices.map((choice) => (
              <button
                key={choice.label}
                type="button"
                onClick={() => choose(choice)}
                className="flex w-full items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-left text-[11.5px] font-medium text-foreground transition-colors hover:border-[#0202ff]/40 hover:bg-[#0202ff]/[0.05]"
              >
                <ArrowRight className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                {choice.label}
              </button>
            ))}
          </div>
        )}

        {chosen && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Check className="h-3 w-3 text-emerald-600" />
            You chose: {chosen.label}
          </p>
        )}
      </NarrationBubble>
    </DemoShell>
  );
}