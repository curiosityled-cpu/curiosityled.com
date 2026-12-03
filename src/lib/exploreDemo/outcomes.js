/**
 * The storyline: four acts, walked in order, in the curated-moments framing.
 *
 * A step is one screen of the working product (or the Teams / phone surface)
 * plus one sentence of narration:
 *
 *   screen     which simulated screen to render
 *   surface    "app" (default) or "teams"
 *   variant    a state within that screen
 *   beat       the beat of the arc the step belongs to
 *   feature    the capability the step is showing
 *   action     the one control the visitor is asked to press
 *   callout    an optional Teams notification floating over the app screen
 *   flag       an inline honesty marker: { level: "pilot" | "not_built", text }
 */

/* ── Act 1 · Why Curiosity Led ────────────────────────────────────────────── */

const introWhat = {
  screen: "intro",
  variant: "what",
  beat: "Why",
  feature: "Curiosity Led",
  narration:
    "Curiosity Led is where great managers are grown, in the flow of work: the check-in before a shift, the one-to-one that has to happen anyway, the review, the next module. One thread of evidence, from a new hire's first week to the board pack.",
  action: { id: "intro-who", label: "Who it is for" },
};

const introWho = {
  screen: "intro",
  variant: "who",
  beat: "Who",
  feature: "Curiosity Led",
  narration:
    "Every app user here is a manager, from a team lead with eight reports to the HR director. The frontline is different on purpose: they are not app users. They get one message and a private link, and nothing else.",
  action: { id: "intro-helps", label: "How it helps" },
};

const introHelps = {
  screen: "intro",
  variant: "helps",
  beat: "How",
  feature: "Curiosity Led",
  narration:
    "For managers: a forty-second check-in, a brief that is already written, and practice before the hard conversation. For HR: leadership health by stage, aggregated. For a BPO: a floor of a hundred and eighty people, visible without anyone installing anything.",
  action: { id: "intro-start", label: "Start the walkthrough" },
};

/* ── Act 2 · Onboarding ───────────────────────────────────────────────────── */

const firstWelcome = {
  screen: "teams",
  surface: "teams",
  variant: "welcome",
  beat: "Signal",
  feature: "Atreus in Teams",
  narration:
    "Day one starts in Teams: one message, one week, five short modules in the order they matter.",
  action: { id: "teams-open", label: "Open week one" },
  flag: {
    level: "pilot",
    text: "The welcome card is built. It is triggered by an administrator, not by the hire date.",
  },
};

const firstJourney = {
  screen: "develop",
  variant: "journey",
  beat: "Act",
  feature: "Journeys",
  narration:
    "The journey picks the next useful step, so week one is never a folder of links.",
  action: { id: "open-journey", label: "Resume journey" },
};

const firstPractice = {
  screen: "practice",
  beat: "Develop",
  feature: "Practice",
  narration:
    "She rehearses the late-load conversation before the floor hands her one for real.",
  action: { id: "send-reply", label: "Send your first line" },
};

const firstRecognition = {
  screen: "recognition",
  beat: "Recognise",
  feature: "Recognition",
  narration:
    "Week one complete: a badge, a certificate, and a record her manager can read without asking.",
  action: { id: "open-achievements", label: "Open achievements" },
};

/* ── Act 2 · The check-in, from the floor ─────────────────────────────────── */

const shiftTeamsMobile = {
  screen: "teamsMobile",
  beat: "Signal",
  feature: "Atreus in Teams",
  narration:
    "05:45. Most of the crew never open a platform before a shift, so Atreus sends the check-in to the phone they already have in their hand.",
  action: { id: "teams-link", label: "Open the check-in" },
  flag: {
    level: "pilot",
    text: "The card and the private link are built. The 05:45 send is still scheduled by hand.",
  },
};

const shiftIcForm = {
  screen: "icCheckIn",
  beat: "Act",
  feature: "Frontline check-in",
  narration:
    "The link opens a private page. Two questions come from his title — loads completed, safety followed — and two are written for the shift. No login, no app to install.",
  action: { id: "ic-submit", label: "Submit check-in" },
};

const shiftIcDone = {
  screen: "icCheckIn",
  variant: "done",
  beat: "Act",
  feature: "Frontline check-in",
  narration:
    "That is the whole thing. Marcus never signs in, and his answers still land in the record his manager reads.",
  action: { id: "ic-done", label: "Done" },
};

const shiftUserForm = {
  screen: "checkin",
  beat: "Perform",
  feature: "Check-ins",
  narration:
    "Dana, the site manager, gets her own check-in inside Curiosity Led: the five leadership measures, never the floor's KPIs.",
  action: { id: "submit-checkin", label: "Complete check-in" },
};

const shiftUserDone = {
  screen: "checkin",
  variant: "done",
  beat: "Perform",
  feature: "Check-ins",
  narration:
    "Different questions for different roles, one record. Nobody reconciles anything at 06:00.",
  action: { id: "see-perform", label: "See it in Perform" },
};

/* ── Act 3 · The manager acts on it ───────────────────────────────────────── */

const earlySignal = {
  screen: "perform",
  variant: "team",
  beat: "Signal",
  feature: "Perform",
  narration:
    "Priya opens Perform and the roster is already ordered by need: one load climbing, one person not checked in.",
  action: { id: "open-person", label: "Open Marcus" },
  callout: {
    from: "Atreus · Teams",
    title: "Two pickers short — flagged 05:52",
    body: "Sent to Priya's chat, not to the whole channel.",
  },
};

const earlyBrief = {
  screen: "perform",
  variant: "person",
  beat: "Act",
  feature: "1:1 brief",
  narration:
    "Four days of load, in his own words. The brief names three openings, so there is nothing to prepare before the conversation.",
  action: { id: "book", label: "Book a 1:1" },
};

const earlyReview = {
  screen: "review",
  beat: "Perform",
  feature: "Performance reviews",
  narration:
    "The 1:1 becomes a review input: what changed, what was agreed, and what the goal is now.",
  action: { id: "share-review", label: "Share with Marcus" },
  flag: {
    level: "pilot",
    text: "The review record is built. Pulling a 1:1 note into it is still manual.",
  },
};

const earlyTeams = {
  screen: "teams",
  surface: "teams",
  variant: "conversation",
  beat: "Develop",
  feature: "Atreus in Teams",
  narration:
    "In Teams, Atreus rehearses the follow-up with her before the week gets away. Same thread, same day.",
  action: { id: "teams-reply", label: "Send your reply" },
  flag: {
    level: "pilot",
    text: "Atreus answers in Teams today. A scored rehearsal inside the chat is not built.",
  },
};

const earlyRecognition = {
  screen: "recognition",
  beat: "Recognise",
  feature: "Gamification",
  narration:
    "Four conversations logged becomes a coaching milestone, visible to her manager without a status report.",
  action: { id: "open-achievements", label: "Open achievements" },
  flag: {
    level: "not_built",
    text: "No badge rule watches coaching conversations yet. The milestone here is illustrative.",
  },
};

/* ── Act 4 · What HR and the board see ────────────────────────────────────── */

const execHub = {
  screen: "hub",
  beat: "Signal",
  feature: "Leadership Intelligence",
  narration:
    "Step back: forty leaders, three numbers. Nine are showing risk signals this cycle, and the hub names the stage, never the person.",
  action: { id: "open-org-insights", label: "Org Insights" },
};

const execReport = {
  screen: "reports",
  beat: "Perform",
  feature: "Reporting",
  narration:
    "She does not rebuild it for the board. The pack is scheduled weekly and pulls the same two screens she just read.",
  action: { id: "generate-report", label: "Generate the report" },
};

const execSend = {
  screen: "reports",
  variant: "sent",
  beat: "Recognise",
  feature: "Reporting",
  narration:
    "It reaches six directors before the Monday meeting, with the numbers everyone has been working from all week.",
  action: { id: "send-board-pack", label: "Send it to the board" },
  flag: {
    level: "pilot",
    text: "Scheduled delivery is built. The board-pack template is still assembled by hand each quarter.",
  },
};

export const OUTCOMES = [
  {
    id: "intro",
    shortTitle: "Why Curiosity Led",
    title: "Why Curiosity Led",
    persona: "For managers, HR and BPO operations",
    blurb:
      "What it is, who it is for, and the one idea underneath it: great managers are grown in the flow of work, not in a classroom.",
    tracks: {
      moments: [introWhat, introWho, introHelps],
    },
  },
  {
    id: "first-week",
    shortTitle: "Useful in week one",
    title: "Make a new hire useful in week one",
    persona: "Learning lead · 40 starters a year",
    blurb:
      "A journey instead of a folder of links: five modules in order, one thing to do today, practice before the real conversation.",
    transition:
      "That is the case in one page. Here it is happening to one person: a new hire's first week, from the first Teams message to a record her manager can read without asking.",
    tracks: {
      moments: [
        firstWelcome,
        firstJourney,
        {
          screen: "develop",
          variant: "lesson",
          feature: "Knowledge checks",
          narration:
            "Each module is short and role-specific, and it ends with four questions, not a tick box.",
          action: { id: "take-check", label: "Take the knowledge check" },
        },
        firstPractice,
        {
          screen: "insights",
          variant: "progress",
          feature: "Learning insights",
          narration:
            "Her manager sees completion and where she got stuck, without asking for a status update.",
          action: { id: "finish", label: "Open the cohort" },
        },
        firstRecognition,
      ],
    },
  },
  {
    id: "shift",
    shortTitle: "Every shift checked in",
    title: "Get every shift checked in",
    persona: "Operations lead · 180 frontline staff",
    blurb:
      "The same check-in reaches the floor by Teams link and reaches the manager inside the app — then both land in one record.",
    transition:
      "The last act followed a new hire into the product. Most of the workforce never opens it: they answer in Teams, or from a link on a phone. This act is that person.",
    tracks: {
      moments: [
        shiftTeamsMobile,
        shiftIcForm,
        shiftIcDone,
        shiftUserForm,
        shiftUserDone,
      ],
    },
  },
  {
    id: "early-help",
    shortTitle: "Help before Friday",
    title: "Spot who needs help before Friday",
    persona: "Team manager · 14 direct reports",
    blurb:
      "One person's load climbs for four days. You see it while there is still time to change the week.",
    transition:
      "A check-in is only worth the answer if somebody acts on it. This act is the manager who sees it land, and has to do something with it before the week runs out.",
    tracks: {
      moments: [earlySignal, earlyBrief, earlyReview, earlyTeams, earlyRecognition],
    },
  },
  {
    id: "exec",
    shortTitle: "What leaders see",
    title: "Show HR and the board what is actually happening",
    persona: "HR director · 1,400 staff",
    blurb:
      "Aggregate leadership health, a board pack that arrives on time, and not one individual answer exposed along the way.",
    transition:
      "Every one of those moments leaves a trace. This last act steps back to the person who owns all of it — and who has to answer for it on Monday.",
    tracks: {
      moments: [execHub, execReport, execSend],
    },
  },
];

export function getOutcome(id) {
  return OUTCOMES.find((outcome) => outcome.id === id) || null;
}

/** The steps for one act. */
export function getSteps(outcome, trackId) {
  if (!outcome) return [];
  return outcome.tracks?.[trackId] || [];
}

/**
 * The whole run: every act, in order, with a chapter card in front of each act
 * after the first. `acts` carries where each act begins so the bar can jump.
 */
export function getStoryline(trackId) {
  const steps = [];
  const acts = [];

  OUTCOMES.forEach((outcome, i) => {
    const track = outcome.tracks?.[trackId] || [];
    if (!track.length) return;

    acts.push({
      id: outcome.id,
      title: outcome.shortTitle,
      fullTitle: outcome.title,
      startIndex: steps.length,
    });

    if (i > 0) {
      steps.push({
        screen: "act",
        act: outcome.id,
        actIndex: i,
        actTitle: outcome.title,
        actPersona: outcome.persona,
        actBlurb: outcome.blurb,
        narration: outcome.transition,
        action: { id: "begin-act", label: `Begin act ${i + 1}` },
      });
    }

    track.forEach((step) =>
      steps.push({ ...step, act: outcome.id, actIndex: i, actTitle: outcome.title })
    );
  });

  return { steps, acts };
}