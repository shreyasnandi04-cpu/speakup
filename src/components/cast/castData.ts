/** Who the cast are and what they do. Kept apart from the drawings so components stay hot-reloadable. */

export type CastId = 'bruno' | 'kiki' | 'tortle' | 'nova' | 'rook';
export type Mood = 'idle' | 'talk' | 'cheer' | 'sad' | 'think';

export type CastMember = {
  id: CastId;
  name: string;
  species: string;
  role: string;
  /** Where they show up in the app. */
  home: string;
  bio: string;
  /** Text color class for name accents. */
  tone: string;
  /** page-mascot character drawn for them (public/mascots/<name>-*.webp). */
  mascot: string;
};

export const CAST: Record<CastId, CastMember> = {
  bruno: {
    id: 'bruno',
    name: 'Bruno',
    species: 'Bear baker',
    role: 'Café host',
    home: 'Food scenes and daily rewards',
    bio: 'Runs the bakery at the foot of the tower. Will not serve you until you order out loud.',
    tone: 'text-primary',
    mascot: 'bear',
  },
  kiki: {
    id: 'kiki',
    name: 'Kiki',
    species: 'Fox courier',
    role: 'Speed coach',
    home: 'Speed round, reflex and timed games',
    bio: 'Delivers words across the village at full sprint. Counts every second, and every combo.',
    tone: 'text-warn',
    mascot: 'fox',
  },
  tortle: {
    id: 'tortle',
    name: 'Professor Hoot',
    species: 'Owl librarian',
    role: 'Exam keeper',
    home: 'Tests and CEFR band exams',
    bio: 'Has guarded the tower gates for 300 years. Sees every mistake, and is secretly proud of you.',
    tone: 'text-mastery',
    mascot: 'owl',
  },
  nova: {
    id: 'nova',
    name: 'Nova',
    species: 'Sound robot',
    role: 'Pronunciation lab',
    home: 'Pronunciation Lab and listening games',
    bio: 'Hears every sound you make, one phoneme at a time. Beeps happily at a clean vowel.',
    tone: 'text-info',
    mascot: 'gearbot',
  },
  rook: {
    id: 'rook',
    name: 'Rook',
    species: 'Raccoon rival',
    role: 'League rival',
    home: 'Weekly league and challenges',
    bio: 'Climbs the league by night. Talks a big game, and gets very quiet when you overtake him.',
    tone: 'text-danger',
    mascot: 'raccoon',
  },
};

export const CAST_ORDER: CastId[] = ['bruno', 'kiki', 'tortle', 'nova', 'rook'];
