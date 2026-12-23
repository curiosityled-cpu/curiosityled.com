/**
 * Deterministic helpers shared by the demo-tenant seeders (seedBpoDemoTenant and
 * seedHealthcoDemoTenant). Everything here is pure: given the same inputs it
 * produces the same demo, so a rebuild always lands on a known state.
 */

export function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return isoDate(d);
}

/** The last N weekdays, oldest first, excluding today so the demo can be run live. */
export function weekdaysOfHistory(weekdays: number): string[] {
  const out: string[] = [];
  const cursor = new Date();
  cursor.setUTCHours(12, 0, 0, 0);
  let guard = 0;
  while (out.length < weekdays && guard < weekdays * 3) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) out.push(isoDate(cursor));
    guard++;
  }
  return out.reverse();
}

export function slugify(value: string): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** The tier, track and their labels a job title maps to in a role taxonomy. */
export function tierForTitle(taxonomy: any, title: string) {
  const mapping = (taxonomy?.title_mappings || []).find((m: any) => m.title === title);
  const tiers = taxonomy?.tiers || [];
  const tracks = taxonomy?.tracks || [];
  const tierId = mapping?.tier_id || tiers[tiers.length - 1]?.id || '';
  const trackId = mapping?.track_id || '';
  return {
    tier: tierId,
    track: trackId,
    tierLabel: tiers.find((t: any) => t.id === tierId)?.label || '',
    trackLabel: tracks.find((t: any) => t.id === trackId)?.label || '',
  };
}

/** Which of the tenant's custom questions a role actually answers. */
export function questionsFor(questions: any[], person: { job_title: string; tier: string; track: string }): any[] {
  return questions
    .filter((q) => {
      if (q.is_active === false) return false;
      if (q.applies_to && !['both', 'evening', 'ic'].includes(q.applies_to)) return false;
      const titles = q.target_titles || [];
      if (titles.length) return titles.includes(person.job_title);
      const tiers = q.target_tiers || [];
      const tracks = q.target_tracks || [];
      if (tiers.length && !tiers.includes(person.tier)) return false;
      if (tracks.length && !tracks.includes(person.track)) return false;
      return true;
    })
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .slice(0, 6);
}

/**
 * A plausible answer to one custom question for one person on one day. Text
 * answers are drawn from the tenant's own wellbeing pool and never repeat twice
 * inside the same check-in.
 */
export function answerFor(
  question: any,
  person: any,
  date: string,
  heaviness: number,
  previousText: string,
  pool: string[]
): any {
  const seed = `${person.email}|${question.question_key}|${date}`;
  if (question.response_type === 'number') {
    const due = 10 + Math.round(hashUnit(`${seed}|due`) * 28);
    // Heavier teams drift further below the count the role expects.
    const ceiling = 0.97 - heaviness * 0.14;
    const floor = Math.max(0.62, ceiling - 0.22);
    const quality = floor + hashUnit(`${seed}|quality`) * (ceiling - floor);
    return Math.round(due * quality);
  }
  if (question.response_type === 'text') {
    if (!pool.length) return null;
    let index = Math.floor(hashUnit(seed) * pool.length);
    if (pool[index] === previousText) index = (index + 1) % pool.length;
    return pool[index];
  }
  const options = question.anchored_choices_options || [];
  if (options.length) return options[Math.floor(hashUnit(seed) * options.length)];
  return null;
}

/** The five standard measures behind a check-in, shaped by how heavy the day was. */
export function scoresFor(person: any, date: string, heaviness: number) {
  const seed = `${person.email}|${date}`;
  const load = clamp(Math.round(2.4 + heaviness * 1.9 + (hashUnit(`${seed}|l`) - 0.5) * 1.2), 1, 5);
  const energy = clamp(Math.round(4.4 - heaviness * 1.1 - load * 0.22 + (hashUnit(`${seed}|e`) - 0.5) * 1.1), 1, 5);
  const confidence = clamp(Math.round(3.7 - heaviness * 0.5 + (hashUnit(`${seed}|c`) - 0.5) * 1.2), 1, 5);
  const focus = clamp(Math.round(3.8 - heaviness * 0.7 + (hashUnit(`${seed}|f`) - 0.5) * 1.2), 1, 5);
  const growth = clamp(Math.round(3.5 + (hashUnit(`${seed}|g`) - 0.5) * 1.4), 1, 5);
  return { load, energy, confidence, focus, growth };
}