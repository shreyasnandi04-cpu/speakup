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
import { cefrOfSkill, skillsForLang, vocabForLang, type VocabItem } from './engine/content';
import { playLevelUp, setSoundEnabled as setAudioEnabled } from './lib/audio';

export type AttemptKind = 'choice' | 'typed' | 'speech';

export type Attempt = {
  skillId: string;
  correct: boolean;
  latencyMs: number;
  at: number;
  /**
   * How the answer was given. Optional because attempts recorded before this
   * field existed have no value — treat `undefined` as "not speech" rather
   * than backfilling a guess.
   *
   * No skill carries kind 'speaking', so this is the only way to know whether
   * the learner has actually opened their mouth. The build scene's roof reads
   * from it.
   */
  kind?: AttemptKind;
};

type Profile = {
  name: string;
  nativeLang: string;
  targetLang: string;
  /** Optional class / group entered at registration, school-style. */
  studentClass: string;
  /** Minutes per day the learner committed to at onboarding. */
  dailyGoalMin: number;
  onboarded: boolean;
  /**
   * Stable identity assigned once at registration and carried across every
   * language the learner ever starts — courses come and go, the id doesn't.
   * Empty until `ensureStudentId` runs, so older persisted profiles backfill
   * on next load rather than needing a migration.
   */
  studentId: string;
};

export type Quest = {
  id: string;
  text: string;
  current: number;
  target: number;
  completed: boolean;
  reward: number;
};

export type Achievement = {
  id: string;
  title: string;
  desc: string;
  current: number;
  target: number;
  unlocked: boolean;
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
  soundEnabled: boolean;
  gems: number;
  inventory: string[];
  dailyQuests: Quest[];
  achievements: Achievement[];
  /**
   * Ids of rewards already paid out. The ledger is what makes a reward
   * one-time: pendingRewards() is pure and recomputed constantly, so without
   * this a completed house would pay every render.
   */
  claimedRewards: string[];
  /**
   * Vocabulary ids the learner has actually been *shown* — word, meaning, audio.
   * Nothing may be tested before it appears here. Without this the app quizzes
   * people on words it never taught, which is unusable from zero.
   */
  introduced: string[];
  /**
   * "lang.level" keys for levels whose gate test has been passed. Progression
   * is gated on this, not on mastery drifting over a threshold: you unlock the
   * next level by passing a test, full stop.
   */
  passedTests: string[];
  /** "lang.BAND" keys (e.g. "de.A1") for CEFR bands cleared by a band exam. */
  clearedBands: string[];
  /** Consecutive failed attempts per "lang.BAND" band exam. */
  bandFails: Record<string, number>;

  setProfile: (patch: Partial<Profile>) => void;
  startLanguage: (lang: string, seed?: Record<string, number>) => void;
  answer: (skillId: string, correct: boolean, latencyMs: number, kind?: AttemptKind) => void;
  reset: () => void;
  toggleTheme: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  buyItem: (itemId: string, price: number) => boolean;
  completeQuest: (questId: string) => void;
  incrementGems: (amount: number) => void;
  /** Pays a reward exactly once. Returns silently if already claimed. */
  claimReward: (id: string, gems: number) => void;
  /** Records that a word has been presented, so it becomes eligible for testing. */
  markIntroduced: (vocabIds: string[]) => void;
  /** Records a passed gate test, unlocking the next level. */
  recordTestPass: (lang: string, level: number) => void;
  /** Passes a band exam: clears the band and marks every listed level passed. */
  recordBandPass: (lang: string, band: string, levels: number[]) => void;
  /** Records a failed band-exam attempt (drives the 3-attempt lockout). */
  recordBandFail: (lang: string, band: string) => void;
  /** Assigns a studentId on first call; a no-op once one already exists. */
  ensureStudentId: () => void;
};

const PARAMS_BY_KIND: Record<AttemptKind, BktParams> = {
  choice: CHOICE_BKT,
  typed: DEFAULT_BKT,
  speech: SPEECH_BKT,
};

const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

/** "SU-2026-8F2A91" — enrollment year plus a short random code, institution-style. */
function generateStudentId(now = Date.now()): string {
  const code = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `SU-${new Date(now).getFullYear()}-${code}`;
}

const initialProfile: Profile = {
  name: '',
  nativeLang: 'en',
  targetLang: 'es',
  studentClass: '',
  dailyGoalMin: 15,
  onboarded: false,
  studentId: '',
};

const initialQuests = (): Quest[] => [
  { id: 'q.drills', text: 'Complete 3 learning drills', current: 0, target: 3, completed: false, reward: 25 },
  { id: 'q.xp', text: 'Earn 30 XP in a single day', current: 0, target: 30, completed: false, reward: 15 },
  { id: 'q.speech', text: 'Complete a speech attempt', current: 0, target: 1, completed: false, reward: 20 },
];

const initialAchievements = (): Achievement[] => [
  { id: 'a.first', title: 'First Contact', desc: 'Complete your first practice drill', current: 0, target: 1, unlocked: false },
  { id: 'a.xp', title: 'Power Learner', desc: 'Accumulate 300 total XP', current: 0, target: 300, unlocked: false },
  { id: 'a.call', title: 'Fluent Talker', desc: 'Submit 3 speech attempts', current: 0, target: 3, unlocked: false },
  { id: 'a.wealthy', title: 'Treasure Hunter', desc: 'Hold at least 150 Gems in your wallet', current: 0, target: 150, unlocked: false },
];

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
      soundEnabled: true,
      gems: 100, // Seed with 100 gems
      inventory: [],
      dailyQuests: initialQuests(),
      achievements: initialAchievements(),
      claimedRewards: [],
      introduced: [],
      passedTests: [],
      clearedBands: [],
      bandFails: {},

      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),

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

          /*
            XP is earned by speaking, and only by speaking.

            Taps still drive the mastery model, the scheduler and gems — they
            are useful practice. What they no longer do is move rank. Every
            competitor gamifies tapping, which is why learners post daily
            streaks and still cannot hold a conversation: recognition is being
            trained and rewarded, production is not. If XP can be earned in
            silence, the number stops meaning "can speak" and the whole ladder
            is decorative.
          */
          const earnedXp = kind === 'speech' ? (correct ? 10 : 3) : 0;
          const newXp = s.xp + earnedXp;

          // Audio Level Up Fanfare Check (level every 200 XP)
          const oldLevel = Math.floor(s.xp / 200) + 1;
          const newLevel = Math.floor(newXp / 200) + 1;
          if (newLevel > oldLevel) {
            playLevelUp();
          }

          // Earn Gems
          const earnedGems = correct ? 5 : 1;
          const newGems = s.gems + earnedGems;

          // Update Quests
          const updatedQuests = s.dailyQuests.map((q) => {
            if (q.completed) return q;
            let current = q.current;
            if (q.id === 'q.drills') current += 1;
            if (q.id === 'q.xp') current += earnedXp;
            if (q.id === 'q.speech' && kind === 'speech') current += 1;
            const completed = current >= q.target;
            return { ...q, current: Math.min(current, q.target), completed };
          });

          // Update Achievements
          const updatedAchievements = s.achievements.map((a) => {
            if (a.unlocked) return a;
            let current = a.current;
            if (a.id === 'a.first') current += 1;
            if (a.id === 'a.xp') current = newXp;
            if (a.id === 'a.call' && kind === 'speech') current += 1;
            if (a.id === 'a.wealthy') current = newGems;
            const unlocked = current >= a.target;
            return { ...a, current: Math.min(current, a.target), unlocked };
          });


          return {
            skills: { ...s.skills, [skillId]: updated },
            attempts: [...s.attempts, { skillId, correct, latencyMs, at: now, kind }].slice(-200),
            xp: newXp,
            streak,
            lastPracticeDay: today,
            gems: newGems,
            dailyQuests: updatedQuests,
            achievements: updatedAchievements,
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
          gems: 100,
          inventory: [],
              dailyQuests: initialQuests(),
          achievements: initialAchievements(),
          claimedRewards: [],
          introduced: [],
          passedTests: [],
          clearedBands: [],
          bandFails: {},
        }),

      toggleTheme: () =>
        set((s) => {
          const theme = s.theme === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', theme);
          return { theme };
        }),

      setSoundEnabled: (enabled) => {
        setAudioEnabled(enabled);
        set({ soundEnabled: enabled });
      },

      buyItem: (itemId, price) => {
        let success = false;
        set((s) => {
          if (s.gems >= price && !s.inventory.includes(itemId)) {
            success = true;
            return {
              gems: s.gems - price,
              inventory: [...s.inventory, itemId],
            };
          }
          return {};
        });
        return success;
      },

      completeQuest: (questId) =>
        set((s) => {
          const q = s.dailyQuests.find((x) => x.id === questId);
          if (q && q.completed) {
            return {
              gems: s.gems + q.reward,
              dailyQuests: s.dailyQuests.filter((x) => x.id !== questId), // Clear completed quest
            };
          }
          return {};
        }),

      incrementGems: (amount) => set((s) => ({ gems: s.gems + amount })),

      recordTestPass: (lang, level) =>
        set((s) => {
          const key = `${lang}.${level}`;
          return s.passedTests.includes(key)
            ? s
            : { passedTests: [...s.passedTests, key] };
        }),

      recordBandPass: (lang, band, levels) =>
        set((s) => {
          // Test-out: clearing a band marks every level up to it passed, so the
          // whole tower below it lights up without grinding each level's test.
          const passed = new Set(s.passedTests);
          for (const lvl of levels) passed.add(`${lang}.${lvl}`);
          const bandKey = `${lang}.${band}`;
          const bands = s.clearedBands.includes(bandKey)
            ? s.clearedBands
            : [...s.clearedBands, bandKey];
          return {
            passedTests: [...passed],
            clearedBands: bands,
            bandFails: { ...s.bandFails, [bandKey]: 0 },
          };
        }),

      recordBandFail: (lang, band) =>
        set((s) => {
          const bandKey = `${lang}.${band}`;
          return { bandFails: { ...s.bandFails, [bandKey]: (s.bandFails[bandKey] ?? 0) + 1 } };
        }),

      ensureStudentId: () =>
        set((s) =>
          s.profile.studentId
            ? s
            : { profile: { ...s.profile, studentId: generateStudentId() } },
        ),

      markIntroduced: (vocabIds) =>
        set((s) => {
          const next = new Set(s.introduced);
          for (const id of vocabIds) next.add(id);
          return { introduced: [...next] };
        }),

      claimReward: (id, gems) =>
        set((s) =>
          s.claimedRewards.includes(id)
            ? s
            : { gems: s.gems + gems, claimedRewards: [...s.claimedRewards, id] },
        ),

    }),
    {
      name: 'speakup.v2', // Changed storage key to avoid structure conflicts
      partialize: (s) => ({
        profile: s.profile,
        skills: s.skills,
        attempts: s.attempts,
        xp: s.xp,
        streak: s.streak,
        lastPracticeDay: s.lastPracticeDay,
        theme: s.theme,
        soundEnabled: s.soundEnabled,
        gems: s.gems,
        inventory: s.inventory,
        dailyQuests: s.dailyQuests,
        achievements: s.achievements,
        claimedRewards: s.claimedRewards,
        introduced: s.introduced,
        passedTests: s.passedTests,
        clearedBands: s.clearedBands,
        bandFails: s.bandFails,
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


/**
 * Vocabulary the learner has actually been taught, for this language.
 *
 * The practice games draw from this and nothing else. Pulling from the full
 * catalogue is how the app ended up quizzing people on words it had never
 * introduced — fine if you already speak the language, useless from zero.
 */
export function useTaughtVocab(lang: string): VocabItem[] {
  const introduced = useStore((s) => s.introduced);
  return useMemo(() => {
    const taught = new Set(introduced);
    return vocabForLang(lang).filter((v) => taught.has(v.id));
  }, [introduced, lang]);
}
