import { useEffect, useMemo, useState } from 'react';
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

export type AttemptKind = 'choice' | 'typed' | 'listening' | 'speech';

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
  /** CEFR entry point selected during registration and verified by placement. */
  entryLevel?: CefrLevel;
  /** Result of the entry exam, used to explain where the course begins. */
  placementStatus?: 'passed' | 'started-at-zero';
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

/** One answer's worth of feedback, consumed by the celebration layer. Not persisted. */
export type AnswerEvent = {
  id: number;
  correct: boolean;
  xp: number;
  gems: number;
  /** Consecutive correct answers including this one (0 after a miss). */
  combo: number;
  /** True on the first answer of a new day, which extends (or starts) the streak. */
  streakUp: boolean;
  streak: number;
  /** True on the answer that pushed today's XP over the daily goal. */
  goalReached: boolean;
};

export const MAX_HEARTS = 5;
/** One heart regenerates every 30 minutes (Duolingo uses hours; a prototype shouldn't). */
export const HEART_REFILL_MS = 30 * 60 * 1000;
export const HEART_REFILL_GEMS = 50;

/** Hearts right now, counting regeneration since `heartsAt`. */
export function settleHearts(hearts: number, heartsAt: number, now = Date.now()) {
  if (hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, heartsAt: now };
  const gained = Math.floor((now - heartsAt) / HEART_REFILL_MS);
  const next = Math.min(MAX_HEARTS, hearts + gained);
  return { hearts: next, heartsAt: next >= MAX_HEARTS ? now : heartsAt + gained * HEART_REFILL_MS };
}

type State = {
  profile: Profile;
  /** Keyed by skillId. Only skills for languages the learner has started exist here. */
  skills: Record<string, SkillState>;
  attempts: Attempt[];
  xp: number;
  streak: number;
  lastPracticeDay: string | null;
  theme: 'dark' | 'light';
  /** True once the learner manually changes theme after light became default. */
  themePreferenceSaved: boolean;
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
  /** Local day the current dailyQuests belong to; quests reset when it changes. */
  questsDay: string | null;
  /** XP earned per local day ("YYYY-MM-DD"), last ~35 days. Drives the daily goal and league. */
  xpByDay: Record<string, number>;
  /** Local days with at least one answer, last ~35 days. Drives the week streak strip. */
  practiceDays: string[];
  /** Lesson hearts (Duolingo-style). Lost on lesson mistakes, regenerate over time. */
  hearts: number;
  /** Reference time for heart regeneration; see settleHearts. */
  heartsAt: number;
  /** Local day the daily treasure chest was last opened. */
  chestDay: string | null;
  /** Village story mode: buildings whose conversation was finished, for `villageDay`. */
  villageDay: string | null;
  villageVisited: string[];
  /** Every village building the learner has ever finished a conversation in ("lang:building"). Unlocks new villages. */
  metBuildings: string[];
  /** Transient (not persisted): current correct-answer run and the latest answer event. */
  combo: number;
  lastEvent: AnswerEvent | null;
  /**
   * Vocabulary ids the learner has actually been *shown* — word, meaning, audio.
   * Nothing may be tested before it appears here. Without this the app quizzes
   * people on words it never taught, which is unusable from zero.
   */
  introduced: string[];
  /** "lang.level" keys for lessons completed from start to finish. */
  completedLessons: string[];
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
  buyItem: (itemId: string, price: number) => boolean;
  completeQuest: (questId: string) => void;
  incrementGems: (amount: number) => void;
  /** Pays a reward exactly once. Returns silently if already claimed. */
  claimReward: (id: string, gems: number) => void;
  /** Records that a word has been presented, so it becomes eligible for testing. */
  markIntroduced: (vocabIds: string[]) => void;
  /** Records a completed lesson once its lecture checkpoint is finished. */
  completeLesson: (lang: string, level: number) => void;
  /** Records a passed gate test, unlocking the next level. */
  recordTestPass: (lang: string, level: number) => void;
  /** Passes a band exam: clears the band and marks every listed level passed. */
  recordBandPass: (lang: string, band: string, levels: number[]) => void;
  /** Records a failed band-exam attempt (drives the 3-attempt lockout). */
  recordBandFail: (lang: string, band: string) => void;
  /** Assigns a studentId on first call; a no-op once one already exists. */
  ensureStudentId: () => void;
  /** Resets daily missions if the day has rolled over. Safe to call on every mount. */
  refreshDaily: () => void;
  /** Spends one heart. Returns the hearts left. */
  loseHeart: () => number;
  gainHeart: (n?: number) => void;
  /** Refills hearts to full for gems. Returns false if the learner can't afford it. */
  refillHearts: () => boolean;
  /** Opens today's chest if the daily goal is met. Returns gems won, or 0. */
  openChest: () => number;
  /** Marks a village building's conversation done today. Returns gems paid (first visit per day only). */
  completeVisit: (buildingId: string, gems: number) => number;
};

const PARAMS_BY_KIND: Record<AttemptKind, BktParams> = {
  choice: CHOICE_BKT,
  typed: DEFAULT_BKT,
  listening: CHOICE_BKT,
  speech: SPEECH_BKT,
};

/**
 * Local calendar day ("2026-10-16"). Must be local, not UTC: with toISOString
 * a learner in Berlin practising at 01:00 was credited to the previous day,
 * which silently broke streaks around midnight.
 */
export const dayKey = (ts: number) => {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
};

/** The calendar day `n` days before `ts`, DST-safe (steps by date, not ms). */
export const dayKeyOffset = (ts: number, n: number) => {
  const d = new Date(ts);
  d.setDate(d.getDate() - n);
  return dayKey(d.getTime());
};

/** XP target for a day, derived from the minutes committed at onboarding. */
export const xpGoalFor = (dailyGoalMin: number) => Math.max(10, Math.round((dailyGoalMin || 15) * 2));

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
  entryLevel: 'A1',
  placementStatus: 'started-at-zero',
};

const initialQuests = (): Quest[] => [
  { id: 'q.drills', text: 'Answer 3 practice prompts', current: 0, target: 3, completed: false, reward: 25 },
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
      theme: 'light',
      themePreferenceSaved: false,
      gems: 100, // Seed with 100 gems
      inventory: [],
      dailyQuests: initialQuests(),
      achievements: initialAchievements(),
      claimedRewards: [],
      questsDay: null,
      xpByDay: {},
      practiceDays: [],
      hearts: MAX_HEARTS,
      heartsAt: Date.now(),
      chestDay: null,
      villageDay: null,
      villageVisited: [],
      metBuildings: [],
      combo: 0,
      lastEvent: null,
      introduced: [],
      completedLessons: [],
      passedTests: [],
      clearedBands: [],
      bandFails: {},

      loseHeart: () => {
        let left = 0;
        set((s) => {
          const now = Date.now();
          const cur = settleHearts(s.hearts, s.heartsAt, now);
          left = Math.max(0, cur.hearts - 1);
          // Leaving full starts the regeneration clock now.
          return { hearts: left, heartsAt: cur.hearts >= MAX_HEARTS ? now : cur.heartsAt };
        });
        return left;
      },

      gainHeart: (n = 1) =>
        set((s) => {
          const cur = settleHearts(s.hearts, s.heartsAt);
          const hearts = Math.min(MAX_HEARTS, cur.hearts + n);
          return { hearts, heartsAt: hearts >= MAX_HEARTS ? Date.now() : cur.heartsAt };
        }),

      refillHearts: () => {
        let ok = false;
        set((s) => {
          const cur = settleHearts(s.hearts, s.heartsAt);
          if (cur.hearts >= MAX_HEARTS || s.gems < HEART_REFILL_GEMS) return {};
          ok = true;
          return { hearts: MAX_HEARTS, heartsAt: Date.now(), gems: s.gems - HEART_REFILL_GEMS };
        });
        return ok;
      },

      completeVisit: (buildingId, gems) => {
        let paid = 0;
        set((s) => {
          const today = dayKey(Date.now());
          const visited = s.villageDay === today ? s.villageVisited : [];
          const metKey = `${s.profile.targetLang}:${buildingId}`;
          const metBuildings = s.metBuildings.includes(metKey) ? s.metBuildings : [...s.metBuildings, metKey];
          if (visited.includes(buildingId)) return { metBuildings };
          paid = gems;
          return { villageDay: today, villageVisited: [...visited, buildingId], gems: s.gems + gems, metBuildings };
        });
        return paid;
      },

      openChest: () => {
        let won = 0;
        set((s) => {
          const today = dayKey(Date.now());
          const goal = xpGoalFor(s.profile.dailyGoalMin);
          if (s.chestDay === today || (s.xpByDay[today] ?? 0) < goal) return {};
          // 15-40 gems, weighted toward the low end, with a rare 60-gem jackpot.
          won = Math.random() < 0.08 ? 60 : 15 + Math.floor(Math.random() ** 1.6 * 26);
          return { chestDay: today, gems: s.gems + won };
        });
        return won;
      },

      refreshDaily: () =>
        set((s) => {
          const now = Date.now();
          const today = dayKey(now);
          const patch: Partial<State> = {};
          if (s.questsDay !== today) {
            patch.dailyQuests = initialQuests();
            patch.questsDay = today;
          }
          // Profiles saved before the day ledgers existed: rebuild them once
          // from the attempt log so the week strip isn't blank on upgrade.
          if (s.practiceDays.length === 0 && s.attempts.length > 0) {
            const cutoff = dayKeyOffset(now, 35);
            const days = new Set<string>();
            const xpByDay: Record<string, number> = {};
            for (const a of s.attempts) {
              const d = dayKey(a.at);
              if (d <= cutoff) continue;
              days.add(d);
              if (a.kind === 'speech') xpByDay[d] = (xpByDay[d] ?? 0) + (a.correct ? 10 : 3);
            }
            patch.practiceDays = [...days].sort();
            patch.xpByDay = { ...xpByDay, ...s.xpByDay };
          }
          return Object.keys(patch).length ? patch : s;
        }),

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
          let inventory = s.inventory;
          if (last !== today) {
            const yesterday = dayKeyOffset(now, 1);
            const dayBefore = dayKeyOffset(now, 2);
            if (last === yesterday) {
              streak = s.streak + 1;
            } else if (last === dayBefore && s.streak > 0 && s.inventory.includes('streak_freeze')) {
              // A freeze covers exactly one missed day and is consumed once.
              // Previously it covered a gap of any length.
              streak = s.streak + 1;
              inventory = s.inventory.filter((item) => item !== 'streak_freeze');
            } else {
              streak = 1;
            }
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

          // Earn Gems
          const earnedGems = correct ? 5 : 1;
          const newGems = s.gems + earnedGems;

          // Update Quests. "Daily" means daily: a new day starts a fresh set.
          const baseQuests = s.questsDay === today ? s.dailyQuests : initialQuests();
          const updatedQuests = baseQuests.map((q) => {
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


          // Per-day ledgers, trimmed to ~5 weeks so storage stays small.
          const cutoff = dayKeyOffset(now, 35);
          const xpByDay: Record<string, number> = {};
          for (const [d, v] of Object.entries(s.xpByDay)) if (d > cutoff) xpByDay[d] = v;
          xpByDay[today] = (xpByDay[today] ?? 0) + earnedXp;
          const practiceDays = s.practiceDays.includes(today)
            ? s.practiceDays
            : [...s.practiceDays.filter((d) => d > cutoff), today];

          const goal = xpGoalFor(s.profile.dailyGoalMin);
          const prevToday = s.xpByDay[today] ?? 0;
          const combo = correct ? s.combo + 1 : 0;
          const lastEvent: AnswerEvent = {
            id: (s.lastEvent?.id ?? 0) + 1,
            correct,
            xp: earnedXp,
            gems: earnedGems,
            combo,
            streakUp: last !== today,
            streak,
            goalReached: prevToday < goal && xpByDay[today] >= goal,
          };

          return {
            combo,
            lastEvent,
            questsDay: today,
            xpByDay,
            practiceDays,
            skills: { ...s.skills, [skillId]: updated },
            attempts: [...s.attempts, { skillId, correct, latencyMs, at: now, kind }].slice(-200),
            xp: newXp,
            streak,
            lastPracticeDay: today,
            gems: newGems,
            inventory,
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
          questsDay: null,
          xpByDay: {},
          practiceDays: [],
          hearts: MAX_HEARTS,
          heartsAt: Date.now(),
          chestDay: null,
          villageDay: null,
          villageVisited: [],
          metBuildings: [],
          combo: 0,
          lastEvent: null,
          achievements: initialAchievements(),
          claimedRewards: [],
          introduced: [],
          completedLessons: [],
          passedTests: [],
          clearedBands: [],
          bandFails: {},
        }),

      toggleTheme: () =>
        set((s) => {
          const theme = s.theme === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', theme);
          return { theme, themePreferenceSaved: true };
        }),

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

      completeLesson: (lang, level) =>
        set((s) => {
          const key = `${lang}.${level}`;
          const completedLessons = s.completedLessons.includes(key)
            ? s.completedLessons
            : [...s.completedLessons, key];
          return { completedLessons };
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
      version: 1,
      migrate: (persistedState) => {
        const state = persistedState as Record<string, unknown>;
        const themePreferenceSaved = state.themePreferenceSaved === true;
        const theme = state.theme === 'dark' && themePreferenceSaved ? 'dark' : 'light';
        return { ...state, theme, themePreferenceSaved } as unknown as State;
      },
      partialize: (s) => ({
        profile: s.profile,
        skills: s.skills,
        attempts: s.attempts,
        xp: s.xp,
        streak: s.streak,
        lastPracticeDay: s.lastPracticeDay,
        theme: s.theme,
        themePreferenceSaved: s.themePreferenceSaved,
        gems: s.gems,
        inventory: s.inventory,
        dailyQuests: s.dailyQuests,
        achievements: s.achievements,
        claimedRewards: s.claimedRewards,
        introduced: s.introduced,
        completedLessons: s.completedLessons,
        passedTests: s.passedTests,
        clearedBands: s.clearedBands,
        bandFails: s.bandFails,
        questsDay: s.questsDay,
        xpByDay: s.xpByDay,
        practiceDays: s.practiceDays,
        hearts: s.hearts,
        heartsAt: s.heartsAt,
        chestDay: s.chestDay,
        villageDay: s.villageDay,
        villageVisited: s.villageVisited,
        metBuildings: s.metBuildings,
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

/**
 * The streak as it stands right now. The stored `streak` only updates when an
 * answer is recorded, so after a missed day it kept showing the old number
 * until the next practice. A streak is alive if the last practice was today or
 * yesterday, or the day before that with a streak freeze in hand.
 */
export function useLiveStreak(): number {
  const streak = useStore((s) => s.streak);
  const last = useStore((s) => s.lastPracticeDay);
  const hasFreeze = useStore((s) => s.inventory.includes('streak_freeze'));
  const now = Date.now();
  if (!last || streak === 0) return 0;
  if (last === dayKey(now) || last === dayKeyOffset(now, 1)) return streak;
  if (hasFreeze && last === dayKeyOffset(now, 2)) return streak;
  return 0;
}

/** Live heart count; re-renders every 30s while regenerating so the timer moves. */
export function useHearts(): { hearts: number; nextInMs: number | null } {
  const hearts = useStore((s) => s.hearts);
  const heartsAt = useStore((s) => s.heartsAt);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (hearts >= MAX_HEARTS) return;
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, [hearts, heartsAt]);
  const cur = settleHearts(hearts, heartsAt, Math.max(now, Date.now()));
  return {
    hearts: cur.hearts,
    nextInMs: cur.hearts >= MAX_HEARTS ? null : Math.max(0, cur.heartsAt + HEART_REFILL_MS - Date.now()),
  };
}
