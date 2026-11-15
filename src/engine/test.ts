import { vocabForLang, vocabForSkill, type VocabItem } from './content';
import type { Floor, Tower } from './tower';

/**
 * Test builder.
 *
 * A test is an exam, not a lesson. The difference from buildLesson is the whole
 * point of the feature:
 *   - no teach cards — you are being assessed, not taught
 *   - no hints — a hint would defeat an exam
 *   - answers are only judged after you commit, and the grade is what certifies
 *     the floor
 *
 * Questions draw from every word on the floor (not just new ones), because a
 * test proves you still hold the *whole* level, which is exactly what the
 * monthly re-test needs.
 */

export type TestQuestion =
  | { id: string; kind: 'recall'; item: VocabItem; options: string[] } // meaning of a word
  | { id: string; kind: 'produce'; item: VocabItem; options: string[]; typed?: boolean } // word for a meaning (typed = no options, harder)
  | { id: string; kind: 'listen'; item: VocabItem; options: string[] } // heard word → meaning
  | { id: string; kind: 'speak'; item: VocabItem; options: [] }; // say it out loud

export type ExamPartId = 'reading' | 'listening' | 'writing' | 'speaking';

export const EXAM_PARTS: Array<{ id: ExamPartId; label: string }> = [
  { id: 'reading', label: 'Reading' },
  { id: 'listening', label: 'Listening' },
  { id: 'writing', label: 'Writing' },
  { id: 'speaking', label: 'Speaking' },
];

export function partFor(kind: TestQuestion['kind']): ExamPartId {
  switch (kind) {
    case 'recall':
      return 'reading';
    case 'listen':
      return 'listening';
    case 'produce':
      return 'writing';
    case 'speak':
      return 'speaking';
  }
}

export type Test = {
  level: number;
  skillIds: string[];
  questions: TestQuestion[];
  /** Fraction correct required to certify the floor. */
  passMark: number;
  /** Milestone floors receive the stronger Gatekeeper treatment in the UI. */
  isGatekeeper: boolean;
};

/** Every floor test has twelve questions in that floor's exam skill. */
const QUESTION_COUNT = 12;
export const TEST_PASS_MARK = 0.8;
/** Each exam part must clear this bar too; overall score alone is not enough. */
export const PART_PASS_MARK = 2 / 3;

/**
 * How close a spoken attempt must be to count.
 *
 * Deliberately forgiving: the bar is *being understood*, not sounding native.
 * A recognizer transcript already bakes in accent bias, so a strict threshold
 * would fail people for having an accent rather than for being unintelligible —
 * the one thing this app must never do.
 */
export const SPOKEN_PASS_MARK = 0.6;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Distractors: prefer other words from the same floor, then fall back to the
 * whole language, so a test always has three plausible wrong answers even when
 * a floor is small — the two-option coin-flip bug does not reach the exam.
 */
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

export function buildTest(floor: Floor, lang: string): Test {
  const floorPool = floor.skillIds.flatMap((id) => vocabForSkill(id));
  const langPool = vocabForLang(lang);

  const words = shuffle(floorPool.length ? floorPool : langPool);
  const isGatekeeper = floor.isMilestone;

  // A tower floor certifies one exam skill. The CEFR band exam is the place
  // where all four skills are checked together.
  const count = QUESTION_COUNT;
  const kindForFocus = {
    reading: 'recall',
    listening: 'listen',
    writing: 'produce',
    speaking: 'speak',
  } as const satisfies Record<Floor['focus'], TestQuestion['kind']>;
  const kind = kindForFocus[floor.focus];

  const questions: TestQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const item = words[i % words.length];
    if (kind === 'speak') {
      questions.push({ id: `q${i}-${item.id}`, kind, item, options: [] });
      continue;
    }
    const key = kind === 'produce' ? 'term' : 'translation';
    questions.push({
      id: `q${i}-${item.id}`,
      kind,
      item,
      options: optionsFor(item, floorPool, langPool, key),
      ...(kind === 'produce' ? { typed: true } : {}),
    });
  }

  return {
    level: floor.level,
    skillIds: floor.skillIds,
    questions,
    passMark: TEST_PASS_MARK,
    isGatekeeper,
  };
}

/** The answer that scores as correct for a question. */
export function correctAnswer(q: TestQuestion): string {
  return q.kind === 'produce' || q.kind === 'speak' ? q.item.term : q.item.translation;
}

export function promptFor(q: TestQuestion): string {
  switch (q.kind) {
    case 'recall':
      return 'What does this mean?';
    case 'produce':
      return 'How do you say this?';
    case 'listen':
      return 'What did you hear?';
    case 'speak':
      return 'Say this out loud';
  }
}

/**
 * The level whose gate test the learner may sit right now.
 *
 * Strict progression: only the current unlocked, not-yet-passed floor is
 * eligible — you cannot skip ahead to test level 5 while level 2 is unpassed.
 * A lapsed level takes priority, since re-testing it is what restores it.
 *
 * `started` gates the fresh case so you cannot test a level before touching its
 * lesson, but a lapsed level is offered regardless (you have clearly worked it).
 */
export function testableFloor(tower: Tower): Floor | undefined {
  const lapsed = tower.floors.find((f) => f.needsRetest);
  if (lapsed) return lapsed;
  const next = tower.floors.find((f) => !f.complete && !f.locked);
  return next && next.started ? next : undefined;
}
