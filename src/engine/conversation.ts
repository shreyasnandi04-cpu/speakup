import type { Persona, Scenario } from './content';
import { similarity } from '../lib/speech';

/**
 * Conversation engine for the AI call.
 *
 * This is a scenario-driven dialogue graph, not an LLM. Each scenario is a
 * sequence of beats; a beat advances when the learner's utterance hits any of
 * its cue phrases. Replies are drawn per persona so the same scenario sounds
 * different depending on who you called.
 *
 * The interface (`respond`) is deliberately narrow and async so swapping in a
 * real LLM call later means replacing this module's body, not the call screen.
 */

export type Turn = {
  id: string;
  speaker: 'persona' | 'learner';
  text: string;
  translation?: string;
  at: number;
};

export type Correction = {
  learnerSaid: string;
  shouldBe: string;
  note: string;
  skillId: string;
};

export type Beat = {
  /** What the persona says to open this beat. */
  say: Record<string, string>;
  translation: string;
  /** Any of these in the learner's reply advances the conversation. */
  cues: string[];
  /** Shown to the learner as a hint if they stall. */
  hint: string;
  skillId: string;
};

type ScenarioScript = {
  scenarioId: string;
  lang: string;
  beats: Beat[];
  closing: Record<string, string>;
};

/* Scripts are keyed by scenario + language. Personas index into `say` by id,
   falling back to the first entry so adding a persona never breaks a scenario. */
const SCRIPTS: ScenarioScript[] = [
  {
    scenarioId: 'sc.cafe',
    lang: 'es',
    beats: [
      {
        say: {
          'p.es.lucia': '¡Buenos días! ¿Qué te pongo?',
          'p.es.mateo': '¡Qué onda! ¿Qué va a querer?',
          'p.es.valen': '¡Hola, che! ¿Qué tomás?',
        },
        translation: 'Good morning! What can I get you?',
        cues: ['quisiera', 'quiero', 'un café', 'me pone', 'para mí', 'dame'],
        hint: 'Try: "Quisiera un café con leche, por favor."',
        skillId: 'es.food',
      },
      {
        say: {
          'p.es.lucia': 'Muy bien. ¿Para tomar aquí o para llevar?',
          'p.es.mateo': 'Sale. ¿Para aquí o para llevar?',
          'p.es.valen': 'Dale. ¿Acá o para llevar?',
        },
        translation: 'Very good. For here or to take away?',
        cues: ['para llevar', 'aquí', 'acá', 'aqui', 'llevar', 'tomar aquí'],
        hint: 'Try: "Para llevar, por favor."',
        skillId: 'es.food',
      },
      {
        say: {
          'p.es.lucia': 'Perfecto. Son tres euros con cincuenta. ¿Algo más?',
          'p.es.mateo': 'Órale. Son sesenta pesos. ¿Algo más?',
          'p.es.valen': 'Bárbaro. Son mil doscientos. ¿Algo más?',
        },
        translation: "Perfect. That's three fifty. Anything else?",
        cues: ['no', 'nada', 'eso es todo', 'gracias', 'nada más', 'sí'],
        hint: 'Try: "No, gracias. Eso es todo."',
        skillId: 'es.greet',
      },
    ],
    closing: {
      'p.es.lucia': '¡Que tengas un buen día! Hasta luego.',
      'p.es.mateo': '¡Va! Que estés bien.',
      'p.es.valen': '¡Chau, que andes bien!',
    },
  },
  {
    scenarioId: 'sc.lost',
    lang: 'es',
    beats: [
      {
        say: {
          'p.es.lucia': 'Hola, te veo perdido. ¿Buscas algo?',
          'p.es.mateo': '¿Todo bien? ¿Andas buscando algo?',
        },
        translation: "Hi, you look lost. Are you looking for something?",
        cues: ['dónde está', 'donde esta', 'busco', 'estoy buscando', 'perdido', 'cómo llego'],
        hint: 'Try: "Sí, ¿dónde está la estación?"',
        skillId: 'es.travel',
      },
      {
        say: {
          'p.es.lucia': 'Está a dos calles. Sigue recto y luego a la derecha.',
          'p.es.mateo': 'Está cerquita. Derecho y luego a la derecha.',
        },
        translation: "It's two streets away. Go straight, then right.",
        cues: ['derecha', 'recto', 'entiendo', 'gracias', 'vale', 'repetir', 'más despacio'],
        hint: 'Confirm it back: "Recto y a la derecha, ¿verdad?"',
        skillId: 'es.travel',
      },
    ],
    closing: {
      'p.es.lucia': '¡Exacto! Buen viaje.',
      'p.es.mateo': '¡Ese! Que te vaya bien.',
    },
  },
  {
    scenarioId: 'sc.smalltalk',
    lang: 'es',
    beats: [
      {
        say: {
          'p.es.lucia': 'Hola, creo que somos vecinos. Me llamo Lucía. ¿Y tú?',
          'p.es.valen': '¡Hola! Sos nuevo acá, ¿no? Soy Valentina.',
        },
        translation: "Hi, I think we're neighbours. I'm Lucía. And you?",
        cues: ['me llamo', 'soy', 'mi nombre', 'encantado', 'mucho gusto'],
        hint: 'Try: "Me llamo… mucho gusto."',
        skillId: 'es.greet',
      },
      {
        say: {
          'p.es.lucia': 'Encantada. ¿De dónde eres?',
          'p.es.valen': 'Igualmente. ¿De dónde sos?',
        },
        translation: 'Nice to meet you. Where are you from?',
        cues: ['soy de', 'vengo de', 'de la india', 'de estados unidos', 'vivo en'],
        hint: 'Try: "Soy de… pero ahora vivo aquí."',
        skillId: 'es.ser-estar',
      },
    ],
    closing: {
      'p.es.lucia': '¡Qué bien! Nos vemos por aquí entonces.',
      'p.es.valen': '¡Genial! Nos vemos, vecino.',
    },
  },
  {
    scenarioId: 'sc.cafe',
    lang: 'fr',
    beats: [
      {
        say: { 'p.fr.camille': 'Bonjour ! Vous désirez ?', 'p.fr.olivier': 'Salut ! Tu veux quoi ?' },
        translation: 'Hello! What would you like?',
        cues: ['je voudrais', 'un café', 'je prends', 's’il vous plaît', 'sil vous plait'],
        hint: 'Try: "Je voudrais un café, s\'il vous plaît."',
        skillId: 'fr.food',
      },
      {
        say: {
          'p.fr.camille': 'Très bien. Sur place ou à emporter ?',
          'p.fr.olivier': 'OK. Ici ou pour emporter ?',
        },
        translation: 'Very good. Here or to take away?',
        cues: ['à emporter', 'a emporter', 'sur place', 'ici'],
        hint: 'Try: "À emporter, merci."',
        skillId: 'fr.food',
      },
    ],
    closing: {
      'p.fr.camille': 'Parfait. Bonne journée !',
      'p.fr.olivier': 'Nickel. Bonne journée là !',
    },
  },
  {
    scenarioId: 'sc.cafe',
    lang: 'ja',
    beats: [
      {
        say: { 'p.ja.haruto': 'いらっしゃいませ。ご注文はお決まりですか。', 'p.ja.aoi': 'いらっしゃい！何にする？' },
        translation: 'Welcome. Have you decided on your order?',
        cues: ['ください', 'お願いします', 'コーヒー', 'を', 'これ'],
        hint: 'Try: "コーヒーをください。"',
        skillId: 'ja.food',
      },
      {
        say: { 'p.ja.haruto': 'かしこまりました。店内でお召し上がりですか。', 'p.ja.aoi': 'ここで食べる？持ち帰り？' },
        translation: 'Certainly. Will you be eating in?',
        cues: ['持ち帰り', 'テイクアウト', 'ここで', 'はい', 'いいえ'],
        hint: 'Try: "持ち帰りでお願いします。"',
        skillId: 'ja.food',
      },
    ],
    closing: { 'p.ja.haruto': 'ありがとうございました。またお越しください。', 'p.ja.aoi': 'おおきに！またね！' },
  },
];

export type RespondResult = {
  reply: string;
  translation?: string;
  /** Did the learner's utterance move the conversation forward? */
  advanced: boolean;
  /** Beat index after this turn. Equals beats.length when the call is done. */
  nextBeat: number;
  corrections: Correction[];
  /** 0..1 how well the utterance matched what the beat expected. */
  match: number;
  /** Set when the scenario has run out of beats. */
  finished: boolean;
  skillId: string;
};

export function getScript(scenarioId: string, lang: string): ScenarioScript | undefined {
  return SCRIPTS.find((s) => s.scenarioId === scenarioId && s.lang === lang);
}

export function scenariosAvailable(_lang: string, all: Scenario[]): Scenario[] {
  return all;
}

export function openingLine(script: ScenarioScript | undefined, persona: Persona): { text: string; translation: string } {
  if (script && script.beats[0]) {
    const beat = script.beats[0];
    return { text: pick(beat.say, persona.id), translation: beat.translation };
  }
  // Generative default openings for new languages/scenarios when in offline mode
  const defaults: Record<string, { text: string; translation: string }> = {
    tr: { text: 'Merhaba! Size nasıl yardımcı olabilirim?', translation: 'Hello! How can I help you?' },
    nl: { text: 'Hallo! Hoe kan ik u helpen?', translation: 'Hello! How can I help you?' },
    en: { text: 'Hello! What can I do for you today?', translation: 'Hello! What can I do for you today?' },
  };
  return defaults[persona.lang] ?? { text: 'Hello!', translation: 'Hello!' };
}

/**
 * Common learner errors worth flagging back. Kept deliberately small and
 * high-confidence — a correction the learner disagrees with costs more trust
 * than a missed one.
 */
const ERROR_RULES: Array<{
  lang: string;
  pattern: RegExp;
  shouldBe: string;
  note: string;
  skillId: string;
}> = [
  {
    lang: 'es',
    pattern: /\byo soy \w+ años\b/i,
    shouldBe: 'tengo … años',
    note: 'Age uses tener, not ser — "tengo 25 años", never "soy 25 años".',
    skillId: 'es.ser-estar',
  },
  {
    lang: 'es',
    pattern: /\bes (frío|caliente|cansado|listo) *$/i,
    shouldBe: 'está …',
    note: 'A temporary state takes estar: "está frío" (it is cold right now).',
    skillId: 'es.ser-estar',
  },
  {
    lang: 'es',
    pattern: /\bpor favor por favor\b/i,
    shouldBe: 'por favor',
    note: 'One "por favor" is enough — repeating it sounds anxious.',
    skillId: 'es.greet',
  },
  {
    lang: 'fr',
    pattern: /\bje suis \d+ ans\b/i,
    shouldBe: "j'ai … ans",
    note: 'Age uses avoir: "j\'ai 25 ans".',
    skillId: 'fr.gender',
  },
  {
    lang: 'fr',
    pattern: /\bune café\b/i,
    shouldBe: 'un café',
    note: '"Café" is masculine — un café.',
    skillId: 'fr.gender',
  },
  {
    lang: 'ja',
    pattern: /私が/,
    shouldBe: '私は',
    note: 'Introducing yourself as the topic takes は, not が.',
    skillId: 'ja.particles',
  },
  {
    lang: 'en',
    pattern: /\bi have \d+ years\b/i,
    shouldBe: "I am ... years old",
    note: 'Age in English uses "to be" rather than "to have".',
    skillId: 'en.greet',
  },
  {
    lang: 'it',
    pattern: /\bho (\d+|molto) stanco\b/i,
    shouldBe: 'sono stanco',
    note: 'Physical states like tired use essere: "sono stanco", not "ho stanco".',
    skillId: 'it.greet',
  },
];

export function detectCorrections(utterance: string, lang: string): Correction[] {
  return ERROR_RULES.filter((r) => r.lang === lang && r.pattern.test(utterance)).map((r) => ({
    learnerSaid: utterance.match(r.pattern)?.[0] ?? utterance,
    shouldBe: r.shouldBe,
    note: r.note,
    skillId: r.skillId,
  }));
}

function pick(map: Record<string, string>, personaId: string): string {
  return map[personaId] ?? Object.values(map)[0];
}

function cueMatch(utterance: string, cues: string[]): number {
  const u = utterance.toLowerCase();
  let best = 0;
  for (const cue of cues) {
    if (u.includes(cue.toLowerCase())) return 1;
    // Catch near-misses so a small mispronunciation still advances the call.
    best = Math.max(best, similarity(cue, u));
  }
  return best;
}

/**
 * Processes one learner utterance against the scenario.
 * Async by design — a real model call slots in here unchanged.
 */
export async function respond(
  script: ScenarioScript | undefined,
  persona: Persona,
  beatIndex: number,
  utterance: string,
): Promise<RespondResult> {
  if (!script) {
    return {
      reply: 'I see. Let us continue learning.',
      advanced: true,
      nextBeat: beatIndex + 1,
      corrections: [],
      match: 1,
      finished: true,
      skillId: `${persona.lang}.greet`
    };
  }

  const beat = script.beats[beatIndex];
  const corrections = detectCorrections(utterance, script.lang);

  if (!beat) {
    return {
      reply: pick(script.closing, persona.id),
      advanced: false,
      nextBeat: beatIndex,
      corrections,
      match: 1,
      finished: true,
      skillId: script.beats[script.beats.length - 1]?.skillId ?? '',
    };
  }

  const match = cueMatch(utterance, beat.cues);
  const advanced = match >= 0.55;

  if (!advanced) {
    return {
      reply: reprompt(persona),
      translation: undefined,
      advanced: false,
      nextBeat: beatIndex,
      corrections,
      match,
      finished: false,
      skillId: beat.skillId,
    };
  }

  const nextBeat = beatIndex + 1;
  const next = script.beats[nextBeat];

  if (!next) {
    return {
      reply: pick(script.closing, persona.id),
      advanced: true,
      nextBeat,
      corrections,
      match,
      finished: true,
      skillId: beat.skillId,
    };
  }

  return {
    reply: pick(next.say, persona.id),
    translation: next.translation,
    advanced: true,
    nextBeat,
    corrections,
    match,
    finished: false,
    skillId: beat.skillId,
  };
}

/** Persona-flavored "I didn't catch that" so a stall still feels like a person. */
function reprompt(persona: Persona): string {
  const byLang: Record<string, string[]> = {
    es: ['Perdona, ¿cómo? Otra vez, más despacio.', '¿Mmm? No te he entendido bien.'],
    fr: ['Pardon ? Vous pouvez répéter ?', 'Hmm, je n’ai pas bien compris.'],
    ja: ['すみません、もう一度お願いします。', 'えっと、もう一回いいですか。'],
    de: ['Wie bitte? Noch einmal, bitte.', 'Hmm, das habe ich nicht verstanden.'],
    en: ['Pardon? Could you repeat that slower?', 'Hmm, I did not catch that.'],
    zh: ['请问，您能再说一遍吗？', '嗯？我没有听清。'],
    it: ['Scusa, come? Di nuovo, più piano.', 'Mmm? Non ho capito bene.'],
    ko: ['죄송합니다, 천천히 다시 말씀해 주시겠어요?', '네? 잘 못 들었습니다.'],
    pt: ['Desculpe, como? Mais devagar, por favor.', 'Mmm? Não entendi muito bem.'],
    ru: ['Простите, что? Еще раз, помедленнее.', 'Мм? Я не совсем понял.'],
    ar: ['عذراً، ماذا قلت؟ أعد مجدداً وببطء.', 'همم؟ لم أفهمك جيداً.'],
    hi: ['माफ़ कीजिये, क्या कहा? फिर से और धीरे बोलें।', 'हूँ? मुझे ठीक से समझ नहीं आया।'],
    tr: ['Affedersiniz, anlayamadım. Tekrar eder misiniz?', 'Efendim? Duyamadım.'],
    nl: ['Pardon, kunt u dat herhalen?', 'Hmm, ik heb het niet goed begrepen.'],
  };
  const options = byLang[persona.lang] ?? byLang.en;
  return persona.pace === 'slow' ? options[0] : options[options.length - 1] ?? options[0];
}

export function hintFor(script: ScenarioScript | undefined, beatIndex: number): string | undefined {
  return script?.beats[beatIndex]?.hint;
}
