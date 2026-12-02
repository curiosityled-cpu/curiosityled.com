/**
 * The use cases a visitor can walk through, and the steps that get them there.
 *
 * Every step is one screen of the working app plus one sentence of narration.
 * The three modes all read this same list — they only differ in how the visitor
 * advances: clicking the real control, choosing a next step, or watching.
 *
 *   screen   which simulated app screen to render
 *   variant  a state within that screen (submitted check-in, a brief, …)
 *   action   the control the click-through mode asks the visitor to press
 *   choices  the options the guided-choices mode offers at this step
 */

export const OUTCOMES = [
  {
    id: "shift",
    title: "Get every shift checked in",
    persona: "Operations lead · 180 frontline staff",
    blurb:
      "A forty-second check-in inside the flow of the shift, and a manager who sees the risk before the day runs away.",
    steps: [
      {
        screen: "today",
        narration:
          "This is Dana's morning. The first thing on Today is a check-in, so nothing has to be chased later.",
        action: { id: "start-checkin", label: "Start morning check-in" },
        choices: [
          {
            label: "Open today's check-in",
            reply: "Exactly. It sits first on Today, not buried in a menu.",
          },
          {
            label: "Check the team list first",
            reply: "You could, but the check-in is designed to be the first thing you touch.",
          },
        ],
      },
      {
        screen: "checkin",
        narration:
          "Three taps: how steady the shift feels, how heavy the load is, and what might get in the way.",
        action: { id: "submit-checkin", label: "Submit check-in" },
        choices: [
          {
            label: "Rate the load only",
            reply: "Load on its own misses the early signal. The three together are the point.",
          },
          {
            label: "Rate all three, then submit",
            reply: "That is the whole check-in. About forty seconds on a phone.",
          },
        ],
      },
      {
        screen: "checkin",
        variant: "done",
        narration:
          "Submitted. It is stamped to this shift, not to a survey that lands three weeks later.",
        action: { id: "see-team", label: "See the team view" },
        choices: [
          {
            label: "See what the manager sees",
            reply: "That is where a check-in becomes useful — the moment someone can act on it.",
          },
          {
            label: "Go back to Today",
            reply: "Today already shows it as done. The manager's view is the interesting part.",
          },
        ],
      },
      {
        screen: "team",
        narration:
          "It lands on the manager's team view straight away. Two people are flagged for a conversation today.",
        action: { id: "open-team", label: "Open the team view" },
        choices: [
          {
            label: "Open the flagged person",
            reply: "Good instinct. The flag is a prompt to talk, not a score.",
          },
          {
            label: "Wait for the weekly report",
            reply: "By Friday the shift has already happened. The point is to see it today.",
          },
        ],
      },
      {
        screen: "insights",
        narration:
          "The site lead sees the pattern across four sites, and never anyone's individual answers.",
        action: { id: "finish", label: "See the roll-up" },
        choices: [
          {
            label: "Compare the four sites",
            reply: "That is the view a site lead actually uses on a Monday.",
          },
          {
            label: "Drill into one person",
            reply: "Not here. Individual answers stay with the person and their manager.",
          },
        ],
      },
    ],
  },
  {
    id: "early-help",
    title: "Spot who needs help before Friday",
    persona: "Team manager · 14 direct reports",
    blurb:
      "One person's load climbs for four days. You see it while there is still time to change the week.",
    steps: [
      {
        screen: "team",
        narration:
          "Priya runs three teams. Her roster shows the last check-in, the load, and who she has not spoken to.",
        action: { id: "open-person", label: "Open Marcus's week" },
        choices: [
          {
            label: "Open the person with rising load",
            reply: "Yes. The roster is ordered so the thing that needs attention is at the top.",
          },
          {
            label: "Sort by name",
            reply: "Sorting by name hides the signal. The roster defaults to what needs you.",
          },
        ],
      },
      {
        screen: "insights",
        variant: "trend",
        narration:
          "Marcus has rated load high four days running. The trend is the signal, not one bad morning.",
        action: { id: "open-brief", label: "Open the brief" },
        choices: [
          {
            label: "Open the brief",
            reply: "The brief is built from what he already said, so nothing needs preparing.",
          },
          {
            label: "Message him a status request",
            reply: "That adds work. The brief already tells you where to start.",
          },
        ],
      },
      {
        screen: "insights",
        variant: "brief",
        narration:
          "The brief gives her three ways in, drawn from his own words. No preparation, no guesswork.",
        action: { id: "book", label: "Book a 1:1" },
        choices: [
          {
            label: "Book a short 1:1",
            reply: "Fifteen minutes, with the brief attached. That is usually enough.",
          },
          {
            label: "Note it for the monthly review",
            reply: "A month is too late for a week that is already overloaded.",
          },
        ],
      },
      {
        screen: "today",
        variant: "one-on-one",
        narration:
          "Booked. It lands on Today with the brief attached and a note on what to follow up.",
        action: { id: "finish", label: "Finish" },
        choices: [
          {
            label: "Follow up next week",
            reply: "Good. The follow-up is what turns a conversation into a change.",
          },
          {
            label: "Close it once the meeting is booked",
            reply: "Booking is the start. The follow-up is where the load actually moves.",
          },
        ],
      },
    ],
  },
  {
    id: "first-week",
    title: "Make a new hire useful in week one",
    persona: "Learning lead · 40 starters a year",
    blurb:
      "A journey instead of a folder of links: five modules in order, one thing to do today, practice before the real conversation.",
    steps: [
      {
        screen: "develop",
        narration:
          "A new starter gets a journey, not a folder of links: five modules in order, and one thing to do today.",
        action: { id: "open-journey", label: "Open week one" },
        choices: [
          {
            label: "Open week one",
            reply: "Week one is deliberately short. It is about the job, not the company history.",
          },
          {
            label: "Send the full policy library",
            reply: "That is the folder of links problem. The journey sequences it for them.",
          },
        ],
      },
      {
        screen: "develop",
        variant: "lesson",
        narration:
          "Each module is short and specific to the role. Here, it is handling a delayed load.",
        action: { id: "check", label: "Take the knowledge check" },
        choices: [
          {
            label: "Take the knowledge check",
            reply: "Four questions. It confirms they can apply it, not just that they watched.",
          },
          {
            label: "Mark the module read",
            reply: "Reading is not the same as being able to do it on a Tuesday night.",
          },
        ],
      },
      {
        screen: "develop",
        variant: "practice",
        narration:
          "Then they practise the conversation with Atreus before they have it for real.",
        action: { id: "finish", label: "See the result" },
        choices: [
          {
            label: "Practise the conversation",
            reply: "Low stakes here, real stakes on the floor. That is the point of the rehearsal.",
          },
          {
            label: "Skip straight to the floor",
            reply: "You can — but the first difficult call is a poor place to learn it.",
          },
        ],
      },
      {
        screen: "insights",
        variant: "progress",
        narration:
          "Their manager sees completion and where they got stuck, without asking for a status update.",
        action: { id: "finish", label: "Finish" },
        choices: [
          {
            label: "Check where they got stuck",
            reply: "The stuck point is the useful part. It usually names the next conversation.",
          },
          {
            label: "Wait for the end-of-month report",
            reply: "By then the first week is gone. The stuck point is only useful now.",
          },
        ],
      },
    ],
  },
];

export function getOutcome(id) {
  return OUTCOMES.find((o) => o.id === id) || null;
}