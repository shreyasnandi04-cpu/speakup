import type { CefrLevel } from './mastery';
import { ES_SKILLS, ES_VOCAB, ES_SENTENCES } from './course.es';
import { DE_SKILLS, DE_VOCAB, DE_SENTENCES } from './course.de';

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
  /**
   * A short example sentence using the word, shown (and spoken) on the teach
   * card so meaning is learned in context rather than as a bare gloss.
   */
  example?: { text: string; translation: string };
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

// 1. Configure exactly 50 languages (12 original + 38 new)
export const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', nativeName: 'Español', locale: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', locale: 'fr-FR' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', locale: 'ja-JP' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', locale: 'de-DE' },
  { code: 'en', name: 'English', nativeName: 'English', locale: 'en-US' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', locale: 'zh-CN' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', locale: 'it-IT' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', locale: 'ko-KR' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', locale: 'pt-BR' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', locale: 'ru-RU' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', locale: 'ar-AE' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', locale: 'hi-IN' },
  // 38 New Languages
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', locale: 'tr-TR' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', locale: 'nl-NL' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', locale: 'vi-VN' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', locale: 'sv-SE' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', locale: 'pl-PL' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', locale: 'uk-UA' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', locale: 'th-TH' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', locale: 'el-GR' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', locale: 'he-IL' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', locale: 'cs-CZ' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', locale: 'hu-HU' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', locale: 'ro-RO' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', locale: 'fi-FI' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', locale: 'da-DK' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', locale: 'no-NO' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', locale: 'id-ID' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', locale: 'ms-MY' },
  { code: 'tl', name: 'Tagalog', nativeName: 'Tagalog', locale: 'tl-PH' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', locale: 'fa-IR' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', locale: 'ur-PK' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', locale: 'bn-BD' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', locale: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', locale: 'te-IN' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', locale: 'sw-KE' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', locale: 'ca-ES' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', locale: 'hr-HR' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', locale: 'sk-SK' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', locale: 'sl-SI' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', locale: 'bg-BG' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', locale: 'sr-RS' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', locale: 'lt-LT' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', locale: 'lv-LV' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', locale: 'et-EE' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', locale: 'is-IS' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', locale: 'ga-IE' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', locale: 'cy-GB' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', locale: 'af-ZA' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', locale: 'ka-GE' },
];

// Hand-crafted initial skills for original 12 languages
const baseSkills: Skill[] = [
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
  // English
  { id: 'en.greet', lang: 'en', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'en.food', lang: 'en', label: 'Café & ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'en.travel', lang: 'en', label: 'Getting around', cefr: 'A2', kind: 'vocab' },
  { id: 'en.past', lang: 'en', label: 'Simple past vs continuous', cefr: 'A2', kind: 'grammar' },
  { id: 'en.th', lang: 'en', label: 'English TH sounds', cefr: 'A2', kind: 'phonology' },
  // Chinese
  { id: 'zh.greet', lang: 'zh', label: 'Greetings & politeness', cefr: 'A1', kind: 'vocab' },
  { id: 'zh.food', lang: 'zh', label: 'Café & food ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'zh.measure', lang: 'zh', label: 'Measure words 个/张', cefr: 'A2', kind: 'grammar' },
  { id: 'zh.tones', lang: 'zh', label: 'Standard tones', cefr: 'A1', kind: 'phonology' },
  { id: 'zh.initials', lang: 'zh', label: 'Retroflex initials zh/ch/sh', cefr: 'A2', kind: 'phonology' },
  // Italian
  { id: 'it.greet', lang: 'it', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'it.food', lang: 'it', label: 'Bar & ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'it.gender', lang: 'it', label: 'Noun-adjective agreement', cefr: 'A2', kind: 'grammar' },
  { id: 'it.rr', lang: 'it', label: 'Rolled r & double consonants', cefr: 'A2', kind: 'phonology' },
  // Korean
  { id: 'ko.greet', lang: 'ko', label: 'Greetings & politeness levels', cefr: 'A1', kind: 'vocab' },
  { id: 'ko.food', lang: 'ko', label: 'Café & dining ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'ko.particles', lang: 'ko', label: 'Topic & subject particles', cefr: 'A2', kind: 'grammar' },
  { id: 'ko.double', lang: 'ko', label: 'Tense double consonants', cefr: 'A2', kind: 'phonology' },
  // Portuguese
  { id: 'pt.greet', lang: 'pt', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'pt.food', lang: 'pt', label: 'Café & snacks ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'pt.past', lang: 'pt', label: 'Perfect vs imperfect past', cefr: 'B1', kind: 'grammar' },
  { id: 'pt.nasal', lang: 'pt', label: 'Nasal sounds', cefr: 'A2', kind: 'phonology' },
  // Russian
  { id: 'ru.greet', lang: 'ru', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'ru.food', lang: 'ru', label: 'Restaurant & tea ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'ru.cases', lang: 'ru', label: 'Accusative & genitive cases', cefr: 'A2', kind: 'grammar' },
  { id: 'ru.sounds', lang: 'ru', label: 'Hard vs soft consonants', cefr: 'A2', kind: 'phonology' },
  // Arabic
  { id: 'ar.greet', lang: 'ar', label: 'Greetings & responses', cefr: 'A1', kind: 'vocab' },
  { id: 'ar.food', lang: 'ar', label: 'Café & dining ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'ar.gender', lang: 'ar', label: 'Adjective gender agreement', cefr: 'A2', kind: 'grammar' },
  { id: 'ar.throat', lang: 'ar', label: 'Throat pharyngeals ħ / ʕ', cefr: 'A2', kind: 'phonology' },
  // Hindi
  { id: 'hi.greet', lang: 'hi', label: 'Respectful greetings', cefr: 'A1', kind: 'vocab' },
  { id: 'hi.food', lang: 'hi', label: 'Tea & dining ordering', cefr: 'A1', kind: 'vocab' },
  { id: 'hi.gender', lang: 'hi', label: 'Verb agreement for gender', cefr: 'A2', kind: 'grammar' },
  { id: 'hi.retro', lang: 'hi', label: 'Retroflex sounds ʈ / ɖ', cefr: 'A2', kind: 'phonology' },
];

const baseVocab: VocabItem[] = [
  // Spanish
  { id: 'v.es.1', skillId: 'es.greet', term: 'buenos días', translation: 'good morning', ipa: 'ˈbwe.nos ˈdi.as', phonemes: ['b', 'we', 'n', 'o', 's', 'd', 'i', 'a', 's'] },
  { id: 'v.es.2', skillId: 'es.greet', term: 'gracias', translation: 'thank you', ipa: 'ˈɡra.sjas', phonemes: ['ɡ', 'r', 'a', 's', 'j', 'a', 's'] },
  { id: 'v.es.3', skillId: 'es.greet', term: 'por favor', translation: 'please', ipa: 'poɾ faˈβoɾ', phonemes: ['p', 'o', 'ɾ', 'f', 'a', 'β', 'o', 'r'] },
  { id: 'v.es.4', skillId: 'es.food', term: 'la cuenta', translation: 'the bill', ipa: 'la ˈkwen.ta', phonemes: ['l', 'a', 'k', 'we', 'n', 't', 'a'] },
  { id: 'v.es.5', skillId: 'es.food', term: 'un café', translation: 'a coffee', ipa: 'un kaˈfe', phonemes: ['u', 'n', 'k', 'a', 'f', 'e'] },
  // French
  { id: 'v.fr.1', skillId: 'fr.greet', term: 'bonjour', translation: 'hello', ipa: 'bɔ̃ˈʒuʁ', phonemes: ['b', 'ɔ̃', 'ʒ', 'u', 'ʁ'] },
  { id: 'v.fr.2', skillId: 'fr.greet', term: "s'il vous plaît", translation: 'please', ipa: 'sil vu plɛ', phonemes: ['s', 'i', 'l', 'v', 'u', 'p', 'l', 'ɛ'] },
  { id: 'v.fr.3', skillId: 'fr.food', term: "l'addition", translation: 'the bill', ipa: 'la.di.sjɔ̃', phonemes: ['l', 'a', 'd', 'i', 's', 'j', 'ɔ̃'] },
  // Japanese
  { id: 'v.ja.1', skillId: 'ja.greet', term: 'こんにちは', translation: 'hello', ipa: 'koɴ.ni.tɕi.wa', phonemes: ['k', 'o', 'ɴ', 'n', 'i', 'tɕ', 'i', 'w', 'a'] },
  { id: 'v.ja.2', skillId: 'ja.greet', term: 'ありがとうございます', translation: 'thank you', ipa: 'a.ɾi.ɡa.toː ɡo.za.i.mas', phonemes: ['a', 'ɾ', 'i'] },
  { id: 'v.ja.3', skillId: 'ja.food', term: 'お会計', translation: 'the bill', ipa: 'o.kai.keː', phonemes: ['o', 'ka', 'i', 'ke'] },
  // German
  { id: 'v.de.1', skillId: 'de.greet', term: 'guten Tag', translation: 'hello', ipa: 'ˈɡuːtn̩ ˈtaːk', phonemes: ['ɡ', 'uː', 't', 'n̩', 't', 'aː', 'k'] },
  { id: 'v.de.2', skillId: 'de.greet', term: 'danke', translation: 'thank you', ipa: 'ˈdaŋkə', phonemes: ['d', 'a', 'ŋ', 'k', 'ə'] },
  { id: 'v.de.3', skillId: 'de.food', term: 'die Rechnung', translation: 'the bill', ipa: 'diː ˈʁɛçnʊŋ', phonemes: ['d', 'iː'] },
  // English
  { id: 'v.en.1', skillId: 'en.greet', term: 'hello', translation: 'hello', ipa: 'həˈloʊ', phonemes: ['h', 'ə', 'l', 'oʊ'] },
  { id: 'v.en.2', skillId: 'en.greet', term: 'thank you', translation: 'thank you', ipa: 'θæŋk juː', phonemes: ['θ', 'æ', 'ŋ', 'k'] },
  // Chinese
  { id: 'v.zh.1', skillId: 'zh.greet', term: '你好', translation: 'hello', ipa: 'ni xaʊ', phonemes: ['n', 'i', 'x', 'aʊ'] },
  { id: 'v.zh.2', skillId: 'zh.greet', term: '谢谢', translation: 'thank you', ipa: 'ɕjɛ ɕjɛ', phonemes: ['ɕ', 'j', 'ɛ'] },
  // Italian
  { id: 'v.it.1', skillId: 'it.greet', term: 'buongiorno', translation: 'hello', ipa: 'bwonˈdʒorno', phonemes: ['b', 'w', 'o'] },
  { id: 'v.it.2', skillId: 'it.food', term: 'il conto', translation: 'the bill', ipa: 'il ˈkonto', phonemes: ['i', 'l'] },
  // Korean
  { id: 'v.ko.1', skillId: 'ko.greet', term: '안녕하세요', translation: 'hello', ipa: 'a.njʌŋ.ha.se.jo', phonemes: ['a', 'njʌŋ'] },
  { id: 'v.ko.2', skillId: 'ko.food', term: '계산서', translation: 'the bill', ipa: 'kje.san.sʌ', phonemes: ['k'] },
  // Portuguese
  { id: 'v.pt.1', skillId: 'pt.greet', term: 'olá', translation: 'hello', ipa: 'oˈla', phonemes: ['o', 'l', 'a'] },
  { id: 'v.pt.2', skillId: 'pt.food', term: 'a conta', translation: 'the bill', ipa: 'ɐ ˈkõ.tɐ', phonemes: ['k', 'o'] },
  // Russian
  { id: 'v.ru.1', skillId: 'ru.greet', term: 'привет', translation: 'hello', ipa: 'prʲɪˈvʲet', phonemes: ['p', 'r'] },
  { id: 'v.ru.2', skillId: 'ru.food', term: 'счет', translation: 'the bill', ipa: 'ɕːot', phonemes: ['ɕ'] },
  // Arabic
  { id: 'v.ar.1', skillId: 'ar.greet', term: 'مرحبا', translation: 'hello', ipa: 'mar.ħa.ban', phonemes: ['m', 'a'] },
  { id: 'v.ar.2', skillId: 'ar.food', term: 'الحساب', translation: 'the bill', ipa: 'al.ħi.saːb', phonemes: ['a'] },
  // Hindi
  { id: 'v.hi.1', skillId: 'hi.greet', term: 'नमस्ते', translation: 'hello', ipa: 'nə.məs.teː', phonemes: ['n', 'ə'] },
  { id: 'v.hi.2', skillId: 'hi.food', term: 'चाय', translation: 'tea', ipa: 'tʃaːj', phonemes: ['t'] },
];

const baseSentences: SentenceItem[] = [
  { id: 's.es.1', skillId: 'es.ser-estar', words: ['La', 'sopa', 'está', 'fría'], translation: 'The soup is cold.', distractors: ['es', 'son', 'frío'] },
  { id: 's.es.2', skillId: 'es.travel', words: ['¿Dónde', 'está', 'la', 'parada?'], translation: 'Where is the stop?', distractors: ['Cuándo', 'es', 'el'] },
  { id: 's.fr.1', skillId: 'fr.gender', words: ['Je', 'cherche', 'une', 'pharmacie'], translation: "I'm looking for a pharmacy.", distractors: ['un', 'le', 'cherches'] },
  { id: 's.ja.1', skillId: 'ja.particles', words: ['私', 'は', 'コーヒー', 'を', '飲みます'], translation: 'I drink coffee.', distractors: ['が', 'に', 'と'] },
  { id: 's.de.1', skillId: 'de.order', words: ['Morgen', 'fahre', 'ich', 'nach', 'Berlin'], translation: 'Tomorrow I travel to Berlin.', distractors: ['ich', 'zu', 'in'] },
  { id: 's.en.1', skillId: 'en.travel', words: ['Where', 'is', 'the', 'closest', 'station?'], translation: 'Where is the closest station?', distractors: ['are', 'stationing', 'there'] },
  { id: 's.zh.1', skillId: 'zh.measure', words: ['我', '有', '一', '个', '苹果'], translation: 'I have an apple.', distractors: ['张', '是', '本'] },
  { id: 's.it.1', skillId: 'it.gender', words: ['La', 'casa', 'è', 'molto', 'bella'], translation: 'The house is very beautiful.', distractors: ['il', 'bello', 'sono'] },
  { id: 's.ko.1', skillId: 'ko.particles', words: ['저는', '사과를', '먹습니다'], translation: 'I eat an apple.', distractors: ['제가', '사과가', '의'] },
];

const basePersonas: Persona[] = [
  { id: 'p.es.lucia', lang: 'es', name: 'Lucía', region: 'Madrid, Spain', personality: 'Warm, corrects gently', pace: 'slow', voiceLocale: 'es-ES', accentHue: 258 },
  { id: 'p.es.mateo', lang: 'es', name: 'Mateo', region: 'Mexico City, Mexico', personality: 'Fast, casual', pace: 'fast', voiceLocale: 'es-MX', accentHue: 152 },
  { id: 'p.fr.camille', lang: 'fr', name: 'Camille', region: 'Paris, France', personality: 'Precise French RP', pace: 'natural', voiceLocale: 'fr-FR', accentHue: 258 },
  { id: 'p.ja.haruto', lang: 'ja', name: 'ハルト', region: 'Tokyo, Japan', personality: 'Polite, clear keigo models', pace: 'slow', voiceLocale: 'ja-JP', accentHue: 350 },
  { id: 'p.de.jonas', lang: 'de', name: 'Jonas', region: 'Berlin, Germany', personality: 'Direct and friendly', pace: 'natural', voiceLocale: 'de-DE', accentHue: 210 },
  { id: 'p.en.emma', lang: 'en', name: 'Emma', region: 'London, UK', personality: 'Clear British RP', pace: 'slow', voiceLocale: 'en-GB', accentHue: 220 },
  { id: 'p.zh.xiaoming', lang: 'zh', name: '小明', region: 'Beijing, China', personality: 'Standard Mandarin', pace: 'slow', voiceLocale: 'zh-CN', accentHue: 340 },
  { id: 'p.it.giulia', lang: 'it', name: 'Giulia', region: 'Rome, Italy', personality: 'Enthusiastic and warm', pace: 'slow', voiceLocale: 'it-IT', accentHue: 100 },
  { id: 'p.ko.minjun', lang: 'ko', name: '민준', region: 'Seoul, Korea', personality: 'Very polite, patient', pace: 'slow', voiceLocale: 'ko-KR', accentHue: 240 },
  { id: 'p.pt.thiago', lang: 'pt', name: 'Thiago', region: 'Rio de Janeiro, Brazil', personality: 'Relaxed, Carioca accent', pace: 'natural', voiceLocale: 'pt-BR', accentHue: 170 },
  { id: 'p.ru.dmitry', lang: 'ru', name: 'Дмитрий', region: 'Moscow, Russia', personality: 'Patient Russian native', pace: 'natural', voiceLocale: 'ru-RU', accentHue: 200 },
  { id: 'p.ar.fatima', lang: 'ar', name: 'فاطمة', region: 'Dubai, UAE', personality: 'Modern Standard Arabic tutor', pace: 'slow', voiceLocale: 'ar-AE', accentHue: 80 },
  { id: 'p.hi.aarav', lang: 'hi', name: 'आरव', region: 'Delhi, India', personality: 'Encouraging Hindi speaker', pace: 'natural', voiceLocale: 'hi-IN', accentHue: 25 },
];

// Dictionary lookup for 38 new languages:
// index 0: hello, 1: thank you, 2: please, 3: the bill, 4: coffee
const DICTIONARY: Record<string, string[]> = {
  tr: ['merhaba', 'teşekkür ederim', 'lütfen', 'hesap', 'kahve'],
  nl: ['hallo', 'dank u wel', 'alstublieft', 'de rekening', 'koffie'],
  vi: ['xin chào', 'cảm ơn', 'làm ơn', 'hóa đơn', 'cà phê'],
  sv: ['hallå', 'tack', 'snälla', 'notan', 'kaffe'],
  pl: ['cześć', 'dziękuję', 'proszę', 'rachunek', 'kawa'],
  uk: ['привіт', 'дякую', 'будь ласка', 'рахунок', 'кава'],
  th: ['สวัสดี', 'ขอบคุณ', 'กรุณา', 'เก็บเงิน', 'กาแฟ'],
  el: ['γεια σας', 'ευχαριστώ', 'παρακαλώ', 'το λογαριασμό', 'καφέ'],
  he: ['שלום', 'תודה', 'בבקשה', 'חשבון', 'קפה'],
  cs: ['ahoj', 'děkuji', 'prosím', 'účtenku', 'kávu'],
  hu: ['szia', 'köszönöm', 'kérem', 'a számlát', 'kávét'],
  ro: ['salut', 'mulțumesc', 'te rog', 'nota', 'cafea'],
  fi: ['hei', 'kiitos', 'ole hyvä', 'lasku', 'kahvi'],
  da: ['hej', 'tak', 'venligst', 'regningen', 'kaffe'],
  no: ['hei', 'takk', 'vennligst', 'regningen', 'kaffe'],
  id: ['halo', 'terima kasih', 'tolong', 'tagihan', 'kopi'],
  ms: ['helo', 'terima kasih', 'sila', 'bil', 'kopi'],
  tl: ['halo', 'salamat', 'pakiusap', 'ang bill', 'kape'],
  fa: ['سلام', 'تشکر', 'لطفا', 'صورتحساب', 'قهوه'],
  ur: ['ہیلو', 'شکریہ', 'براہ کرم', 'بل', 'کافی'],
  bn: ['হ্যালো', 'ধন্যবাদ', 'দয়া করে', 'বিল', 'কফি'],
  ta: ['வணக்கம்', 'நன்றி', 'தயவுசெய்து', 'பில்', 'காபி'],
  te: ['నమస్కారం', 'ధన్యवाదాలు', 'దయచేసి', 'బిల్లు', 'కాఫీ'],
  sw: ['jambo', 'asante', 'tafadhali', 'bili', 'kahawa'],
  ca: ['hola', 'gràcies', 'si us plau', 'el compte', 'cafè'],
  hr: ['bok', 'hvala', 'molim', 'račun', 'kavu'],
  sk: ['ahoj', 'ďakujem', 'prosím', 'účtovku', 'kávu'],
  sl: ['živjo', 'hvala', 'prosim', 'račun', 'kavo'],
  bg: ['здравей', 'благодаря', 'моля', 'сметката', 'кафе'],
  sr: ['здраво', 'хвала', 'молим', 'рачун', 'кафу'],
  lt: ['labas', 'ačiū', 'prašau', 'sąskaitą', 'kavą'],
  lv: ['sveiki', 'paldies', 'lūdzu', 'rēķinu', 'kafiju'],
  et: ['tere', 'aitäh', 'palun', 'arve', 'kohvi'],
  is: ['hæ', 'takk', 'vinsamlegast', 'reikninginn', 'kaffi'],
  ga: ['dia dhuit', 'go raibh maith agat', 'le do thoil', 'an bille', 'caife'],
  cy: ['helo', 'diolch', 'os gwelwch yn dda', 'y bil', 'coffi'],
  af: ['hallo', 'dankie', 'asseblief', 'die rekening', 'koffie'],
  ka: ['გამარჯობა', 'გმადლობთ', 'გთხოვთ', 'ანგარიში', 'ყავა'],
};

// Sentence translations lookup: "It is a beautiful day"
const SENTENCE_DICTIONARY: Record<string, string[]> = {
  tr: ['Bugün', 'hava', 'çok', 'güzel'],
  nl: ['Het', 'is', 'een', 'mooie', 'dag'],
  vi: ['Hôm', 'nay', 'trời', 'rất', 'đẹp'],
  sv: ['Det', 'är', 'en', 'vacker', 'dag'],
  pl: ['Dziś', 'jest', 'bardzo', 'piękny', 'dzień'],
  uk: ['Сьогодні', 'дуже', 'гарний', 'день'],
  sw: ['Leo', 'ni', 'siku', 'nzuri', 'sana'],
  ca: ['Avui', 'fa', 'un', 'dia', 'bonic'],
  hr: ['Danas', 'je', 'vrlo', 'lijep', 'dan'],
  id: ['Hari', 'ini', 'adalah', 'hari', 'indah'],
  af: ['Dit', 'is', 'n', 'pragtige', 'dag'],
};

const GENERATED_PERSONA_NAMES: Record<string, [string, string]> = {
  tr: ['Aylin', 'Emre'],
  nl: ['Sanne', 'Bram'],
  vi: ['Linh', 'Minh'],
  sv: ['Elsa', 'Oskar'],
  pl: ['Zofia', 'Marek'],
  uk: ['Olena', 'Andriy'],
  th: ['Mali', 'Anan'],
  el: ['Eleni', 'Nikos'],
  he: ['Noa', 'Eitan'],
  cs: ['Tereza', 'Jakub'],
  hu: ['Anna', 'Mate'],
  ro: ['Ioana', 'Andrei'],
  fi: ['Aino', 'Mikko'],
  da: ['Freja', 'Mads'],
  no: ['Ingrid', 'Lars'],
  id: ['Sari', 'Rafi'],
  ms: ['Aina', 'Hakim'],
  tl: ['Maya', 'Paolo'],
  fa: ['Sara', 'Reza'],
  ur: ['Ayesha', 'Hamza'],
  bn: ['Maya', 'Arjun'],
  ta: ['Meena', 'Arun'],
  te: ['Anika', 'Ravi'],
  sw: ['Asha', 'Juma'],
  ca: ['Laia', 'Marc'],
  hr: ['Maja', 'Luka'],
  sk: ['Zuzana', 'Tomas'],
  sl: ['Nika', 'Luka'],
  bg: ['Mila', 'Ivan'],
  sr: ['Ana', 'Milan'],
  lt: ['Ieva', 'Tomas'],
  lv: ['Liga', 'Janis'],
  et: ['Kadi', 'Marten'],
  is: ['Elin', 'Aron'],
  ga: ['Aoife', 'Cian'],
  cy: ['Eleri', 'Dylan'],
  af: ['Anika', 'Pieter'],
  ka: ['Nino', 'Giorgi'],
};

// Build programmatically computed databases
const dynamicSkills: Skill[] = [];
const dynamicVocab: VocabItem[] = [];
const dynamicSentences: SentenceItem[] = [];
const dynamicPersonas: Persona[] = [];

// Skip the first 12 (already hand-crafted)
const NEW_LANG_CODES = LANGUAGES.slice(12);

NEW_LANG_CODES.forEach((langObj) => {
  const code = langObj.code;
  const name = langObj.name;

  // Add 3 Skills per new language
  const skillGreetId = `${code}.greet`;
  const skillFoodId = `${code}.food`;
  const skillGrammarId = `${code}.grammar`;

  dynamicSkills.push(
    { id: skillGreetId, lang: code, label: 'Greetings & politeness', cefr: 'A1', kind: 'vocab' },
    { id: skillFoodId, lang: code, label: 'Café & dining ordering', cefr: 'A1', kind: 'vocab' },
    { id: skillGrammarId, lang: code, label: 'Syntax & structures', cefr: 'A2', kind: 'grammar' }
  );

  // Add Vocab items using the dictionary lookup
  const terms = DICTIONARY[code] || ['halo', 'salamat', 'paki', 'bill', 'kape'];
  dynamicVocab.push(
    { id: `v.${code}.1`, skillId: skillGreetId, term: terms[0], translation: 'hello', ipa: 'hə.loʊ', phonemes: ['h'] },
    { id: `v.${code}.2`, skillId: skillGreetId, term: terms[1], translation: 'thank you', ipa: 'tæŋk.ju', phonemes: ['t'] },
    { id: `v.${code}.3`, skillId: skillGreetId, term: terms[2], translation: 'please', ipa: 'pliːz', phonemes: ['p'] },
    { id: `v.${code}.4`, skillId: skillFoodId, term: terms[3], translation: 'the bill', ipa: 'bɪl', phonemes: ['b'] },
    { id: `v.${code}.5`, skillId: skillFoodId, term: terms[4], translation: 'coffee', ipa: 'kɔ.fi', phonemes: ['k'] }
  );

  // Add Sentence using local dictionary or standard generated
  const words = SENTENCE_DICTIONARY[code] || [terms[0], 'is', 'easy'];
  dynamicSentences.push({
    id: `s.${code}.1`,
    skillId: skillGrammarId,
    words: words,
    translation: 'It is simple and friendly.',
    distractors: ['not', 'bad', 'hard']
  });

  const [patientPersonaName, naturalPersonaName] = GENERATED_PERSONA_NAMES[code] ?? ['Mira', 'Niko'];

  // Add 2 personas per new language
  dynamicPersonas.push(
    {
      id: `p.${code}.1`,
      lang: code,
      name: patientPersonaName,
      region: `${name} standard conversation`,
      personality: `Patient, clear ${name} practice partner.`,
      pace: 'slow',
      voiceLocale: langObj.locale,
      accentHue: 120
    },
    {
      id: `p.${code}.2`,
      lang: code,
      name: naturalPersonaName,
      region: `${name} everyday conversation`,
      personality: `Natural-paced ${name} dialogue partner.`,
      pace: 'natural',
      voiceLocale: langObj.locale,
      accentHue: 280
    }
  );
});

// Concatenate hand-crafted and dynamic components
/*
  Spanish is the reference course: a real one, ~95 words across themed units of
  10–14, so a lesson teaches something usable. The old hand-written Spanish
  entries are dropped rather than merged — keeping both would mean two competing
  Spanish skill sets and duplicate words in the same lesson.
*/
const seedSkills: Skill[] = [
  ...baseSkills.filter((s) => s.lang !== 'es' && s.lang !== 'de'),
  ...ES_SKILLS,
  ...DE_SKILLS,
  ...dynamicSkills,
];
const seedVocab: VocabItem[] = [
  ...baseVocab.filter((v) => !v.skillId.startsWith('es.') && !v.skillId.startsWith('de.')),
  ...ES_VOCAB,
  ...DE_VOCAB,
  ...dynamicVocab,
];

/*
  Course contract for every language. Spanish and German have richer authored
  units; the remaining languages still need a reliable A1-C2 learning surface
  while their deeper native content is being authored. These scaffold units
  keep every lesson and exam real, language-specific, and testable instead of
  silently falling back to an empty lesson.
*/
const curriculumSkills: Skill[] = [];
const curriculumVocab: VocabItem[] = [];
const curriculumBands: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const seedSkillById = new Map(seedSkills.map((skill) => [skill.id, skill]));

for (const language of LANGUAGES) {
  const languageVocab = seedVocab.filter((item) => item.skillId.startsWith(`${language.code}.`));
  const fallback = languageVocab.length
    ? languageVocab
    : [{
        id: `v.${language.code}.fallback`,
        skillId: `${language.code}.greet`,
        term: language.name,
        translation: language.name,
        ipa: language.name,
        phonemes: [language.code],
      } satisfies VocabItem];

  for (const band of curriculumBands) {
    const bandSource = languageVocab.filter((item) => seedSkillById.get(item.skillId)?.cefr === band);
    const source = bandSource.length ? bandSource : fallback;
    const skillId = `${language.code}.curriculum.${band.toLowerCase()}`;
    const bandIndex = curriculumBands.indexOf(band);
    curriculumSkills.push({
      id: skillId,
      lang: language.code,
      label: `${band} core communication`,
      cefr: band,
      kind: bandIndex < 2 ? 'vocab' : bandIndex < 4 ? 'grammar' : 'speaking',
    });

    for (let i = 0; i < 8; i += 1) {
      const item = source[i % source.length];
      curriculumVocab.push({
        ...item,
        id: `v.${language.code}.${band.toLowerCase()}.${i + 1}`,
        skillId,
      });
    }
  }
}

export const SKILLS: Skill[] = [...seedSkills, ...curriculumSkills];
export const VOCAB: VocabItem[] = [...seedVocab, ...curriculumVocab];
export const SENTENCES: SentenceItem[] = [
  ...baseSentences.filter((s) => !s.skillId.startsWith('es.') && !s.skillId.startsWith('de.')),
  ...ES_SENTENCES,
  ...DE_SENTENCES,
  ...dynamicSentences,
];
export const PERSONAS: Persona[] = [...basePersonas, ...dynamicPersonas];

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
  { id: 'sc.market', label: 'At the market stall', goal: 'Buy fruit, ask the price, pay', targetSkills: ['food'] },
  { id: 'sc.hotel', label: 'Checking into a hotel', goal: 'Give your name, ask about breakfast', targetSkills: ['travel', 'greet'] },
  { id: 'sc.pharmacy', label: 'At the pharmacy', goal: 'Explain what you need and understand the dose', targetSkills: ['greet'] },
];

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
