import type { CefrLevel } from './mastery';

export type SkillKind = 'vocab' | 'grammar' | 'phonology' | 'listening' | 'speaking';

export type Skill = {
  id: string;
  lang: string;
  label: string;
  cefr: CefrLevel;
  kind: SkillKind;
};

export type VocabItem = {
  id: string;
  skillId: string;
  term: string;
  translation: string;
  /** Broad IPA — drives the pronunciation lab's phoneme track. */
  ipa: string;
  phonemes: string[];
};

export type SentenceItem = {
  id: string;
  skillId: string;
  /** Correct word order. */
  words: string[];
  translation: string;
  /** Plausible wrong words mixed into the tile pool. */
  distractors: string[];
};

export type Persona = {
  id: string;
  lang: string;
  name: string;
  region: string;
  personality: string;
  /** Words per minute, relative pacing hint shown to the learner. */
  pace: 'slow' | 'natural' | 'fast';
  /** BCP-47 tag preferred when picking a TTS voice. */
  voiceLocale: string;
  accentHue: number;
};

export type Language = {
  code: string;
  name: string;
  nativeName: string;
  /** BCP-47 for SpeechRecognition and SpeechSynthesis. */
  locale: string;
};

export const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', nativeName: 'Español', locale: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', locale: 'fr-FR' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', locale: 'ja-JP' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', locale: 'de-DE' },
];

export const SKILLS: Skill[] = [
  // Spanish
  { id: 'es.greet', lang: 'es', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'es.food', lang: 'es', label: 'Food & ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'es.travel', lang: 'es', label: 'Getting around', cefr: 'A2', kind: 'vocab' },
  { id: 'es.ser-estar', lang: 'es', label: 'Ser vs. estar', cefr: 'A2', kind: 'grammar' },
  { id: 'es.pret', lang: 'es', label: 'Preterite past', cefr: 'B1', kind: 'grammar' },
  { id: 'es.subj', lang: 'es', label: 'Present subjunctive', cefr: 'B2', kind: 'grammar' },
  { id: 'es.rr', lang: 'es', label: 'Rolled r', cefr: 'A2', kind: 'phonology' },
  { id: 'es.listen', lang: 'es', label: 'Fast speech decoding', cefr: 'B1', kind: 'listening' },

  // French
  { id: 'fr.greet', lang: 'fr', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'fr.food', lang: 'fr', label: 'Café & ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'fr.gender', lang: 'fr', label: 'Noun gender', cefr: 'A1', kind: 'grammar' },
  { id: 'fr.passe', lang: 'fr', label: 'Passé composé', cefr: 'A2', kind: 'grammar' },
  { id: 'fr.nasal', lang: 'fr', label: 'Nasal vowels', cefr: 'A2', kind: 'phonology' },
  { id: 'fr.liaison', lang: 'fr', label: 'Liaison', cefr: 'B1', kind: 'phonology' },

  // Japanese
  { id: 'ja.greet', lang: 'ja', label: 'Greetings & keigo basics', cefr: 'A1', kind: 'vocab' },
  { id: 'ja.food', lang: 'ja', label: 'Restaurant & food', cefr: 'A1', kind: 'vocab' },
  { id: 'ja.particles', lang: 'ja', label: 'Particles は / が / を', cefr: 'A2', kind: 'grammar' },
  { id: 'ja.pitch', lang: 'ja', label: 'Pitch accent', cefr: 'B1', kind: 'phonology' },

  // German
  { id: 'de.greet', lang: 'de', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'de.cases', lang: 'de', label: 'Accusative & dative', cefr: 'A2', kind: 'grammar' },
  { id: 'de.order', lang: 'de', label: 'Verb-second order', cefr: 'B1', kind: 'grammar' },
  { id: 'de.umlaut', lang: 'de', label: 'Umlauts ö / ü', cefr: 'A2', kind: 'phonology' },
];

export const VOCAB: VocabItem[] = [
  // Spanish — greetings
  { id: 'v.es.1', skillId: 'es.greet', term: 'buenos días', translation: 'good morning', ipa: 'ˈbwe.nos ˈdi.as', phonemes: ['b', 'we', 'n', 'o', 's', 'd', 'i', 'a', 's'] },
  { id: 'v.es.2', skillId: 'es.greet', term: 'gracias', translation: 'thank you', ipa: 'ˈɡɾa.sjas', phonemes: ['ɡ', 'ɾ', 'a', 's', 'j', 'a', 's'] },
  { id: 'v.es.3', skillId: 'es.greet', term: 'por favor', translation: 'please', ipa: 'poɾ faˈβoɾ', phonemes: ['p', 'o', 'ɾ', 'f', 'a', 'β', 'o', 'ɾ'] },
  { id: 'v.es.4', skillId: 'es.greet', term: 'encantado', translation: 'nice to meet you', ipa: 'eŋ.kanˈta.ðo', phonemes: ['e', 'ŋ', 'k', 'a', 'n', 't', 'a', 'ð', 'o'] },
  { id: 'v.es.5', skillId: 'es.greet', term: 'hasta luego', translation: 'see you later', ipa: 'ˈas.ta ˈlwe.ɣo', phonemes: ['a', 's', 't', 'a', 'l', 'we', 'ɣ', 'o'] },
  // Spanish — food
  { id: 'v.es.6', skillId: 'es.food', term: 'la cuenta', translation: 'the bill', ipa: 'la ˈkwen.ta', phonemes: ['l', 'a', 'k', 'we', 'n', 't', 'a'] },
  { id: 'v.es.7', skillId: 'es.food', term: 'el desayuno', translation: 'breakfast', ipa: 'el de.saˈʝu.no', phonemes: ['d', 'e', 's', 'a', 'ʝ', 'u', 'n', 'o'] },
  { id: 'v.es.8', skillId: 'es.food', term: 'quisiera', translation: "I'd like", ipa: 'kiˈsje.ɾa', phonemes: ['k', 'i', 's', 'je', 'ɾ', 'a'] },
  { id: 'v.es.9', skillId: 'es.food', term: 'sin gluten', translation: 'gluten-free', ipa: 'sin ˈɡlu.ten', phonemes: ['s', 'i', 'n', 'ɡ', 'l', 'u', 't', 'e', 'n'] },
  { id: 'v.es.10', skillId: 'es.food', term: 'para llevar', translation: 'to take away', ipa: 'ˈpa.ɾa ʝeˈβaɾ', phonemes: ['p', 'a', 'ɾ', 'a', 'ʝ', 'e', 'β', 'a', 'ɾ'] },
  // Spanish — travel
  { id: 'v.es.11', skillId: 'es.travel', term: 'la parada', translation: 'the stop', ipa: 'la paˈɾa.ða', phonemes: ['p', 'a', 'ɾ', 'a', 'ð', 'a'] },
  { id: 'v.es.12', skillId: 'es.travel', term: 'a la derecha', translation: 'to the right', ipa: 'a la deˈɾe.tʃa', phonemes: ['d', 'e', 'ɾ', 'e', 'tʃ', 'a'] },
  { id: 'v.es.13', skillId: 'es.travel', term: 'el andén', translation: 'the platform', ipa: 'el anˈden', phonemes: ['a', 'n', 'd', 'e', 'n'] },
  { id: 'v.es.14', skillId: 'es.travel', term: 'perderse', translation: 'to get lost', ipa: 'peɾˈðeɾ.se', phonemes: ['p', 'e', 'ɾ', 'ð', 'e', 'ɾ', 's', 'e'] },
  // Spanish — rolled r
  { id: 'v.es.15', skillId: 'es.rr', term: 'perro', translation: 'dog', ipa: 'ˈpe.ro', phonemes: ['p', 'e', 'r', 'r', 'o'] },
  { id: 'v.es.16', skillId: 'es.rr', term: 'carretera', translation: 'highway', ipa: 'ka.reˈte.ɾa', phonemes: ['k', 'a', 'r', 'e', 't', 'e', 'ɾ', 'a'] },
  { id: 'v.es.17', skillId: 'es.rr', term: 'ferrocarril', translation: 'railway', ipa: 'fe.ro.kaˈril', phonemes: ['f', 'e', 'r', 'o', 'k', 'a', 'r', 'i', 'l'] },

  // French
  { id: 'v.fr.1', skillId: 'fr.greet', term: 'bonjour', translation: 'hello', ipa: 'bɔ̃ˈʒuʁ', phonemes: ['b', 'ɔ̃', 'ʒ', 'u', 'ʁ'] },
  { id: 'v.fr.2', skillId: 'fr.greet', term: "s'il vous plaît", translation: 'please', ipa: 'sil vu plɛ', phonemes: ['s', 'i', 'l', 'v', 'u', 'p', 'l', 'ɛ'] },
  { id: 'v.fr.3', skillId: 'fr.greet', term: 'de rien', translation: "you're welcome", ipa: 'də ʁjɛ̃', phonemes: ['d', 'ə', 'ʁ', 'j', 'ɛ̃'] },
  { id: 'v.fr.4', skillId: 'fr.food', term: "l'addition", translation: 'the bill', ipa: 'la.di.sjɔ̃', phonemes: ['l', 'a', 'd', 'i', 's', 'j', 'ɔ̃'] },
  { id: 'v.fr.5', skillId: 'fr.food', term: 'un croissant', translation: 'a croissant', ipa: 'œ̃ kʁwa.sɑ̃', phonemes: ['œ̃', 'k', 'ʁ', 'w', 'a', 's', 'ɑ̃'] },
  { id: 'v.fr.6', skillId: 'fr.food', term: 'à emporter', translation: 'to take away', ipa: 'a ɑ̃.pɔʁ.te', phonemes: ['a', 'ɑ̃', 'p', 'ɔ', 'ʁ', 't', 'e'] },
  { id: 'v.fr.7', skillId: 'fr.nasal', term: 'un bon vin blanc', translation: 'a good white wine', ipa: 'œ̃ bɔ̃ vɛ̃ blɑ̃', phonemes: ['œ̃', 'b', 'ɔ̃', 'v', 'ɛ̃', 'b', 'l', 'ɑ̃'] },
  { id: 'v.fr.8', skillId: 'fr.nasal', term: 'important', translation: 'important', ipa: 'ɛ̃.pɔʁ.tɑ̃', phonemes: ['ɛ̃', 'p', 'ɔ', 'ʁ', 't', 'ɑ̃'] },

  // Japanese
  { id: 'v.ja.1', skillId: 'ja.greet', term: 'おはようございます', translation: 'good morning (polite)', ipa: 'o.ha.joː ɡo.za.i.mas', phonemes: ['o', 'ha', 'jo', 'ː', 'ɡo', 'za', 'i', 'mas'] },
  { id: 'v.ja.2', skillId: 'ja.greet', term: 'すみません', translation: 'excuse me / sorry', ipa: 'su.mi.ma.seɴ', phonemes: ['su', 'mi', 'ma', 'se', 'ɴ'] },
  { id: 'v.ja.3', skillId: 'ja.greet', term: 'よろしくお願いします', translation: 'pleased to meet you', ipa: 'jo.ɾo.ɕi.ku o.ne.ɡa.i ɕi.mas', phonemes: ['jo', 'ɾo', 'ɕi', 'ku', 'o', 'ne', 'ɡa', 'i'] },
  { id: 'v.ja.4', skillId: 'ja.food', term: 'いただきます', translation: 'thanks for the meal (before)', ipa: 'i.ta.da.ki.mas', phonemes: ['i', 'ta', 'da', 'ki', 'mas'] },
  { id: 'v.ja.5', skillId: 'ja.food', term: 'お会計', translation: 'the bill', ipa: 'o.kai.keː', phonemes: ['o', 'ka', 'i', 'ke', 'ː'] },
  { id: 'v.ja.6', skillId: 'ja.pitch', term: '橋 / 箸', translation: 'bridge / chopsticks', ipa: 'ha.ɕi', phonemes: ['ha', 'ɕi'] },

  // German
  { id: 'v.de.1', skillId: 'de.greet', term: 'guten Morgen', translation: 'good morning', ipa: 'ˈɡuːtn̩ ˈmɔʁɡn̩', phonemes: ['ɡ', 'uː', 't', 'n̩', 'm', 'ɔ', 'ʁ', 'ɡ', 'n̩'] },
  { id: 'v.de.2', skillId: 'de.greet', term: 'entschuldigung', translation: 'excuse me', ipa: 'ɛntˈʃʊldɪɡʊŋ', phonemes: ['ɛ', 'n', 't', 'ʃ', 'ʊ', 'l', 'd', 'ɪ', 'ɡ', 'ʊ', 'ŋ'] },
  { id: 'v.de.3', skillId: 'de.umlaut', term: 'die Tür', translation: 'the door', ipa: 'diː tyːɐ̯', phonemes: ['d', 'iː', 't', 'yː', 'ɐ̯'] },
  { id: 'v.de.4', skillId: 'de.umlaut', term: 'schön', translation: 'beautiful', ipa: 'ʃøːn', phonemes: ['ʃ', 'øː', 'n'] },
];

export const SENTENCES: SentenceItem[] = [
  {
    id: 's.es.1',
    skillId: 'es.ser-estar',
    words: ['La', 'sopa', 'está', 'fría'],
    translation: 'The soup is cold.',
    distractors: ['es', 'son', 'frío'],
  },
  {
    id: 's.es.2',
    skillId: 'es.ser-estar',
    words: ['Mi', 'hermana', 'es', 'arquitecta'],
    translation: 'My sister is an architect.',
    distractors: ['está', 'están', 'arquitecto'],
  },
  {
    id: 's.es.3',
    skillId: 'es.pret',
    words: ['Ayer', 'fuimos', 'al', 'mercado'],
    translation: 'Yesterday we went to the market.',
    distractors: ['vamos', 'iremos', 'a'],
  },
  {
    id: 's.es.4',
    skillId: 'es.subj',
    words: ['Espero', 'que', 'tengas', 'suerte'],
    translation: 'I hope you have luck.',
    distractors: ['tienes', 'tendrás', 'si'],
  },
  {
    id: 's.es.5',
    skillId: 'es.travel',
    words: ['¿Dónde', 'está', 'la', 'parada?'],
    translation: 'Where is the stop?',
    distractors: ['Cuándo', 'es', 'el'],
  },
  {
    id: 's.fr.1',
    skillId: 'fr.passe',
    words: ['Nous', 'avons', 'mangé', 'ensemble'],
    translation: 'We ate together.',
    distractors: ['sommes', 'mangeons', 'manger'],
  },
  {
    id: 's.fr.2',
    skillId: 'fr.gender',
    words: ['Je', 'cherche', 'une', 'pharmacie'],
    translation: "I'm looking for a pharmacy.",
    distractors: ['un', 'le', 'cherches'],
  },
  {
    id: 's.ja.1',
    skillId: 'ja.particles',
    words: ['私', 'は', 'コーヒー', 'を', '飲みます'],
    translation: 'I drink coffee.',
    distractors: ['が', 'に', 'で'],
  },
  {
    id: 's.de.1',
    skillId: 'de.order',
    words: ['Morgen', 'fahre', 'ich', 'nach', 'Berlin'],
    translation: 'Tomorrow I travel to Berlin.',
    distractors: ['ich', 'fahren', 'zu'],
  },
  {
    id: 's.de.2',
    skillId: 'de.cases',
    words: ['Ich', 'gebe', 'dem', 'Kind', 'das', 'Buch'],
    translation: 'I give the child the book.',
    distractors: ['den', 'der', 'die'],
  },
];

export const PERSONAS: Persona[] = [
  { id: 'p.es.lucia', lang: 'es', name: 'Lucía', region: 'Madrid, Spain', personality: 'Warm, patient, corrects gently', pace: 'slow', voiceLocale: 'es-ES', accentHue: 258 },
  { id: 'p.es.mateo', lang: 'es', name: 'Mateo', region: 'Mexico City, Mexico', personality: 'Fast, casual, heavy on slang', pace: 'fast', voiceLocale: 'es-MX', accentHue: 152 },
  { id: 'p.es.valen', lang: 'es', name: 'Valentina', region: 'Buenos Aires, Argentina', personality: 'Playful, teases you into talking more', pace: 'natural', voiceLocale: 'es-AR', accentHue: 32 },
  { id: 'p.fr.camille', lang: 'fr', name: 'Camille', region: 'Paris, France', personality: 'Precise, insists on liaison', pace: 'natural', voiceLocale: 'fr-FR', accentHue: 258 },
  { id: 'p.fr.olivier', lang: 'fr', name: 'Olivier', region: 'Montréal, Canada', personality: 'Relaxed, Québécois vowels', pace: 'fast', voiceLocale: 'fr-CA', accentHue: 200 },
  { id: 'p.ja.haruto', lang: 'ja', name: 'ハルト', region: 'Tokyo, Japan', personality: 'Polite, models keigo carefully', pace: 'slow', voiceLocale: 'ja-JP', accentHue: 350 },
  { id: 'p.ja.aoi', lang: 'ja', name: 'アオイ', region: 'Osaka, Japan', personality: 'Blunt, funny, Kansai-ben', pace: 'natural', voiceLocale: 'ja-JP', accentHue: 40 },
  { id: 'p.de.jonas', lang: 'de', name: 'Jonas', region: 'Berlin, Germany', personality: 'Direct, will not let filler words slide', pace: 'natural', voiceLocale: 'de-DE', accentHue: 210 },
];

export type Scenario = {
  id: string;
  label: string;
  goal: string;
  /** Vocabulary the learner is expected to reach for. */
  targetSkills: string[];
};

export const SCENARIOS: Scenario[] = [
  { id: 'sc.cafe', label: 'Ordering at a café', goal: 'Order a drink, ask for it to go, pay', targetSkills: ['food', 'greet'] },
  { id: 'sc.lost', label: 'You are lost', goal: 'Ask for directions and confirm you understood', targetSkills: ['travel', 'greet'] },
  { id: 'sc.smalltalk', label: 'Small talk with a neighbour', goal: 'Introduce yourself and keep it going for 2 minutes', targetSkills: ['greet'] },
  { id: 'sc.complaint', label: 'Something is wrong with your order', goal: 'Complain politely and get it fixed', targetSkills: ['food'] },
];

// ——— lookups ———

const skillById = new Map(SKILLS.map((s) => [s.id, s]));

export function getSkill(id: string): Skill | undefined {
  return skillById.get(id);
}

export function skillsForLang(lang: string): Skill[] {
  return SKILLS.filter((s) => s.lang === lang);
}

export function vocabForSkill(skillId: string): VocabItem[] {
  return VOCAB.filter((v) => v.skillId === skillId);
}

export function vocabForLang(lang: string): VocabItem[] {
  const ids = new Set(skillsForLang(lang).map((s) => s.id));
  return VOCAB.filter((v) => ids.has(v.skillId));
}

export function sentencesForLang(lang: string): SentenceItem[] {
  const ids = new Set(skillsForLang(lang).map((s) => s.id));
  return SENTENCES.filter((s) => ids.has(s.skillId));
}

export function personasForLang(lang: string): Persona[] {
  return PERSONAS.filter((p) => p.lang === lang);
}

export function languageByCode(code: string): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function cefrOfSkill(skillId: string): CefrLevel {
  return skillById.get(skillId)?.cefr ?? 'A1';
}
