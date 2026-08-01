import { LANGUAGES, cefrOfSkill, skillsForLang, vocabForSkill } from './content';
import { masteryOf, retrievability, type CefrLevel, type SkillState } from './mastery';

/** CEFR ladder, easy → hard — drives the A1/A2/B1… bands on the path and tests. */
export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const CEFR_LABEL: Record<CefrLevel, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper-intermediate',
  C1: 'Advanced',
  C2: 'Mastery',
};

/** A floor's CEFR band — it is as advanced as its hardest skill. */
export function floorBand(floor: Floor): CefrLevel {
  let best = 0;
  for (const id of floor.skillIds) {
    const i = CEFR_ORDER.indexOf(cefrOfSkill(id));
    if (i > best) best = i;
  }
  return CEFR_ORDER[best] ?? 'A1';
}

/**
 * The tower model.
 *
 *   Tower  — one language
 *   Floor  — one level inside it
 *
 * A floor is raised by mastering the skills assigned to it. Floors are dealt
 * from the language's real skill list, so a language with eight skills gets a
 * shorter tower than one with forty — the height is honest about how much
 * SpeakUp actually teaches, and it grows by itself as content is added.
 *
 * Progress cannot be farmed: every number below comes from the knowledge-tracing
 * model, which only moves when recall is genuine.
 */

/*
  Floors are sized by how many WORDS back them, not by skill count.

  Sizing by skills produced three-word levels: with eight skills spread over
  thirty-two floors, each floor held a quarter of a skill. A level has to be a
  real lesson, so a floor is one themed unit's worth of vocabulary.
*/
const WORDS_PER_FLOOR = 10;
const MAX_FLOORS = 100;

/** A floor is certified when its skills are held at this mastery. */
export const FLOOR_COMPLETE_AT = 0.8;

/*
  Milestone cadence. Every 25 floors was the ask, but floors are now sized to
  content — Spanish is about ten floors, so a 25 rule would never fire once.
  Every third floor gives the same rhythm on a tower that actually exists, and
  the top floor always pays regardless.
*/
export const MILESTONE_EVERY = 3;

/**
 * How long a certified floor stays certified before it must be re-tested.
 * Spaced repetition already decays recall continuously; this is the calendar
 * backstop so a floor cannot stay "certified" forever on one good week.
 */
export const RECERTIFY_AFTER_DAYS = 30;
const DAY_MS = 86_400_000;

export type Floor = {
  /** 1-based. */
  level: number;
  /** Skills that raise this floor. */
  skillIds: string[];
  /** 0..1 mean mastery across this floor's skills. */
  progress: number;
  /** 0..1 mean recall decay across the floor's started skills. */
  decay: number;
  started: boolean;
  complete: boolean;
  /** Certified once, but drifted or aged out — needs a re-test. */
  needsRetest: boolean;
  /** Every 25th floor, and the top floor. */
  isMilestone: boolean;
  /** Locked until the floor below is complete — you climb in order. */
  locked: boolean;
  /**
   * At or below the highest anchor: permanently held. Anchored floors never
   * lapse, which is the whole promise of an anchor — see `anchor` on Tower.
   */
  anchored: boolean;
};

export type Tower = {
  lang: string;
  floors: Floor[];
  height: number;
  /** Highest completed floor — the visible height of the building. */
  built: number;
  /** 0..1 across the whole tower. */
  overall: number;
  started: boolean;
  toppedOut: boolean;
  /** Floors that need re-testing this month. */
  retestDue: number;
  /**
   * Highest milestone floor passed — a floor you can never fall below.
   *
   * Replaces the streak as the thing worth protecting. Streaks measure
   * attendance and punish a missed day with a number that was never about
   * ability; an anchor measures ability and cannot be lost at all. Floors
   * *above* the anchor still go misty when recall drifts, so decay stays
   * honest without the app ever taking something away that was earned.
   */
  anchor: number;
};

export type AttemptLike = { skillId: string; correct: boolean; kind?: string };

/** Deterministic floor plan: skills dealt in catalogue order, so a learner's
 *  tower never reshuffles under them between sessions. */
export function floorPlan(lang: string): string[][] {
  const skills = skillsForLang(lang);
  if (!skills.length) return [];

  /*
    Pack skills into floors until each floor carries roughly WORDS_PER_FLOOR
    words. A rich unit becomes its own floor; several thin ones share one, so a
    lesson is never three words regardless of how the content is organised.
  */
  const plan: string[][] = [];
  let current: string[] = [];
  let currentWords = 0;

  for (const skill of skills) {
    const words = vocabForSkill(skill.id).length;
    current.push(skill.id);
    currentWords += words;

    if (currentWords >= WORDS_PER_FLOOR) {
      plan.push(current);
      current = [];
      currentWords = 0;
    }
  }
  // Trailing remainder joins the last floor rather than forming a stub level.
  if (current.length) {
    if (plan.length && currentWords < WORDS_PER_FLOOR / 2) plan[plan.length - 1].push(...current);
    else plan.push(current);
  }

  return plan.slice(0, MAX_FLOORS);
}

export function computeTower(
  lang: string,
  skills: Record<string, SkillState>,
  passedTests: string[] = [],
  now = Date.now(),
): Tower {
  const plan = floorPlan(lang);
  const passed = new Set(passedTests);

  const floors: Floor[] = plan.map((skillIds, i) => {
    const level = i + 1;
    const states = skillIds.map((id) => skills[id]).filter(Boolean);
    const seen = states.filter((s) => s.reps > 0);

    const progress = states.length
      ? states.reduce((sum, s) => sum + masteryOf(s, now), 0) / states.length
      : 0;

    const decay = seen.length
      ? 1 - seen.reduce((sum, s) => sum + retrievability(s, now), 0) / seen.length
      : 0;

    /*
      Completion is the gate test, not mastery. A level is complete only when its
      test has been passed — mastery drifting over a line no longer unlocks
      anything. This is what makes progression strict: you cannot reach A2 by
      grinding flashcards, you have to pass A1.
    */
    const complete = passed.has(`${lang}.${level}`);

    /*
      A passed level still needs re-testing when it lapses — recall drifted or a
      month passed. Re-testing is the same gate test taken again; failing it does
      not lock levels above (you already earned those) but it flags the floor.
    */
    const lastSeen = seen.reduce((max, s) => Math.max(max, s.lastSeen ?? 0), 0);
    const staleByCalendar = lastSeen > 0 && now - lastSeen > RECERTIFY_AFTER_DAYS * DAY_MS;
    const needsRetest = complete && (staleByCalendar || decay > 0.35);

    return {
      level,
      skillIds,
      progress,
      decay,
      started: seen.length > 0,
      complete,
      needsRetest,
      isMilestone: level % MILESTONE_EVERY === 0 || level === plan.length,
      locked: false, // resolved below, once completion of lower floors is known
      anchored: false, // resolved below, once the anchor is known
    };
  });

  // Strict climb: a level unlocks only when the one below has PASSED its test.
  for (let i = 0; i < floors.length; i++) {
    floors[i].locked = i > 0 && !floors[i - 1].complete;
  }

  let built = 0;
  for (const f of floors) {
    if (f.complete) built = f.level;
    else break;
  }

  /*
    The anchor is the highest passed milestone at or below the built height.
    Anchored floors are then exempted from lapsing — an anchor that could
    expire is not an anchor, and re-testing ground the learner has already
    proven is exactly the busywork the streak model is guilty of.
  */
  const anchor = floors.reduce(
    (best, f) => (f.complete && f.isMilestone && f.level <= built ? f.level : best),
    0,
  );
  for (const f of floors) {
    f.anchored = f.level <= anchor;
    if (f.anchored) f.needsRetest = false;
  }

  const overall = floors.length
    ? floors.reduce((sum, f) => sum + f.progress, 0) / floors.length
    : 0;

  return {
    lang,
    floors,
    height: floors.length,
    built,
    overall,
    started: floors.some((f) => f.started),
    toppedOut: floors.length > 0 && built === floors.length,
    retestDue: floors.filter((f) => f.needsRetest).length,
    anchor,
  };
}

export function computeSkyline(
  skills: Record<string, SkillState>,
  passedTests: string[] = [],
  now = Date.now(),
): Tower[] {
  return LANGUAGES.map((l) => computeTower(l.code, skills, passedTests, now))
    .filter((t) => t.started)
    .sort((a, b) => b.built - a.built);
}

/* ─────────────────────────────  Rewards  ─────────────────────────────── */

export type Reward = {
  id: string;
  kind: 'milestone' | 'topout';
  lang: string;
  level: number;
  gems: number;
  title: string;
  blurb: string;
};

export function rewardId(lang: string, level: number): string {
  return `tower.${lang}.${level}`;
}

/** Milestone purses grow with height — floor 75 is far harder than floor 25. */
function milestoneGems(level: number): number {
  return 100 + Math.floor(level / MILESTONE_EVERY) * 75;
}

export const TOPOUT_GEMS = 600;

export function pendingRewards(
  towers: Tower[],
  claimed: string[],
  nameOf: (lang: string) => string,
): Reward[] {
  const claimedSet = new Set(claimed);
  const out: Reward[] = [];

  for (const tower of towers) {
    for (const floor of tower.floors) {
      if (!floor.complete || !floor.isMilestone) continue;
      const id = rewardId(tower.lang, floor.level);
      if (claimedSet.has(id)) continue;

      const topping = floor.level === tower.height;
      out.push({
        id,
        kind: topping ? 'topout' : 'milestone',
        lang: tower.lang,
        level: floor.level,
        gems: topping ? TOPOUT_GEMS : milestoneGems(floor.level),
        title: topping
          ? `${nameOf(tower.lang)} topped out`
          : `Floor ${floor.level} reached`,
        blurb: topping
          ? `Every floor of your ${nameOf(tower.lang)} tower is certified. The language is finished.`
          : `Your ${nameOf(tower.lang)} tower now stands ${floor.level} floors tall.`,
      });
    }
  }

  return out;
}

/* ──────────────────────────────  Labels  ─────────────────────────────── */

/** Rank titles by height climbed — gaming-style progression flavour. */
export function rankFor(built: number, height: number): string {
  if (height === 0) return 'Surveyor';
  const pct = built / height;
  if (pct >= 1) return 'Architect';
  if (pct >= 0.75) return 'Master Builder';
  if (pct >= 0.5) return 'Journeyman';
  if (pct >= 0.25) return 'Apprentice';
  if (built > 0) return 'Labourer';
  return 'Surveyor';
}
