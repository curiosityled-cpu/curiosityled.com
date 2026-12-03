/**
 * The numbers behind the hub replica. Each lifecycle stage carries its own
 * readout, so clicking a stage re-prioritises the whole view instead of
 * showing a static screenshot.
 */

const BASE = {
  leaders: 40,
  health: 64,
  atRisk: 9,
  highPotential: 7,
  coverage: 38,
  signals: 4,
  competency: { dm: 58, si: 66, comm: 61, pm: 72 },
  wellbeing: { engagers: 64, stretched: 43, stall: 21, delegation: 29, friction: 14, load: 36 },
  narrative:
    "Nine leaders are carrying risk signals this cycle, concentrated in Performance. Bench coverage is thin for the two critical roles opened this quarter.",
  risk: { severity: "Medium", title: "Decision-Making Gap Detected" },
};

const stage = (overrides) => ({
  ...BASE,
  ...overrides,
  competency: { ...BASE.competency, ...(overrides.competency || {}) },
  wellbeing: { ...BASE.wellbeing, ...(overrides.wellbeing || {}) },
  risk: { ...BASE.risk, ...(overrides.risk || {}) },
});

export const DEFAULT_STAGE = "all";

export const HUB_BY_STAGE = {
  all: stage({}),
  attraction: stage({
    leaders: 12,
    health: 61,
    atRisk: 3,
    highPotential: 2,
    coverage: 24,
    signals: 3,
    competency: { dm: 54, si: 60, comm: 58, pm: 64 },
    wellbeing: { engagers: 58, stretched: 47, stall: 26, delegation: 33, friction: 18, load: 41 },
    narrative:
      "Three candidates sit in final stage with thin leadership signal. Pipeline quality is the constraint this quarter, not volume.",
    risk: { severity: "Medium", title: "Pipeline Signal Thin" },
  }),
  onboarding: stage({
    leaders: 14,
    health: 66,
    atRisk: 4,
    highPotential: 2,
    coverage: 30,
    signals: 4,
    competency: { dm: 60, si: 68, comm: 63, pm: 70 },
    wellbeing: { engagers: 61, stretched: 45, stall: 29, delegation: 31, friction: 21, load: 39 },
    narrative:
      "Four new managers are still short of the 90-day mark. Early load signals are rising in week six, before the first review lands.",
    risk: { severity: "High", title: "Onboarding Load Climbing" },
  }),
  development: stage({
    leaders: 18,
    health: 71,
    atRisk: 2,
    highPotential: 4,
    coverage: 41,
    signals: 4,
    competency: { dm: 64, si: 72, comm: 68, pm: 76 },
    wellbeing: { engagers: 69, stretched: 38, stall: 16, delegation: 24, friction: 11, load: 30 },
    narrative:
      "Coaching is landing: two fewer risk signals than last cycle, and four managers now sit at 85% or above.",
    risk: { severity: "Low", title: "Coaching Coverage Uneven" },
  }),
  performance: stage({
    leaders: 22,
    health: 68,
    atRisk: 5,
    highPotential: 3,
    coverage: 35,
    signals: 4,
    competency: { dm: 58, si: 66, comm: 61, pm: 72 },
    wellbeing: { engagers: 62, stretched: 46, stall: 23, delegation: 34, friction: 15, load: 42 },
    narrative:
      "Five leaders are missing their goal cadence. The gap shows up in the weekly check-in, weeks before the review.",
    risk: { severity: "Medium", title: "Decision-Making Gap Detected" },
  }),
  transition: stage({
    leaders: 16,
    health: 74,
    atRisk: 1,
    highPotential: 5,
    coverage: 52,
    signals: 4,
    competency: { dm: 70, si: 74, comm: 71, pm: 78 },
    wellbeing: { engagers: 71, stretched: 34, stall: 15, delegation: 22, friction: 10, load: 28 },
    narrative:
      "Bench coverage is improving: three leaders are ready now for the two critical roles opened this quarter.",
    risk: { severity: "Low", title: "Succession Slate Not Ratified" },
  }),
  retention: stage({
    leaders: 20,
    health: 69,
    atRisk: 3,
    highPotential: 3,
    coverage: 33,
    signals: 3,
    competency: { dm: 63, si: 69, comm: 65, pm: 73 },
    wellbeing: { engagers: 59, stretched: 49, stall: 24, delegation: 30, friction: 24, load: 44 },
    narrative:
      "Three managers show flight-risk signals alongside rising load. Two have not had a one-to-one in three weeks.",
    risk: { severity: "High", title: "Flight Risk With Rising Load" },
  }),
  separation: stage({
    leaders: 8,
    health: 63,
    atRisk: 1,
    highPotential: 1,
    coverage: 28,
    signals: 2,
    competency: { dm: 56, si: 62, comm: 59, pm: 66 },
    wellbeing: { engagers: 54, stretched: 51, stall: 27, delegation: 36, friction: 19, load: 47 },
    narrative:
      "Two exits this quarter. Knowledge transfer is tracked for one of them, and the handoff owner is named.",
    risk: { severity: "Medium", title: "Knowledge Transfer Unrecorded" },
  }),
};