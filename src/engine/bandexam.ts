import type { CefrLevel } from './mastery';
import { vocabForLang, vocabForSkill, type VocabItem } from './content';
import { CEFR_ORDER, floorBandForLevel, floorPlan, lessonLevelsInBand } from './tower';
import type { Test, TestQuestion } from './test';

/**
 * CEFR band exams — the "test-out" layer.
 *
 * Instead of grinding a test on every single level, a band exam certifies a
 * whole CEFR band at once. It is cumulative (an A2 exam covers A1 + A2) and a
 * bit harder — more questions, a higher pass mark — because clearing it is meant
 * to prove you already hold everything below it. Passing marks every level up to
 * that band as cleared. Fail three times without doing the lessons and it locks.
 */

export const BAND_EXAM_PASS = 0.85;
export const BAND_MAX_ATTEMPTS = 3;

/*
  Difficulty climbs with the band, so an exam actually feels like its CEFR level.
  Higher bands ask more questions, demand a higher pass mark, and — from B1 up —
  make the "produce" questions TYPED (write the word from a blank, no options),
  which is far harder than picking one of four.
*/
/*
  Counts are multiples of four so reading, listening, writing and speaking each
  get an equal section of at least five questions. With only three per section
  a single slip decided the whole skill.
*/
const BAND_CONFIG: Record<CefrLevel, { pass: number; count: number }> = {
  A1: { pass: 0.8, count: 20 },
  A2: { pass: 0.8, count: 20 },
  B1: { pass: 0.85, count: 24 },
  B2: { pass: 0.9, count: 24 },
  C1: { pass: 0.9, count: 28 },
  C2: { pass: 0.95, count: 32 },
};

/**
 * Every section (reading, listening, writing, speaking) must clear this on its
 * own, on top of the overall mark: 70% at A1 rising to 85% at C2. A strong
 * reader can no longer carry a weak speaker through.
 */
/** Question count and overall pass mark for a band's exam. */
export function bandExamConfig(band: CefrLevel): { pass: number; count: number } {
  return BAND_CONFIG[band];
}

export function sectionPassMark(overallPass: number): number {
  return Math.round((overallPass - 0.1) * 100) / 100;
}

export type BandFloor = { level: number; skillIds: string[]; band: CefrLevel };

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function optionsFor(
  item: VocabItem,
  floorPool: VocabItem[],
  langPool: VocabItem[],
  key: 'translation' | 'term',
): string[] {
  const wanted = new Set<string>([item[key]]);
  const pick = (from: VocabItem[]) => {
    for (const v of shuffle(from)) {
      if (wanted.size >= 4) break;
      if (v.id !== item.id) wanted.add(v[key]);
    }
  };
  pick(floorPool);
  if (wanted.size < 4) pick(langPool);
  return shuffle([...wanted]);
}

/** Every floor of a language tagged with its CEFR band (content-derived, no state). */
export function bandFloors(lang: string): BandFloor[] {
  return floorPlan(lang).map((skillIds, i) => {
    return { level: i + 1, skillIds, band: floorBandForLevel(i + 1) };
  });
}

/** CEFR bands that actually have content in this language, easy → hard. */
export function bandsWithContent(lang: string): CefrLevel[] {
  const present = new Set(bandFloors(lang).map((f) => f.band));
  return CEFR_ORDER.filter((b) => present.has(b));
}

/** Level numbers in one band. */
export function levelsInBand(lang: string, band: CefrLevel): number[] {
  return bandFloors(lang)
    .filter((f) => f.band === band)
    .map((f) => f.level);
}

/** Level numbers in this band and every band below it (what a pass clears). */
export function levelsUpToBand(lang: string, band: CefrLevel): number[] {
  const idx = CEFR_ORDER.indexOf(band);
  return bandFloors(lang)
    .filter((f) => CEFR_ORDER.indexOf(f.band) <= idx)
    .map((f) => f.level);
}

/** A band's lessons are complete only after all 50 lesson checkpoints are finished. */
export function bandLessonsComplete(
  lang: string,
  band: CefrLevel,
  introduced: string[],
  completedLessons: string[] = [],
): boolean {
  const levels = lessonLevelsInBand(band);
  const completed = new Set(completedLessons);
  const lessonCheckpointsDone = levels.every((level) => completed.has(`${lang}.${level}`));
  if (!lessonCheckpointsDone) return false;

  const set = new Set(introduced);
  const vocab = bandFloors(lang)
    .filter((f) => f.band === band)
    .flatMap((f) => f.skillIds)
    .flatMap((id) => vocabForSkill(id));
  if (vocab.length === 0) return true; // grammar-only band — nothing to "introduce"
  return vocab.every((v) => set.has(v.id));
}

export type BandStatus = 'cleared' | 'available' | 'locked-out' | 'locked' | 'coming-soon';

export type BandExamState = {
  status: BandStatus;
  /** null = unlimited (lessons done) or not applicable; otherwise attempts left. */
  attemptsLeft: number | null;
};

export function bandExamStatus(
  lang: string,
  band: CefrLevel,
  opts: {
    contentBands: CefrLevel[];
    clearedBands: string[];
    bandFails: Record<string, number>;
    introduced: string[];
    completedLessons: string[];
  },
): BandExamState {
  const { contentBands, clearedBands, bandFails, introduced, completedLessons } = opts;
  if (!contentBands.includes(band)) return { status: 'coming-soon', attemptsLeft: null };

  const key = `${lang}.${band}`;
  if (clearedBands.includes(key)) return { status: 'cleared', attemptsLeft: null };

  const lessonsDone = bandLessonsComplete(lang, band, introduced, completedLessons);
  const fails = bandFails[key] ?? 0;

  if (fails >= BAND_MAX_ATTEMPTS && !lessonsDone) return { status: 'locked-out', attemptsLeft: 0 };

  // A chapter exam opens only after its lesson checkpoints and lower chapter
  // certification are complete. There are no surprise test walls in the path.
  const pos = contentBands.indexOf(band);
  const anyLowerCleared = contentBands.some(
    (b, i) => i < pos && clearedBands.includes(`${lang}.${b}`),
  );
  const eligible = lessonsDone && (pos === 0 || anyLowerCleared);
  if (!eligible) return { status: 'locked', attemptsLeft: null };

  return { status: 'available', attemptsLeft: lessonsDone ? null : Math.max(0, BAND_MAX_ATTEMPTS - fails) };
}

/** Build the cumulative exam for a band (this band + everything below). */
export function buildBandExam(lang: string, band: CefrLevel): Test {
  const idx = CEFR_ORDER.indexOf(band);
  const floors = bandFloors(lang).filter((f) => CEFR_ORDER.indexOf(f.band) <= idx);
  const skillIds = floors.flatMap((f) => f.skillIds);
  const pool = skillIds.flatMap((id) => vocabForSkill(id));
  const langPool = vocabForLang(lang);

  const cfg = BAND_CONFIG[band] ?? { pass: BAND_EXAM_PASS, count: 16 };
  const words = shuffle(pool.length ? pool : langPool);
  const count = Math.max(4, cfg.count);
  const kinds = ['recall', 'listen', 'produce', 'speak'] as const;

  const questions: TestQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const item = words[i % words.length];
    const kind = kinds[i % kinds.length];
    if (kind === 'speak') {
      questions.push({ id: `b${i}-${item.id}`, kind, item, options: [] });
    } else if (kind === 'produce') {
      // Writing is always typed in an exam — no multiple-choice crutch.
      questions.push({ id: `b${i}-${item.id}`, kind: 'produce', item, options: [], typed: true });
    } else {
      questions.push({ id: `b${i}-${item.id}`, kind, item, options: optionsFor(item, pool, langPool, 'translation') });
    }
  }

  return {
    level: floors.length ? floors[floors.length - 1].level : 1,
    skillIds,
    questions,
    passMark: cfg.pass,
    isGatekeeper: false,
  };
}
