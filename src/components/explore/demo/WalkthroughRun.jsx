import React, { useEffect, useState } from "react";
import DemoBar from "@/components/explore/demo/DemoBar";
import DemoFlag from "@/components/explore/demo/DemoFlag";
import DemoGuide from "@/components/explore/demo/DemoGuide";
import AppFrame from "@/components/explore/demo/AppFrame";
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
 * Atreus is pronounced "a-tray-us" — the A as in "above", spoken as one smooth
 * word with no pause and no stress on any syllable. It is written without the
 * dashes, because dashes make the voice pause. The screen keeps the real
 * spelling; only the voice gets the phonetic copy.
 */
const spoken = (text) =>
  String(text || "")
    .replace(/\bAtreus\b/g, "atrayus")
    // "1:1" reads as a ratio out loud; the voice says "one on one".
    .replace(/\b1:1\b/g, "1 on 1")
    // "scheduled" is often voiced as "sheduled"; the American "skedule" is wanted.
    .replace(/\bscheduled\b/gi, "skedjooled");

/**
 * One run: the visitor presses the control the guide names, on the real screen,
 * through all five acts of the storyline, until the outcome is reached.
 */
export default function WalkthroughRun({ prototype, steps, acts = [], onExit }) {
  const total = steps.length;
  const { index, next, back, jump, reset, atEnd } = useDemoRun(total);
  const narration = useNarration();
  const [hint, setHint] = useState("");

  const step = steps[Math.min(index, total - 1)];

  useEffect(() => {
    if (atEnd || !step) return;
    narration.speak(spoken(step.narration));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, atEnd]);

  useEffect(() => {
    if (!hint) return undefined;
    const timer = setTimeout(() => setHint(""), 2600);
    return () => clearTimeout(timer);
  }, [hint]);

  const restart = () => {
    narration.stop();
    setHint("");
    reset();
  };

  const stepBack = () => {
    narration.stop();
    setHint("");
    back();
  };

  if (atEnd || !step) {
    return (
      <WalkthroughOutcome
        prototype={prototype}
        steps={steps}
        onRestart={restart}
        onExit={onExit}
      />
    );
  }

  const advance = () => {
    narration.stop();
    setHint("");
    next();
  };

  const goToAct = (startIndex) => {
    narration.stop();
    setHint("");
    jump(startIndex);
  };

  const misclick = () => {
    setHint(`Not yet — press “${step.action?.label || "the lit control"}”.`);
  };

  const screen = SCREENS[step.screen];
  const Screen = screen?.component;
  const isTeams = step.surface === "teams";

  const guide = (
    <DemoGuide
      text={step.narration}
      caption={
        screen?.bare
          ? `${step.actIndex + 1} of ${acts.length}`
          : step.act === "intro"
          ? "Curiosity Led · why it exists"
          : `${prototype?.label} · ${step.beat || step.feature}`
      }
      stepLabel={step.action?.label || "the lit control"}
      speaking={narration.speaking}
      voiceOn={narration.voiceOn}
      supported={narration.supported}
      onReplay={() => narration.speak(spoken(step.narration))}
      onToggleVoice={() => {
        if (narration.voiceOn) narration.stop();
        narration.setVoiceOn(!narration.voiceOn);
      }}
      onAction={advance}
      hint={hint}
    />
  );

  const bar = (
    <DemoBar
      prototype={prototype}
      step={step}
      index={index}
      total={total}
      acts={acts}
      onBack={stepBack}
      onRestart={restart}
      onExit={onExit}
      onJump={goToAct}
    />
  );

  const screenProps = {
    step,
    activeAction: step.action?.id,
    onAction: advance,
    onInert: misclick,
  };

  // A chapter card between acts: no app chrome around it.
  if (screen?.bare) {
    return (
      <div className="min-h-screen bg-background">
        {bar}
        <div className="lead-canvas min-h-[calc(100vh-2.5rem)]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="sticky top-10 z-30">{guide}</div>
            {Screen && <Screen {...screenProps} />}
          </div>
        </div>
      </div>
    );
  }

  // The frontline worker's phone: no app chrome, because they are not in the app.
  if (screen?.chrome === false) {
    return (
      <div className="min-h-screen bg-background">
        {bar}
        <div className="sticky top-10 z-30 bg-background">{guide}</div>
        <div className="bg-muted/40">
          {Screen && <Screen {...screenProps} />}
        </div>
        {step.flag && (
          <div className="mx-auto max-w-5xl px-4 pb-6">
            <DemoFlag level={step.flag.level} text={step.flag.text} className="mt-0" />
          </div>
        )}
      </div>
    );
  }

  if (isTeams) {
    return (
      <div className="min-h-screen bg-background">
        {bar}
        <div className="sticky top-10 z-30 bg-background">{guide}</div>
        <TeamsScreen
          variant={step.variant}
          activeAction={step.action?.id}
          onAction={advance}
          onInert={misclick}
        />
        {step.flag && (
          <div className="mx-auto max-w-5xl px-2 pb-4 sm:px-6">
            <DemoFlag level={step.flag.level} text={step.flag.text} className="mt-0" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {bar}
      <AppFrame nav={screen?.nav} canvas={screen?.canvas} guide={guide}>
        {step.callout && <TeamsCallout callout={step.callout} />}
        {Screen && <Screen {...screenProps} />}
        {step.flag && <DemoFlag level={step.flag.level} text={step.flag.text} />}
      </AppFrame>
    </div>
  );
}