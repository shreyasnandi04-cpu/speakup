import { languageByCode, vocabForLang, type VocabItem } from './content';

/**
 * Ping — the little study buddy.
 *
 * There is no LLM wired into SpeakUp, so Ping is honest about what it is: a
 * friendly, rule-based helper that looks meanings up in the course you're on and
 * explains them in plain words. It answers three things well — "what does this
 * word mean", "tell me something fun", and "how should I study" — plus a bit of
 * encouragement. Everything is phrased simply, like a patient teacher would.
 */

export type TutorTurn = {
  from: 'tutor' | 'you';
  text: string;
  example?: { text: string; translation: string };
};

const FACTS: string[] = [
  'German has three words for "the": der, die and das. Tricky! Play the der·die·das game to get them.',
  'Long German words are just small words glued together. "Handschuh" = Hand + Schuh = "hand-shoe" = glove!',
  'Every German noun starts with a Capital Letter — even "the table" is "der Tisch".',
  'You already know German words! "Kindergarten" means "children\'s garden". English borrowed it.',
  '"Danke" is thank you. Add "schön" — "Danke schön" — for "thank you very much".',
  'German and English are cousins. "Water/Wasser", "house/Haus", "good/gut" — spot the family likeness.',
  'The ß is called "Eszett". It sounds like a sharp "ss", as in "Straße" (street).',
];

const TIPS: string[] = [
  'Learn 5 words a day, not 50. A little every day beats a lot once a week.',
  'Say every word out loud. Your mouth needs practice too, not just your eyes.',
  'Got one wrong? Good! The app will show it to you sooner. Mistakes help you learn.',
  'Do one lesson, then one game. Mixing it up makes the words stick.',
  'Name things around your room in the language you\'re learning. It\'s the fastest trick.',
  'Read the example sentence out loud on each teach card — context helps you remember.',
];

const CHEERS: string[] = [
  'You\'re doing great — every tap is progress. Keep climbing!',
  'Slow and steady wins here. You\'ve got this.',
  'Look how far you\'ve come. One more level, then a break?',
];

/** Deterministic-ish pick — the caller passes a changing seed so it rotates. */
function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(Math.floor(seed)) % arr.length];
}

/** Drop a leading article/pronoun so "der Apfel" matches "apfel". */
function core(s: string): string {
  return s
    .toLowerCase()
    .replace(/^(der|die|das|den|dem|ein|eine|einen|el|la|los|las|un|una|le|les|il|lo|ich|sich|zum|zur)\s+/i, '')
    .trim();
}

/** Best word from the current course mentioned anywhere in the text. */
export function findWord(input: string, lang: string): VocabItem | undefined {
  const q = input.toLowerCase();
  let best: VocabItem | undefined;
  let bestLen = 0;
  for (const v of vocabForLang(lang)) {
    for (const key of [core(v.term), v.translation.toLowerCase()]) {
      if (key.length >= 2 && key.length > bestLen && q.includes(key)) {
        best = v;
        bestLen = key.length;
      }
    }
  }
  return best;
}

export const TUTOR_GREETING = (lang: string): TutorTurn => ({
  from: 'tutor',
  text: `Hi! I'm Ping, your ${languageByCode(lang).name} buddy. Ask me what a word means, or tap a button below. 🙂`,
});

export function tutorReply(input: string, lang: string, seed: number): TutorTurn {
  const q = input.toLowerCase().trim();
  const name = languageByCode(lang).name;

  if (!q) return { from: 'tutor', text: 'Ask me what a word means — like "what is Apfel?" 🙂' };
  if (/\b(hi|hey|hello|hallo|hola|yo|ciao)\b/.test(q)) return TUTOR_GREETING(lang);
  if (/(thank|danke|gracias|thx|thanks)/.test(q))
    return { from: 'tutor', text: `You're welcome! In German that's „Gern geschehen". 😊` };
  if (/(history|fact|origin|interesting|cool|fun)/.test(q))
    return { from: 'tutor', text: pick(FACTS, seed) };
  if (/(tip|study|how do i|how to|advice|remember|memor|learn better|help)/.test(q))
    return { from: 'tutor', text: pick(TIPS, seed) };
  if (/(encourage|motivat|tired|hard|give up|stuck|difficult)/.test(q))
    return { from: 'tutor', text: pick(CHEERS, seed) };

  const w = findWord(q, lang);
  if (w) {
    return {
      from: 'tutor',
      text: `„${w.term}" means „${w.translation}". Say it like /${w.ipa}/.`,
      example: w.example,
    };
  }

  return {
    from: 'tutor',
    text: `Hmm, I haven't taught that one yet. Try a ${name} word from your lessons, or tap "Fun fact" or "Study tip" below!`,
  };
}
