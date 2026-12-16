// Content for the marketing-site handoff kit. Kept as data so the page stays presentational.
// Everything marked [PLACEHOLDER] or [CONFIRM] must be replaced by the owner before publishing.

export const PRODUCT_URL = "https://curiosityled.ai";

export const howToUse = [
  {
    step: "1",
    title: "Create the new app",
    body: "In Base44, start a brand-new app. Do not reuse this one. Name it something like Curiosity Led Website. Set it Public, because a marketing site has to be readable by anyone.",
  },
  {
    step: "2",
    title: "Paste the master prompt",
    body: "Open the Master prompt tab, copy the whole block, and send it as the first message in the new app. It carries the positioning, sitemap, copy rules, brand and SEO requirements.",
  },
  {
    step: "3",
    title: "Add the screenshots",
    body: "Work through the Screenshots tab first. Upload the captures to the new app's chat so it can match your real branding rather than inventing one.",
  },
  {
    step: "4",
    title: "Send me the research",
    body: "Upload the competitor analysis and the meeting transcripts here. I will turn them into a positioning brief and rewritten page copy you can paste into the new app.",
  },
  {
    step: "5",
    title: "Point the domain",
    body: "Move curiosityled.ai to the new site and give the product app its own address. Update the sign-in link in the new site to whatever the product app's address becomes.",
  },
];

export const masterPrompt = `You are building the public marketing website for Curiosity Led.

This app is ONLY the website. It is not the product. There are no app screens, no product data, no user records, and no accounts of its own.

## 1. The business

Curiosity Led is the manager intelligence and development platform that connects managerial judgment, everyday behavior, and business performance to build more effective managers. It turns workforce and performance signals into targeted manager development, measurable behavioral improvement, and stronger business outcomes. It helps an organisation see how its managers and teams are actually doing, decide what to change, and then measure whether the change worked.

Positioning rules (from the owner's competitive analysis):
- The distinction is what Curiosity Led measures and improves, not where or how it delivers development. AI coaching, learning in the flow of work and personalised journeys are becoming industry expectations, so never lead with them.
- Lead with the closed loop: signal, intervention, measured behavioral change, business outcome.
- Managers first. Complementary to the customer's existing HR system, never a replacement for it.
- Employee sentiment is aggregated and permission-controlled and never sets a manager's competency rating.
- Do not name competitors on the site. Do not state that any vendor lacks a capability.
- Do not present roadmap items (a signal engine, a manager intelligence graph, Microsoft Copilot access, importing sentiment from other platforms) as shipped. Mark any proactive-detection claim [CONFIRM].

The product's centre is a Leadership Intelligence Hub, which combines:
- A manager effectiveness view, built from aggregated team signals rather than individual scoring.
- Wellbeing aggregates with a privacy floor: nothing is reported below a minimum group size the organisation sets.
- An intervention ledger that records a change when it is decided, with the expected effect written down before the result is known, so the outcome can be measured rather than claimed.
- Workforce cost exposure that turns workforce signals into money, using the organisation's own stated assumptions (replacement cost, baseline attrition, ramp time) rather than hidden constants.
- Short daily check-ins, goals, assessments and development plans that feed the above.

It is used by three kinds of buyer: general business leaders (HR, L&D, COO), BPO and contact-centre operators, and healthcare systems.

## 2. Who the site speaks to

Three audiences. Each gets its own page, and the homepage routes to all three within one screen of the hero.

1. Business leaders. They already run engagement surveys and leadership programmes. Their frustration is that nothing they run produces evidence of change. Lead with proof and measurement.

2. BPO and contact-centre operators. Their dominant problem is frontline attrition and the cost of it, plus manager capability across many small shift teams. Lead with cost exposure, account-level visibility, and early warning. One named engagement, Go Flat Bridge, is a reference pathway and should be handled as [CONFIRM] until the owner confirms how it may be described.

3. Healthcare leaders. Their problem is workforce stability and manager burnout in shift-based clinical support teams. Lead with retention of the people in the middle, and with a privacy model that will survive a conversation with clinical leadership.

## 3. Hard rules

- Do not build login, registration, invitations, or any account creation. The only account action anywhere on the site is a "Sign in" link to ${PRODUCT_URL}. It appears in the header, the footer, and the closing call to action.
- Do not invent statistics, customer names, logos, testimonials, quotes, certifications or outcome claims. If a number or a proof point is needed and not supplied, write [PLACEHOLDER: what is needed] in the copy and add it to a NOTES section at the bottom of the page file. Never guess a figure.
- Do not describe individual performance scoring, ranking of named people, or monitoring of individuals. The product's whole position is that it reads groups, not people. Language that contradicts this is a factual error.
- Do not claim clinical, diagnostic or medical outcomes for the healthcare page. It is a workforce product, not a clinical one.
- No dark patterns, no fake urgency, no invented scarcity, no stock photography of unrelated smiling office people where a real screenshot would serve.
- Write in plain English. Short sentences. No jargon such as "synergy", "holistic", "empower", "unlock potential", "journey of transformation". Do not use em dashes in body copy.

## 4. Sitemap and routes

/ Home
/business For business leaders
/bpo For BPO and contact-centre operators
/healthcare For healthcare systems
/how-it-works The method and the product, in depth
/pricing Packages and what each includes
/about Why this exists and how it is built
/resources Insights index
/contact Talk to us
/privacy Privacy policy
/terms Terms of service

Every page has a shared header (logo, primary nav, Sign in link) and a shared footer (nav, sign in, legal, copyright).

## 5. Page briefs

Home
Hero: headline, one-sentence subhead, primary CTA to /how-it-works, secondary CTA "Sign in" to ${PRODUCT_URL}.
Audience triage: three cards, one per audience, each a single sentence and a link.
The problem: two short paragraphs on why leadership programmes fail to produce evidence.
What it does: three cards, each a concrete capability, not a benefit slogan.
How it works: three numbered steps, signal, decide, prove.
Differentiation: four short claims, each one sentence, each defensible from the product.
Closing CTA band: one line inviting a walkthrough, linking to /contact.

/business
Audience: HR, L&D, COO, people analytics. H1 speaks to not knowing which managers are struggling. Sections: what you see, how it fits alongside existing tools, what it takes to run, closing CTA.

/bpo
Audience: operations directors and HR leads in BPO and contact centres. H1 speaks to attrition being a visible pattern rather than a surprise. Sections: the economics of frontline attrition and how exposure is modelled from the operator's own assumptions; account-level visibility; frontline check-ins that fit a shift; manager capability across accounts; the intervention ledger applied per account; a short block on the Go Flat Bridge pathway marked [CONFIRM]; closing CTA.

/healthcare
Audience: health system HR, workforce, and operational leadership. H1 speaks to retaining the people in the middle. Sections: the pressure; what is measured and what is deliberately not; manager capability across shift teams; the privacy model, written so a clinical leader can defend it; closing CTA.

/how-it-works
The method in three stages, each with a plain-language explanation and a placeholder for a real product screenshot. A short section on the privacy floor and why aggregates only is a design decision, not a limitation. A section on the intervention ledger and why recording the expectation before the result matters.

/pricing
Three packages plus implementation. [PLACEHOLDER: package names, prices, inclusions and billing terms must be taken from the product's own pricing page, not invented.] Include a comparison of what each package covers and a line on what is not included.

/about
Why the company exists, the evidence-first stance, and how the product is built. [PLACEHOLDER: founder name, background and any company facts must be supplied by the owner.]

/resources
An index page. Start with the article themes listed in the research brief. Each article is a real page with a title, a one-paragraph summary and body content. Do not publish empty stubs.

/contact
A short form: name, work email, organisation, audience (business, BPO, healthcare), and what they want to understand. Submitting must actually deliver the enquiry to the owner. [PLACEHOLDER: destination address.]

/privacy and /terms
Real, readable policy pages. [PLACEHOLDER: legal review. Do not publish boilerplate that misstates what the site collects.]

## 6. Brand

Accent: #0202ff. Use it sparingly, for links, focus rings and one primary button per screen. Never as a large background field.
Ink: #0f1115 for headings. Body: #3b414d. Muted: #6c727f.
Paper: #fbfaf7. Card surface: #ffffff. Border: #e4e1da.
Radius: 12px on cards and buttons.
Logo: use the Curiosity Led mark supplied with this brief. Do not redraw, recolour or rotate it.
Type: a modern grotesque for headings, a readable serif or humanist sans for long body copy. Set headings tight and large, body at a comfortable measure of about 68 characters.

## 7. Design direction

This must not look like the product app. It is an editorial marketing site: generous white space, one idea per section, real screenshots rather than abstract illustrations, and type doing most of the work. Alternate paper and white sections. Keep the nav to five items plus Sign in. No carousels, no auto-playing video, no scroll-jacking. Motion is limited to a short, subtle fade or rise on section entry, and must respect prefers-reduced-motion.

Mobile first: the three audience cards stack, the nav collapses to a single menu, and every tap target is at least 44px.

## 8. SEO

Every page needs a unique title under 60 characters, a meta description of 140 to 160 characters, one H1, a logical H2 and H3 structure, and descriptive alt text on every image. No two pages target the same primary intent. Add a sitemap, a robots file that allows indexing, and internal links so every page is reachable within two clicks of the homepage. Use the platform's own SEO settings rather than hand-rolling meta tags where the platform provides them.

## 9. Build order

1. Header, footer and the design tokens.
2. Home, complete.
3. /business, /bpo, /healthcare.
4. /how-it-works and /pricing.
5. /about, /resources, /contact.
6. /privacy and /terms.
7. SEO pass, sitemap, and a mobile pass at 390px and 768px.

## 10. Before you publish

List every [PLACEHOLDER] and [CONFIRM] you left in the site, in one place, so the owner can work through them. Do not quietly remove a placeholder by inventing content.`;

export const pageCopy = [
  {
    route: "/",
    name: "Home",
    purpose: "Orient a cold visitor in five seconds and route them to their own audience page.",
    blocks: [
      { h: "Eyebrow", p: "Manager intelligence" },
      { h: "Headline", p: "Reviews stop being subjective." },
      {
        h: "Subhead",
        p: "Curiosity Led captures how your managers and their teams are actually performing, consistently, all year, so a review reflects the record instead of the mood of the week.",
      },
      { h: "Primary CTA", p: "See how it works — links to /how-it-works. Secondary: Sign in — links to " + PRODUCT_URL },
      { h: "Audience card 1 — business", p: "For business leaders. See which managers are carrying load and which are quietly losing it, before it shows up in attrition." },
      { h: "Audience card 2 — BPO", p: "For BPO and contact centres. A consistent, agnostic record of how each team is performing against the deliverables in the client contract." },
      { h: "Audience card 3 — healthcare", p: "For healthcare. Protect the people who protect patients, without turning care into a surveillance dashboard." },
      { h: "The problem — heading", p: "Ask a manager in March and you get a memory. Ask every week and you get a record." },
      {
        h: "The problem — body",
        p: "Performance review is usually one subjective question, asked once a year. Whoever is in front of you that week sets the score. Someone consistently strong can fall off for three weeks and lose the year, and nobody can prove otherwise. The fix is not a better review form. It is a record collected while the work was happening.",
      },
      { h: "The problem — quote", p: "From a BPO operator in a December 2026 working session: 'If I look at your record throughout the entire year, I'll see that you've been consistently acing it.' [CONFIRM: written permission to quote, even unattributed.]" },
      { h: "Capability 1", p: "A record, not a memory. Short check-ins capture how the work is going, in the rhythm people already work in, so the year has evidence behind it." },
      { h: "Capability 2", p: "Quantitative and qualitative together. Role-specific KPI questions sit alongside a short wellbeing check, so a number never stands on its own." },
      { h: "Capability 3", p: "Development, not punishment. Where the record dips, the next step is a development conversation, a goal or a support plan, not a surprise at review time." },
      { h: "Capability 4", p: "One dashboard. Check-ins, goals, KPIs, reviews and development in one place instead of five systems and a spreadsheet. [CONFIRM: confirm this matches the shipped navigation.]" },
      { h: "Capability 5", p: "Frontline access without a login. People who are not at a desk complete a check-in from a web link or Teams, with nothing to install." },
      { h: "How it works — step 1", p: "Signal. Short check-ins, goal movement and assessment results show where pressure is building, at team level." },
      { h: "How it works — step 2", p: "Decide. The Hub names the pattern, the population it applies to, and what it would cost to leave alone." },
      { h: "How it works — step 3", p: "Prove. The intervention is logged with its expectation, then read against what actually moved." },
      { h: "Differentiation 1", p: "The record, not the mood. We measure what happened across the year, not what someone remembers in review week." },
      { h: "Differentiation 2", p: "Built for shift-based and frontline teams, not only for people at desks." },
      { h: "Differentiation 3", p: "Aggregates only, by design, with a floor you set and can raise. A manager sees the pattern, never a named person's score." },
      { h: "Differentiation 4", p: "Your data comes back out. Every record exports, so no one is held by their own history. [CONFIRM: confirm CSV export covers every record type before publishing.]" },
      { h: "Closing CTA", p: "Bring us a real problem. A 30-minute walkthrough on your own numbers. Links to /contact." },
    ],
  },
  {
    route: "/business",
    name: "Business leaders",
    purpose: "Convert HR, L&D and operating leaders who already buy development and are tired of unproven programmes.",
    blocks: [
      { h: "Headline", p: "Know which managers are carrying load, and which are quietly losing it." },
      {
        h: "Subhead",
        p: "Most organisations can tell you what their engagement score was. Very few can tell you which manager needs help this month, or whether last quarter's intervention did anything.",
      },
      { h: "What you see", p: "A manager effectiveness view across your organisation, built from aggregated team signals. Where capability is thin, where load is concentrated, and where the two overlap." },
      { h: "What you see", p: "Wellbeing at team level, reported only above the group size you set. Enough to act on, never enough to identify a person." },
      { h: "What you see", p: "An intervention ledger. Every change you make, who owns it, what you expected, and what moved." },
      { h: "How it fits", p: "It sits alongside your existing survey and your learning platform. It does not replace the survey; it explains what to do between surveys, and then checks the work." },
      { h: "What it takes", p: "A short check-in cadence, a manager population, and one owner. Implementation is scoped with you. [PLACEHOLDER: implementation timeline and effort, confirmed by the owner.]" },
      { h: "Closing CTA", p: "Walk through the Hub on your own structure. Links to /contact." },
    ],
  },
  {
    route: "/bpo",
    name: "BPO and contact centres",
    purpose: "Speak to operators whose economics are dominated by frontline attrition and thin manager coverage.",
    blocks: [
      { h: "Headline", p: "Attrition is not a surprise. It is a signal you cannot see yet." },
      {
        h: "Subhead",
        p: "By the time a team lead resigns, the pattern was already there for weeks. Curiosity Led reads the pattern while it is still cheap to act on.",
      },
      { h: "The problem", p: "At review time, a team lead's view of a person is a memory of the last few weeks. A client complaint from March is forgotten by November. The record that would have settled it was never kept." },
      { h: "You define the KPIs, not the client", p: "Deliverables come from the contract. The role is sold to do a defined set of things, and that is what gets tracked. If a client wants more, the contract changes first and the measure changes with it." },
      { h: "The economics", p: "Frontline attrition has a replacement cost and a ramp cost. The Hub models exposure from your own assumptions: replacement cost per seat, your baseline annual attrition, your ramp months. Change an assumption and every figure moves with it, visibly." },
      { h: "Account level truth", p: "Attrition is rarely uniform. The Hub reads it per customer account, against the ceiling written into that account's contract, so a blended company average never hides the account that is about to breach." },
      { h: "Frontline check-ins that fit a shift", p: "Short check-ins designed for people who are not at a desk. Delivered on the cadence your operation runs, with the option of custom operational questions instead of a standard set." },
      { h: "Manager capability across accounts", p: "Team leads are where retention is won. The Hub shows where manager capability is thin across accounts and shifts, and which leads are carrying more than their share." },
      { h: "The ledger, applied per account", p: "Change the one-to-one cadence on one account. Log it with an expected effect. Read the result against exactly that population, not against the whole company." },
      { h: "What the business gets — top performers", p: "The people who are consistently strong become visible, so they can be put in the position to thrive rather than discovered by accident." },
      { h: "What the business gets — a bench", p: "When a new account lands, you know who is ready and who is next in line to take the baton, because the record already says so." },
      { h: "What the business gets — cross-trained teams", p: "A lead who has brought one account up to speed can move to the next and run the same play. That is how cross-trained teams get built rather than hoped for." },
      { h: "What is not on this page yet", p: "[ROADMAP — do not publish: client records, staff-to-client assignment, client-facing feedback forms, a client review step, per-client dashboards and Salesforce import were all discussed in the December 2026 sessions and are not built. This page must sell the manager record, not client-level reporting.]" },
      { h: "Go Flat Bridge", p: "[CONFIRM: the owner must confirm how the Go Flat Bridge engagement may be described, including whether the name, the account names or any outcome may appear. Until confirmed, describe the BPO capability only, with no named client.]" },
      { h: "Closing CTA", p: "Bring one account and its attrition number. We will show you what the Hub would have flagged and when. Links to /contact." },
    ],
  },
  {
    route: "/healthcare",
    name: "Healthcare",
    purpose: "Speak to health system workforce leaders about stability in shift-based clinical support teams, without clinical claims.",
    blocks: [
      { h: "Headline", p: "Retention starts with the people in the middle." },
      {
        h: "Subhead",
        p: "Between your clinical leadership and your frontline sits a layer of supervisors holding a shift together. When that layer thins, everything above it feels the pressure.",
      },
      { h: "The pressure", p: "Rostering gaps, turnover in support roles, and supervisors absorbing load they were never resourced for. The result is a workforce problem that gets discussed in clinical language and never measured in workforce terms." },
      { h: "What is measured", p: "Team-level signals from short check-ins, manager capability across shift teams, and movement in the goals and development work you already run." },
      { h: "What is deliberately not measured", p: "No patient information. No clinical outcomes. No individual scoring of named staff. Nothing that would put a supervisor in front of a performance conversation based on a check-in score." },
      { h: "Privacy a clinical leader can defend", p: "Aggregates only, with a minimum group size you set and can raise. Reporting is withheld rather than approximated when a group is too small. Every threshold behind a statement is traceable to the settings in force when it was made." },
      { h: "Closing CTA", p: "A short conversation about your shift structure and where turnover concentrates. Links to /contact." },
    ],
  },
  {
    route: "/pricing",
    name: "Pricing",
    purpose: "Give a buyer enough shape to self-qualify without publishing invented numbers.",
    blocks: [
      { h: "Structure", p: "Three packages, ascending by manager coverage and reporting depth, plus a one-time implementation. [PLACEHOLDER: package names, prices, inclusions, billing terms and minimum term must come from the product's own pricing page.]" },
      { h: "Essentials", p: "[PLACEHOLDER: inclusions.]" },
      { h: "Growth", p: "[PLACEHOLDER: inclusions, including add-on manager and participant blocks if applicable.]" },
      { h: "Organization", p: "[PLACEHOLDER: inclusions, including multi-entity or partner arrangements if applicable.]" },
      { h: "Implementation", p: "[PLACEHOLDER: scope and fee.]" },
      { h: "What is not included", p: "State it plainly. Buyers trust a page that tells them what costs extra." },
    ],
  },
  {
    route: "/about",
    name: "About",
    purpose: "Establish why the company exists and the evidence-first stance behind the product.",
    blocks: [
      { h: "Why this exists", p: "Leadership development is one of the few large categories where the spend is rarely tested against the result. Curiosity Led was built to close that gap: to make a leadership decision recordable, and its effect visible." },
      { h: "The stance", p: "We would rather tell you that the evidence is insufficient than narrate a small sample. Where a group is too small to report, we withhold the number." },
      { h: "The founder", p: "[PLACEHOLDER: name, background and why they started this. Owner to supply.]" },
      { h: "How it is built", p: "[PLACEHOLDER: company facts, team, location, any certifications. Owner to supply. Do not invent credentials.]" },
    ],
  },
  {
    route: "/resources",
    name: "Resources",
    purpose: "Capture search demand and give the sales conversation something to send afterwards.",
    blocks: [
      { h: "Format", p: "An index of articles, each with a title, a one-paragraph summary and a real body. No empty stubs, no 'coming soon'." },
      { h: "Article 1", p: "Why leadership programmes fail the evidence test." },
      { h: "Article 2", p: "How to measure whether a management intervention worked." },
      { h: "Article 3", p: "Frontline attrition in BPO: what to measure before people leave." },
      { h: "Article 4", p: "Reporting wellbeing without identifying anyone." },
      { h: "Article 5", p: "Manager effectiveness: what to measure and what to ignore." },
      { h: "Article 6", p: "The cost of replacing a frontline employee, and why the range is so wide." },
    ],
  },
  {
    route: "/contact",
    name: "Contact",
    purpose: "Turn interest into a booked conversation, and capture the audience so the follow-up is relevant.",
    blocks: [
      { h: "Headline", p: "Bring us a real problem." },
      { h: "Subhead", p: "Tell us what you are trying to change and we will show you what the Hub would measure." },
      { h: "Form fields", p: "Name, work email, organisation, audience (business, BPO, healthcare), and what you want to understand. [PLACEHOLDER: destination address and response expectation.]" },
      { h: "Alternative", p: "For existing users, the sign-in link goes to " + PRODUCT_URL + ". There is no account creation anywhere on this site." },
    ],
  },
];

export const seoRows = [
  { page: "/", title: "Curiosity Led | Reviews stop being subjective", desc: "Capture how your managers and teams are actually performing, consistently all year, so a review reflects the record instead of the mood of the week.", intent: "Brand and category discovery", kw: "objective performance reviews, manager performance record, manager intelligence platform" },
  { page: "/business", title: "Manager effectiveness and evidence for business leaders", desc: "See which managers are carrying load and which are quietly losing it, with team-level wellbeing and an intervention ledger that measures results.", intent: "Commercial investigation, HR and L&D buyer", kw: "manager effectiveness, measure leadership development ROI" },
  { page: "/bpo", title: "BPO attrition visibility and frontline retention | Curiosity Led", desc: "Model attrition exposure from your own assumptions, read it per customer account, and see the pattern while it is still cheap to act on.", intent: "High-intent, vertical problem search", kw: "BPO attrition rate, contact centre agent retention, frontline attrition cost" },
  { page: "/healthcare", title: "Workforce stability for healthcare shift teams | Curiosity Led", desc: "Support the supervisors holding shifts together, with team-level signals and a privacy model built for clinical leadership.", intent: "Vertical problem search, workforce and HR leadership", kw: "healthcare workforce retention, supervisor burnout support" },
  { page: "/how-it-works", title: "How it works: signal, decide, prove | Curiosity Led", desc: "Short check-ins surface the pattern, the Hub names the population, and every intervention is logged before the result is known.", intent: "Product evaluation", kw: "how to measure management intervention impact" },
  { page: "/pricing", title: "Pricing | Curiosity Led", desc: "Packages by manager coverage and reporting depth, plus implementation. See what each includes and what sits outside it.", intent: "Purchase intent", kw: "leadership platform pricing" },
  { page: "/about", title: "About Curiosity Led", desc: "Why we built a leadership platform that measures the intervention rather than the mood, and says so when the evidence is thin.", intent: "Trust and due diligence", kw: "about curiosity led" },
  { page: "/resources", title: "Insights on leadership evidence and frontline retention", desc: "Practical writing on measuring management interventions, reporting wellbeing safely, and frontline attrition in BPO.", intent: "Informational, top of funnel", kw: "measure leadership intervention, frontline attrition analysis" },
  { page: "/contact", title: "Talk to Curiosity Led", desc: "Tell us what you are trying to change and we will show you what the Hub would measure. Business, BPO and healthcare.", intent: "Conversion", kw: "leadership platform demo" },
];

// Source: Competitive Watch alerts of Dec 10 and Dec 14, 2026 (supplied by the owner).
export const suppliedCompetitors = [
  { name: "Workday (Peakon, Talent Sentiment Agent, Sana Coach)", angle: "Talent Sentiment Agent generally available Dec 9, 2026. Detects emerging disengagement patterns and gives managers insights. Direction: sentiment-led, employees and people leaders, HCM ecosystem expansion. Highest relevance." },
  { name: "Skillsoft", angle: "Skills Intelligence in early access; AI Coach in Microsoft Teams and discoverable in Copilot (Q3 FY2027 earnings, Dec 9, 2026). Moving from content to an intelligence and development platform. Pricing and full coaching scope unverified." },
  { name: "Cornerstone", angle: "Previously reported readiness capabilities (November release). Nothing further verified from the Dec 10 webinar description." },
  { name: "LEADx, Rival/SilkRoad, SumTotal, Engagedly, LMS365/Zensai", angle: "No new qualifying change verified. Public coverage limited; pricing and unpublished releases unverified." },
];

export const positioning = {
  source: "Competitive Watch alerts, Dec 10 and Dec 14, 2026. Strategic comparisons of direction, not verified feature parity.",
  statement: "Curiosity Led turns workforce and performance signals into targeted manager development, measurable behavioral improvement, and stronger business outcomes.",
  shift: "Both reports agree: AI coaching, learning in the flow of work and personalised journeys are becoming table stakes. The defensible ground is what is measured and improved, not where or how development is delivered.",
  declining: ["AI-powered coaching", "Learning in the flow of work", "Personalized development journeys"],
  strong: ["Managerial judgment diagnostics", "Competency-to-KPI alignment", "Evidence-based behavioral improvement"],
  vs: [
    { dim: "Intelligence", them: "Workforce sentiment", us: "Managerial judgment and behavior" },
    { dim: "Primary user", them: "Employees and people leaders", us: "Managers first" },
    { dim: "Intervention", them: "Contextual recommendations", us: "Competency-linked development" },
    { dim: "Measurement", them: "Engagement and workforce outcomes", us: "Behavioral improvement and operational KPIs" },
    { dim: "Commercial approach", them: "HCM ecosystem expansion", us: "HCM-agnostic manager enablement" },
  ],
  loop: ["Signal", "Intervention", "Behavioral change", "Business outcome"],
  messagingRules: [
    "Lead with the closed loop: signal, intervention, measured change, business outcome. Never lead with 'AI coaching'.",
    "Position as complementary to the customer's existing HR system. Never ask them to replace it.",
    "Managers first. Employee sentiment is aggregated and permission-controlled and never sets a manager's competency rating.",
    "Do not name competitors on the public site. Compare on method, not on vendors.",
  ],
  doNotClaim: [
    "Do not present the Atreus Signal Engine, Manager Intelligence Graph, Copilot/MCP access, or sentiment import as shipped. The reports list them as proposed roadmap.",
    "Do not claim 'proactive' detection beyond what the product does today. [CONFIRM with the owner what is live.]",
    "Do not state that Workday, Skillsoft or others lack a capability. The reports say gaps are strategic opportunities, not verified deficiencies.",
    "Do not use the four-stage maturity model as fact. It is a conceptual model, not a validated assessment.",
    "Do not claim client-level reporting of any kind: client records, staff-to-client assignment, client feedback forms, client reviews or per-client dashboards. Discussed in December 2026, not built.",
    "Do not claim Salesforce, CRM, Slack or Homebase integration as live. Salesforce and Slack are roadmap; Homebase is unconfirmed and blocked on vendor documentation.",
    "Do not claim attendance is already part of the performance measure. The buyer asked for it; the integration is not confirmed.",
    "Do not name Go Flat Bridge, its accounts or its people as a client reference without written permission. The December sessions were a pilot, not a signed reference.",
  ],
  tensions: [
    "The reports position Curiosity Led as a manager intelligence and development platform. The earlier master prompt said leadership intelligence platform. The prompt is now updated to the reports' wording.",
    "The reports centre manager development and behavior. The Hub centres team signals, wellbeing aggregates and cost exposure. Both can be true, but the owner should decide which leads the homepage.",
    "Reports name the AI assistant Atreus. Decide whether Atreus is a public brand name on the site.",
  ],
};

// Verbatim from the December 2026 implementation sessions. Every quote needs written
// permission before it appears on the public site, attributed or not.
export const buyerVoice = [
  { who: "BPO operator", context: "The core pain", quote: "It's having a very agnostic overview of the performance of my staff. Captured on a consistent basis." },
  { who: "BPO operator", context: "Why reviews fail", quote: "Right now it's a subjective question that's asked. If I'm pissed with you as my employer under me, I'm going to give you a bad review." },
  { who: "BPO operator", context: "What he wants instead", quote: "But if I look at your record throughout the entire year, I'll see that you've been consistently acing it." },
  { who: "BPO operator", context: "Development, not punishment", quote: "You may have fallen off in the past three weeks, but again that's where the development or the PIPs come into play." },
  { who: "BPO operator", context: "The outcome", quote: "To be able to have a true reflection of how the employee is performing." },
  { who: "BPO operator", context: "What he does with it", quote: "Once I can understand how my employees perform, I then can improve on that by giving him development roles and tools to enhance where needed. Maybe this guy's a seven, I'll pick him from a seven to a nine." },
  { who: "BPO operator", context: "The business case", quote: "Identify my top performers so I can potentially put them in the position to thrive." },
  { who: "BPO operator", context: "The business case", quote: "Who's next in line to take the baton." },
  { who: "BPO operator", context: "The business case", quote: "What you're creating is cross-trained teams across the board." },
  { who: "BPO operator", context: "Consolidation", quote: "A single viewpoint, a single dashboard, if you may." },
  { who: "Founder", context: "The frame", quote: "This becomes more than just a performance tool. It's to help managers lead their team." },
  { who: "BPO operator", context: "Whose KPIs count", quote: "The tail can't wag the dog." },
  { who: "BPO operator", context: "The exit objection", quote: "Suppose I decide to cut you in three years, can I get my information back out?" },
];

// Demonstrated in the live pilot, December 2026. These are safe to describe.
export const liveToday = [
  "Morning and evening check-ins with the day's three priorities, rolled over or ticked off.",
  "Frontline check-in by web link or Teams, with no login and no app to install.",
  "Staff added without an account, singly or by CSV upload.",
  "Role-specific check-ins: four quantitative KPI questions plus a short wellbeing check.",
  "Team view: one place to capture staff performance and read progress.",
  "Performance area covering goals, KPIs, check-ins and missed check-ins.",
  "One-on-one preparation briefs drawn from check-in notes, plus follow-up.",
  "HR Business Partner area for performance issues, PIPs and documentation.",
  "Develop: catalogs, courses, resources, certificates and conversational learning.",
  "Leadership reporting by stage and level, from aggregated signals only.",
  "Reports, scheduled board packs and CSV export of the record.",
  "Compliance readiness tracking for SOC 2, ISO 27001 and ISO 42001.",
];

// Discussed in the same sessions and NOT built. Do not put these on the site.
export const roadmap = [
  "Client records and staff-to-client assignment, including multiple assignments and client-specific emails.",
  "Client review step, client feedback form and periodic client check-ins.",
  "Per-client dashboard view.",
  "Salesforce or other CRM import for client and assignment data.",
  "Slack component.",
  "Homebase attendance sync — vendor documentation still outstanding, technically unconfirmed.",
  "Broader external activity data (Outlook, phone systems, chat) and outage resynchronisation.",
];

export const research = {
  competitors: [
    ...suppliedCompetitors,
    { name: "Lattice, 15Five, Leapsome, Culture Amp, Workleap", angle: "Category incumbents for engagement, reviews and manager effectiveness. Compare on whether they measure the effect of an intervention or only the state of engagement." },
    { name: "Qualtrics EX, Workday Peakon", angle: "Enterprise listening. Compare on aggregation and privacy depth, and on whether cost exposure is modelled at all." },
    { name: "Betterworks, Perdoo", angle: "Goals and OKR tooling. Compare on whether goals connect to a retention or capability measure." },
    { name: "NICE, Verint, Calabrio, Playvox, EvaluAgent", angle: "Workforce engagement management in contact centres. Compare on whether they read manager capability and attrition exposure per customer account." },
    { name: "Press Ganey, HealthStream, Laudio", angle: "Healthcare workforce and engagement. Compare on supervisor-layer focus and on how they handle minimum group sizes." },
  ],
  keywords: [
    "Leadership: manager effectiveness, measure leadership development impact, leadership programme ROI, management intervention measurement",
    "BPO: agent attrition rate benchmark, frontline attrition cost, contact centre retention strategy, team leader effectiveness BPO",
    "Healthcare: healthcare workforce retention, nurse supervisor burnout, shift team engagement, safe wellbeing reporting",
    "Method: how to measure if a management intervention worked, reporting wellbeing without identifying individuals, minimum group size reporting",
  ],
  claimsToVerify: [
    "Annual frontline agent attrition range, with a named source and year. Do not publish a range without a citation.",
    "Fully loaded cost of replacing one frontline employee, with the direct versus fully loaded distinction made explicit.",
    "Ramp time to full productivity for a new frontline hire, with a source.",
    "Any healthcare turnover figure. Health system workforce turnover varies enormously by role and region.",
    "Any statement that a named client achieved a specific result. This requires written permission, not a memory of a conversation.",
    "Any certification, audit outcome or compliance claim. Only state what has actually been issued.",
  ],
  inputsNeeded: [
    "Your competitor analysis, as a document or spreadsheet.",
    "Meeting transcripts, especially BPO and healthcare discovery calls, since the buyer's own words are the best source of page copy.",
    "Confirmed package names, prices, inclusions and billing terms.",
    "Logo files: full lockup, mark only, light and dark variants, in SVG or high-resolution PNG.",
    "Founder and company facts for /about.",
    "Contact destination address and expected response time.",
    "Written confirmation of how Go Flat Bridge may be described, and whether any account or outcome may be named.",
    "Any real screenshot you are willing to publish, and confirmation that no client data is visible in it.",
  ],
};

export const screenshotChecklist = [
  { page: "Manager Today", route: "/today", viewport: "1440px and 390px", capture: "The full first screen, with the hero header and the top two cards visible.", why: "This is the most distinctive screen in the product. It carries the visual identity better than any marketing illustration." },
  { page: "Perform / team view", route: "/team", viewport: "1440px", capture: "The scope switcher, attention list and one expanded team row.", why: "Shows the team-level reading of managers, which is the core claim." },
  { page: "Leadership Intelligence Hub", route: "/Insights?tab=org", viewport: "1440px", capture: "The top of the Hub with the executive pulse and one capability card. Crop out any client name or real person.", why: "The Hub is the product's centre and the strongest evidence of substance." },
  { page: "Account effectiveness", route: "/Insights?tab=org", viewport: "1440px", capture: "The account effectiveness section and the exposure strip, using demo data only.", why: "Essential for the BPO page. Only publish if the figures are clearly demo data." },
  { page: "Check-in, morning", route: "/today", viewport: "390px", capture: "A completed morning check-in card with three measures visible.", why: "Shows that the daily signal is short and humane, which answers the surveillance objection." },
  { page: "Frontline web check-in", route: "/ic-checkin", viewport: "390px", capture: "The token-gated check-in as a frontline person sees it, with demo data.", why: "The single best asset for the BPO page, because it proves the product is not desk-only." },
  { page: "Intervention ledger", route: "/Insights?tab=org", viewport: "1440px", capture: "Two logged interventions with an expected and a measured effect.", why: "This is the differentiation. No competitor screenshot will look like it." },
  { page: "My development", route: "/my-development", viewport: "1440px", capture: "The learner's own view with a journey and a development item.", why: "Balances the manager-heavy story with what the individual gets." },
  { page: "Reviews", route: "/reviews", viewport: "1440px", capture: "A review stage track, with names removed.", why: "Buyers expect reviews to exist. Absence reads as a gap." },
  { page: "Existing landing pages, for copy only", route: "/bpo, /healthcare, /pricing, /about, /compare", viewport: "1440px", capture: "Full page screenshots, not for publishing.", why: "These already hold approved messaging and positioning. The new site should inherit the argument and improve the presentation." },
];

export const openQuestions = [
  "Should the new site live at curiosityled.ai with the product moving to app.curiosityled.ai, or should the product keep the domain and the site take a subdomain?",
  "Is Go Flat Bridge a client, a partner, or a reference engagement, and what may be said about it in public?",
  "Are there any real customer outcomes you have written permission to publish? If not, the site should lead with method rather than proof, and say so honestly.",
  "Do you want the contact form to book a meeting directly, or to collect an enquiry for you to answer?",
  "Which existing landing pages should be retired once the new site is live, so the two do not compete in search?",
  "Pricing: the December session discussed $5,000 against roughly $7,200 a year for 60 seats, about $83 a seat against $120. Publish a price, publish 'from', or keep it behind a conversation?",
  "Which audience leads? The only real buyer conversation so far is BPO. Make BPO the primary audience and business and healthcare secondary until a second vertical exists?",
  "May any quote from the December sessions appear on the site, attributed or anonymous? Get it in writing first.",
  "Data portability: the buyer asked whether he could get his data back out. Should 'every record exports' be a stated commitment, with the format named?",
  "Microsoft: the buyer sells on being Microsoft-focused. Should Teams and Microsoft 365 sign-in be a headline claim once SSO is confirmed working?",
  "Which integrations may be named at all? Homebase is unconfirmed and Salesforce and Slack are roadmap, so an integrations page could lose a technical evaluation rather than win one.",
];