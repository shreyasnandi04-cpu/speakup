import type { Skill, VocabItem, SentenceItem } from './content';

/**
 * German course content.
 *
 * A real beginner course, same shape as the Spanish one: themed units of
 * ~10–13 words so a single lesson teaches something usable. Replaces the four
 * placeholder German entries that made the whole language a single-node path.
 */

export const DE_SKILLS: Skill[] = [
  // ── Practical vocabulary units (each ≈ one level) ──
  { id: 'de.u1', lang: 'de', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u2', lang: 'de', label: 'People & introductions', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u3', lang: 'de', label: 'Numbers & time', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u4', lang: 'de', label: 'Food & drink', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u5', lang: 'de', label: 'Ordering out', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u6', lang: 'de', label: 'Getting around', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u7', lang: 'de', label: 'Home & everyday objects', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u8', lang: 'de', label: 'Feelings & states', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u13', lang: 'de', label: 'Days, months & telling time', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u14', lang: 'de', label: 'Weather & seasons', cefr: 'A1', kind: 'vocab' },
  { id: 'de.u15', lang: 'de', label: 'Shopping, colours & clothes', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u16', lang: 'de', label: 'Work & daily routine', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u17', lang: 'de', label: 'Body & health', cefr: 'A2', kind: 'vocab' },
  { id: 'de.u18', lang: 'de', label: 'Everyday verbs', cefr: 'A2', kind: 'vocab' },
  // ── Grammar & pronunciation (taught with sentences, sit at the top floors) ──
  { id: 'de.u9', lang: 'de', label: 'Accusative & articles', cefr: 'A2', kind: 'grammar' },
  { id: 'de.u10', lang: 'de', label: 'Verb-second word order', cefr: 'A2', kind: 'grammar' },
  { id: 'de.u11', lang: 'de', label: 'Perfect tense', cefr: 'B1', kind: 'grammar' },
  { id: 'de.u12', lang: 'de', label: 'Umlauts ö / ü & ch', cefr: 'A2', kind: 'phonology' },
];

const v = (
  id: string,
  skillId: string,
  term: string,
  translation: string,
  ipa: string,
  phonemes: string[],
): VocabItem => ({ id, skillId, term, translation, ipa, phonemes });

export const DE_VOCAB: VocabItem[] = [
  // ── Unit 1: Greetings & courtesy ──
  v('de1.1', 'de.u1', 'hallo', 'hello', 'ˈhalo', ['h', 'a', 'l', 'o']),
  v('de1.2', 'de.u1', 'guten Morgen', 'good morning', 'ˈɡuːtn̩ ˈmɔʁɡn̩', ['ɡ', 'uː', 't', 'm', 'ɔ', 'ʁ', 'ɡ']),
  v('de1.3', 'de.u1', 'guten Tag', 'good day', 'ˈɡuːtn̩ taːk', ['ɡ', 'uː', 't', 'aː', 'k']),
  v('de1.4', 'de.u1', 'guten Abend', 'good evening', 'ˈɡuːtn̩ ˈaːbn̩t', ['aː', 'b', 'n̩', 't']),
  v('de1.5', 'de.u1', 'tschüss', 'bye', 'tʃʏs', ['tʃ', 'ʏ', 's']),
  v('de1.6', 'de.u1', 'auf Wiedersehen', 'goodbye', 'aʊf ˈviːdɐˌzeːən', ['aʊ', 'f', 'v', 'iː', 'd', 'ɐ']),
  v('de1.7', 'de.u1', 'bitte', 'please', 'ˈbɪtə', ['b', 'ɪ', 't', 'ə']),
  v('de1.8', 'de.u1', 'danke', 'thank you', 'ˈdaŋkə', ['d', 'a', 'ŋ', 'k', 'ə']),
  v('de1.9', 'de.u1', 'gern geschehen', "you're welcome", 'ɡɛʁn ɡəˈʃeːən', ['ɡ', 'ɛ', 'ʁ', 'n']),
  v('de1.10', 'de.u1', 'entschuldigung', 'excuse me / sorry', 'ɛntˈʃʊldɪɡʊŋ', ['ɛ', 'n', 't', 'ʃ', 'ʊ', 'l', 'd']),
  v('de1.11', 'de.u1', 'ja', 'yes', 'jaː', ['j', 'aː']),
  v('de1.12', 'de.u1', 'nein', 'no', 'naɪn', ['n', 'aɪ', 'n']),

  // ── Unit 2: People & introductions ──
  v('de2.1', 'de.u2', 'ich heiße', 'my name is', 'ɪç ˈhaɪsə', ['ɪ', 'ç', 'h', 'aɪ', 's', 'ə']),
  v('de2.2', 'de.u2', 'wie heißt du?', "what's your name?", 'viː haɪst duː', ['v', 'iː', 'h', 'aɪ', 's', 't']),
  v('de2.3', 'de.u2', 'freut mich', 'nice to meet you', 'fʁɔʏt mɪç', ['f', 'ʁ', 'ɔʏ', 't', 'm', 'ɪ', 'ç']),
  v('de2.4', 'de.u2', 'der Mann', 'the man', 'deːɐ̯ man', ['d', 'eː', 'm', 'a', 'n']),
  v('de2.5', 'de.u2', 'die Frau', 'the woman', 'diː fʁaʊ', ['d', 'iː', 'f', 'ʁ', 'aʊ']),
  v('de2.6', 'de.u2', 'der Freund', 'the friend', 'deːɐ̯ fʁɔʏnt', ['f', 'ʁ', 'ɔʏ', 'n', 't']),
  v('de2.7', 'de.u2', 'die Familie', 'the family', 'diː faˈmiːli̯ə', ['f', 'a', 'm', 'iː', 'l']),
  v('de2.8', 'de.u2', 'die Mutter', 'the mother', 'diː ˈmʊtɐ', ['m', 'ʊ', 't', 'ɐ']),
  v('de2.9', 'de.u2', 'der Vater', 'the father', 'deːɐ̯ ˈfaːtɐ', ['f', 'aː', 't', 'ɐ']),
  v('de2.10', 'de.u2', 'die Schwester', 'the sister', 'diː ˈʃvɛstɐ', ['ʃ', 'v', 'ɛ', 's', 't', 'ɐ']),
  v('de2.11', 'de.u2', 'der Bruder', 'the brother', 'deːɐ̯ ˈbʁuːdɐ', ['b', 'ʁ', 'uː', 'd', 'ɐ']),
  v('de2.12', 'de.u2', 'woher kommst du?', 'where are you from?', 'voˈheːɐ̯ kɔmst duː', ['v', 'o', 'h', 'eː']),

  // ── Unit 3: Numbers & time ──
  v('de3.1', 'de.u3', 'eins', 'one', 'aɪns', ['aɪ', 'n', 's']),
  v('de3.2', 'de.u3', 'zwei', 'two', 'tsvaɪ', ['ts', 'v', 'aɪ']),
  v('de3.3', 'de.u3', 'drei', 'three', 'dʁaɪ', ['d', 'ʁ', 'aɪ']),
  v('de3.4', 'de.u3', 'vier', 'four', 'fiːɐ̯', ['f', 'iː', 'ɐ']),
  v('de3.5', 'de.u3', 'fünf', 'five', 'fʏnf', ['f', 'ʏ', 'n', 'f']),
  v('de3.6', 'de.u3', 'zehn', 'ten', 'tseːn', ['ts', 'eː', 'n']),
  v('de3.7', 'de.u3', 'heute', 'today', 'ˈhɔʏtə', ['h', 'ɔʏ', 't', 'ə']),
  v('de3.8', 'de.u3', 'morgen', 'tomorrow', 'ˈmɔʁɡn̩', ['m', 'ɔ', 'ʁ', 'ɡ', 'n̩']),
  v('de3.9', 'de.u3', 'gestern', 'yesterday', 'ˈɡɛstɐn', ['ɡ', 'ɛ', 's', 't', 'ɐ', 'n']),
  v('de3.10', 'de.u3', 'die Uhr', 'the clock / time', 'diː uːɐ̯', ['uː', 'ɐ']),
  v('de3.11', 'de.u3', 'die Woche', 'the week', 'diː ˈvɔxə', ['v', 'ɔ', 'x', 'ə']),
  v('de3.12', 'de.u3', 'jetzt', 'now', 'jɛtst', ['j', 'ɛ', 'ts', 't']),

  // ── Unit 4: Food & drink ──
  v('de4.1', 'de.u4', 'das Wasser', 'the water', 'das ˈvasɐ', ['v', 'a', 's', 'ɐ']),
  v('de4.2', 'de.u4', 'der Kaffee', 'the coffee', 'deːɐ̯ ˈkafeː', ['k', 'a', 'f', 'eː']),
  v('de4.3', 'de.u4', 'das Brot', 'the bread', 'das bʁoːt', ['b', 'ʁ', 'oː', 't']),
  v('de4.4', 'de.u4', 'die Milch', 'the milk', 'diː mɪlç', ['m', 'ɪ', 'l', 'ç']),
  v('de4.5', 'de.u4', 'der Käse', 'the cheese', 'deːɐ̯ ˈkɛːzə', ['k', 'ɛː', 'z', 'ə']),
  v('de4.6', 'de.u4', 'das Fleisch', 'the meat', 'das flaɪʃ', ['f', 'l', 'aɪ', 'ʃ']),
  v('de4.7', 'de.u4', 'der Fisch', 'the fish', 'deːɐ̯ fɪʃ', ['f', 'ɪ', 'ʃ']),
  v('de4.8', 'de.u4', 'der Apfel', 'the apple', 'deːɐ̯ ˈapfl̩', ['a', 'p', 'f', 'l̩']),
  v('de4.9', 'de.u4', 'das Frühstück', 'breakfast', 'das ˈfʁyːʃtʏk', ['f', 'ʁ', 'yː', 'ʃ', 't', 'ʏ', 'k']),
  v('de4.10', 'de.u4', 'das Mittagessen', 'lunch', 'das ˈmɪtaːkˌʔɛsn̩', ['m', 'ɪ', 't', 'aː', 'k']),
  v('de4.11', 'de.u4', 'das Abendessen', 'dinner', 'das ˈaːbn̩tˌʔɛsn̩', ['aː', 'b', 'n̩', 't']),
  v('de4.12', 'de.u4', 'das Bier', 'the beer', 'das biːɐ̯', ['b', 'iː', 'ɐ']),

  // ── Unit 5: Ordering out ──
  v('de5.1', 'de.u5', 'ich möchte', "I'd like", 'ɪç ˈmœçtə', ['ɪ', 'ç', 'm', 'œ', 'ç', 't', 'ə']),
  v('de5.2', 'de.u5', 'die Rechnung', 'the bill', 'diː ˈʁɛçnʊŋ', ['ʁ', 'ɛ', 'ç', 'n', 'ʊ', 'ŋ']),
  v('de5.3', 'de.u5', 'zum Mitnehmen', 'to take away', 'tsʊm ˈmɪtˌneːmən', ['ts', 'ʊ', 'm', 'm', 'ɪ', 't']),
  v('de5.4', 'de.u5', 'der Tisch', 'the table', 'deːɐ̯ tɪʃ', ['t', 'ɪ', 'ʃ']),
  v('de5.5', 'de.u5', 'die Speisekarte', 'the menu', 'diː ˈʃpaɪzəˌkaʁtə', ['ʃ', 'p', 'aɪ', 'z', 'ə']),
  v('de5.6', 'de.u5', 'lecker', 'tasty', 'ˈlɛkɐ', ['l', 'ɛ', 'k', 'ɐ']),
  v('de5.7', 'de.u5', 'noch einmal', 'again', 'nɔx ˈaɪnmaːl', ['n', 'ɔ', 'x', 'aɪ', 'n']),
  v('de5.8', 'de.u5', 'wie viel kostet das?', 'how much is it?', 'viː fiːl ˈkɔstət das', ['v', 'iː', 'f', 'iː', 'l']),
  v('de5.9', 'de.u5', 'der Kellner', 'the waiter', 'deːɐ̯ ˈkɛlnɐ', ['k', 'ɛ', 'l', 'n', 'ɐ']),
  v('de5.10', 'de.u5', 'das Trinkgeld', 'the tip', 'das ˈtʁɪŋkɡɛlt', ['t', 'ʁ', 'ɪ', 'ŋ', 'k']),

  // ── Unit 6: Getting around ──
  v('de6.1', 'de.u6', 'die Straße', 'the street', 'diː ˈʃtʁaːsə', ['ʃ', 't', 'ʁ', 'aː', 's', 'ə']),
  v('de6.2', 'de.u6', 'die Haltestelle', 'the stop', 'diː ˈhaltəˌʃtɛlə', ['h', 'a', 'l', 't', 'ə']),
  v('de6.3', 'de.u6', 'der Zug', 'the train', 'deːɐ̯ tsuːk', ['ts', 'uː', 'k']),
  v('de6.4', 'de.u6', 'der Bus', 'the bus', 'deːɐ̯ bʊs', ['b', 'ʊ', 's']),
  v('de6.5', 'de.u6', 'rechts', 'right', 'ʁɛçts', ['ʁ', 'ɛ', 'ç', 't', 's']),
  v('de6.6', 'de.u6', 'links', 'left', 'lɪŋks', ['l', 'ɪ', 'ŋ', 'k', 's']),
  v('de6.7', 'de.u6', 'geradeaus', 'straight ahead', 'ɡəˈʁaːdəˌʔaʊs', ['ɡ', 'ʁ', 'aː', 'd', 'aʊ', 's']),
  v('de6.8', 'de.u6', 'nah', 'near', 'naː', ['n', 'aː']),
  v('de6.9', 'de.u6', 'weit', 'far', 'vaɪt', ['v', 'aɪ', 't']),
  v('de6.10', 'de.u6', 'wo ist das?', 'where is it?', 'voː ɪst das', ['v', 'oː', 'ɪ', 's', 't']),
  v('de6.11', 'de.u6', 'der Flughafen', 'the airport', 'deːɐ̯ ˈfluːkˌhaːfn̩', ['f', 'l', 'uː', 'k']),
  v('de6.12', 'de.u6', 'sich verlaufen', 'to get lost', 'zɪç fɛɐ̯ˈlaʊfn̩', ['f', 'ɛ', 'ɐ', 'l', 'aʊ']),

  // ── Unit 7: Home & everyday objects ──
  v('de7.1', 'de.u7', 'das Haus', 'the house', 'das haʊs', ['h', 'aʊ', 's']),
  v('de7.2', 'de.u7', 'die Tür', 'the door', 'diː tyːɐ̯', ['t', 'yː', 'ɐ']),
  v('de7.3', 'de.u7', 'das Fenster', 'the window', 'das ˈfɛnstɐ', ['f', 'ɛ', 'n', 's', 't', 'ɐ']),
  v('de7.4', 'de.u7', 'der Stuhl', 'the chair', 'deːɐ̯ ʃtuːl', ['ʃ', 't', 'uː', 'l']),
  v('de7.5', 'de.u7', 'das Bett', 'the bed', 'das bɛt', ['b', 'ɛ', 't']),
  v('de7.6', 'de.u7', 'das Buch', 'the book', 'das buːx', ['b', 'uː', 'x']),
  v('de7.7', 'de.u7', 'das Handy', 'the phone', 'das ˈhɛndi', ['h', 'ɛ', 'n', 'd', 'i']),
  v('de7.8', 'de.u7', 'der Schlüssel', 'the key', 'deːɐ̯ ˈʃlʏsl̩', ['ʃ', 'l', 'ʏ', 's', 'l̩']),
  v('de7.9', 'de.u7', 'das Geld', 'the money', 'das ɡɛlt', ['ɡ', 'ɛ', 'l', 't']),
  v('de7.10', 'de.u7', 'die Kleidung', 'the clothes', 'diː ˈklaɪdʊŋ', ['k', 'l', 'aɪ', 'd', 'ʊ', 'ŋ']),

  // ── Unit 8: Feelings & states ──
  v('de8.1', 'de.u8', 'gut', 'good / well', 'ɡuːt', ['ɡ', 'uː', 't']),
  v('de8.2', 'de.u8', 'schlecht', 'bad', 'ʃlɛçt', ['ʃ', 'l', 'ɛ', 'ç', 't']),
  v('de8.3', 'de.u8', 'müde', 'tired', 'ˈmyːdə', ['m', 'yː', 'd', 'ə']),
  v('de8.4', 'de.u8', 'glücklich', 'happy', 'ˈɡlʏklɪç', ['ɡ', 'l', 'ʏ', 'k', 'l', 'ɪ', 'ç']),
  v('de8.5', 'de.u8', 'traurig', 'sad', 'ˈtʁaʊʁɪç', ['t', 'ʁ', 'aʊ', 'ʁ', 'ɪ', 'ç']),
  v('de8.6', 'de.u8', 'krank', 'ill', 'kʁaŋk', ['k', 'ʁ', 'a', 'ŋ', 'k']),
  v('de8.7', 'de.u8', 'ich habe Hunger', "I'm hungry", 'ɪç ˈhaːbə ˈhʊŋɐ', ['h', 'ʊ', 'ŋ', 'ɐ']),
  v('de8.8', 'de.u8', 'ich habe Durst', "I'm thirsty", 'ɪç ˈhaːbə dʊʁst', ['d', 'ʊ', 'ʁ', 's', 't']),
  v('de8.9', 'de.u8', 'mir ist kalt', "I'm cold", 'miːɐ̯ ɪst kalt', ['k', 'a', 'l', 't']),
  v('de8.10', 'de.u8', 'mir ist warm', "I'm warm", 'miːɐ̯ ɪst vaʁm', ['v', 'a', 'ʁ', 'm']),

  // ── Unit 13: Days, months & telling time ──
  v('de13.1', 'de.u13', 'Montag', 'Monday', 'ˈmoːntaːk', ['m', 'oː', 'n', 't', 'aː', 'k']),
  v('de13.2', 'de.u13', 'Dienstag', 'Tuesday', 'ˈdiːnstaːk', ['d', 'iː', 'n', 's', 't', 'aː', 'k']),
  v('de13.3', 'de.u13', 'Mittwoch', 'Wednesday', 'ˈmɪtvɔx', ['m', 'ɪ', 't', 'v', 'ɔ', 'x']),
  v('de13.4', 'de.u13', 'Donnerstag', 'Thursday', 'ˈdɔnɐstaːk', ['d', 'ɔ', 'n', 'ɐ', 's', 't', 'aː', 'k']),
  v('de13.5', 'de.u13', 'Freitag', 'Friday', 'ˈfʁaɪtaːk', ['f', 'ʁ', 'aɪ', 't', 'aː', 'k']),
  v('de13.6', 'de.u13', 'Samstag', 'Saturday', 'ˈzamstaːk', ['z', 'a', 'm', 's', 't', 'aː', 'k']),
  v('de13.7', 'de.u13', 'Sonntag', 'Sunday', 'ˈzɔntaːk', ['z', 'ɔ', 'n', 't', 'aː', 'k']),
  v('de13.8', 'de.u13', 'der Monat', 'the month', 'deːɐ̯ ˈmoːnat', ['m', 'oː', 'n', 'a', 't']),
  v('de13.9', 'de.u13', 'das Jahr', 'the year', 'das jaːɐ̯', ['j', 'aː', 'ɐ']),
  v('de13.10', 'de.u13', 'die Stunde', 'the hour', 'diː ˈʃtʊndə', ['ʃ', 't', 'ʊ', 'n', 'd', 'ə']),
  v('de13.11', 'de.u13', 'wie spät ist es?', 'what time is it?', 'viː ʃpɛːt ɪst ɛs', ['ʃ', 'p', 'ɛː', 't']),
  v('de13.12', 'de.u13', 'der Feiertag', 'the holiday', 'deːɐ̯ ˈfaɪɐtaːk', ['f', 'aɪ', 'ɐ', 't', 'aː', 'k']),

  // ── Unit 14: Weather & seasons ──
  v('de14.1', 'de.u14', 'das Wetter', 'the weather', 'das ˈvɛtɐ', ['v', 'ɛ', 't', 'ɐ']),
  v('de14.2', 'de.u14', 'die Sonne', 'the sun', 'diː ˈzɔnə', ['z', 'ɔ', 'n', 'ə']),
  v('de14.3', 'de.u14', 'der Regen', 'the rain', 'deːɐ̯ ˈʁeːɡn̩', ['ʁ', 'eː', 'ɡ', 'n̩']),
  v('de14.4', 'de.u14', 'der Schnee', 'the snow', 'deːɐ̯ ʃneː', ['ʃ', 'n', 'eː']),
  v('de14.5', 'de.u14', 'der Wind', 'the wind', 'deːɐ̯ vɪnt', ['v', 'ɪ', 'n', 't']),
  v('de14.6', 'de.u14', 'heiß', 'hot', 'haɪs', ['h', 'aɪ', 's']),
  v('de14.7', 'de.u14', 'kalt', 'cold', 'kalt', ['k', 'a', 'l', 't']),
  v('de14.8', 'de.u14', 'der Frühling', 'spring', 'deːɐ̯ ˈfʁyːlɪŋ', ['f', 'ʁ', 'yː', 'l', 'ɪ', 'ŋ']),
  v('de14.9', 'de.u14', 'der Sommer', 'summer', 'deːɐ̯ ˈzɔmɐ', ['z', 'ɔ', 'm', 'ɐ']),
  v('de14.10', 'de.u14', 'der Herbst', 'autumn', 'deːɐ̯ hɛʁpst', ['h', 'ɛ', 'ʁ', 'p', 's', 't']),
  v('de14.11', 'de.u14', 'der Winter', 'winter', 'deːɐ̯ ˈvɪntɐ', ['v', 'ɪ', 'n', 't', 'ɐ']),
  v('de14.12', 'de.u14', 'die Wolke', 'the cloud', 'diː ˈvɔlkə', ['v', 'ɔ', 'l', 'k', 'ə']),

  // ── Unit 15: Shopping, colours & clothes ──
  v('de15.1', 'de.u15', 'kaufen', 'to buy', 'ˈkaʊfn̩', ['k', 'aʊ', 'f', 'n̩']),
  v('de15.2', 'de.u15', 'das Geschäft', 'the shop', 'das ɡəˈʃɛft', ['ɡ', 'ə', 'ʃ', 'ɛ', 'f', 't']),
  v('de15.3', 'de.u15', 'teuer', 'expensive', 'ˈtɔʏɐ', ['t', 'ɔʏ', 'ɐ']),
  v('de15.4', 'de.u15', 'billig', 'cheap', 'ˈbɪlɪç', ['b', 'ɪ', 'l', 'ɪ', 'ç']),
  v('de15.5', 'de.u15', 'die Farbe', 'the colour', 'diː ˈfaʁbə', ['f', 'a', 'ʁ', 'b', 'ə']),
  v('de15.6', 'de.u15', 'rot', 'red', 'ʁoːt', ['ʁ', 'oː', 't']),
  v('de15.7', 'de.u15', 'blau', 'blue', 'blaʊ', ['b', 'l', 'aʊ']),
  v('de15.8', 'de.u15', 'gelb', 'yellow', 'ɡɛlp', ['ɡ', 'ɛ', 'l', 'p']),
  v('de15.9', 'de.u15', 'schwarz', 'black', 'ʃvaʁts', ['ʃ', 'v', 'a', 'ʁ', 'ts']),
  v('de15.10', 'de.u15', 'das Hemd', 'the shirt', 'das hɛmt', ['h', 'ɛ', 'm', 't']),
  v('de15.11', 'de.u15', 'die Schuhe', 'the shoes', 'diː ˈʃuːə', ['ʃ', 'uː', 'ə']),
  v('de15.12', 'de.u15', 'die Größe', 'the size', 'diː ˈɡʁøːsə', ['ɡ', 'ʁ', 'øː', 's', 'ə']),

  // ── Unit 16: Work & daily routine ──
  v('de16.1', 'de.u16', 'die Arbeit', 'the work', 'diː ˈaʁbaɪt', ['a', 'ʁ', 'b', 'aɪ', 't']),
  v('de16.2', 'de.u16', 'arbeiten', 'to work', 'ˈaʁbaɪtn̩', ['a', 'ʁ', 'b', 'aɪ', 't', 'n̩']),
  v('de16.3', 'de.u16', 'der Beruf', 'the profession', 'deːɐ̯ bəˈʁuːf', ['b', 'ə', 'ʁ', 'uː', 'f']),
  v('de16.4', 'de.u16', 'das Büro', 'the office', 'das byˈʁoː', ['b', 'y', 'ʁ', 'oː']),
  v('de16.5', 'de.u16', 'der Termin', 'the appointment', 'deːɐ̯ tɛʁˈmiːn', ['t', 'ɛ', 'ʁ', 'm', 'iː', 'n']),
  v('de16.6', 'de.u16', 'der Kollege', 'the colleague', 'deːɐ̯ kɔˈleːɡə', ['k', 'ɔ', 'l', 'eː', 'ɡ', 'ə']),
  v('de16.7', 'de.u16', 'aufstehen', 'to get up', 'ˈaʊfʃteːən', ['aʊ', 'f', 'ʃ', 't', 'eː', 'n']),
  v('de16.8', 'de.u16', 'früh', 'early', 'fʁyː', ['f', 'ʁ', 'yː']),
  v('de16.9', 'de.u16', 'spät', 'late', 'ʃpɛːt', ['ʃ', 'p', 'ɛː', 't']),
  v('de16.10', 'de.u16', 'der Feierabend', 'end of the workday', 'deːɐ̯ ˈfaɪɐˌʔaːbn̩t', ['f', 'aɪ', 'ɐ', 'aː', 'b']),
  v('de16.11', 'de.u16', 'die Besprechung', 'the meeting', 'diː bəˈʃpʁɛçʊŋ', ['b', 'ə', 'ʃ', 'p', 'ʁ', 'ɛ', 'ç']),
  v('de16.12', 'de.u16', 'verdienen', 'to earn', 'fɛɐ̯ˈdiːnən', ['f', 'ɛ', 'ɐ', 'd', 'iː', 'n']),

  // ── Unit 17: Body & health ──
  v('de17.1', 'de.u17', 'der Kopf', 'the head', 'deːɐ̯ kɔpf', ['k', 'ɔ', 'p', 'f']),
  v('de17.2', 'de.u17', 'die Hand', 'the hand', 'diː hant', ['h', 'a', 'n', 't']),
  v('de17.3', 'de.u17', 'der Bauch', 'the belly', 'deːɐ̯ baʊx', ['b', 'aʊ', 'x']),
  v('de17.4', 'de.u17', 'das Auge', 'the eye', 'das ˈaʊɡə', ['aʊ', 'ɡ', 'ə']),
  v('de17.5', 'de.u17', 'der Rücken', 'the back', 'deːɐ̯ ˈʁʏkn̩', ['ʁ', 'ʏ', 'k', 'n̩']),
  v('de17.6', 'de.u17', 'der Arzt', 'the doctor', 'deːɐ̯ aːɐ̯tst', ['aː', 'ɐ', 'ts', 't']),
  v('de17.7', 'de.u17', 'die Apotheke', 'the pharmacy', 'diː apoˈteːkə', ['a', 'p', 'o', 't', 'eː', 'k', 'ə']),
  v('de17.8', 'de.u17', 'das Medikament', 'the medicine', 'das medikaˈmɛnt', ['m', 'e', 'd', 'i', 'k', 'a', 'm', 'ɛ', 'n', 't']),
  v('de17.9', 'de.u17', 'es tut weh', 'it hurts', 'ɛs tuːt veː', ['t', 'uː', 't', 'v', 'eː']),
  v('de17.10', 'de.u17', 'gesund', 'healthy', 'ɡəˈzʊnt', ['ɡ', 'ə', 'z', 'ʊ', 'n', 't']),
  v('de17.11', 'de.u17', 'die Erkältung', 'the cold (illness)', 'diː ɛɐ̯ˈkɛltʊŋ', ['ɛ', 'ɐ', 'k', 'ɛ', 'l', 't', 'ʊ', 'ŋ']),
  v('de17.12', 'de.u17', 'das Krankenhaus', 'the hospital', 'das ˈkʁaŋkn̩ˌhaʊs', ['k', 'ʁ', 'a', 'ŋ', 'k', 'n̩', 'h', 'aʊ', 's']),

  // ── Unit 18: Everyday verbs ──
  v('de18.1', 'de.u18', 'gehen', 'to go', 'ˈɡeːən', ['ɡ', 'eː', 'ə', 'n']),
  v('de18.2', 'de.u18', 'kommen', 'to come', 'ˈkɔmən', ['k', 'ɔ', 'm', 'ə', 'n']),
  v('de18.3', 'de.u18', 'machen', 'to do / make', 'ˈmaxn̩', ['m', 'a', 'x', 'n̩']),
  v('de18.4', 'de.u18', 'sehen', 'to see', 'ˈzeːən', ['z', 'eː', 'ə', 'n']),
  v('de18.5', 'de.u18', 'sprechen', 'to speak', 'ˈʃpʁɛçn̩', ['ʃ', 'p', 'ʁ', 'ɛ', 'ç', 'n̩']),
  v('de18.6', 'de.u18', 'verstehen', 'to understand', 'fɛɐ̯ˈʃteːən', ['f', 'ɛ', 'ɐ', 'ʃ', 't', 'eː', 'n']),
  v('de18.7', 'de.u18', 'wissen', 'to know', 'ˈvɪsn̩', ['v', 'ɪ', 's', 'n̩']),
  v('de18.8', 'de.u18', 'können', 'can / to be able', 'ˈkœnən', ['k', 'œ', 'n', 'ə', 'n']),
  v('de18.9', 'de.u18', 'müssen', 'must / to have to', 'ˈmʏsn̩', ['m', 'ʏ', 's', 'n̩']),
  v('de18.10', 'de.u18', 'wollen', 'to want', 'ˈvɔlən', ['v', 'ɔ', 'l', 'ə', 'n']),
  v('de18.11', 'de.u18', 'brauchen', 'to need', 'ˈbʁaʊxn̩', ['b', 'ʁ', 'aʊ', 'x', 'n̩']),
  v('de18.12', 'de.u18', 'finden', 'to find', 'ˈfɪndn̩', ['f', 'ɪ', 'n', 'd', 'n̩']),

  // ── Unit 12: pronunciation drills ──
  v('de12.1', 'de.u12', 'schön', 'beautiful', 'ʃøːn', ['ʃ', 'øː', 'n']),
  v('de12.2', 'de.u12', 'grün', 'green', 'ɡʁyːn', ['ɡ', 'ʁ', 'yː', 'n']),
  v('de12.3', 'de.u12', 'über', 'over / about', 'ˈyːbɐ', ['yː', 'b', 'ɐ']),
  v('de12.4', 'de.u12', 'möchten', 'would like', 'ˈmœçtn̩', ['m', 'œ', 'ç', 't']),
  v('de12.5', 'de.u12', 'ich', 'I', 'ɪç', ['ɪ', 'ç']),
  v('de12.6', 'de.u12', 'Buch', 'book', 'buːx', ['b', 'uː', 'x']),
  v('de12.7', 'de.u12', 'nacht', 'night', 'naxt', ['n', 'a', 'x', 't']),
  v('de12.8', 'de.u12', 'Mädchen', 'girl', 'ˈmɛːtçən', ['m', 'ɛː', 't', 'ç', 'ə', 'n']),
];

const st = (
  id: string,
  skillId: string,
  words: string[],
  translation: string,
  distractors: string[],
): SentenceItem => ({ id, skillId, words, translation, distractors });

export const DE_SENTENCES: SentenceItem[] = [
  st('des.1', 'de.u9', ['Ich', 'trinke', 'einen', 'Kaffee'], 'I drink a coffee.', ['ein', 'eine', 'trinkt']),
  st('des.2', 'de.u9', ['Er', 'isst', 'einen', 'Apfel'], 'He eats an apple.', ['ein', 'eine', 'esse']),
  st('des.3', 'de.u9', ['Ich', 'sehe', 'die', 'Frau'], 'I see the woman.', ['der', 'den', 'sieht']),
  st('des.4', 'de.u10', ['Morgen', 'fahre', 'ich', 'nach', 'Berlin'], 'Tomorrow I travel to Berlin.', ['ich', 'fahren', 'zu']),
  st('des.5', 'de.u10', ['Heute', 'gehen', 'wir', 'ins', 'Kino'], 'Today we go to the cinema.', ['gehe', 'geht', 'in']),
  st('des.6', 'de.u10', ['Am', 'Abend', 'lese', 'ich', 'ein', 'Buch'], 'In the evening I read a book.', ['liest', 'lesen', 'eine']),
  st('des.7', 'de.u11', ['Ich', 'habe', 'Brot', 'gekauft'], 'I have bought bread.', ['bin', 'hat', 'kaufe']),
  st('des.8', 'de.u11', ['Wir', 'sind', 'nach', 'Hause', 'gegangen'], 'We went home.', ['haben', 'ist', 'gehen']),
  st('des.9', 'de.u5', ['Ich', 'möchte', 'die', 'Rechnung', 'bitte'], "I'd like the bill please.", ['möchten', 'der', 'danke']),
  st('des.10', 'de.u6', ['Wo', 'ist', 'die', 'Haltestelle'], 'Where is the stop?', ['Wer', 'sind', 'der']),
  st('des.11', 'de.u18', ['Ich', 'kann', 'Deutsch', 'sprechen'], 'I can speak German.', ['kannst', 'spricht', 'muss']),
  st('des.12', 'de.u18', ['Wir', 'müssen', 'jetzt', 'gehen'], 'We have to go now.', ['muss', 'geht', 'kommen']),
  st('des.13', 'de.u16', ['Ich', 'gehe', 'zur', 'Arbeit'], 'I go to work.', ['gehen', 'zum', 'arbeiten']),
  st('des.14', 'de.u13', ['Heute', 'ist', 'Montag'], 'Today is Monday.', ['Morgen', 'Dienstag', 'war']),
  st('des.15', 'de.u15', ['Das', 'Hemd', 'ist', 'zu', 'teuer'], 'The shirt is too expensive.', ['Der', 'billig', 'sehr']),
  st('des.16', 'de.u17', ['Mein', 'Kopf', 'tut', 'weh'], 'My head hurts.', ['Meine', 'Hand', 'gut']),
];
