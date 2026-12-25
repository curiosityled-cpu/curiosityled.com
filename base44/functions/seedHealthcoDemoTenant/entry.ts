import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { authorizeScheduledTask } from '../../shared/scheduledTaskAuth.ts';
import {
  answerFor,
  clamp,
  daysAgo,
  hashUnit,
  questionsFor,
  scoresFor,
  slugify,
  tierForTitle,
  weekdaysOfHistory,
} from '../../shared/demoSeedHelpers.ts';
import {
  emailForKey,
  seedLeadership,
  seedLeaderGoals,
} from '../../shared/demoLeadership.ts';

/**
 * seedHealthcoDemoTenant — builds the healthcare demonstration tenant used to
 * walk health-system prospects through the platform.
 *
 * Where seedBpoDemoTenant mirrors a live BPO customer, this one is purpose-built
 * for healthcare: four service lines of a regional health system, a frontline
 * roster of patient-facing staff who never log in, unit-level operational
 * questions instead of Likert measures, seat economics priced for clinical
 * turnover, and six weeks of evening check-ins behind them.
 *
 * Who drives it: registered logins cannot be minted from code, so the frontline
 * roster reports to the administrator who runs this function (or to the address
 * passed as manager_email). Switching the active organisation into this tenant
 * therefore lands that person in a populated manager view.
 *
 * The tenant's own demo dataset is rebuilt on every run, so the demo can always
 * be refreshed to a known state. It refuses to touch a tenant that is not marked
 * synthetic (settings.succession_demo), so a real customer can never be cleared.
 */

const DEMO_SLUG = 'healthco';
const DEMO_DOMAIN = 'healthco.example.test';
const WEEKS_OF_HISTORY = 6;
const DRIVER_CHECK_IN_DAYS = 10;
// The person running the walkthrough sits at the top of the chart as the health
// system's chief executive, so every layer beneath them is reachable in one view.
const DRIVER_TITLE = 'Chief Executive Officer';

// ── The four service lines the health system runs ───────────────────────────
const ACCOUNTS = [
  { key: 'ed', name: 'Emergency Department', account_type: 'other', industry: 'emergency care', headcount: 85, threshold: 20, leavers: 22, contact: 'Dr. Alina Sokolova' },
  { key: 'med_surg', name: 'Medical-Surgical Unit', account_type: 'other', industry: 'inpatient care', headcount: 70, threshold: 18, leavers: 18, contact: 'Ruth Mbeki' },
  { key: 'clinics', name: 'Outpatient Clinics', account_type: 'other', industry: 'ambulatory care', headcount: 60, threshold: 16, leavers: 8, contact: 'Dr. Peter Lang' },
  { key: 'access', name: 'Patient Access Center', account_type: 'customer_service', industry: 'patient access', headcount: 40, threshold: 22, leavers: 9, contact: 'Yolanda Reyes' },
];

// ── Frontline staff who never log in: they check in by link, not by account ─
// Six people per service line so each line clears the platform's privacy floor
// and the Hub can show a real distribution rather than a suppressed one.
const ROSTER = [
  // Emergency Department
  { name: 'Jamal Haddad', title: 'Emergency Department Technician', account: 'ed', department: 'Emergency', team: 'ED — Evenings', supervisor: 'charge_ed_evenings', participation: 0.78 },
  { name: 'Denise Kwan', title: 'Emergency Department Technician', account: 'ed', department: 'Emergency', team: 'ED — Nights', supervisor: 'charge_ed_nights', participation: 0.74 },
  { name: 'Owen Barrett', title: 'Registered Nurse', account: 'ed', department: 'Emergency', team: 'ED — Days', supervisor: 'charge_ed_days', participation: 0.82 },
  { name: 'Camila Duarte', title: 'Registered Nurse', account: 'ed', department: 'Emergency', team: 'ED — Evenings', supervisor: 'charge_ed_evenings', participation: 0.71 },
  { name: 'Tariq Aziz', title: 'Patient Care Technician', account: 'ed', department: 'Emergency', team: 'ED — Nights', supervisor: 'charge_ed_nights', participation: 0.69 },
  { name: 'Bianca Rossi', title: 'Patient Care Technician', account: 'ed', department: 'Emergency', team: 'ED — Days', supervisor: 'charge_ed_days', participation: 0.76 },
  // Medical-Surgical Unit
  { name: 'Hannah Lindqvist', title: 'Registered Nurse', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Nights', supervisor: 'charge_ms_nights', participation: 0.76 },
  { name: 'Tobias Reyes', title: 'Registered Nurse', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Days', supervisor: 'charge_ms_days', participation: 0.83 },
  { name: 'Ingrid Solberg', title: 'Registered Nurse', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Evenings', supervisor: 'charge_ms_nights', participation: 0.79 },
  { name: 'Nia Thompson', title: 'Patient Care Technician', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Nights', supervisor: 'charge_ms_nights', participation: 0.71 },
  { name: 'Paulo Mendes', title: 'Patient Care Technician', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Days', supervisor: 'charge_ms_days', participation: 0.73 },
  { name: 'Ana Ribeiro', title: 'Patient Care Technician', account: 'med_surg', department: 'Nursing', team: 'Med-Surg — Evenings', supervisor: 'charge_ms_nights', participation: 0.68 },
  // Outpatient Clinics
  { name: 'Daniel Okafor', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — North', supervisor: 'clinic_sup_north', participation: 0.81 },
  { name: 'Sofia Marchetti', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — South', supervisor: 'clinic_sup_south', participation: 0.69 },
  { name: 'Leah Whitfield', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — North', supervisor: 'clinic_sup_north', participation: 0.77 },
  { name: 'Rosa Delgado', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — South', supervisor: 'clinic_sup_south', participation: 0.75 },
  { name: 'Kevin Achebe', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — North', supervisor: 'clinic_sup_north', participation: 0.72 },
  { name: 'Mira Chandra', title: 'Medical Assistant', account: 'clinics', department: 'Ambulatory Care', team: 'Clinics — South', supervisor: 'clinic_sup_south', participation: 0.80 },
  // Patient Access Center
  { name: 'Alicia Bennett', title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift A', supervisor: 'access_sup_a', participation: 0.84 },
  { name: 'Priya Nair', title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift A', supervisor: 'access_sup_a', participation: 0.79 },
  { name: 'Marcus Webb', title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift B', supervisor: 'access_sup_b', participation: 0.72 },
  { name: 'Jonah Kim', title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift B', supervisor: 'access_sup_b', participation: 0.81 },
  { name: 'Fatima Zahra', title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift A', supervisor: 'access_sup_a', participation: 0.74 },
  { name: "Sean O'Leary", title: 'Patient Access Representative', account: 'access', department: 'Patient Access', team: 'Patient Access — Shift B', supervisor: 'access_sup_b', participation: 0.70 },
  // Administration
  { name: 'Grace Osei', title: 'HR Coordinator', account: null, department: 'Administration', team: 'Administration', supervisor: 'mgr_hr', participation: 0.74 },
];

// ── The leadership line: five layers above the frontline ───────────────────
// Registered logins cannot be created from code, so each leader is seeded as a
// person whose manager is the layer above them. Two ladders climb from the
// frontline and meet at the executive team: nursing and ambulatory care through
// the chief nursing officer, access and people operations through the chief
// operating officer.
const LEADERS = [
  { key: 'coo', name: 'Alan Rutherford', title: 'Chief Operating Officer', reports_to: 'driver', department: 'Operations', participation: 0.94 },
  { key: 'cno', name: 'Grace Ibarra', title: 'Chief Nursing Officer', reports_to: 'driver', department: 'Nursing', participation: 0.93 },
  { key: 'vp_patient_care', name: 'Miriam Okonkwo', title: 'VP of Patient Care Services', reports_to: 'cno', department: 'Nursing', participation: 0.91 },
  { key: 'vp_ambulatory', name: 'Dr. Samuel Reyes', title: 'VP of Ambulatory Services', reports_to: 'coo', department: 'Ambulatory Care', participation: 0.89 },
  { key: 'vp_access', name: 'Denise Carver', title: 'VP of Access and Operations', reports_to: 'coo', department: 'Patient Access', participation: 0.88 },
  { key: 'dir_nursing', name: 'Rosa Alcántara', title: 'Director of Nursing', reports_to: 'vp_patient_care', department: 'Nursing', account: 'med_surg', participation: 0.87 },
  { key: 'dir_emergency', name: 'Dr. Victor Hale', title: 'Director of Emergency Services', reports_to: 'vp_patient_care', department: 'Emergency', account: 'ed', participation: 0.86 },
  { key: 'dir_ambulatory', name: 'Dr. Alice Fontaine', title: 'Director of Ambulatory Services', reports_to: 'vp_ambulatory', department: 'Ambulatory Care', account: 'clinics', participation: 0.85 },
  { key: 'dir_access', name: 'Marcus Devereux', title: 'Director of Patient Access', reports_to: 'vp_access', department: 'Patient Access', account: 'access', participation: 0.84 },
  { key: 'dir_people', name: 'Simone Achebe', title: 'Director of People Operations', reports_to: 'coo', department: 'Administration', participation: 0.82 },
  { key: 'mgr_ed', name: 'Teresa Vaughn', title: 'Nurse Manager', reports_to: 'dir_emergency', department: 'Emergency', account: 'ed', team: 'Emergency Department', participation: 0.88 },
  { key: 'mgr_medsurg', name: 'Hannah Bergström', title: 'Nurse Manager', reports_to: 'dir_nursing', department: 'Nursing', account: 'med_surg', team: 'Medical-Surgical Unit', participation: 0.86 },
  { key: 'mgr_clinic_north', name: 'Lucia Marchetti', title: 'Clinic Manager', reports_to: 'dir_ambulatory', department: 'Ambulatory Care', account: 'clinics', team: 'Clinics — North', participation: 0.84 },
  { key: 'mgr_clinic_south', name: 'Andre Boateng', title: 'Clinic Manager', reports_to: 'dir_ambulatory', department: 'Ambulatory Care', account: 'clinics', team: 'Clinics — South', participation: 0.81 },
  { key: 'mgr_access', name: 'Priscilla Nwosu', title: 'Patient Access Manager', reports_to: 'dir_access', department: 'Patient Access', account: 'access', team: 'Patient Access Center', participation: 0.85 },
  { key: 'mgr_hr', name: 'Colin Zhang', title: 'HR Manager', reports_to: 'dir_people', department: 'Administration', participation: 0.8 },
  { key: 'charge_ed_days', name: 'Elena Vasquez', title: 'Charge Nurse', reports_to: 'mgr_ed', department: 'Emergency', account: 'ed', team: 'ED — Days', participation: 0.9 },
  { key: 'charge_ed_evenings', name: 'Tobias Grant', title: 'Charge Nurse', reports_to: 'mgr_ed', department: 'Emergency', account: 'ed', team: 'ED — Evenings', participation: 0.86 },
  { key: 'charge_ed_nights', name: 'Aisha Bello', title: 'Charge Nurse', reports_to: 'mgr_ed', department: 'Emergency', account: 'ed', team: 'ED — Nights', participation: 0.79 },
  { key: 'charge_ms_days', name: 'Peter Nowak', title: 'Charge Nurse', reports_to: 'mgr_medsurg', department: 'Nursing', account: 'med_surg', team: 'Med-Surg — Days', participation: 0.88 },
  { key: 'charge_ms_nights', name: 'Fiona Kelleher', title: 'Charge Nurse', reports_to: 'mgr_medsurg', department: 'Nursing', account: 'med_surg', team: 'Med-Surg — Nights', participation: 0.8 },
  { key: 'clinic_sup_north', name: 'Marisol Vega', title: 'Clinic Supervisor', reports_to: 'mgr_clinic_north', department: 'Ambulatory Care', account: 'clinics', team: 'Clinics — North', participation: 0.85 },
  { key: 'clinic_sup_south', name: 'Joseph Adjei', title: 'Clinic Supervisor', reports_to: 'mgr_clinic_south', department: 'Ambulatory Care', account: 'clinics', team: 'Clinics — South', participation: 0.82 },
  { key: 'access_sup_a', name: 'Tanya Brooks', title: 'Patient Access Supervisor', reports_to: 'mgr_access', department: 'Patient Access', account: 'access', team: 'Patient Access — Shift A', participation: 0.87 },
  { key: 'access_sup_b', name: 'Omar Haddad', title: 'Patient Access Supervisor', reports_to: 'mgr_access', department: 'Patient Access', account: 'access', team: 'Patient Access — Shift B', participation: 0.83 },
];

// Who owns the goals and KPIs each department carries.
const DEPARTMENT_OWNER: Record<string, string> = {
  Emergency: 'dir_emergency',
  Nursing: 'dir_nursing',
  'Ambulatory Care': 'dir_ambulatory',
  'Patient Access': 'dir_access',
  'Clinical Education': 'vp_patient_care',
  Operations: 'coo',
  People: 'dir_people',
  Administration: 'dir_people',
};

// Emergency and Med-Surg carry the heaviest load, which is what the pattern and
// exposure views read during the walkthrough.
const HIGH_LOAD_ACCOUNTS = ['ed', 'med_surg'];

// ── Role profiles: the tiers and tracks a health system actually uses ───────
// Healthcare is not one ladder. A nurse's line runs charge nurse → nurse
// manager → director → VP → chief nursing officer, while patient access runs
// supervisor → manager → director → VP → chief operating officer. The tiers are
// the seniority; the tracks keep the clinical, clinical-support and operational
// ladders apart so a check-in question can be targeted at the exact role that
// answers it and a person is never mapped onto the wrong ladder.
const TAXONOMY = {
  description:
    'Seven tiers across three tracks — clinical, clinical support and operations. Each title names the role it reports to, so the clinical and operational ladders stay separate from the frontline up to the executive team.',
  tiers: [
    { id: 'frontline', label: 'Tier 1 — Frontline', order: 1 },
    { id: 'senior', label: 'Tier 2 — Senior / Charge', order: 2 },
    { id: 'supervisor', label: 'Tier 3 — Supervisor', order: 3 },
    { id: 'manager', label: 'Tier 4 — Manager', order: 4 },
    { id: 'director', label: 'Tier 5 — Director', order: 5 },
    { id: 'vp', label: 'Tier 6 — Vice President', order: 6 },
    { id: 'executive', label: 'Tier 7 — Executive', order: 7 },
  ],
  tracks: [
    { id: 'clinical', label: 'Clinical', order: 1 },
    { id: 'clinical_support', label: 'Clinical Support', order: 2 },
    { id: 'operations', label: 'Operations', order: 3 },
  ],
  title_mappings: [
    // Frontline
    { title: 'Patient Access Representative', tier_id: 'frontline', track_id: 'operations', reports_to: 'Patient Access Supervisor' },
    { title: 'Medical Assistant', tier_id: 'frontline', track_id: 'clinical_support', reports_to: 'Clinic Supervisor' },
    { title: 'Registered Nurse', tier_id: 'frontline', track_id: 'clinical', reports_to: 'Charge Nurse' },
    { title: 'Patient Care Technician', tier_id: 'frontline', track_id: 'clinical', reports_to: 'Charge Nurse' },
    { title: 'Emergency Department Technician', tier_id: 'frontline', track_id: 'clinical', reports_to: 'Charge Nurse' },
    { title: 'HR Coordinator', tier_id: 'frontline', track_id: 'operations', reports_to: 'HR Manager' },
    // Senior and supervisor
    { title: 'Charge Nurse', tier_id: 'senior', track_id: 'clinical', reports_to: 'Nurse Manager' },
    { title: 'Clinic Supervisor', tier_id: 'supervisor', track_id: 'clinical_support', reports_to: 'Clinic Manager' },
    { title: 'Patient Access Supervisor', tier_id: 'supervisor', track_id: 'operations', reports_to: 'Patient Access Manager' },
    // Manager
    { title: 'Nurse Manager', tier_id: 'manager', track_id: 'clinical', reports_to: 'Director of Nursing' },
    { title: 'Clinic Manager', tier_id: 'manager', track_id: 'clinical_support', reports_to: 'Director of Ambulatory Services' },
    { title: 'Patient Access Manager', tier_id: 'manager', track_id: 'operations', reports_to: 'Director of Patient Access' },
    { title: 'HR Manager', tier_id: 'manager', track_id: 'operations', reports_to: 'Director of People Operations' },
    // Director
    { title: 'Director of Nursing', tier_id: 'director', track_id: 'clinical', reports_to: 'VP of Patient Care Services' },
    { title: 'Director of Emergency Services', tier_id: 'director', track_id: 'clinical', reports_to: 'VP of Patient Care Services' },
    { title: 'Director of Ambulatory Services', tier_id: 'director', track_id: 'clinical_support', reports_to: 'VP of Ambulatory Services' },
    { title: 'Director of Patient Access', tier_id: 'director', track_id: 'operations', reports_to: 'VP of Access and Operations' },
    { title: 'Director of People Operations', tier_id: 'director', track_id: 'operations', reports_to: 'Chief Operating Officer' },
    // Vice president
    { title: 'VP of Patient Care Services', tier_id: 'vp', track_id: 'clinical', reports_to: 'Chief Nursing Officer' },
    { title: 'VP of Ambulatory Services', tier_id: 'vp', track_id: 'clinical_support', reports_to: 'Chief Operating Officer' },
    { title: 'VP of Access and Operations', tier_id: 'vp', track_id: 'operations', reports_to: 'Chief Operating Officer' },
    // Executive
    { title: 'Chief Nursing Officer', tier_id: 'executive', track_id: 'clinical', reports_to: 'Chief Executive Officer' },
    { title: 'Chief Operating Officer', tier_id: 'executive', track_id: 'operations', reports_to: 'Chief Executive Officer' },
    { title: DRIVER_TITLE, tier_id: 'executive', track_id: 'operations', reports_to: 'Board of Trustees' },
  ],
};

// ── The check-in a frontline person in this system actually receives ───────
// Unit-level operational counts plus one private wellbeing question per role,
// then a pair every role shares so a manager's own check-in is never empty.
const QUESTIONS = [
  { key: 'hc_pa_kpi_1', title: 'How many patient scheduling, registration or reminder requests due today were completed on time?', type: 'number', unit: 'requests', titles: ['Patient Access Representative'], order: 100, ic: true },
  { key: 'hc_pa_kpi_2', title: 'How many patient inquiries or complaints today were resolved or routed to the right owner within the same day?', type: 'number', unit: 'inquiries', titles: ['Patient Access Representative'], order: 101, ic: true },
  { key: 'hc_pa_wb_1', title: "What would have made today's patient-facing workload more manageable?", type: 'text', unit: '', titles: ['Patient Access Representative'], order: 102, ic: false },
  { key: 'hc_ma_kpi_1', title: 'How many scheduled patient visits today were seen within their appointment window?', type: 'number', unit: 'visits', titles: ['Medical Assistant'], order: 110, ic: true },
  { key: 'hc_ma_wb_1', title: 'What information, supplies or support would have helped you prepare patients better today?', type: 'text', unit: '', titles: ['Medical Assistant'], order: 111, ic: false },
  { key: 'hc_rn_kpi_1', title: 'How many planned patient care tasks and documentation entries did you complete before handover?', type: 'number', unit: 'tasks', titles: ['Registered Nurse'], order: 120, ic: true },
  { key: 'hc_rn_kpi_2', title: 'How many handover items were fully documented and passed on without gaps?', type: 'number', unit: 'items', titles: ['Registered Nurse'], order: 121, ic: true },
  { key: 'hc_rn_wb_1', title: 'What would have eased the pressure on your shift today?', type: 'text', unit: '', titles: ['Registered Nurse'], order: 122, ic: false },
  { key: 'hc_pct_kpi_1', title: 'How many patient care rounds and observations due today were completed on schedule?', type: 'number', unit: 'rounds', titles: ['Patient Care Technician'], order: 130, ic: true },
  { key: 'hc_pct_wb_1', title: 'What would have made your patient care load more manageable today?', type: 'text', unit: '', titles: ['Patient Care Technician'], order: 131, ic: false },
  { key: 'hc_ed_kpi_1', title: "How many patients today were triaged and roomed within the department's target time?", type: 'number', unit: 'patients', titles: ['Emergency Department Technician'], order: 140, ic: true },
  { key: 'hc_ed_wb_1', title: 'What would have helped the department keep up with demand today?', type: 'text', unit: '', titles: ['Emergency Department Technician'], order: 141, ic: false },
  { key: 'hc_hr_kpi_1', title: 'How many onboarding and credentialing steps due today were completed?', type: 'number', unit: 'steps', titles: ['HR Coordinator'], order: 150, ic: true },
  { key: 'hc_hr_wb_1', title: "What would have made today's administrative workload more manageable?", type: 'text', unit: '', titles: ['HR Coordinator'], order: 151, ic: false },
  { key: 'hc_all_kpi_1', title: 'How many of the commitments you planned for today were completed?', type: 'number', unit: 'commitments', titles: [], order: 200, ic: true },
  { key: 'hc_all_wb_1', title: 'What is the one thing that would most improve tomorrow?', type: 'text', unit: '', titles: [], order: 201, ic: false },
];

const WELLBEING_ANSWERS = [
  'A clearer view of the staffing plan for the late shift would help me prepare.',
  'Two of the scheduling templates were down this morning, so we worked around them.',
  'Handover notes were better today; I had what I needed before the first patient.',
  'Coaching on the harder patient conversations would help me hold the boundary.',
  'Coverage was short after lunch, which put the clinic behind for an hour.',
  'The new escalation path is clearer than last month, so fewer calls came back to me.',
  'More notice on the surge in referrals would let us staff the afternoon properly.',
  'I would value a short weekly review of the cases we escalated, to see what we missed.',
];

const GOALS = [
  { title: 'Reduce Emergency Department 90-day new-hire attrition below 18%', department: 'Emergency', progress: 42, goal_type: 'standard' },
  { title: 'Lift evening check-in participation to 85% across all four service lines', department: 'Operations', progress: 66, goal_type: 'okr_objective' },
  { title: 'Close 60-day competency sign-off for every new patient-facing hire', department: 'Clinical Education', progress: 57, goal_type: 'standard' },
  { title: 'Hold emergency department door-to-provider time under 25 minutes', department: 'Emergency', progress: 63, goal_type: 'standard' },
  { title: 'Complete shift handover documentation before every shift end', department: 'Nursing', progress: 71, goal_type: 'standard' },
  { title: 'Fill twelve open patient access positions before the quarter closes', department: 'People', progress: 54, goal_type: 'standard' },
];

const KPIS = [
  { title: 'Door-to-provider time (Emergency Department)', department: 'Emergency', current: 28, target: 25, unit: 'min', direction: 'lower_better' },
  { title: 'Handover documentation complete before shift end', department: 'Nursing', current: 91, target: 98, unit: '%', direction: 'higher_better' },
  { title: 'Voluntary attrition (trailing 12 months)', department: 'Operations', current: 24, target: 18, unit: '%', direction: 'lower_better' },
  { title: 'Evening check-in participation', department: 'Operations', current: 79, target: 85, unit: '%', direction: 'higher_better' },
];

const INTERVENTIONS = [
  {
    title: 'Weekly 1:1 cadence reset with Emergency Department charge nurses',
    scope: 'account',
    account: 'ed',
    intervention_type: 'one_on_one_cadence',
    metric_key: 'high_load',
    expected_effect_pct: 12,
    status: 'active',
    hypothesis:
      'Charge nurses were holding the department together without a standing conversation about load. A fixed weekly 1:1 gives pressure a place to surface before it becomes absence.',
  },
  {
    title: 'Night-shift rotation rebalance across Medical-Surgical',
    scope: 'account',
    account: 'med_surg',
    intervention_type: 'workload_rebalance',
    metric_key: 'participation',
    expected_effect_pct: 8,
    status: 'completed',
    hypothesis:
      'Two nurses carried the same nights every week, so the same people absorbed every shortfall. Spreading the rotation should lift participation and hold handover quality.',
  },
];

const REBUILT_ENTITIES = [
  'CustomerAccount', 'EmployeeAssignment', 'ICRoster', 'CheckInCustomQuestion',
  'RoleTaxonomy', 'WorkforceAssumption', 'LihConfiguration', 'Goal', 'KPI',
  'DailyCheckIn', 'InterventionRecord',
];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const auth = await authorizeScheduledTask(req, base44);
    if (!auth.authorized) return auth.response;

    const payload = await req.json().catch(() => ({}));
    const svc = base44.asServiceRole;

    // The person who will drive the walkthrough owns the frontline team, because
    // registered logins cannot be created from code.
    const caller = await base44.auth.me().catch(() => null);
    const driverEmail = String(payload?.manager_email || caller?.email || '').trim().toLowerCase();
    if (!driverEmail) {
      return Response.json(
        { error: 'manager_email is required when this runs without a signed-in administrator' },
        { status: 400 }
      );
    }

    // ── 1. The demo tenant itself ──────────────────────────────────────────
    const found = await svc.entities.Client.filter({ slug: DEMO_SLUG }, '-created_date', 1);
    const demo = found[0];
    if (!demo) {
      return Response.json(
        { error: `Tenant "${DEMO_SLUG}" was not found — the healthcare demo is built inside it.` },
        { status: 404 }
      );
    }
    if (demo.settings?.succession_demo !== true) {
      return Response.json(
        { error: 'Refusing to rebuild: this tenant is not marked synthetic (settings.succession_demo).' },
        { status: 400 }
      );
    }
    const clientId = demo.id;

    // ── The reporting line ─────────────────────────────────────────────────
    // The chart is drawn from the tenant's own registered members, so the roster
    // must report to one of them — otherwise its people float with no manager.
    // The tenant's Super Administrator leads it unless one is named explicitly.
    const allUsers = await svc.entities.User.list("-created_date", 500).catch(() => []);
    const tenantMembers = (allUsers || []).filter(
      (u: any) => (u.client_id || u.data?.client_id) === clientId && u.email
    );
    const superAdmin = tenantMembers.find((u: any) => u.app_role === 'Super Administrator');
    const rosterManagerEmail = String(
      payload?.roster_manager_email || superAdmin?.email || driverEmail
    ).trim().toLowerCase();

    // One reporting line: a member still pointing at a manager who is not in this
    // tenant is detached, so the demo chart has a single root instead of orphan
    // nodes beside it.
    const detached: string[] = [];
    for (const member of tenantMembers) {
      if (member.email === rosterManagerEmail) continue;
      const manager = member.manager_email;
      if (manager && !tenantMembers.some((m: any) => m.email === manager)) {
        await svc.entities.User.update(member.id, { manager_email: null }).catch(() => null);
        detached.push(member.email);
      }
    }

    // ── 2. Configuration: an evening rhythm, custom questions instead of Likert ──
    await svc.entities.Client.update(clientId, {
      industry: demo.industry || 'Healthcare',
      package: demo.package || 'organization',
      business_timezone: demo.business_timezone || 'America/New_York',
      onboarding_status: 'completed',
      notes:
        'Synthetic healthcare demonstration tenant for prospect walkthroughs. ' +
        `Frontline roster reports to ${rosterManagerEmail}. Rebuild with seedHealthcoDemoTenant.`,
      settings: {
        ...(demo.settings || {}),
        succession_demo: true,
        check_in_config: {
          preset_id: 'performance',
          question_style: 'likert_statement',
          proactivity_level: 'proactive',
          default_cadence: 'daily',
          weekly_reflection_day: 'friday',
          dnd_windows: [],
          retroactive_lookback_days: 7,
          ic_automation_enabled: true,
          ic_automation_type: 'evening',
          check_in_days: [1, 2, 3, 4, 5],
          morning_send_time: '08:00',
          evening_send_time: '16:00',
          ic_skip_measures: true,
          ic_send_time: '15:00',
          use_custom_questions: true,
          enabled_measures: [],
        },
      },
    });

    // ── 3. Rebuild this tenant's own demo dataset ──────────────────────────
    const cleared: Record<string, number> = {};
    for (const entity of REBUILT_ENTITIES) {
      try {
        const rows = await svc.entities[entity].filter({ client_id: clientId }, '-created_date', 500);
        if (rows.length) {
          await svc.entities[entity].deleteMany({ client_id: clientId });
          cleared[entity] = rows.length;
        }
      } catch (error) {
        cleared[entity] = -1;
      }
    }

    // ── 4. Role taxonomy ───────────────────────────────────────────────────
    await svc.entities.RoleTaxonomy.create({
      client_id: clientId,
      description: TAXONOMY.description,
      tiers: TAXONOMY.tiers,
      tracks: TAXONOMY.tracks,
      title_mappings: TAXONOMY.title_mappings,
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    // ── 5. Check-in questions, targeted at the role that answers them ──────
    const questions = QUESTIONS.map((q) => ({
      client_id: clientId,
      title: q.title,
      description: '',
      question_key: q.key,
      response_type: q.type,
      anchored_choices_options: [],
      unit_label: q.unit,
      target_role: '',
      target_emails: [],
      target_tiers: [],
      target_tracks: [],
      target_titles: q.titles,
      applies_to: 'evening',
      is_required: false,
      display_order: q.order,
      is_active: true,
      is_ai_generated: false,
      ai_topic: '',
      is_ic_fixed: q.ic,
      created_by_email: driverEmail,
    }));
    for (let i = 0; i < questions.length; i += 100) {
      await svc.entities.CheckInCustomQuestion.bulkCreate(questions.slice(i, i + 100));
    }

    // ── 6. Interpretation settings and seat economics ─────────────────────
    await svc.entities.LihConfiguration.create({
      client_id: clientId,
      me_benchmark_pct: 75,
      me_watch_pct: 65,
      min_assessments_for_briefing: 5,
      minimum_group_size: 5,
      context_note:
        'Four service lines across a regional health system: emergency, inpatient medical-surgical, outpatient clinics and patient access. ' +
        'Evening check-ins carry unit-level operational questions and one private wellbeing question per role. ' +
        'Emergency and Med-Surg run the heaviest load and the highest attrition.',
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    await svc.entities.WorkforceAssumption.create({
      client_id: clientId,
      currency: 'USD',
      replacement_cost: 48000,
      baseline_annual_attrition_pct: 21,
      ramp_months: 4,
      productivity_loss_pct: 45,
      contract_attrition_threshold_pct: 18,
      updated_by_email: driverEmail,
      updated_at: new Date().toISOString(),
    });

    // ── 7. Service lines ──────────────────────────────────────────────────
    const accounts: Record<string, any> = {};
    for (const account of ACCOUNTS) {
      const record = await svc.entities.CustomerAccount.create({
        client_id: clientId,
        name: account.name,
        slug: slugify(account.name),
        industry: account.industry,
        account_type: account.account_type,
        contact_name: account.contact,
        contact_email: `${account.key}.contact@${DEMO_DOMAIN}`,
        status: 'active',
        contract_start_date: daysAgo(420),
        contract_headcount: account.headcount,
        contract_attrition_threshold_pct: account.threshold,
        voluntary_leavers_12m: account.leavers,
        notes: `${account.name} — ${account.headcount} staffed positions under a ${account.threshold}% attrition ceiling.`,
      });
      accounts[account.key] = record;
    }

    // ── 8. The leadership line above the frontline ────────────────────────
    // Seeded before the roster so every frontline person reports to a charge
    // nurse or supervisor, and the chart is connected from the first render.
    const leadership = await seedLeadership({
      svc,
      clientId,
      domain: DEMO_DOMAIN,
      industry: 'Healthcare',
      leaders: LEADERS,
      driverEmail: rosterManagerEmail,
      taxonomy: TAXONOMY,
      createdByEmail: driverEmail,
      accounts,
    });

    // ── 9. Frontline roster and their service-line assignments ────────────
    const rosterRecords: any[] = [];
    for (const person of ROSTER) {
      const email = `${slugify(person.name).replace(/-/g, '.')}@${DEMO_DOMAIN}`;
      const profile = tierForTitle(TAXONOMY, person.title);
      const account = person.account ? accounts[person.account] : null;
      const ic = await svc.entities.ICRoster.create({
        client_id: clientId,
        name: person.name,
        email,
        job_title: person.title,
        role_tier: profile.tier,
        role_track: profile.track,
        profile_source: 'roster',
        department: person.department,
        team: person.team,
        industry: 'Healthcare',
        manager_email: emailForKey(leadership.byKey, person.supervisor, rosterManagerEmail),
        is_active: true,
        check_in_enabled: true,
        preferred_channel: 'both',
        web_access_token: crypto.randomUUID(),
        source_system: 'manual',
        created_by_email: driverEmail,
      });
      rosterRecords.push({ ...person, email, ic, profile });

      if (account) {
        await svc.entities.EmployeeAssignment.create({
          client_id: clientId,
          employee_email: email,
          employee_name: person.name,
          employee_type: 'ic_roster',
          ic_roster_id: ic.id,
          customer_account_id: account.id,
          customer_account_name: account.name,
          role_on_account: person.title,
          effective_from: daysAgo(180),
          is_active: true,
          shift_pattern: person.team,
        });
      }
    }

    // ── 9. Goals and KPIs the performance views read ──────────────────────
    for (const goal of GOALS) {
      await svc.entities.Goal.create({
        client_id: clientId,
        // Owned by the leader whose department carries it, so the goal cascade
        // reads as a line of accountability rather than six goals on one desk.
        user_email: emailForKey(leadership.byKey, DEPARTMENT_OWNER[goal.department], rosterManagerEmail),
        title: goal.title,
        description: `${goal.title} — agreed for this quarter.`,
        goal_type: goal.goal_type,
        timeframe_start: daysAgo(60),
        timeframe_end: daysAgo(-30),
        status: 'active',
        progress: goal.progress,
        visibility: 'shared',
        view_type: 'table',
        department: goal.department,
      });
    }

    // Every leader owns a goal of their own, so their card reads like a user's
    // rather than showing an empty list beside their name.
    await seedLeaderGoals({ svc, clientId, rows: leadership.rows });

    for (const kpi of KPIS) {
      await svc.entities.KPI.create({
        client_id: clientId,
        title: kpi.title,
        description: `${kpi.title} across all four service lines.`,
        department: kpi.department,
        owner_email: emailForKey(leadership.byKey, DEPARTMENT_OWNER[kpi.department], rosterManagerEmail),
        current_value: kpi.current,
        target_value: kpi.target,
        unit: kpi.unit,
        direction: kpi.direction,
        status: 'active',
        visibility: 'shared',
        progress: kpi.direction === 'lower_better'
          ? clamp(Math.round((kpi.target / Math.max(kpi.current, 1)) * 100), 0, 100)
          : clamp(Math.round((kpi.current / kpi.target) * 100), 0, 100),
      });
    }

    // ── 10. Six weeks of evening check-ins ───────────────────────────────
    const rosterHistory = weekdaysOfHistory(WEEKS_OF_HISTORY * 5);
    const driverHistory = weekdaysOfHistory(DRIVER_CHECK_IN_DAYS);
    const driverProfile = tierForTitle(TAXONOMY, DRIVER_TITLE);

    const people = [
      ...leadership.rows.map((l) => ({
        email: l.email,
        job_title: l.title,
        tier: l.profile.tier,
        track: l.profile.track,
        tierLabel: l.profile.tierLabel,
        trackLabel: l.profile.trackLabel,
        participation: l.participation ?? 0.88,
        source: 'roster',
        account: l.account,
        dates: rosterHistory,
      })),
      ...rosterRecords.map((r) => ({
        email: r.email,
        job_title: r.title,
        tier: r.profile.tier,
        track: r.profile.track,
        tierLabel: r.profile.tierLabel,
        trackLabel: r.profile.trackLabel,
        participation: r.participation,
        source: 'roster',
        account: r.account,
        dates: rosterHistory,
      })),
      {
        email: rosterManagerEmail,
        job_title: DRIVER_TITLE,
        tier: driverProfile.tier,
        track: driverProfile.track,
        tierLabel: driverProfile.tierLabel,
        trackLabel: driverProfile.trackLabel,
        participation: 0.95,
        source: 'user',
        account: 'ed',
        dates: driverHistory,
      },
    ];

    const checkIns: any[] = [];
    const lastCheckIn: Record<string, string> = {};
    for (const person of people) {
      // Enough pressure to read as a stretched unit without every single person
      // landing in the same band.
      const heaviness = HIGH_LOAD_ACCOUNTS.includes(person.account) ? 0.7 : 0.35;
      const personQuestions = questionsFor(questions, person);
      for (const date of person.dates) {
        if (hashUnit(`${person.email}|${date}|present`) > person.participation) continue;
        const scores = scoresFor(person, date, heaviness);
        const customAnswers: Record<string, any> = {};
        let previousText = '';
        for (const question of personQuestions) {
          const answer = answerFor(question, person, date, heaviness, previousText, WELLBEING_ANSWERS);
          if (answer !== null && answer !== undefined) {
            customAnswers[question.question_key] = answer;
            if (typeof answer === 'string') previousText = answer;
          }
        }
        checkIns.push({
          client_id: clientId,
          user_email: person.email,
          check_in_type: 'evening',
          check_in_date: date,
          energy_score: scores.energy,
          confidence_score: scores.confidence,
          focus_score: scores.focus,
          load_score: scores.load,
          growth_score: scores.growth,
          evening_completed: true,
          evening_completed_at: `${date}T21:15:00.000Z`,
          custom_answers: customAnswers,
          custom_notes: {},
          audience_snapshot: {
            job_title: person.job_title,
            tier_id: person.tier,
            tier_label: person.tierLabel,
            track_id: person.track,
            track_label: person.trackLabel,
            source: person.source,
          },
        });
        if (!lastCheckIn[person.email] || date > lastCheckIn[person.email]) {
          lastCheckIn[person.email] = date;
        }
      }
    }
    for (let i = 0; i < checkIns.length; i += 100) {
      await svc.entities.DailyCheckIn.bulkCreate(checkIns.slice(i, i + 100));
    }

    // The roster's own last-check-in date is what the team chart reads.
    const stamped = [...leadership.rows, ...rosterRecords]
      .filter((r) => lastCheckIn[r.email])
      .map((r) => ({ id: r.ic.id, last_check_in_at: lastCheckIn[r.email] }));
    if (stamped.length) await svc.entities.ICRoster.bulkUpdate(stamped);

    // ── 11. One open decision and one closed one, so the ledger has history ─
    for (const item of INTERVENTIONS) {
      const account = accounts[item.account];
      await svc.entities.InterventionRecord.create({
        client_id: clientId,
        title: item.title,
        scope: item.scope,
        account_id: account.id,
        account_name: account.name,
        manager_email: driverEmail,
        intervention_type: item.intervention_type,
        start_date: item.status === 'completed' ? daysAgo(56) : daysAgo(21),
        end_date: item.status === 'completed' ? daysAgo(14) : null,
        owner_email: driverEmail,
        hypothesis: item.hypothesis,
        metric_key: item.metric_key,
        expected_effect_pct: item.expected_effect_pct,
        status: item.status,
        created_by_email: driverEmail,
      });
    }

    return Response.json({
      tenant: { id: clientId, name: demo.name, slug: DEMO_SLUG },
      frontline_manager: rosterManagerEmail,
      detached_members: detached,
      cleared,
      created: {
        custom_questions: questions.length,
        role_taxonomy: 1,
        service_lines: ACCOUNTS.length,
        leadership: leadership.rows.length,
        roster: ROSTER.length,
        employee_assignments: rosterRecords.filter((r) => r.account).length,
        goals: GOALS.length,
        kpis: KPIS.length,
        check_ins: checkIns.length,
        interventions: INTERVENTIONS.length,
        workforce_assumption: 1,
        lih_configuration: 1,
      },
      walkthrough: {
        switch_organisation_to: demo.name,
        note:
          'Evening-only rhythm: the check-in card opens at the configured evening send time, with unit-level operational questions and a private wellbeing question instead of Likert measures.',
      },
    });
  } catch (error) {
    console.error('seedHealthcoDemoTenant failed:', error);
    return Response.json({ error: error?.message || 'Failed to build the healthcare demo tenant' }, { status: 500 });
  }
}