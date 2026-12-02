import React, { useEffect } from "react";
import { MousePointerClick } from "lucide-react";
import DemoBar from "@/components/explore/demo/DemoBar";
import DemoFlag from "@/components/explore/demo/DemoFlag";
import AppFrame from "@/components/explore/demo/AppFrame";
import NarrationBubble from "@/components/explore/demo/NarrationBubble";
import WalkthroughOutcome from "@/components/explore/demo/WalkthroughOutcome";
import TeamsScreen from "@/components/explore/demo/screens/TeamsScreen";
import useDemoRun from "@/components/explore/demo/useDemoRun";
import { SCREENS } from "@/components/explore/demo/screens";
import useNarration from "@/hooks/useNarration";

/** A Teams notification arriving over the app screen — the third Teams surface. */
function TeamsCallout({ callout }) {
  return (
    <div className="mb-4 ml-auto w-full max-w-sm rounded-xl border border-[#e1dfdd] bg-white p-3 shadow-lg">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-[#5b5fc7] text-[9px] font-bold text-white">
          T
        </span>
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#616161]">
          {callout.from}
        </p>
        <span className="ml-auto text-[10px] text-[#9a9a9a]">now</span>
      </div>
      <p className="mt-1.5 text-[12px] font-semibold text-[#242424]">{callout.title}</p>
      <p className="mt-0.5 text-[11.5px] leading-[1.45] text-[#616161]">{callout.body}</p>
    </div>
  );
}

/**
 * The product name is spelled "Atreus" on screen and pronounced "Ah-tray-us",
 * so the voice gets a phonetic copy while the text keeps the real spelling.
 */
const spoken = (text) => String(text || "").replace(/\bAtreus\b/g, "Ah-tray-us");

/**
 * One run: the visitor presses the control the narration names, on the real
 * screen, until the outcome is reached. Back, restart and exit live in the bar.
 */
export default function WalkthroughRun({ prototype, outcome, steps, onExit, onAnother, onPrototype }) {
  const total = steps.length;
  const { index, next, back, reset, atEnd } = useDemoRun(total);
  const narration = useNarration();

  const step = steps[Math.min(index, total - 1)];

  useEffect(() => {
    if (atEnd || !step) return;
    narration.speak(spoken(step.narration));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, atEnd]);

  const restart = () => {
    narration.stop();
    reset();
  };

  const stepBack = () => {
    narration.stop();
    back();
  };

  if (atEnd || !step) {
    return (
      <WalkthroughOutcome
        prototype={prototype}
        outcome={outcome}
        steps={steps}
        onRestart={restart}
        onAnother={onAnother}
        onPrototype={onPrototype}
      />
    );
  }

  const isTeams = step.surface === "teams";
  const screen = isTeams ? null : SCREENS[step.screen];
  const Screen = screen?.component;
  const advance = () => {
    narration.stop();
    next();
  };

  return (
    <div className="min-h-screen bg-background">
      <DemoBar
        prototype={prototype}
        step={step}
        index={index}
        total={total}
        onBack={stepBack}
        onRestart={restart}
        onExit={onExit}
      />

      {isTeams ? (
        <div>
          <TeamsScreen
            variant={step.variant}
            activeAction={step.action?.id}
            onAction={advance}
            onInert={() => {}}
          />
          {step.flag && (
            <div className="mx-auto max-w-5xl px-2 sm:px-6">
              <div className="rounded-xl bg-[#fafafa] p-2">
                <DemoFlag level={step.flag.level} text={step.flag.text} className="mt-0" />
              </div>
            </div>
          )}
        </div>
      ) : (
        <AppFrame nav={screen?.nav} canvas={screen?.canvas}>
          {step.callout && <TeamsCallout callout={step.callout} />}
          {Screen && (
            <Screen
              step={step}
              activeAction={step.action?.id}
              onAction={advance}
              onInert={() => {}}
            />
          )}
          {step.flag && <DemoFlag level={step.flag.level} text={step.flag.text} />}
        </AppFrame>
      )}

      <NarrationBubble
        text={step.narration}
        caption={`${prototype.label} · ${step.beat || step.feature}`}
        speaking={narration.speaking}
        voiceOn={narration.voiceOn}
        supported={narration.supported}
        onReplay={() => narration.speak(spoken(step.narration))}
        onToggleVoice={() => {
          if (narration.voiceOn) narration.stop();
          narration.setVoiceOn(!narration.voiceOn);
        }}
      >
        <div className="mt-2 rounded-lg bg-[#0202ff]/[0.06] px-2.5 py-2">
          <p className="flex items-start gap-1.5 text-[11.5px] leading-[1.45] text-foreground">
            <MousePointerClick className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#0202ff]" />
            <span>
              Press <span className="font-semibold">{step.action?.label || "the highlighted control"}</span>{" "}
              on the screen.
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
    </div>
  );
}