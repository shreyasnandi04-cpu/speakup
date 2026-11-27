import { languageByCode, vocabForLang, type VocabItem } from './content';
import { detectCorrections } from './conversation';
import { knowledgeById, matchKnowledge, type KnowledgeEntry } from './knowledge';
import { cloudConfigured } from '../lib/supabase';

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
  /** Follow-up questions to offer as tappable chips. */
  suggestions?: Array<{ label: string; q: string }>;
};

/** Phrasing used when a suggestion chip is tapped; must match its own entry. */
const chipFor = (e: KnowledgeEntry) => ({ label: e.topic, q: e.ask[0] });

function fromKnowledge(e: KnowledgeEntry): TutorTurn {
  const next = (e.next ?? [])
    .map(knowledgeById)
    .filter((x): x is KnowledgeEntry => !!x && (!x.cloud || cloudConfigured))
    .slice(0, 3);
  return { from: 'tutor', text: e.answer, example: e.example, suggestions: next.length ? next.map(chipFor) : undefined };
}

/** A confident answer needs a whole-phrase hit (score ≥ 3) or a near-miss typo (2.5). */
const CONFIDENT = 2.5;

const FACTS: string[] = [
  'German has three words for "the": der, die and das. Tricky! Play the der·die·das game to get them.',
  'Long German words are just small words glued together. "Handschuh" = Hand + Schuh = "hand-shoe" = glove!',
  'Every German noun starts with a Capital Letter — even "the table" is "der Tisch".',
  'You already know German words! "Kindergarten" means "children\'s garden". English borrowed it.',
  'German and English are cousins. "Water/Wasser", "house/Haus", "good/gut" — spot the family likeness.',
  'The ß is called "Eszett". It sounds like a sharp "ss", as in "Straße" (street).',
  'In German the verb loves second place: "Morgen gehe ich" — literally "Tomorrow go I".',
];

/** Facts that hold for any language, used when the course isn't German. */
const GENERAL_FACTS: string[] = [
  'Around 1,000 words cover most of everyday conversation. Every lesson gets you closer.',
  'Saying a word out loud makes it stick better than reading it silently. It is called the production effect.',
  'Spaced repetition beats cramming: seeing a word again just before you forget it locks it in.',
  'Most adult learners understand far more than they can say. Speaking practice closes that gap.',
];

const YOURE_WELCOME: Record<string, string> = {
  de: '„Gern geschehen"',
  es: '"De nada"',
  fr: '"De rien"',
  it: '"Prego"',
  pt: '"De nada"',
  ja: '「どういたしまして」',
  nl: '"Graag gedaan"',
  tr: '"Rica ederim"',
};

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

const escapeRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Best word from the current course mentioned in the text — matched both ways. */
export function findWord(input: string, lang: string): VocabItem | undefined {
  const q = input.toLowerCase();
  let best: VocabItem | undefined;
  let bestLen = 0;
  for (const v of vocabForLang(lang)) {
    const keys = [v.term.toLowerCase(), core(v.term), v.translation.toLowerCase(), core(v.translation)];
    for (const key of keys) {
      if (key.length < 2 || key.length <= bestLen) continue;
      // Whole-word match. A bare substring test let "ei" (egg) match inside
      // "hei" and "eis" inside "reise", so Ping answered the wrong word.
      const re = new RegExp(`(^|[^\\p{L}])${escapeRe(key)}($|[^\\p{L}])`, 'u');
      if (re.test(q)) {
        best = v;
        bestLen = key.length;
      }
    }
  }
  return best;
}

export const TUTOR_GREETING = (lang: string): TutorTurn => ({
  from: 'tutor',
  text: `Hi! I'm Ping, your ${languageByCode(lang).name} coach. Ask me about a word, a phrase, or what to practise next.`,
});

export function tutorReply(input: string, lang: string, seed: number): TutorTurn {
  const q = input.toLowerCase().trim();
  const name = languageByCode(lang).name;
  const t = (text: string, example?: TutorTurn['example']): TutorTurn => ({ from: 'tutor', text, example });

  const isGerman = lang === 'de';
  const askedHow = /(how (do|to|would) (you |i )?say|translate|what is the (\w+ )?word for|in (german|deutsch|spanish|french|italian|japanese))/.test(q);

  if (!q) return t('Ask me what a word means — like "what is Apfel?"');
  // Only a bare greeting gets a greeting back; "hi, what is Apfel?" is a question.
  if (q.split(/\s+/).length <= 3 && /\b(hi|hey|hello|hallo|hola|yo|ciao|servus)\b/.test(q)) return TUTOR_GREETING(lang);
  if (/^(thank|danke|gracias|thx|thanks|merci|grazie)/.test(q)) {
    const yw = YOURE_WELCOME[lang];
    return t(yw ? `You're welcome! In ${name} that's ${yw}.` : "You're welcome! Keep going.");
  }

  // Sentence check: run the same high-confidence rules the Call uses.
  const fixes = detectCorrections(input, lang);
  if (fixes.length) {
    const f = fixes[0];
    return t(`Almost! Instead of "${f.learnerSaid}", say "${f.shouldBe}". ${f.note}`);
  }

  // Word lookups win over generic intents, so "how do you say apple" is a lookup.
  if (askedHow || /^(what (is|does)|was (ist|heißt|bedeutet))\b/.test(q)) {
    const w = findWord(q, lang);
    if (w) {
      const text = askedHow
        ? `„${w.translation}" is „${w.term}" in ${name}. Say it like /${w.ipa}/.`
        : `„${w.term}" means „${w.translation}". Say it like /${w.ipa}/.`;
      return t(text, w.example);
    }
  }

  // The answer bank: grammar, phrases, sounds and how the app works.
  const matches = matchKnowledge(input, lang).filter((m) => !m.entry.cloud || cloudConfigured);
  if (matches[0] && matches[0].score >= CONFIDENT) return fromKnowledge(matches[0].entry);

  if (/(how (does|do)\b.*\bwork|how it works|register|sign up|student id)/.test(q))
    return t(
      'Register with your name first. SpeakUp gives you one Student ID that stays with you across languages, then your chosen language and entry level decide which placement exam Ping prepares you for.',
    );
  if (/(placement|entry test|level test|why.*test|b1|a1|a2|b2|c1|c2)/.test(q))
    return t(
      'The placement exam checks the level you claim in the language you chose. Pass it and you begin there; miss it and the course starts from the A1 foundation so every unlocked level is earned honestly.',
    );

  if (/(plan|what should i|where do i start|next step|session|today)/.test(q))
    return t(
      'Start with one quick review, then say one answer out loud. A short session that mixes recall and speaking will move your tower further than a long passive study block.',
    );
  if (/(correct|fix|check my sentence|is this right|mistake)/.test(q))
    return t(
      `Type a ${name} sentence and I'll check it for the common mistakes I know about. I can't catch everything yet, so a clean result means none of my rules tripped.`,
    );
  if (/(pronounc|pronunciation|speak|accent)/.test(q))
    return t('Say the phrase out loud, then repeat it once slower. The Call and Pronunciation Lab both score spoken attempts, so your tower learns from your voice too.');

  // ── Grammar nudges (simple, friendly) ──
  if (isGerman && /der[ ,]+(?:and |or )?die[ ,]+(?:and |or )?das|articles?|gender/.test(q))
    return t(
      'German nouns have three genders: der (masculine), die (feminine) and das (neuter); all plurals use die. There\'s no neat rule — learn each noun with its article. Tap the der·die·das game to drill them!',
    );
  if (isGerman && /capital|uppercase|big letter/.test(q))
    return t('Every German noun is capitalised — der Tisch, die Katze, das Haus. If it\'s a "thing", it gets a capital.');
  if (isGerman && /(past tense|präteritum|preterite|used to|yesterday form)/.test(q))
    return t(
      'For the past, spoken German usually uses the perfect: "ich habe gemacht" (I did). Books and news use the Präteritum: "ich machte". The "Past tense" unit has the common ones.',
    );
  if (isGerman && /(word order|verb.*(second|position)|why.*verb)/.test(q))
    return t('German likes the verb in second place: "Heute gehe ich ins Kino" — literally "Today go I to the cinema".');

  // ── Content intents ──
  if (/(history|fact|origin|interesting|cool|fun)/.test(q)) return t(pick(isGerman ? FACTS : GENERAL_FACTS, seed));
  if (/(tip|study|how do i learn|how to learn|advice|remember|memor|learn better|revise|help me)/.test(q))
    return t(pick(TIPS, seed));
  if (/(encourage|motivat|tired|give up|stuck|can't do|too hard|difficult)/.test(q)) return t(pick(CHEERS, seed));

  // ── Word lookup, both directions, with an example ──
  const w = findWord(q, lang);
  if (w) {
    const text = askedHow
      ? `„${w.translation}" is „${w.term}" in ${name}. Say it like /${w.ipa}/.`
      : `„${w.term}" means „${w.translation}". Say it like /${w.ipa}/.`;
    return t(text, w.example);
  }

  const near = matches.slice(0, 3).map((m) => m.entry);
  const starters = ['de.gender', 'de.cases', 'de.cafe', 'app.xp']
    .map(knowledgeById)
    .filter((e): e is KnowledgeEntry => !!e && (e.lang === 'any' || e.lang === lang));
  return {
    from: 'tutor',
    text: near.length
      ? `I'm not sure I got that. Did you mean one of these?`
      : `I don't have an answer for that one yet. Ask me what a ${name} word means, how to say something, or tap a topic below.`,
    suggestions: (near.length ? near : starters).slice(0, 3).map(chipFor),
  };
}
