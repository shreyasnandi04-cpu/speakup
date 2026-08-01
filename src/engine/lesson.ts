import { vocabForSkill, type VocabItem } from './content';
import type { Floor } from './tower';

/**
 * Lesson builder.
 *
 * The rule this exists to enforce: **nothing is tested before it is taught.**
 * A lesson opens with presentation cards for every word the learner has not
 * seen, and only then tests them. Quizzing someone on `perro` before showing
 * them what `perro` means is not a difficulty curve, it is a broken app — and
 * it is exactly what happens without this step.
 */

export type LessonStep =
  | { kind: 'teach'; item: VocabItem }
  | { kind: 'recall'; item: VocabItem; options: string[] }
  | { kind: 'produce'; item: VocabItem; options: string[] }
  | { kind: 'listen'; item: VocabItem; options: string[] };

export type Lesson = {
  level: number;
  skillIds: string[];
  steps: LessonStep[];
  newWords: VocabItem[];
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Distractors drawn from the same lesson where possible, so choices are
 *  plausible rather than absurd — a wrong option should be tempting. */
function optionsFor(item: VocabItem, pool: VocabItem[], key: 'translation' | 'term'): string[] {
  const others = pool.filter((v) => v.id !== item.id);
  const wrong = shuffle(others).slice(0, 3).map((v) => v[key]);
  return shuffle([item[key], ...wrong]);
}

export function buildLesson(floor: Floor, introduced: string[]): Lesson {
  const introducedSet = new Set(introduced);

  const words = floor.skillIds.flatMap((id) => vocabForSkill(id));
  const newWords = words.filter((w) => !introducedSet.has(w.id));
  const known = words.filter((w) => introducedSet.has(w.id));

  // Distractor pool: the whole floor, so options stay on-topic.
  const pool = words;

  const steps: LessonStep[] = [];

  /*
    Teach first. Each new word gets a presentation card before any question
    referencing it — including as a distractor, which is why the teach block
    comes entirely before the test block rather than being interleaved.
  */
  for (const item of newWords) {
    steps.push({ kind: 'teach', item });
  }

  // Then test: recognise it, then produce it, then hear it.
  for (const item of newWords) {
    steps.push({ kind: 'recall', item, options: optionsFor(item, pool, 'translation') });
  }
  for (const item of newWords) {
    steps.push({ kind: 'produce', item, options: optionsFor(item, pool, 'term') });
  }

  /*
    Review known words. On a fresh lesson these are just a light audio warm-up,
    but on a *revisit* (nothing new to teach — e.g. the "Revise" button, or
    re-studying after failing the level test) this IS the whole lesson, so it
    must be a real recall + produce + listen review rather than four audio
    prompts. Without this, revising a completed level collapsed to <=4 questions.
  */
  const isRevision = newWords.length === 0;
  const reviewWords = shuffle(known).slice(0, isRevision ? 8 : 4);
  if (isRevision) {
    for (const item of reviewWords) {
      steps.push({ kind: 'recall', item, options: optionsFor(item, pool, 'translation') });
    }
    for (const item of reviewWords) {
      steps.push({ kind: 'produce', item, options: optionsFor(item, pool, 'term') });
    }
    for (const item of shuffle(known).slice(0, 4)) {
      steps.push({ kind: 'listen', item, options: optionsFor(item, pool, 'translation') });
    }
  } else {
    for (const item of reviewWords) {
      steps.push({ kind: 'listen', item, options: optionsFor(item, pool, 'translation') });
    }
  }

  return { level: floor.level, skillIds: floor.skillIds, steps, newWords };
}

/** Prompt text per step kind — kept here so the screen stays presentational. */
export function promptFor(step: LessonStep): string {
  switch (step.kind) {
    case 'teach':
      return 'New word';
    case 'recall':
      return 'What does this mean?';
    case 'produce':
      return 'How do you say this?';
    case 'listen':
      return 'What did you hear?';
  }
}

export function answerFor(step: LessonStep): string {
  switch (step.kind) {
    case 'produce':
      return step.item.term;
    case 'teach':
      return step.item.term;
    default:
      return step.item.translation;
  }
}
