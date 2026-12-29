/**
 * First-year manager journeys.
 *
 * Three journeys, one shape: the first week, then day 30, 60, 90, 180 and 365.
 * Every activity says what the manager does, why it matters, who owns it, what
 * Curiosity Led supports and what closes it.
 *
 * Two support levels, and they are never blurred:
 *   platform — the platform carries the step itself (a resource, a conversation,
 *              a reflection).
 *   linked   — employer-owned. It happens in HR, clinical education, finance,
 *              quality or the client's own systems. The journey holds the link,
 *              the owner and the evidence; it never claims to perform or verify it.
 *
 * Content is illustrative demo material, built from published guidance
 * (AONL nurse manager competencies and span of accountability; COPC on first-90-day
 * attrition and team leader competence; McKinsey on contact-centre replacement cost).
 */

export const SUPPORT_LINKED = "linked";
export const SUPPORT_PLATFORM = "platform";

export function activityDescription(activity) {
  const opening =
    activity.support === SUPPORT_LINKED
      ? activity.type === "meeting"
        ? "Meeting — scheduled in your own calendar."
        : "Linked task — owned outside Curiosity Led."
      : "Curiosity Led carries this step directly.";

  const lines = [
    opening,
    `What you do: ${activity.does}`,
    `Why it matters: ${activity.why}`,
    `Owner: ${activity.owner}`,
    `What Curiosity Led supports: ${activity.cx}`,
    `Evidence it is done: ${activity.evidence}`,
  ];
  if (activity.dependency) lines.push(`Depends on: ${activity.dependency}`);
  return lines.join("\n\n");
}

const resource = (resourceTitle) => ({
  kind: "resource",
  support: SUPPORT_PLATFORM,
  resourceTitle,
});

const linked = (activity) => ({ ...activity, kind: "experience", type: "linked_task", support: SUPPORT_LINKED });

const platform = (type, activity) => ({ ...activity, kind: "experience", type, support: SUPPORT_PLATFORM });

/* ── The rest of the blend ────────────────────────────────────────────────────
   A milestone is not a list of tasks. Alongside the on-the-job experiences and
   the reading, a journey carries Curiosity Led courses, guided conversations,
   signals, and resources that live outside the platform entirely. Each kind names
   its content by key, so the same first week can be seeded again without
   duplicating a course, a module or a link.
───────────────────────────────────────────────────────────────────────────── */
const courseShell = (mediaKey) => ({ kind: "course", support: SUPPORT_PLATFORM, mediaKey });
const conversation = (mediaKey) => ({ kind: "module", support: SUPPORT_PLATFORM, mediaKey });
const externalLink = (mediaKey) => ({ kind: "external", support: SUPPORT_LINKED, mediaKey });
const knowledgeCheck = (mediaKey) => ({ kind: "signal", support: SUPPORT_PLATFORM, mediaKey });
const meeting = (activity) => ({ ...activity, kind: "experience", type: "meeting", support: SUPPORT_LINKED });

/**
 * The content a first week needs beyond the tasks: one short course built as a
 * shell inside Curiosity Led, one guided conversation, one knowledge check, and
 * two resources that live outside the platform. Only content that exists is
 * referenced — the external links are published pages on AONL's own site.
 */
export const FIRST_WEEK_ENRICHMENT = {
  "healthco-nurse-manager": {
    course: {
      title: "Your first week on the unit",
      moduleTitle: "Week one",
      description:
        "Three short lessons for the week before anything changes: what the role actually carries, the five conversations that set up the year, and what to protect before the rota arrives.",
      estimatedMinutes: 35,
      lessons: [
        {
          title: "What the unit expects of a new manager",
          duration: "10 min read",
          summary: "The accountability a nurse manager carries, and what deliberately stays elsewhere.",
          content: `A nurse manager inherits a unit that already runs. The rota is published, the acuity is what it is, and the team has its own habits. Very little in the first week should change, and nothing should change before the team has been heard.

**What the role actually carries**

- Twenty-four-hour accountability for the unit's standard of care.
- The staffing and skill mix each shift runs on.
- The conversations nobody else is having with the team.
- The escalation path for everything that goes wrong at 3am.

**What it does not carry**

Clinical judgement about a nurse's competence — that stays with Clinical Education. Budget authority sits with the director. Quality data belongs to the quality system, and the improvement work runs with Quality.

**Try this now**

Write down the four things you believe you are accountable for. You will test that list against your director in your first one-to-one, and again at day 90.`,
        },
        {
          title: "The five conversations of week one",
          duration: "12 min read",
          summary: "Five conversations that decide how the next twelve months go.",
          content: `You cannot meet everyone properly in five days. You can start five conversations that decide how the next twelve months go.

1. **The director.** What is this unit judged on, and what would make you say in six months that I am doing this well?
2. **Each direct report.** What works on this unit, what breaks, and what did the last manager never fix?
3. **The charge nurses.** Which decisions land on them at 3am, and which of those should not.
4. **Clinical Education.** What competence do I hold the team to, and who signs off mine?
5. **The physician group.** What do they need from the unit, and how do they escalate?

For each conversation: one question written down before it, and one sentence of notes after it. That is the whole discipline — and it is the difference between a first week you remember and one you reconstruct from a calendar six months later.`,
        },
        {
          title: "What to protect before the rota arrives",
          duration: "10 min read",
          summary: "The three things a new manager gives away first, and how to hold them.",
          content: `The first thing a new manager gives away is the time they meant to spend leading. It usually goes to a shift that needs covering.

**Protect these three things in week one**

- **A two-hour block each week for one-to-ones.** Put it in the calendar before the first rota conversation, so it is a commitment rather than an intention.
- **An hour at the start of each shift to walk the unit.** You learn more in that hour than in any report you will be sent.
- **The end of the day.** Notes taken while the day is still in your head are worth three times what they are worth a week later.

**Notice what you are holding**

Covering a shift feels useful and is sometimes necessary. If you do it twice in the first month, name it out loud to your director: it is a staffing conversation, not a personal failing.`,
        },
      ],
    },

    module: {
      title: "The conversation you have before you change anything",
      moduleKey: "nm-first-conversation",
      description:
        "A guided conversation with Atreus about the unit you have just inherited: what you have already heard, who told you, and what you might be about to fix that is not broken.",
      durationMinutes: 20,
      competencies: ["Situational Intelligence"],
      steps: [
        {
          step_type: "intro",
          learning_objective: "Name what you have already been told about the unit, and by whom.",
          content:
            "You are about to walk onto a unit that already has its own way of working. Before you change anything, let us work out what you have heard — and what you might be about to fix that is not broken.\n\nStart with what you have been told about this unit since you accepted the role.",
          coaching_notes:
            "Open warmly. Ask one question at a time and reflect back what the manager says in their own words before moving on. Do not offer solutions yet.",
          success_criteria: "The manager has described at least two things they have been told about the unit.",
        },
        {
          step_type: "question",
          learning_objective: "Separate first-hand observation from second-hand account.",
          content:
            "Who told you that — and had they worked on this unit themselves, or were they repeating something?\n\nSecond-hand accounts are not wrong, but they are someone else's read of a situation that has since changed.",
          coaching_notes:
            "Help the manager sort what they have seen themselves from what they have inherited as opinion. Keep it curious, not corrective.",
          success_criteria: "The manager has identified the source of at least one belief about the unit.",
        },
        {
          step_type: "scenario",
          learning_objective: "Practise responding to team scepticism without defending or over-promising.",
          content:
            "A charge nurse says, flatly: 'The last three managers promised the same thing and nothing changed.'\n\nWhat do you say in that moment? Try it out on me — I will answer as the charge nurse.",
          coaching_notes:
            "Play the charge nurse: brief, sceptical, not hostile. Reward answers that acknowledge the history and commit to something small and checkable. Push back on grand promises.",
          success_criteria: "The manager has responded without defending the previous managers or over-promising.",
        },
        {
          step_type: "reflection",
          learning_objective: "Commit to one thing that will not change in the first month.",
          content:
            "What is one thing you will deliberately not change in your first month, and why?\n\nThen: what is the one thing you will change, and how will the team know it happened?",
          coaching_notes:
            "Push for specificity on both halves. A 'not changing' answer should name a practice and a reason; a 'changing' answer should be visible to the team within a week.",
          success_criteria: "The manager has named one thing to leave alone and one visible change.",
        },
        {
          step_type: "summary",
          learning_objective: "Leave with one sentence to carry into the first one-to-one.",
          content:
            "Here is what I heard: you are holding a set of accounts about this unit, at least one of which you have not seen for yourself, and you have decided to change one visible thing rather than ten invisible ones.\n\nTake one sentence from this conversation into your first one-to-one with your director. What is it?",
          coaching_notes:
            "Close by helping the manager state the sentence plainly. Congratulate them on a specific observation rather than in general.",
          success_criteria: "The manager has stated one sentence to carry into the director conversation.",
        },
      ],
    },

    signal: {
      title: "First week knowledge check",
      description:
        "Six questions on what a nurse manager carries in week one, who owns what, and what to protect. Scored, with the reasoning shown against each answer.",
      passingScore: 70,
      questions: [
        {
          id: "q1",
          question_text: "A nurse manager's first week is best spent on which of these?",
          type: "multiple_choice",
          required: true,
          options: [
            "Restructuring the rota to fix the staffing pattern",
            "Listening to the team and confirming access to the systems the unit runs on",
            "Starting a quality improvement project with a baseline",
            "Reviewing the previous manager's performance record",
          ],
          scoring: {
            enabled: true,
            correct_answers: [
              "Listening to the team and confirming access to the systems the unit runs on",
            ],
            points: 1,
          },
          explanation:
            "Week one is for access and listening. Restructuring and improvement work need a baseline and a relationship that does not exist yet.",
        },
        {
          id: "q2",
          question_text: "Who owns clinical competency sign-off for a new nurse manager?",
          type: "multiple_choice",
          required: true,
          options: [
            "The nurse manager themselves",
            "The unit's charge nurses",
            "Clinical Education",
            "The Director of Nursing",
          ],
          scoring: { enabled: true, correct_answers: ["Clinical Education"], points: 1 },
          explanation:
            "The clinical judgement about competence stays with Clinical Education. The manager holds the record that it happened, not the verdict.",
        },
        {
          id: "q3",
          question_text: "What is the first thing to protect in week one?",
          type: "multiple_choice",
          required: true,
          options: [
            "Time for a one-to-one with every direct report",
            "A full audit of the unit's incident reports",
            "The unit's overtime budget",
            "Your own clinical shifts on the floor",
          ],
          scoring: {
            enabled: true,
            correct_answers: ["Time for a one-to-one with every direct report"],
            points: 1,
          },
          explanation:
            "The one-to-one block is the first thing given away and the hardest to recover. Put it in the calendar before the rota conversation.",
        },
        {
          id: "q4",
          question_text:
            "A charge nurse tells you the last three managers promised change and nothing happened. What is the strongest response?",
          type: "multiple_choice",
          required: true,
          options: [
            "Explain what will be different this time",
            "Acknowledge the history, then commit to one small thing you can be held to",
            "Say you cannot comment on previous managers",
            "Ask them to give you six months before judging",
          ],
          scoring: {
            enabled: true,
            correct_answers: [
              "Acknowledge the history, then commit to one small thing you can be held to",
            ],
            points: 1,
          },
          explanation:
            "Acknowledge the history, then commit to one small thing you can be held to. Promises are what the team has already stopped believing.",
        },
        {
          id: "q5",
          question_text: "Which of these does the nurse manager NOT own in the first year?",
          type: "multiple_choice",
          required: true,
          options: [
            "The standard of care on the unit, around the clock",
            "The staffing and skill mix each shift runs on",
            "The budget authority for the unit's establishment",
            "The escalation path for overnight incidents",
          ],
          scoring: {
            enabled: true,
            correct_answers: ["The budget authority for the unit's establishment"],
            points: 1,
          },
          explanation:
            "Budget authority sits with the director. The manager argues the case for resourcing; they do not hold the authority.",
        },
        {
          id: "q6",
          question_text: "Why hold the first one-to-one with the director in week one?",
          type: "multiple_choice",
          required: true,
          options: [
            "So the director can approve your plan before you start",
            "So the month's priorities come from the director's expectations, not an assumed version of them",
            "Because the review cycle requires it",
            "So you have someone to escalate to",
          ],
          scoring: {
            enabled: true,
            correct_answers: [
              "So the month's priorities come from the director's expectations, not an assumed version of them",
            ],
            points: 1,
          },
          explanation:
            "The conversation sets what the year is judged on. Held in week one, it is still a plan; held at day 90, it is a defence.",
        },
      ],
    },

    external: [
      {
        key: "talks",
        title: "AONL Thought Leader Talks",
        provider: "American Organization for Nursing Leadership",
        type: "video",
        url: "https://www.aonl.org/resources/thought-leaders",
        duration: "15–45 min each",
        access: "Free",
        description:
          "Short recorded talks from nursing leaders on the problems a new manager meets first: staffing, retention, quality and the manager's own span of accountability. Watch one that matches the week you are having.",
      },
      {
        key: "competencies",
        title: "AONL Nurse Leader Core Competencies",
        provider: "American Organization for Nursing Leadership",
        type: "article",
        url: "https://www.aonl.org/resources/nurse-leader-competencies",
        duration: "20 min read",
        access: "Free",
        description:
          "The competency framework the role is measured against in most US health systems. Read the communication and business-skills domains first; they are the two a clinical promotion leaves thinnest.",
      },
    ],
  },
};

export const FIRST_YEAR_JOURNEYS = [
  {
    key: "healthco-nurse-manager",
    tenantSlug: "healthco",
    title: "First year as a nurse manager",
    description:
      "A twelve-month journey for a nurse manager new to the role, built around the first week and days 30, 60, 90, 180 and 365. Twenty-four-hour accountability for a unit is a role change, not a promotion: this journey protects time for leading while the clinical obligations stay with Clinical Education. Illustrative demo content, built from AONL's nurse manager competencies and span-of-accountability guidance.",
    estimatedDays: 365,
    category: "onboarding",
    audiences: ["Nurse managers", "Clinical leaders", "New people managers"],
    milestones: [
      {
        key: "week1",
        label: "First week",
        range: "Days 1–7",
        summary:
          "Ten steps in the order a real first week happens: a short course, the first one-to-one booked with the director, the access and competency tasks the employer owns, two reads from outside Curiosity Led, a guided conversation, the listening round with the team, and a knowledge check that closes the week.",
        activities: [
          courseShell("course"),
          meeting({
            title: "First one-to-one with the Director of Nursing",
            owner: "Director of Nursing & new manager",
            does: "Book 45 minutes with your director in your own calendar, send the invitation, and take three questions about what the unit is judged on.",
            why: "The first month's priorities are set in this conversation. Having it in week one means working to the director's real expectations rather than an assumed version of them.",
            cx: "Holds the agenda, the three questions and the notes afterwards. The invitation is sent from your own connected calendar — this journey never sends it for you.",
            evidence: "Invitation sent from your calendar, and notes captured after the meeting.",
            dependency: "Your connected Outlook or Google calendar",
          }),
          linked({
            title: "Unit orientation and clinical system access",
            owner: "HealthCo IT & Clinical Education",
            does: "Complete unit orientation and confirm access to the clinical, scheduling and rostering systems the role runs on.",
            why: "A manager without access spends week one chasing passwords instead of meeting the team.",
            cx: "One checklist so nothing is missed, and one place to record what is still blocked.",
            evidence: "Access confirmed and every checklist item closed.",
            dependency: "EMR, eMAR, scheduling and rostering systems",
          }),
          externalLink("talks"),
          conversation("module"),
          linked({
            title: "Licensure, mandatory training and competency validation",
            owner: "HealthCo Clinical Education",
            does: "Complete mandatory training and have clinical competency validated for the unit.",
            why: "The clinical standard the manager will hold the team to has to be evidenced in the manager first.",
            cx: "A reminder and a record that it is done. The clinical judgement about competence is not something this platform makes.",
            evidence: "Signed competency file, held by Clinical Education.",
            dependency: "LMS and competency records",
          }),
          platform("one_to_one", {
            title: "Listen-only one-to-ones with every direct report",
            owner: "New manager",
            does: "Hold a first conversation with each direct report that asks about the unit, not about the manager's plans.",
            why: "The team decides in the first fortnight whether this manager listens. That judgement is hard to reverse.",
            cx: "Prep for each conversation and notes in one place, so the second conversation starts where the first ended.",
            evidence: "A first one-to-one held with each direct report.",
          }),
          externalLink("competencies"),
          knowledgeCheck("check"),
          resource("Reading the room before the shift starts"),
        ],
      },
      {
        key: "d30",
        label: "Day 30",
        range: "Days 8–30",
        summary:
          "The manager owns the basics: a staffing baseline, a one-to-one cadence, and the relationships the role depends on.",
        activities: [
          linked({
            title: "Complete a staffing and skill-mix baseline",
            owner: "New manager with Director",
            does: "Pull the unit's staffing, skill mix and acuity into one baseline the year can be measured against.",
            why: "Without a day-one number, every later claim about improvement is an opinion.",
            cx: "Turns the numbers into one recorded baseline, with its source and the date it was taken.",
            evidence: "Baseline recorded with source and date.",
            dependency: "Scheduling and acuity data",
          }),
          platform("one_to_one", {
            title: "One-to-one cadence running with every direct report",
            owner: "New manager",
            does: "Hold a one-to-one with every direct report, every week, without cancelling them for staffing.",
            why: "The cadence is the difference between managing a team and reacting to it.",
            cx: "Keeps the cadence, prepares each conversation and carries what was agreed into the next one.",
            evidence: "Cadence held for four consecutive weeks.",
          }),
          linked({
            title: "Meet physicians and service-line partners",
            owner: "HealthCo medical staff",
            does: "Meet the physicians and service-line partners the unit depends on, and learn what they need from it.",
            why: "Most unit escalations arrive through these relationships, not through the hierarchy.",
            cx: "Prompts the introductions and records which ones have happened.",
            evidence: "Introductions logged by the manager.",
          }),
          resource("Load, recovery and the shape of a week"),
        ],
      },
      {
        key: "d60",
        label: "Day 60",
        range: "Days 31–60",
        summary:
          "The first real decisions: a three-priority focus, one quality improvement, and the conversations that have been avoided.",
        activities: [
          platform("stretch_project", {
            title: "Publish a 90-day unit focus: three priorities, not ten",
            owner: "New manager",
            does: "Choose three priorities for the unit, name an owner and a date for each, and publish them to the team.",
            why: "A unit with ten priorities has none, and the team learns that nothing is really expected.",
            cx: "Turns intent into committed goals with owners and dates, and keeps the abandoned ones visible rather than quietly dropped.",
            evidence: "Three priorities committed and visible to the team.",
          }),
          linked({
            title: "Start one visible quality or safety improvement",
            owner: "New manager with Quality",
            does: "Scope one quality or safety improvement with a measure and a baseline, and start it.",
            why: "One visible improvement earns the credibility that makes the next ten possible.",
            cx: "Holds the improvement as a tracked commitment with its measure, while the data stays in the quality system.",
            evidence: "Improvement scoped with a measure and a baseline.",
            dependency: "Quality, incident and audit data",
          }),
          resource("Having the hard conversation in ten minutes"),
          linked({
            title: "Complete clinical competency sign-offs",
            owner: "HealthCo Clinical Education",
            does: "Complete the clinical competency sign-offs the unit requires of its manager.",
            why: "The manager cannot hold a clinical standard they have not themselves been signed off against.",
            cx: "Reminds and links. The clinical judgement stays with Clinical Education.",
            evidence: "Sign-off recorded by Clinical Education.",
            dependency: "Competency assessment records",
          }),
        ],
      },
      {
        key: "d90",
        label: "Day 90",
        range: "Days 61–90",
        summary:
          "The quarter is reviewed on evidence, and the manager starts protecting time to lead instead of covering shifts.",
        activities: [
          linked({
            title: "90-day review with the director",
            owner: "Director",
            does: "Review the quarter with the director: what was committed, what moved, what was blocked.",
            why: "A first review held on record rather than recollection sets the tone for the next four.",
            cx: "Assembles the quarter's evidence into one review record the conversation runs from.",
            evidence: "Review recorded with its evidence pack.",
            dependency: "Director's review cycle",
          }),
          platform("reflection", {
            title: "Rebalance own time: leading versus covering shifts",
            owner: "New manager",
            does: "Name what only the manager can do, and what the manager is holding because it is comfortable.",
            why: "A manager who covers shifts never manages. This is the point where that becomes a choice rather than a drift.",
            cx: "Delegation planning that makes the trade-off explicit and visible to the director.",
            evidence: "Delegation plan agreed with the team.",
          }),
          resource("Handing on work without dropping it"),
          platform("coaching", {
            title: "Address one underperformance situation properly",
            owner: "New manager",
            does: "Hold the performance conversation that has been avoided, with a clear outcome and a date to revisit it.",
            why: "Every unit has one, and the team is watching whether the new manager will act.",
            cx: "Practice for the conversation, plus a route to request coaching support when the case is beyond a first-year manager.",
            evidence: "Conversation held and the outcome recorded.",
          }),
        ],
      },
      {
        key: "d180",
        label: "Day 180",
        range: "Months 4–6",
        summary:
          "Is this sustainable? Span, successors, and asking for the specific coaching the year has exposed.",
        activities: [
          platform("assessment", {
            title: "Mid-year leadership assessment",
            owner: "New manager",
            does: "Re-take the leadership assessment and compare it with the baseline taken in the first week.",
            why: "Growth that cannot be compared to a starting point cannot be evidenced at the end of the year.",
            cx: "Re-measures against the baseline in the same terms it was first described.",
            evidence: "Reassessment completed and compared to baseline.",
          }),
          platform("stretch_project", {
            title: "Name the emerging charge nurses and successors",
            owner: "New manager with Director",
            does: "Name who is growing into the charge nurse and successor roles, and what evidence supports it.",
            why: "A unit with no bench makes the manager's own progression impossible.",
            cx: "Records who is growing into what, linked to real development activity rather than a private opinion.",
            evidence: "Successors named with development evidence.",
          }),
          resource("Coaching questions that do not lead the witness"),
          linked({
            title: "Span-of-control reality check with the director",
            owner: "New manager with Director",
            does: "Review the manager's span of responsibility against the unit's real workload and agree what changes.",
            why: "AONL ties manager workload directly to nurse satisfaction and turnover. The conversation is easier at month six than at resignation.",
            cx: "Makes workload a structured, evidenced conversation instead of a complaint at the end of a bad month.",
            evidence: "Span reviewed and agreed adjustments recorded.",
            dependency: "Director's establishment and budget authority",
          }),
        ],
      },
      {
        key: "d365",
        label: "Day 365",
        range: "Months 7–12",
        summary:
          "The year is closed on record, and the next manager inherits what this one learned.",
        activities: [
          linked({
            title: "Full-year impact review",
            owner: "Director",
            does: "Review the year against the day-one baselines: quality, retention, patient experience and budget.",
            why: "The year's value has to be shown in the terms the organisation already measures, not in effort.",
            cx: "Brings the year's commitments, evidence and outcomes into one record the director can read in ten minutes.",
            evidence: "Annual review recorded with evidence pack.",
            dependency: "Quality, retention, experience and budget data",
          }),
          platform("reflection", {
            title: "Hand the year's lessons to the next new manager",
            owner: "New manager",
            does: "Write down what you would tell your own replacement, and give it to the next manager who starts.",
            why: "Without this, the organisation relearns the same first year with every appointment.",
            cx: "Captures the year in the manager's own words and publishes it to the manager community.",
            evidence: "Handover note published to the manager community.",
          }),
          platform("coaching", {
            title: "Decide the next step: deepen or broaden",
            owner: "New manager",
            does: "Decide whether year two deepens this role or broadens toward the next, and say so with the year's evidence attached.",
            why: "A manager who cannot see a second year starts looking for one elsewhere.",
            cx: "A career conversation grounded in what the year showed, rather than what the manager hopes is true.",
            evidence: "Next-step decision recorded with the director.",
          }),
        ],
      },
    ],
  },

  {
    key: "healthco-department-manager",
    tenantSlug: "healthco",
    title: "First year as a department manager",
    description:
      "A twelve-month journey for a manager new to a non-clinical hospital department — patient access, facilities, food services, revenue cycle. The role is deliberately generic: it serves the clinical areas, it inherits commitments made before the manager arrived, and it is measured on service. Illustrative demo content, built from published guidance on first-time manager transitions.",
    estimatedDays: 365,
    category: "onboarding",
    audiences: ["Department managers", "Non-clinical leaders", "New people managers"],
    milestones: [
      {
        key: "week1",
        label: "First week",
        range: "Days 1–7",
        summary:
          "Access, orientation and listening across the departments this role serves. Nothing is changed in the first week on purpose.",
        activities: [
          linked({
            title: "Systems access, org orientation and policy sign-off",
            owner: "HealthCo HR & IT",
            does: "Complete onboarding, confirm system access and sign the policy attestations the role requires.",
            why: "The manager cannot serve the clinical areas until they can see the systems those areas depend on.",
            cx: "A single checklist and one place to record what is still outstanding.",
            evidence: "Access and attestations confirmed.",
            dependency: "HR onboarding, IT provisioning, policy attestations",
          }),
          platform("one_to_one", {
            title: "Listen-only one-to-ones with every direct report",
            owner: "New manager",
            does: "Ask each direct report what works, what breaks, and what the last manager never fixed.",
            why: "A team that has already watched two managers come and go will withhold judgement until it is heard.",
            cx: "Prep, notes and continuity across conversations, so the team is heard before it is reorganised.",
            evidence: "A first one-to-one held with each direct report.",
          }),
          linked({
            title: "Mandatory compliance and safety training",
            owner: "HealthCo Compliance",
            does: "Complete the mandatory compliance and safety training for a hospital department manager.",
            why: "The department's obligations are inherited on day one, whether or not the manager knows them yet.",
            cx: "Reminds and links. The completion record stays in the system of record.",
            evidence: "Training recorded in the LMS.",
            dependency: "LMS and attestation records",
          }),
          resource("Reading the room before the shift starts"),
        ],
      },
      {
        key: "d30",
        label: "Day 30",
        range: "Days 8–30",
        summary:
          "The inherited commitments are written down in the manager's own words, and the cadence with the team is running.",
        activities: [
          linked({
            title: "Document the department's service commitments",
            owner: "New manager",
            does: "Write down what the department has promised the clinical areas: turnaround, coverage, response times.",
            why: "Commitments made before the manager arrived still bind them. Documenting them turns discovery into a conversation.",
            cx: "Puts the inherited commitments in one place, in the manager's own words, with their source.",
            evidence: "Service commitments documented with their source.",
            dependency: "Internal service agreements, ticketing and turnaround data",
          }),
          platform("one_to_one", {
            title: "One-to-one cadence running with every direct report",
            owner: "New manager",
            does: "Hold a one-to-one with every direct report, every week, and keep them when the week gets busy.",
            why: "The cadence is what makes the difference between a team that raises problems and one that hides them.",
            cx: "Keeps the cadence and carries what was agreed forward.",
            evidence: "Cadence held for four consecutive weeks.",
          }),
          linked({
            title: "Learn the budget and the cost centres",
            owner: "HealthCo Finance",
            does: "Walk the budget and cost centres with Finance, and learn what the manager can and cannot move.",
            why: "Every later argument about resourcing is settled in this conversation or lost without it.",
            cx: "Prompts the conversation and holds what the manager learned, while the numbers stay with Finance.",
            evidence: "Budget walkthrough completed with Finance.",
            dependency: "Budget reports and cost-centre structure",
          }),
          resource("Load, recovery and the shape of a week"),
        ],
      },
      {
        key: "d60",
        label: "Day 60",
        range: "Days 31–60",
        summary:
          "A three-priority plan, one measured improvement, and the first honest feedback round.",
        activities: [
          platform("stretch_project", {
            title: "Publish a 90-day plan with three priorities",
            owner: "New manager",
            does: "Commit to three priorities for the department, each with an owner and a date, and share them.",
            why: "The department has been told what to do by three managers. This one has to be clear about what it will actually change.",
            cx: "Committed goals with owners and dates, visible to the team and the director.",
            evidence: "Three priorities committed and visible.",
          }),
          linked({
            title: "Check audit and compliance readiness",
            owner: "HealthCo Compliance",
            does: "Confirm the department's audit and compliance position, and what would fail if inspected this week.",
            why: "Readiness is inherited too, and the manager is accountable for it from the first inspection.",
            cx: "Reminds and links. Readiness is confirmed by the compliance function, not by this platform.",
            evidence: "Readiness confirmed by Compliance.",
            dependency: "Audit schedule and findings",
          }),
          resource("Having the hard conversation in ten minutes"),
          platform("reflection", {
            title: "Separate the quick wins from the traps",
            owner: "New manager",
            does: "Record which obvious fixes are genuinely quick and which will cost more than they save.",
            why: "The first change a new manager makes is the one the department judges them by.",
            cx: "A recorded judgement with its reasoning kept, so the decision can be reviewed later rather than re-argued.",
            evidence: "Two decisions recorded with their reasoning.",
          }),
        ],
      },
      {
        key: "d90",
        label: "Day 90",
        range: "Days 61–90",
        summary:
          "The quarter is reviewed, and the manager moves from doing the work to leading it.",
        activities: [
          linked({
            title: "90-day review with the director",
            owner: "Director",
            does: "Review the quarter against the three priorities and the inherited service commitments.",
            why: "The review is where the manager's read of the department is tested against someone else's.",
            cx: "Assembles the quarter's commitments and evidence into one review record.",
            evidence: "Review recorded with evidence pack.",
            dependency: "Director's review cycle",
          }),
          platform("reflection", {
            title: "Rebalance own time toward managing",
            owner: "New manager",
            does: "Name what the manager is still doing because it is familiar, and hand it back or delegate it.",
            why: "A department manager who keeps doing the operational work has no capacity left to lead it.",
            cx: "Delegation planning that makes the trade-off explicit.",
            evidence: "Delegation plan agreed with the team.",
          }),
          resource("Handing on work without dropping it"),
          platform("coaching", {
            title: "Handle one difficult people situation",
            owner: "New manager",
            does: "Address the situation that everyone knows about and nobody has dealt with.",
            why: "The team's judgement of the new manager is settled by how this one is handled.",
            cx: "Conversation practice plus a route to request coaching support when the case needs more than a first-year manager has.",
            evidence: "Situation addressed and the outcome recorded.",
          }),
        ],
      },
      {
        key: "d180",
        label: "Day 180",
        range: "Months 4–6",
        summary:
          "Sustainability, emerging talent, and the support this manager actually needs.",
        activities: [
          platform("assessment", {
            title: "Mid-year leadership assessment",
            owner: "New manager",
            does: "Re-take the leadership assessment and compare it with the baseline.",
            why: "Six months is long enough to see movement, and short enough to still change the plan.",
            cx: "Re-measures against the baseline in the same terms.",
            evidence: "Reassessment completed and compared to baseline.",
          }),
          platform("stretch_project", {
            title: "Name the department's emerging talent",
            owner: "New manager",
            does: "Name who in the department could take on more, and what development would get them there.",
            why: "A department with no internal bench has to hire its way out of every absence.",
            cx: "Links people to real development activity rather than a private impression.",
            evidence: "Emerging talent named with evidence.",
          }),
          resource("Coaching questions that do not lead the witness"),
          linked({
            title: "Review the service-level trend with stakeholders",
            owner: "New manager",
            does: "Review the service trend with the clinical areas the department serves, and agree what changes.",
            why: "The people the department serves are the ones who decide whether it is working.",
            cx: "Frames the conversation and holds the commitments made in it; the numbers stay in their system.",
            evidence: "Trend reviewed with stakeholders and commitments recorded.",
            dependency: "Service and turnaround reporting",
          }),
        ],
      },
      {
        key: "d365",
        label: "Day 365",
        range: "Months 7–12",
        summary:
          "The year is closed on record, and the role is left easier to inherit than it was found.",
        activities: [
          linked({
            title: "Annual impact review",
            owner: "Director",
            does: "Review the year against the inherited commitments, the three priorities and the department's cost.",
            why: "The manager's case for year two is made here, in the organisation's own measures.",
            cx: "One record of what was committed, what moved and what was blocked.",
            evidence: "Annual review recorded with evidence pack.",
            dependency: "Service, cost and retention data",
          }),
          platform("reflection", {
            title: "Leave the role easier to inherit",
            owner: "New manager",
            does: "Write the handover the next manager would need, including what this year only half-fixed.",
            why: "Departments that restart with every manager never compound their improvement.",
            cx: "Captures the handover in the manager's own words.",
            evidence: "Handover note published.",
          }),
          platform("coaching", {
            title: "Choose the next step",
            owner: "New manager",
            does: "Decide what year two is for, with the year's evidence behind the decision.",
            why: "A manager who cannot see a next step starts looking for one outside the organisation.",
            cx: "A career conversation grounded in the year's evidence.",
            evidence: "Next-step decision recorded.",
          }),
        ],
      },
    ],
  },

  {
    key: "summit-freight-operations-manager",
    tenantSlug: "summit-freight-demo",
    title: "First year as an operations manager",
    description:
      "A twelve-month journey for an operations manager promoted from team leader, owning several teams and customer accounts. The first year is the shift from running a queue to running the people who run queues, under a client contract with penalties. Illustrative demo content, built from COPC's first-90-day attrition research and McKinsey's contact-centre replacement-cost analysis.",
    estimatedDays: 365,
    category: "onboarding",
    audiences: ["Operations managers", "BPO leaders", "New people managers"],
    milestones: [
      {
        key: "week1",
        label: "First week",
        range: "Days 1–7",
        summary:
          "Contracts, the client, and the floor. The manager learns the commercial shape of the account before touching the operation.",
        activities: [
          linked({
            title: "Account immersion: contracts, service levels and penalties",
            owner: "Summit Freight account management",
            does: "Read the contract, the statement of work and the penalty schedule, and record what is unclear.",
            why: "The first client call should not be the first time the manager has read what the account is measured on.",
            cx: "Links the documents and records the manager's understanding and open questions.",
            evidence: "Contract walkthrough completed and questions logged.",
            dependency: "MSA, statement of work, penalty schedules",
          }),
          linked({
            title: "Meet the client counterpart",
            owner: "Client account team",
            does: "Meet the client counterpart face to face, before the first escalation introduces them.",
            why: "A relationship that starts with a failure never fully recovers its footing.",
            cx: "Prompts the introduction and records that it happened.",
            evidence: "Introduction completed.",
            dependency: "Client availability and account management",
          }),
          platform("one_to_one", {
            title: "Listen-only one-to-ones with each team leader",
            owner: "New manager",
            does: "Ask each team leader what the floor actually needs, and what the last manager never heard.",
            why: "The team leaders were promoted for the same reasons and given the same absence of preparation. They will tell the manager the truth once.",
            cx: "Prep, notes and continuity, so the second conversation builds on the first rather than repeating it.",
            evidence: "A first one-to-one held with each team leader.",
          }),
          resource("What good looks like on this account"),
        ],
      },
      {
        key: "d30",
        label: "Day 30",
        range: "Days 8–30",
        summary:
          "The daily rhythm, the one-to-one cadence, and the attrition baseline the year will be measured against.",
        activities: [
          linked({
            title: "Own the daily performance rhythm",
            owner: "New manager with WFM",
            does: "Run the intraday call, the handover and the escalation path, and be the person who owns them.",
            why: "The operation already has a rhythm. If the new manager does not own it, it owns them.",
            cx: "Holds the commitments the rhythm creates, while the reporting stays in workforce planning.",
            evidence: "Rhythm running for two consecutive weeks.",
            dependency: "WFM intraday and service-level reporting",
          }),
          platform("one_to_one", {
            title: "One-to-one cadence with every team leader",
            owner: "New manager",
            does: "Hold a weekly one-to-one with every team leader, including the ones who seem fine.",
            why: "COPC finds that staff who see their team leader as competent are three times more satisfied and twice as likely to stay another year. That competence is built in this cadence.",
            cx: "Keeps the cadence and carries each agreement into the next conversation.",
            evidence: "Cadence held for four consecutive weeks.",
          }),
          linked({
            title: "Establish the attrition and ramp baseline",
            owner: "New manager with HR",
            does: "Record the account's starting attrition and ramp figures with their source and date.",
            why: "Around 70% of first-year attrition happens inside the first 90 days. The year's claim has to be measured against a number that existed on day one.",
            cx: "Records the baseline with its source, so later improvement is testable rather than asserted.",
            evidence: "Baseline recorded with source and date.",
            dependency: "HRIS, WFM and recruitment data",
          }),
          resource("Load, recovery and the shape of a week"),
        ],
      },
      {
        key: "d60",
        label: "Day 60",
        range: "Days 31–60",
        summary:
          "Operating priorities, a coaching cadence through the team leaders, and the first client escalation handled on evidence.",
        activities: [
          platform("stretch_project", {
            title: "Publish 90-day operating priorities",
            owner: "New manager",
            does: "Commit to three operating priorities across the accounts, each with an owner and a date.",
            why: "Ten priorities is how an operation ends up optimising whatever shouted loudest last week.",
            cx: "Committed priorities with owners and dates, visible to the team and the director.",
            evidence: "Priorities committed and visible.",
          }),
          platform("coaching", {
            title: "Build the team leaders' coaching cadence",
            owner: "New manager",
            does: "Make the team leaders hold structured one-to-ones with their agents, and hold them to it.",
            why: "This is the manager's real leverage: the manager cannot coach every agent, but the team leaders can.",
            cx: "Prepares the team leaders' conversations and carries what was agreed forward rather than leaving it to goodwill.",
            evidence: "Coaching cadence running across every team.",
          }),
          resource("Coaching questions that do not lead the witness"),
          linked({
            title: "Sit in on one quality calibration",
            owner: "Summit Freight quality team",
            does: "Attend a quality calibration and learn how the account's scoring actually lands.",
            why: "A manager who has never calibrated will defend a score they cannot explain to the client.",
            cx: "Prompts and records attendance. The scoring judgement belongs to Quality.",
            evidence: "Calibration attended.",
            dependency: "Quality calibration schedule",
          }),
        ],
      },
      {
        key: "d90",
        label: "Day 90",
        range: "Days 61–90",
        summary:
          "The quarter is reviewed, attrition is read early, and the manager stops firefighting.",
        activities: [
          linked({
            title: "90-day review with the operations director",
            owner: "Operations Director",
            does: "Review the quarter on the numbers that matter, and draw the material the client review will use.",
            why: "The same evidence has to serve the internal review and the client conversation, or the two stories diverge.",
            cx: "Assembles the quarter's evidence into one review record the client conversation can be drawn from.",
            evidence: "Review recorded with evidence pack.",
            dependency: "Operations director's review cycle",
          }),
          platform("reflection", {
            title: "Move from firefighting to coaching",
            owner: "New manager",
            does: "Name what the manager is still holding personally, and hand it to the team leaders who should own it by month six.",
            why: "An operations manager who keeps running the queue never builds the team that could run it without them.",
            cx: "Delegation planning that names what is being held onto, and who should own it.",
            evidence: "Delegation plan agreed with the team leaders.",
          }),
          resource("Handing on work without dropping it"),
          linked({
            title: "Early-warning review of attrition",
            owner: "New manager with HR",
            does: "Review attrition and engagement patterns against the day-one baseline, at a level of detail that cannot identify a person.",
            why: "The first 90 days is where the year's attrition is decided. A review at day 90 is the last cheap moment to act.",
            cx: "Aggregate engagement and load patterns only. No individual is scored, and the manager cannot see who said what.",
            evidence: "Early-warning review held with HR.",
            dependency: "HRIS attrition data and aggregate engagement reporting",
          }),
        ],
      },
      {
        key: "d180",
        label: "Day 180",
        range: "Months 4–6",
        summary:
          "The bench, the contract economics, and the conversation most operations managers avoid.",
        activities: [
          platform("assessment", {
            title: "Mid-year leadership assessment",
            owner: "New manager",
            does: "Re-take the leadership assessment and compare it with the baseline taken in the first week.",
            why: "Six months in, the manager's own development is the thing most likely to be quietly dropped.",
            cx: "Re-measures against the baseline in the same terms.",
            evidence: "Reassessment completed and compared to baseline.",
          }),
          platform("stretch_project", {
            title: "Build the team leader pipeline",
            owner: "New manager",
            does: "Name who is ready for the next step and what evidence supports it.",
            why: "McKinsey's case for promoting from within only works if there is a bench to promote from.",
            cx: "Records the pipeline against real development evidence, rather than a private shortlist.",
            evidence: "Pipeline named with evidence.",
          }),
          resource("Having the hard conversation in ten minutes"),
          linked({
            title: "Check seat economics against the contract",
            owner: "New manager with Finance",
            does: "Compare the account's staffing economics with what the contract actually pays for.",
            why: "The manager is accountable for a margin they usually only hear about at renewal.",
            cx: "Holds the comparison with its assumptions visible rather than buried.",
            evidence: "Seat economics reviewed with Finance.",
            dependency: "Account profitability and contract terms",
          }),
        ],
      },
      {
        key: "d365",
        label: "Day 365",
        range: "Months 7–12",
        summary:
          "The year is closed on record, with a playbook instead of a memory.",
        activities: [
          linked({
            title: "Annual account review",
            owner: "Operations Director",
            does: "Review service levels, attrition against the contract ceiling, ramp time and client satisfaction for the year.",
            why: "The renewal conversation is won on evidence, and lost on narrative.",
            cx: "One record across every measure the contract names.",
            evidence: "Annual review recorded with evidence pack.",
            dependency: "Contract terms, HRIS and service reporting",
          }),
          platform("reflection", {
            title: "Hand over a playbook, not a memory",
            owner: "New manager",
            does: "Capture the operating rhythm that worked, so the next manager inherits a method rather than a phone full of contacts.",
            why: "Operations knowledge that lives only in one manager's head leaves with them.",
            cx: "Publishes the playbook in the manager's own words.",
            evidence: "Playbook published.",
          }),
          resource("Reading the room before the shift starts"),
          platform("coaching", {
            title: "Show the bench you built and choose the next step",
            owner: "New manager",
            does: "Present the team leaders developed and agents promoted, then decide what year two is for.",
            why: "The manager's real output is people who can replace them.",
            cx: "Brings the bench and the year's evidence into one career conversation.",
            evidence: "Bench summary produced and next step recorded.",
          }),
        ],
      },
    ],
  },
];