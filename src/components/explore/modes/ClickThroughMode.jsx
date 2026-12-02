import React, { useEffect, useState } from "react";
import { MousePointerClick } from "lucide-react";
import DemoShell from "@/components/explore/demo/DemoShell";
import NarrationBubble from "@/components/explore/demo/NarrationBubble";
import DemoOutcome from "@/components/explore/demo/DemoOutcome";
import useDemoRun from "@/components/explore/demo/useDemoRun";
import { SCREENS } from "@/components/explore/demo/screens";
import useNarration from "@/hooks/useNarration";

/**
 * Mode 2 — click through it yourself. The narration says what to do; the
 * control it names is lit up on the screen, and pressing it advances.
 */
export default function ClickThroughMode({ outcome, mode, onExit, onAnother, onMode }) {
  const total = outcome.steps.length;
  const { index, next, reset, atEnd } = useDemoRun(total);
  const narration = useNarration();
  const [showHint, setShowHint] = useState(false);

  const step = outcome.steps[Math.min(index, total - 1)];
  const screen = step ? SCREENS[step.screen] : null;

  useEffect(() => {
    setShowHint(false);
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
  const actionLabel = step.action?.label || "the highlighted control";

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
      <Screen step={step} activeAction={step.action?.id} onAction={advance} />

      <NarrationBubble
        text={step.narration}
        caption={`Your turn · ${index + 1} of ${total}`}
        speaking={narration.speaking}
        voiceOn={narration.voiceOn}
        supported={narration.supported}
        onReplay={() => narration.speak(step.narration)}
        onToggleVoice={() => {
          if (narration.voiceOn) narration.stop();
          narration.setVoiceOn(!narration.voiceOn);
        }}
      >
        <div className="mt-2 rounded-lg bg-[#0202ff]/[0.06] px-2.5 py-2">
          <p className="flex items-start gap-1.5 text-[11.5px] leading-[1.45] text-foreground">
            <MousePointerClick className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#0202ff]" />
            <span>
              Press <span className="font-semibold">{actionLabel}</span> on the screen.
            </span>
          </p>
          <button
            type="button"
            onClick={advance}
            className="mt-1.5 text-[11px] font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
          >
            Or do it for me
          </button>
        </div>
      </NarrationBubble>
    </DemoShell>
  );
}