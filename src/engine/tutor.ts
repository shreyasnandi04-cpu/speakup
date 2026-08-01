import { languageByCode, vocabForLang, type VocabItem } from './content';

/**
 * Ping — the little study buddy.
 *
 * There is no LLM wired into SpeakUp, so Ping is a friendly, rule-based helper.
 * It understands the questions a beginner actually asks: what a word means, how
 * to say something, a grammar nudge (der/die/das, capitals, past tense), a fun
 * fact, a study tip, or a bit of encouragement — and it looks real words up in
 * the course you're on, both directions (German↔English), with an example you
 * can hear. Everything is phrased simply, like a patient teacher.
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
  'German and English are cousins. "Water/Wasser", "house/Haus", "good/gut" — spot the family likeness.',
  'The ß is called "Eszett". It sounds like a sharp "ss", as in "Straße" (street).',
  'In German the verb loves second place: "Morgen gehe ich" — literally "Tomorrow go I".',
];

const TIPS: string[] = [
  'Learn 5 words a day, not 50. A little every day beats a lot once a week.',
  'Say every word out loud. Your mouth needs practice too, not just your eyes.',
  'Got one wrong? Good! The app will show it to you sooner. Mistakes help you learn.',
  'Do one lesson, then one game. Mixing it up makes the words stick.',
  'Name things around your room in the language you\'re learning. It\'s the fastest trick.',
  'Read the example sentence out loud on each teach card — context helps you remember.',
  'Learn a noun together with its article: not "Tisch" but "der Tisch". Saves pain later.',
];

const CHEERS: string[] = [
  'You\'re doing great — every tap is progress. Keep climbing!',
  'Slow and steady wins here. You\'ve got this.',
  'Look how far you\'ve come. One more level, then a break?',
  'Nobody learns a language in a day. Show up tomorrow and you\'re already winning.',
];

/** Deterministic-ish pick — the caller passes a changing seed so it rotates. */
function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(Math.floor(seed)) % arr.length];
}

/** Strip a leading article/particle so "der Apfel" ~ "apfel", "the apple" ~ "apple". */
function core(s: string): string {
  return s
    .toLowerCase()
    .replace(/^(der|die|das|den|dem|ein|eine|einen|el|la|los|las|un|una|le|les|il|lo|ich|sich|zum|zur|to|the|a|an)\s+/i, '')
    .trim();
}

/** Best word from the current course mentioned in the text — matched both ways. */
export function findWord(input: string, lang: string): VocabItem | undefined {
  const q = ` ${input.toLowerCase()} `;
  let best: VocabItem | undefined;
  let bestLen = 0;
  for (const v of vocabForLang(lang)) {
    const keys = [v.term.toLowerCase(), core(v.term), v.translation.toLowerCase(), core(v.translation)];
    for (const key of keys) {
      if (key.length < 2 || key.length <= bestLen) continue;
      // Whole-word-ish match: the key appears surrounded by non-letters.
      if (q.includes(` ${key} `) || q.includes(`${key} `) || q.includes(` ${key}`) || q.includes(key)) {
        best = v;
        bestLen = key.length;
      }
    }
  }
  return best;
}

export const TUTOR_GREETING = (lang: string): TutorTurn => ({
  from: 'tutor',
  text: `Hi! I'm Ping, your ${languageByCode(lang).name} buddy. Ask me what a word means, how to say something, or tap a button below. 🙂`,
});

export function tutorReply(input: string, lang: string, seed: number): TutorTurn {
  const q = input.toLowerCase().trim();
  const name = languageByCode(lang).name;
  const t = (text: string, example?: TutorTurn['example']): TutorTurn => ({ from: 'tutor', text, example });

  if (!q) return t('Ask me what a word means — like "what is Apfel?" 🙂');
  if (/\b(hi|hey|hello|hallo|hola|yo|ciao|servus)\b/.test(q)) return TUTOR_GREETING(lang);
  if (/(thank|danke|gracias|thx|thanks)/.test(q)) return t(`You're welcome! In German that's „Gern geschehen". 😊`);

  // ── Grammar nudges (simple, friendly) ──
  if (/der[ ,]+(?:and |or )?die[ ,]+(?:and |or )?das|articles?|gender/.test(q))
    return t(
      'German nouns have three genders: der (masculine), die (feminine) and das (neuter); all plurals use die. There\'s no neat rule — learn each noun with its article. Tap the der·die·das game to drill them!',
    );
  if (/capital|uppercase|big letter/.test(q))
    return t('Every German noun is capitalised — der Tisch, die Katze, das Haus. If it\'s a "thing", it gets a capital.');
  if (/(past tense|präteritum|preterite|used to|yesterday form)/.test(q))
    return t(
      'For the past, spoken German usually uses the perfect: "ich habe gemacht" (I did). Books and news use the Präteritum: "ich machte". The "Past tense" unit has the common ones.',
    );
  if (/(word order|verb.*(second|position)|why.*verb)/.test(q))
    return t('German likes the verb in second place: "Heute gehe ich ins Kino" — literally "Today go I to the cinema".');

  // ── Content intents ──
  if (/(history|fact|origin|interesting|cool|fun)/.test(q)) return t(pick(FACTS, seed));
  if (/(tip|study|how do i learn|how to learn|advice|remember|memor|learn better|revise|help me)/.test(q))
    return t(pick(TIPS, seed));
  if (/(encourage|motivat|tired|give up|stuck|can't do|too hard|difficult)/.test(q)) return t(pick(CHEERS, seed));

  // ── Word lookup, both directions, with an example ──
  const w = findWord(q, lang);
  if (w) {
    const askedHow = /(how (do|to) (you )?say|say |translate| in (german|deutsch)|what is the (german|word))/.test(q);
    const text = askedHow
      ? `„${w.translation}" is „${w.term}" in ${name}. Say it like /${w.ipa}/.`
      : `„${w.term}" means „${w.translation}". Say it like /${w.ipa}/.`;
    return t(text, w.example);
  }

  return t(
    `Hmm, I haven't taught that one yet. Try a ${name} word from your lessons (or its English meaning), or tap "Fun fact" or "Study tip" below!`,
  );
}
