import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CHOICE_BKT,
  DEFAULT_BKT,
  SPEECH_BKT,
  createSkillState,
  estimateCefr,
  masteryOf,
  pacingSignal,
  recordAttempt,
  selectNext,
  type BktParams,
  type CefrLevel,
  type SkillState,
} from './engine/mastery';
import { cefrOfSkill, skillsForLang } from './engine/content';

export type AttemptKind = 'choice' | 'typed' | 'speech';

export type Attempt = {
  skillId: string;
  correct: boolean;
  latencyMs: number;
  at: number;
};

type Profile = {
  name: string;
  nativeLang: string;
  targetLang: string;
  /** Minutes per day the learner committed to at onboarding. */
  dailyGoalMin: number;
  onboarded: boolean;
};

type State = {
  profile: Profile;
  /** Keyed by skillId. Only skills for languages the learner has started exist here. */
  skills: Record<string, SkillState>;
  attempts: Attempt[];
  xp: number;
  streak: number;
  lastPracticeDay: string | null;
  theme: 'dark' | 'light';

  setProfile: (patch: Partial<Profile>) => void;
  startLanguage: (lang: string, seed?: Record<string, number>) => void;
  answer: (skillId: string, correct: boolean, latencyMs: number, kind?: AttemptKind) => void;
  reset: () => void;
  toggleTheme: () => void;
};

const PARAMS_BY_KIND: Record<AttemptKind, BktParams> = {
  choice: CHOICE_BKT,
  typed: DEFAULT_BKT,
  speech: SPEECH_BKT,
};

const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

const initialProfile: Profile = {
  name: '',
  nativeLang: 'en',
  targetLang: 'es',
  dailyGoalMin: 15,
  onboarded: false,
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      profile: initialProfile,
      skills: {},
      attempts: [],
      xp: 0,
      streak: 0,
      lastPracticeDay: null,
      theme: 'dark',

      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

      /**
       * Seeds skill states for a language. `seed` carries placement-test priors so
       * a learner who tests into B1 does not start every skill at zero.
       */
      startLanguage: (lang, seed) =>
        set((s) => {
          const next = { ...s.skills };
          for (const skill of skillsForLang(lang)) {
            if (!next[skill.id]) {
              next[skill.id] = createSkillState(skill.id, seed?.[skill.id] ?? 0.12);
            }
          }
          return { skills: next, profile: { ...s.profile, targetLang: lang } };
        }),

      answer: (skillId, correct, latencyMs, kind = 'choice') =>
        set((s) => {
          const now = Date.now();
          const prev = s.skills[skillId] ?? createSkillState(skillId);
          const updated = recordAttempt(prev, {
            correct,
            latencyMs,
            params: PARAMS_BY_KIND[kind],
            budgetMs: kind === 'speech' ? 9000 : 6000,
            now,
          });

          const today = dayKey(now);
          const last = s.lastPracticeDay;
          let streak = s.streak;
          if (last !== today) {
            const yesterday = dayKey(now - 86_400_000);
            streak = last === yesterday ? s.streak + 1 : 1;
          }

          return {
            skills: { ...s.skills, [skillId]: updated },
            // Cap the log — pacing only looks at a short window, and this is persisted.
            attempts: [...s.attempts, { skillId, correct, latencyMs, at: now }].slice(-200),
            xp: s.xp + (correct ? 10 : 3),
            streak,
            lastPracticeDay: today,
          };
        }),

      reset: () =>
        set({
          profile: initialProfile,
          skills: {},
          attempts: [],
          xp: 0,
          streak: 0,
          lastPracticeDay: null,
        }),

      toggleTheme: () =>
        set((s) => {
          const theme = s.theme === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', theme);
          return { theme };
        }),

    }),
    {
      name: 'speakup.v1',
      partialize: (s) => ({
        profile: s.profile,
        skills: s.skills,
        attempts: s.attempts,
        xp: s.xp,
        streak: s.streak,
        lastPracticeDay: s.lastPracticeDay,
        theme: s.theme,
      }),
    },
  ),
);

/* ─────────────────────────  Derived state  ──────────────────────────────
   These must NOT live inside `useStore(selector)`. A selector that calls a
   function returning a fresh object or array produces a new reference on every
   render, which useSyncExternalStore treats as a change — React then re-renders
   forever ("getSnapshot should be cached"). Select raw slices, derive in
   useMemo.
------------------------------------------------------------------------- */

export function useLangSkillStates(): SkillState[] {
  const skills = useStore((s) => s.skills);
  const targetLang = useStore((s) => s.profile.targetLang);

  return useMemo(
    () =>
      skillsForLang(targetLang)
        .map((s) => skills[s.id])
        .filter(Boolean),
    [skills, targetLang],
  );
}

export function useCefr(): {
  level: CefrLevel;
  progressToNext: number;
  perLevel: Record<CefrLevel, number>;
} {
  const states = useLangSkillStates();
  return useMemo(() => estimateCefr(states, cefrOfSkill), [states]);
}

export function useTodaysMix(count = 8): SkillState[] {
  const states = useLangSkillStates();
  return useMemo(() => selectNext(states, { count }), [states, count]);
}

export function useDueCount(): number {
  const states = useLangSkillStates();
  return useMemo(() => {
    const now = Date.now();
    return states.filter((s) => s.reps > 0 && now >= s.due).length;
  }, [states]);
}

export function usePacing(): ReturnType<typeof pacingSignal> {
  const attempts = useStore((s) => s.attempts);
  return useMemo(
    () =>
      pacingSignal(
        attempts.slice(-8).map((a) => ({ correct: a.correct, latencyMs: a.latencyMs })),
      ),
    [attempts],
  );
}

export function useMastery(skillId: string): number {
  const state = useStore((s) => s.skills[skillId]);
  return state ? masteryOf(state) : 0;
}
