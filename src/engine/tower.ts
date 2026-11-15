import { LANGUAGES, cefrOfSkill, skillsForLang, vocabForSkill, type Skill, type SkillKind } from './content';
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

/** A floor's CEFR band — curriculum slots carry the chapter explicitly. */
export function floorBand(floor: Floor): CefrLevel {
  if (floor.band) return floor.band;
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

/** The lesson path stays long-form: 50 lessons inside every CEFR chapter. */
export const LESSONS_PER_BAND = 50;
export const MAX_LESSONS = LESSONS_PER_BAND * CEFR_ORDER.length;

/** The tower is separate: four exam floors inside every CEFR chapter. */
export const FLOORS_PER_BAND = 4;
export const MAX_FLOORS = FLOORS_PER_BAND * CEFR_ORDER.length;

/** A floor is certified when its skills are held at this mastery. */
export const FLOOR_COMPLETE_AT = 0.8;

/* One Gatekeeper checkpoint closes each CEFR chapter in the tower. */
export const MILESTONE_EVERY = FLOORS_PER_BAND;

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
  /** Explicit CEFR chapter for generated curriculum slots. */
  band: CefrLevel;
  /** The exam skill this floor trains and certifies. */
  focus: FloorFocus;
  /** Stable lesson title shown in the path and lecture header. */
  title: string;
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
  /** The final floor of each CEFR exam chapter, and the top floor. */
  isMilestone: boolean;
  /** Locked until the floor below is complete — you climb in order. */
  locked: boolean;
  /**
   * At or below the highest anchor: permanently held. Anchored floors never
   * lapse, which is the whole promise of an anchor — see `anchor` on Tower.
   */
  anchored: boolean;
};

export type FloorFocus = 'reading' | 'listening' | 'writing' | 'speaking';

const FLOOR_FOCUSES: Array<{ id: FloorFocus; label: string; kinds: SkillKind[] }> = [
  { id: 'reading', label: 'Reading', kinds: ['vocab', 'grammar'] },
  { id: 'listening', label: 'Listening', kinds: ['listening', 'phonology', 'vocab'] },
  { id: 'writing', label: 'Writing', kinds: ['grammar', 'vocab'] },
  { id: 'speaking', label: 'Speaking', kinds: ['speaking', 'phonology', 'vocab'] },
];

const BAND_LESSON_THEMES: Record<CefrLevel, string[]> = {
  A1: ['Identity & introductions', 'Everyday objects', 'Time & numbers', 'Food & drink', 'Home routines', 'Places & directions', 'People & relationships', 'Daily needs', 'Simple descriptions', 'Survival conversation'],
  A2: ['Past events', 'Plans & arrangements', 'Shopping & services', 'Health & wellbeing', 'Travel problems', 'Work & study', 'Comparisons', 'Opinions & reasons', 'Social invitations', 'Connected sentences'],
  B1: ['Narrating experiences', 'News & media', 'Workplace communication', 'Learning strategies', 'Culture & society', 'Explaining processes', 'Goals & decisions', 'Natural conversation', 'Problem solving', 'Personal viewpoints'],
  B2: ['Abstract ideas', 'Debate & persuasion', 'Professional register', 'Cause & consequence', 'Reports & evidence', 'Nuanced agreement', 'Public issues', 'Collocations in context', 'Fluent discussion', 'Precision & reformulation'],
  C1: ['Academic argument', 'Formal correspondence', 'Implied meaning', 'Rhetorical structure', 'Specialist vocabulary', 'Critical evaluation', 'Register shifting', 'Complex listening', 'Cohesion & style', 'Independent expression'],
  C2: ['Subtle distinctions', 'Idiomatic language', 'Literary voice', 'Irony & stance', 'High-level synthesis', 'Rapid speech', 'Precision writing', 'Cultural inference', 'Oral flexibility', 'Mastery performance'],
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

export function bandForLevel(level: number): CefrLevel {
  return CEFR_ORDER[Math.min(CEFR_ORDER.length - 1, Math.floor(Math.max(level - 1, 0) / LESSONS_PER_BAND))] ?? 'A1';
}

export function floorBandForLevel(level: number): CefrLevel {
  return CEFR_ORDER[Math.min(CEFR_ORDER.length - 1, Math.floor(Math.max(level - 1, 0) / FLOORS_PER_BAND))] ?? 'A1';
}

export function floorFocusForLevel(level: number): FloorFocus {
  return FLOOR_FOCUSES[(Math.max(level - 1, 0) % FLOORS_PER_BAND)]?.id ?? 'reading';
}

export function lessonTitleForLevel(level: number): string {
  const band = bandForLevel(level);
  const withinBand = ((level - 1) % LESSONS_PER_BAND) + 1;
  const themes = BAND_LESSON_THEMES[band];
  const theme = themes[(withinBand - 1) % themes.length];
  const cycle = Math.floor((withinBand - 1) / themes.length) + 1;
  return cycle === 1 ? theme : `${theme} · Cycle ${cycle}`;
}

export function floorTitleForLevel(level: number): string {
  const band = floorBandForLevel(level);
  const focus = FLOOR_FOCUSES.find((item) => item.id === floorFocusForLevel(level));
  return `${band} ${focus?.label ?? 'Reading'}`;
}

export function lessonLevelsInBand(band: CefrLevel): number[] {
  const index = CEFR_ORDER.indexOf(band);
  const start = index * LESSONS_PER_BAND + 1;
  return Array.from({ length: LESSONS_PER_BAND }, (_, i) => start + i);
}

function focusSkills(candidates: Skill[], focus: FloorFocus): Skill[] {
  const focusConfig = FLOOR_FOCUSES.find((item) => item.id === focus) ?? FLOOR_FOCUSES[0];
  const matching = candidates.filter((skill) => focusConfig.kinds.includes(skill.kind));
  const picked = matching.length ? matching : candidates;
  return picked.slice(0, Math.min(3, picked.length));
}

function skillsByBand(lang: string): {
  usable: Skill[];
  byBand: Map<CefrLevel, Skill[]>;
  fallbackFor: (band: CefrLevel) => Skill[];
} {
  const skills = skillsForLang(lang);
  const usable = skills.filter((skill) => vocabForSkill(skill.id).length > 0);
  const byBand = new Map<CefrLevel, Skill[]>();

  for (const skill of usable) {
    const current = byBand.get(skill.cefr) ?? [];
    current.push(skill);
    byBand.set(skill.cefr, current);
  }

  const fallbackFor = (band: CefrLevel): Skill[] => {
    const index = CEFR_ORDER.indexOf(band);
    for (let distance = 0; distance < CEFR_ORDER.length; distance += 1) {
      const lower = CEFR_ORDER[index - distance];
      const higher = CEFR_ORDER[index + distance];
      const candidate = (lower && byBand.get(lower)) || (higher && byBand.get(higher));
      if (candidate?.length) return candidate;
    }
    return usable;
  };

  return { usable, byBand, fallbackFor };
}

/** Deterministic curriculum plan: 50 lessons per CEFR chapter. */
export function lessonPlan(lang: string): string[][] {
  const { usable, byBand, fallbackFor } = skillsByBand(lang);
  if (!usable.length) return [];

  return Array.from({ length: MAX_LESSONS }, (_, index) => {
    const level = index + 1;
    const band = bandForLevel(level);
    const candidates = byBand.get(band) ?? fallbackFor(band);
    return [candidates[index % candidates.length].id];
  });
}

/** Deterministic tower plan: 4 exam floors per CEFR chapter. */
export function floorPlan(lang: string): string[][] {
  const { usable, byBand, fallbackFor } = skillsByBand(lang);
  if (!usable.length) return [];

  return Array.from({ length: MAX_FLOORS }, (_, index) => {
    const level = index + 1;
    const band = floorBandForLevel(level);
    const focus = floorFocusForLevel(level);
    const candidates = byBand.get(band) ?? fallbackFor(band);
    return focusSkills(candidates, focus).map((skill) => skill.id);
  });
}

function buildFloors({
  lang,
  plan,
  skills,
  completed,
  now,
  bandFor,
  titleFor,
  milestoneEvery,
}: {
  lang: string;
  plan: string[][];
  skills: Record<string, SkillState>;
  completed: Set<string>;
  now: number;
  bandFor: (level: number) => CefrLevel;
  titleFor: (level: number) => string;
  milestoneEvery: number;
}): Floor[] {
  const floors: Floor[] = plan.map((skillIds, i) => {
    const level = i + 1;
    const band = bandFor(level);
    const focus = floorFocusForLevel(level);
    const states = skillIds.map((id) => skills[id]).filter(Boolean);
    const seen = states.filter((s) => s.reps > 0);

    const progress = states.length
      ? states.reduce((sum, s) => sum + masteryOf(s, now), 0) / states.length
      : 0;

    const decay = seen.length
      ? 1 - seen.reduce((sum, s) => sum + retrievability(s, now), 0) / seen.length
      : 0;

    const complete = completed.has(`${lang}.${level}`);
    const lastSeen = seen.reduce((max, s) => Math.max(max, s.lastSeen ?? 0), 0);
    const staleByCalendar = lastSeen > 0 && now - lastSeen > RECERTIFY_AFTER_DAYS * DAY_MS;
    const needsRetest = complete && (staleByCalendar || decay > 0.35);

    return {
      level,
      band,
      focus,
      title: titleFor(level),
      skillIds,
      progress,
      decay,
      started: seen.length > 0,
      complete,
      needsRetest,
      isMilestone: level % milestoneEvery === 0 || level === plan.length,
      locked: false,
      anchored: false,
    };
  });

  for (let i = 0; i < floors.length; i++) {
    floors[i].locked = i > 0 && !floors[i - 1].complete;
  }

  return floors;
}

export function computeTower(
  lang: string,
  skills: Record<string, SkillState>,
  passedTests: string[] = [],
  now = Date.now(),
): Tower {
  const plan = floorPlan(lang);
  const passed = new Set(passedTests);
  const floors = buildFloors({
    lang,
    plan,
    skills,
    completed: passed,
    now,
    bandFor: floorBandForLevel,
    titleFor: floorTitleForLevel,
    milestoneEvery: MILESTONE_EVERY,
  });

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

export function computeLessonTower(
  lang: string,
  skills: Record<string, SkillState>,
  completedLessons: string[] = [],
  now = Date.now(),
): Tower {
  const plan = lessonPlan(lang);
  const completed = new Set(completedLessons);
  const floors = buildFloors({
    lang,
    plan,
    skills,
    completed,
    now,
    bandFor: bandForLevel,
    titleFor: lessonTitleForLevel,
    milestoneEvery: LESSONS_PER_BAND,
  });

  let built = 0;
  for (const f of floors) {
    if (f.complete) built = f.level;
    else break;
  }

  for (const f of floors) {
    f.anchored = false;
    f.needsRetest = false;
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
    retestDue: 0,
    anchor: 0,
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

/** Milestone purses grow with height as later CEFR floors get harder. */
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
