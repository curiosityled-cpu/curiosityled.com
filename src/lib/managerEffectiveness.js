/**
 * Manager Effectiveness Index — the one definition.
 *
 * The weighted composite of capability scores was written out by hand in five
 * places (executive pulse tiles, org health, the capability summary, the
 * manager card and a narrative prompt). That is how two screens could show a
 * different leadership-health number for the same underlying data, which is
 * exactly what an executive notices. Every caller now uses this function, so a
 * change to the weighting happens once.
 *
 * Weights: Decision Making 35%, Situational Intelligence 30%,
 * Communication 20%, Performance Management 15%.
 */
export const ME_WEIGHTS = { dm: 0.35, si: 0.3, comm: 0.2, pm: 0.15 };

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export function managerEffectivenessIndex(competencyAverages = {}) {
  return Math.round(
    num(competencyAverages.dm) * ME_WEIGHTS.dm +
      num(competencyAverages.si) * ME_WEIGHTS.si +
      num(competencyAverages.comm) * ME_WEIGHTS.comm +
      num(competencyAverages.pm) * ME_WEIGHTS.pm
  );
}