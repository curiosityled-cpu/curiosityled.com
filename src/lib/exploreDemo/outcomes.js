/**
 * The storyline, written once and walked in order.
 *
 * Four acts, each a use case, chained into one continuous run: every act starts
 * on a chapter card that says where the visitor is and what changes next, so a
 * visitor never has to guess how one use case relates to the other.
 *
 * A step is one screen of the working app (or the Teams surface) plus one
 * sentence of narration:
 *
 *   screen     which simulated app screen to render
 *   surface    "app" (default) or "teams"
 *   variant    a state within that screen
 *   beat       the beat of the arc the step belongs to
 *   feature    the capability the step is showing
 *   action     the one control the visitor is asked to press
 *   callout    an optional Teams notification floating over the app screen
 *   flag       an inline honesty marker: { level: "pilot" | "not_built", text }
 */

const shiftSignal = {
  screen: "teams",
  surface: "teams",
  variant: "checkin-card",
  beat: "Signal",
  feature: "Atreus in Teams",
  narration:
    "05:45, inside Teams. Atreus puts the shift check-in where the crew already is, so nothing has to be remembered at 06:00.",
  action: { id: "teams-checkin", label: "Start check-in" },
  flag: {
    level: "pilot",
    text: "The card is built. The 05:45 send is still scheduled by hand.",
  },
};

const shiftCheckIn = {
  screen: "checkin",
  beat: "Act",
  feature: "Check-ins",
  narration:
    "Five taps on a phone. Load is the one that matters before a shift, and it takes four seconds.",
  action: { id: "submit-checkin", label: "Complete check-in" },
};

const shiftPerform = {
  screen: "perform",
  variant: "team",
  beat: "Perform",
  feature: "Perform",
  narration:
    "By 06:10 it is in Perform: one person flagged, one not checked in, and the shift lead already named.",
  action: { id: "open-person", label: "Open Marcus" },
  callout: {
    from: "Atreus · Teams",
    title: "Two pickers short — flagged 05:52",
    body: "Sent to Dana's chat, not to the whole channel.",
  },
};

const shiftPractice = {
  screen: "practice",
  beat: "Develop",
  feature: "Practice",
  narration:
    "Before the briefing, the shift lead rehearses the conversation with Atreus. Two minutes, no audience.",
  action: { id: "send-reply", label: "Send your first line" },
};

const shiftRecognition = {
  screen: "recognition",
  beat: "Recognise",
  feature: "Gamification",
  narration:
    "A full week of check-ins unlocks the team badge, and the site leaderboard moves without ever showing anyone's scores.",
  action: { id: "open-achievements", label: "Open achievements" },
  flag: {
    level: "pilot",
    text: "Badges and the leaderboard are built. Award rules are still configured by hand.",
  },
};

const earlySignal = {
  screen: "perform",
  variant: "team",
  beat: "Signal",
  feature: "Perform",
  narration:
    "Priya opens Perform and the roster is already ordered by need: one load climbing, one person not checked in.",
  action: { id: "open-person", label: "Open Marcus" },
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

const firstReview = {
  screen: "review",
  variant: "probation",
  beat: "Perform",
  feature: "Performance reviews",
  narration:
    "Week four: a 30-day check-in with her manager, on the same record the review cycle already uses.",
  action: { id: "share-review", label: "Share the check-in" },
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
    id: "shift",
    shortTitle: "Every shift checked in",
    title: "Get every shift checked in",
    persona: "Operations lead · 180 frontline staff",
    blurb:
      "A forty-second check-in inside the flow of the shift, and a manager who sees the risk before the day runs away.",
    transition:
      "Act one: a shift starts. Everything after this exists because somebody answered five questions on a phone at 05:45.",
    tracks: {
      lifecycle: [shiftSignal, shiftCheckIn, shiftPerform, shiftPractice, shiftRecognition],
      moments: [
        shiftSignal,
        shiftCheckIn,
        shiftPerform,
        {
          screen: "insights",
          feature: "Leadership Intelligence",
          narration:
            "The site lead sees the pattern across four sites, and never anyone's individual answers.",
          action: { id: "finish", label: "Open the roll-up" },
        },
        {
          screen: "teams",
          surface: "teams",
          variant: "recognition",
          feature: "Gamification",
          narration:
            "Recognition lands in the channel the crew already reads: a badge, and the leaderboard beside it.",
          action: { id: "open-achievements", label: "See the leaderboard" },
          flag: {
            level: "not_built",
            text: "The badge announcement is a mock of the Teams card. The in-app leaderboard is built.",
          },
        },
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
      "The check-in only matters if somebody acts on it. Act two is the same week, one desk over — where a manager has to do something with what the shift just reported.",
    tracks: {
      lifecycle: [earlySignal, earlyBrief, earlyReview, earlyTeams, earlyRecognition],
      moments: [earlySignal, earlyBrief, earlyReview, earlyTeams, earlyRecognition],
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
      "Before any of that can happen, somebody has to be new. Act three goes back to day one, because the manager in act two only had something to act on because this happened first.",
    tracks: {
      lifecycle: [firstWelcome, firstJourney, firstReview, firstPractice, firstRecognition],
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
    id: "exec",
    shortTitle: "What leaders see",
    title: "Show HR and the board what is actually happening",
    persona: "HR director · 1,400 staff",
    blurb:
      "Aggregate leadership health, a board pack that arrives on time, and not one individual answer exposed along the way.",
    transition:
      "Every one of those moments leaves a trace. Act four steps back to the person who owns all of it — and who has to answer for it on Monday.",
    tracks: {
      lifecycle: [execHub, execReport, execSend],
      moments: [execHub, execReport, execSend],
    },
  },
];

export function getOutcome(id) {
  return OUTCOMES.find((outcome) => outcome.id === id) || null;
}

/** The steps for one act under one prototype. */
export function getSteps(outcome, prototypeId) {
  if (!outcome) return [];
  return outcome.tracks?.[prototypeId] || [];
}

/**
 * The whole run: every act, in order, with a chapter card in front of each act
 * after the first. `acts` carries where each act begins so the bar can jump.
 */
export function getStoryline(prototypeId) {
  const steps = [];
  const acts = [];

  OUTCOMES.forEach((outcome, i) => {
    const track = outcome.tracks?.[prototypeId] || [];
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