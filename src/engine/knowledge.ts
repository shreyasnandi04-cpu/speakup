/**
 * Ping's answer bank: hand-written, checked answers to the questions learners
 * actually ask. There is no AI behind Ping, so every reply here is written in
 * advance, which means it is never wrong and works offline on any device.
 *
 * Each entry lists the phrasings it should catch (`ask`), a short answer, an
 * optional example the learner can hear, and related topics to offer next.
 * `lang` is the course it applies to ('any' = every course).
 *
 * Adding an answer: add an entry, keep the answer short and friendly, and give
 * it 3–8 `ask` phrases a learner might type (lowercase; umlauts and ß are
 * folded when matching, so "uber" finds "über").
 */

export type KnowledgeEntry = {
  id: string;
  /** Short title, used for suggestion chips. */
  topic: string;
  lang: 'de' | 'es' | 'any';
  ask: string[];
  answer: string;
  example?: { text: string; translation: string };
  /** Related entry ids to suggest next. */
  next?: string[];
  /** Characters that point here when they appear in the question (before folding). */
  chars?: string[];
  /** Only answer when the classroom server is connected. */
  cloud?: boolean;
};

export const KNOWLEDGE: KnowledgeEntry[] = [
  /* ───────────────────────────── German grammar ───────────────────────────── */
  {
    id: 'de.gender',
    topic: 'der, die, das',
    lang: 'de',
    ask: ['der die das', 'articles', 'article', 'gender', 'genders', 'which article', 'masculine', 'feminine', 'neuter', 'why die', 'why der', 'why das', 'is it die', 'is it der', 'is it das', 'der and die', 'die and das', 'der and das', 'der or die', 'die or das', 'der or das'],
    answer:
      'German nouns are der (masculine), die (feminine) or das (neuter). There is no perfect rule, so learn each noun with its article. A few endings help a lot: -ung, -heit, -keit, -schaft and -ion are always die. -chen and -lein are always das. Days, months and seasons are der.',
    example: { text: 'die Zeitung, das Mädchen, der Montag', translation: 'the newspaper, the girl, Monday' },
    next: ['de.plural', 'de.cases', 'de.capitals'],
  },
  {
    id: 'de.plural',
    topic: 'Plurals',
    lang: 'de',
    ask: ['plural', 'plurals', 'more than one', 'how to make plural', 'die in plural'],
    answer:
      'Good news: every plural uses die, whatever the gender. The bad news: the ending changes from word to word (-e, -er, -n/-en, -s, or none), and some words add an umlaut. Learn the plural with the noun, like "der Hund, die Hunde".',
    example: { text: 'der Hund → die Hunde, das Buch → die Bücher', translation: 'the dog → the dogs, the book → the books' },
    next: ['de.gender', 'de.cases'],
  },
  {
    id: 'de.cases',
    topic: 'The four cases',
    lang: 'de',
    ask: ['cases', 'case', 'nominative', 'genitive', 'akkusativ', 'dativ', 'nominativ', 'genitiv', 'what are cases'],
    answer:
      'Cases show the job a noun does in the sentence. Nominativ is the subject (who does it). Akkusativ is the direct object (what it is done to). Dativ is the indirect object (to or for whom). Genitiv shows ownership, and in speech people often use "von" instead. Mostly the article changes, not the noun.',
    example: { text: 'Der Mann gibt dem Kind einen Ball.', translation: 'The man gives the child a ball.' },
    next: ['de.akk', 'de.dat', 'de.twoway'],
  },
  {
    id: 'de.akk',
    topic: 'Accusative',
    lang: 'de',
    ask: ['accusative', 'akkusativ', 'den or der', 'einen', 'direct object', 'why den'],
    answer:
      'In the Akkusativ only masculine words change: der becomes den, and ein becomes einen. Feminine, neuter and plural stay the same. You need it for the direct object and after words like für, ohne, durch, gegen and um.',
    example: { text: 'Ich sehe den Hund. Ich habe einen Bruder.', translation: 'I see the dog. I have a brother.' },
    next: ['de.dat', 'de.cases'],
  },
  {
    id: 'de.dat',
    topic: 'Dative',
    lang: 'de',
    ask: ['dative', 'dativ', 'dem', 'indirect object', 'mit dem', 'why dem'],
    answer:
      'Dativ articles: der becomes dem, die becomes der, das becomes dem, and plural die becomes den (the noun often adds -n). It is used for the indirect object and always after aus, bei, mit, nach, seit, von and zu.',
    example: { text: 'Ich fahre mit dem Bus zu der Arbeit.', translation: 'I go to work by bus.' },
    next: ['de.akk', 'de.twoway'],
  },
  {
    id: 'de.twoway',
    topic: 'in, an, auf',
    lang: 'de',
    ask: ['two way prepositions', 'in den or im', 'wechselprapositionen', 'in an auf', 'im or in den'],
    answer:
      'Words like in, an, auf, über, unter, vor, hinter, neben and zwischen take two cases. Movement towards a place (wohin?) takes the Akkusativ. Being at a place (wo?) takes the Dativ.',
    example: { text: 'Ich gehe in den Park. Ich bin im Park.', translation: "I'm going into the park. I'm in the park." },
    next: ['de.akk', 'de.dat'],
  },
  {
    id: 'de.wordorder',
    topic: 'Word order',
    lang: 'de',
    ask: ['word order', 'verb second', 'verb position', 'where does the verb go', 'why is the verb', 'sentence order'],
    answer:
      'In a normal German sentence the verb is always the second idea. If you start with something else, like "today", the subject moves after the verb.',
    example: { text: 'Heute gehe ich ins Kino.', translation: "Today I'm going to the cinema." },
    next: ['de.weil', 'de.questions', 'de.separable'],
  },
  {
    id: 'de.weil',
    topic: 'Verb at the end',
    lang: 'de',
    ask: ['weil', 'dass', 'verb at the end', 'verb to the end', 'subordinate clause', 'because sentence', 'wenn'],
    answer:
      'After words like weil (because), dass (that), wenn (if or when) and ob (whether), the verb jumps to the very end of that part of the sentence.',
    example: { text: 'Ich lerne Deutsch, weil ich in Berlin wohne.', translation: 'I learn German because I live in Berlin.' },
    next: ['de.wordorder'],
  },
  {
    id: 'de.separable',
    topic: 'Separable verbs',
    lang: 'de',
    ask: ['separable', 'separable verbs', 'anrufen', 'aufstehen', 'why is an at the end', 'prefix at the end'],
    answer:
      'Some verbs have a prefix that splits off and goes to the end of the sentence: anrufen (to call), aufstehen (to get up), einkaufen (to shop). In the dictionary they look like one word.',
    example: { text: 'Ich rufe dich morgen an.', translation: "I'll call you tomorrow." },
    next: ['de.wordorder', 'de.modal'],
  },
  {
    id: 'de.modal',
    topic: 'can, must, want',
    lang: 'de',
    ask: ['modal verbs', 'modal', 'konnen', 'mussen', 'wollen', 'durfen', 'can i', 'must', 'have to', 'want to'],
    answer:
      'Modal verbs are können (can), müssen (must), wollen (want to), dürfen (may), sollen (should) and mögen (like). The modal verb goes in second place and the main verb goes to the end, unchanged.',
    example: { text: 'Ich kann gut schwimmen.', translation: 'I can swim well.' },
    next: ['de.mochte', 'de.wordorder'],
  },
  {
    id: 'de.mochte',
    topic: '"I would like"',
    lang: 'de',
    ask: ['mochte', 'i would like', "i'd like", 'hatte gern', 'polite request', 'how to order politely'],
    answer:
      'To ask politely, use "Ich möchte…" or "Ich hätte gern…" (I would like…). Both are perfect in a café or shop.',
    example: { text: 'Ich hätte gern einen Kaffee, bitte.', translation: "I'd like a coffee, please." },
    next: ['de.cafe', 'de.please'],
  },
  {
    id: 'de.perfect',
    topic: 'Past tense',
    lang: 'de',
    ask: ['past tense', 'perfect tense', 'perfekt', 'haben or sein', 'praeteritum', 'prateritum', 'yesterday', 'how to talk about the past'],
    answer:
      'In speech, Germans use the Perfekt: haben or sein plus the past participle at the end. Most verbs use haben. Verbs of movement or change, like gehen, fahren, kommen and werden, use sein. Books and news prefer the Präteritum ("ich ging").',
    example: { text: 'Ich habe Pizza gegessen. Ich bin nach Hause gegangen.', translation: 'I ate pizza. I went home.' },
    next: ['de.seinhaben', 'de.wordorder'],
  },
  {
    id: 'de.seinhaben',
    topic: 'sein & haben',
    lang: 'de',
    ask: ['conjugate sein', 'conjugate haben', 'to be in german', 'to have in german', 'sein haben forms', 'forms of sein', 'forms of haben'],
    answer:
      'sein (to be): ich bin, du bist, er/sie/es ist, wir sind, ihr seid, sie/Sie sind. haben (to have): ich habe, du hast, er/sie/es hat, wir haben, ihr habt, sie/Sie haben.',
    example: { text: 'Ich bin müde, aber ich habe Zeit.', translation: "I'm tired, but I have time." },
    next: ['de.present', 'de.perfect'],
  },
  {
    id: 'de.present',
    topic: 'Verb endings',
    lang: 'de',
    ask: ['conjugation', 'conjugate', 'verb endings', 'present tense', 'ich du er', 'how to conjugate'],
    answer:
      'Regular verbs take these endings: ich -e, du -st, er/sie/es -t, wir -en, ihr -t, sie/Sie -en. So spielen becomes ich spiele, du spielst, er spielt.',
    example: { text: 'Ich spiele, du spielst, wir spielen.', translation: 'I play, you play, we play.' },
    next: ['de.seinhaben', 'de.duSie'],
  },
  {
    id: 'de.duSie',
    topic: 'du or Sie',
    lang: 'de',
    ask: ['du or sie', 'du vs sie', 'formal', 'informal', 'polite you', 'siezen', 'duzen'],
    answer:
      'Use du with friends, family, children and other young people. Use Sie (always with a capital S) with strangers, in shops and at work, until they offer du. Sie takes the same verb form as "they".',
    example: { text: 'Wie heißt du? / Wie heißen Sie?', translation: "What's your name? (informal / formal)" },
    next: ['de.introduce', 'de.present'],
  },
  {
    id: 'de.negation',
    topic: 'nicht or kein',
    lang: 'de',
    ask: ['nicht or kein', 'nicht vs kein', 'negation', 'how to say no', 'how to say not', 'keinen'],
    answer:
      'Use kein for nouns that would have "ein" or no article: "Ich habe keinen Hund". Use nicht for everything else: verbs, adjectives, and nouns with der/die/das. kein takes the same endings as ein.',
    example: { text: 'Ich habe keine Zeit. Ich bin nicht müde.', translation: "I don't have time. I'm not tired." },
    next: ['de.akk'],
  },
  {
    id: 'de.questions',
    topic: 'Asking questions',
    lang: 'de',
    ask: ['question words', 'how to ask a question', 'w questions', 'wer was wo', 'yes no question', 'questions'],
    answer:
      'For yes/no questions, put the verb first: "Kommst du heute?". For other questions, start with a question word and the verb comes next: wer (who), was (what), wo (where), woher (from where), wohin (where to), wann (when), warum (why), wie (how), wie viel (how much).',
    example: { text: 'Woher kommst du? Kommst du heute?', translation: 'Where are you from? Are you coming today?' },
    next: ['de.wordorder'],
  },
  {
    id: 'de.capitals',
    topic: 'Capital letters',
    lang: 'de',
    ask: ['capital', 'capitals', 'uppercase', 'big letter', 'why capital', 'capitalised', 'capitalized'],
    answer:
      'Every German noun starts with a capital letter, not just names: der Tisch, die Katze, das Haus. "Sie" (formal you) is capitalised too, but "ich" is not.',
    example: { text: 'Die Katze schläft auf dem Tisch.', translation: 'The cat is sleeping on the table.' },
    next: ['de.gender'],
  },
  {
    id: 'de.adjective',
    topic: 'Adjective endings',
    lang: 'de',
    ask: ['adjective endings', 'adjectives', 'guter or gute', 'adjective ending', 'why guter'],
    answer:
      'Adjectives before a noun take an ending. A simple first rule: after der/die/das, the ending is usually -e or -en. After ein, or no article, the adjective shows the gender itself: ein guter Kaffee (der), ein gutes Buch (das).',
    example: { text: 'der gute Kaffee, ein guter Kaffee', translation: 'the good coffee, a good coffee' },
    next: ['de.gender', 'de.cases'],
  },
  {
    id: 'de.possessive',
    topic: 'my, your, our',
    lang: 'de',
    ask: ['possessive', 'my your', 'mein dein', 'how to say my', 'meine or mein'],
    answer:
      'mein (my), dein (your), sein (his), ihr (her), unser (our), euer (your, plural), ihr (their), Ihr (your, formal). They take the same endings as ein: meine Mutter, mein Vater.',
    example: { text: 'Das ist meine Schwester und mein Bruder.', translation: 'This is my sister and my brother.' },
    next: ['de.gender'],
  },
  {
    id: 'de.esgibt',
    topic: '"There is"',
    lang: 'de',
    ask: ['there is', 'there are', 'es gibt'],
    answer: 'To say "there is" or "there are", use "es gibt" plus the Akkusativ.',
    example: { text: 'Hier gibt es einen Park.', translation: "There's a park here." },
    next: ['de.akk'],
  },
  {
    id: 'de.gern',
    topic: 'Liking things',
    lang: 'de',
    ask: ['gern', 'i like', 'like to', 'mogen', 'how to say i like', 'love doing'],
    answer:
      'To say you like doing something, add gern after the verb: "Ich spiele gern Fußball". To like a thing or person, use mögen: "Ich mag Kaffee". "Lieber" means "prefer", and "am liebsten" means "like most".',
    example: { text: 'Ich lese gern, aber ich mag keinen Tee.', translation: "I like reading, but I don't like tea." },
    next: ['de.modal'],
  },
  {
    id: 'de.numbers',
    topic: 'Numbers',
    lang: 'de',
    ask: ['numbers', 'count', 'counting', 'twenty one', 'how to say numbers', 'einundzwanzig'],
    answer:
      'From 21 on, Germans say the unit first: 21 is einundzwanzig ("one-and-twenty"), 35 is fünfunddreißig. Only 1 is tricky alone: "eins" when counting, "ein" before a noun.',
    example: { text: 'Ich bin einundzwanzig Jahre alt.', translation: "I'm twenty-one years old." },
    next: ['de.time'],
  },
  {
    id: 'de.time',
    topic: 'Telling the time',
    lang: 'de',
    ask: ['time', 'telling time', 'what time is it', 'halb', 'o clock', 'viertel', 'wie spat'],
    answer:
      'Ask "Wie spät ist es?". Careful with "halb": it means half TO the next hour, so "halb acht" is 7:30, not 8:30. Viertel nach drei is 3:15, and Viertel vor drei is 2:45.',
    example: { text: 'Es ist halb acht.', translation: "It's half past seven." },
    next: ['de.numbers', 'de.days'],
  },
  {
    id: 'de.days',
    topic: 'Days & months',
    lang: 'de',
    ask: ['days of the week', 'months', 'monday', 'days', 'weekdays', 'on monday'],
    answer:
      'The days are Montag, Dienstag, Mittwoch, Donnerstag, Freitag, Samstag and Sonntag, all der. Use "am" for days ("am Montag") and "im" for months ("im Mai").',
    example: { text: 'Am Montag habe ich Deutschkurs.', translation: 'On Monday I have German class.' },
    next: ['de.time'],
  },
  {
    id: 'de.man',
    topic: '"man"',
    lang: 'de',
    ask: ['what is man', 'man meaning', 'one does', 'people say'],
    answer: '"man" means people in general ("you" or "one"). It takes the same verb form as er/sie/es.',
    example: { text: 'Hier spricht man Deutsch.', translation: 'German is spoken here.' },
  },

  /* ───────────────────────────── German phrases ───────────────────────────── */
  {
    id: 'de.greetings',
    topic: 'Hello & goodbye',
    lang: 'de',
    ask: ['say hello', 'greetings', 'greet', 'good morning', 'good evening', 'goodbye', 'say bye', 'good night'],
    answer:
      'Hallo works anytime. Guten Morgen is for the morning, Guten Tag for the daytime, Guten Abend for the evening. Goodbye is Tschüss (casual) or Auf Wiedersehen (polite). Gute Nacht is only for bedtime.',
    example: { text: 'Guten Morgen! Tschüss, bis morgen!', translation: 'Good morning! Bye, see you tomorrow!' },
    next: ['de.howareyou', 'de.introduce'],
  },
  {
    id: 'de.howareyou',
    topic: 'How are you?',
    lang: 'de',
    ask: ['how are you', 'wie gehts', "how's it going", 'i am fine', 'im fine'],
    answer:
      'Say "Wie geht\'s?" to friends or "Wie geht es Ihnen?" formally. Answer "Gut, danke!" and ask back with "Und dir?" (or "Und Ihnen?").',
    example: { text: 'Wie geht\'s? – Gut, danke. Und dir?', translation: "How are you? – Good, thanks. And you?" },
    next: ['de.introduce', 'de.greetings'],
  },
  {
    id: 'de.introduce',
    topic: 'Introduce yourself',
    lang: 'de',
    ask: ['introduce myself', 'my name is', 'introduce', 'where i am from', 'i come from', 'i live in', 'say my name'],
    answer:
      'Say "Ich heiße…" (my name is), "Ich komme aus…" (I come from) and "Ich wohne in…" (I live in). To ask: "Wie heißt du?" and "Woher kommst du?".',
    example: { text: 'Ich heiße Alex, ich komme aus Indien und wohne in Berlin.', translation: "My name is Alex, I'm from India and I live in Berlin." },
    next: ['de.duSie', 'de.howareyou'],
  },
  {
    id: 'de.cafe',
    topic: 'Ordering food',
    lang: 'de',
    ask: ['order food', 'ordering', 'restaurant', 'cafe', 'order coffee', 'the bill', 'check please', 'to go', 'take away'],
    answer:
      'Order with "Ich hätte gern…" or "Ich nehme…". Ask for the bill with "Die Rechnung, bitte" or "Zahlen, bitte". Takeaway is "zum Mitnehmen", and eating in is "zum Hieressen".',
    example: { text: 'Ich nehme einen Kaffee zum Mitnehmen, bitte.', translation: "I'll have a coffee to go, please." },
    next: ['de.mochte', 'de.shopping'],
  },
  {
    id: 'de.directions',
    topic: 'Asking the way',
    lang: 'de',
    ask: ['directions', 'ask the way', 'where is', 'lost', 'left right', 'straight ahead', 'how do i get to'],
    answer:
      'Start with "Entschuldigung, wo ist…?" (Excuse me, where is…?). You will hear geradeaus (straight ahead), links (left), rechts (right) and "die zweite Straße" (the second street).',
    example: { text: 'Entschuldigung, wo ist der Bahnhof?', translation: 'Excuse me, where is the train station?' },
    next: ['de.notunderstand'],
  },
  {
    id: 'de.shopping',
    topic: 'Shopping',
    lang: 'de',
    ask: ['shopping', 'how much', 'price', 'cost', 'how much is it', 'buy'],
    answer: 'Ask "Wie viel kostet das?" (How much is that?). To buy it, say "Ich nehme das". "Zu teuer" means too expensive.',
    example: { text: 'Wie viel kostet das? – Fünf Euro.', translation: 'How much is that? – Five euros.' },
    next: ['de.numbers', 'de.cafe'],
  },
  {
    id: 'de.sorry',
    topic: 'Sorry & excuse me',
    lang: 'de',
    ask: ['sorry', 'excuse me', 'apologize', 'apologise', 'entschuldigung', 'es tut mir leid'],
    answer:
      '"Entschuldigung" works both for "excuse me" (getting attention) and a quick "sorry". "Es tut mir leid" is a real apology: I\'m sorry.',
    example: { text: 'Es tut mir leid, ich bin zu spät.', translation: "I'm sorry, I'm late." },
    next: ['de.please'],
  },
  {
    id: 'de.notunderstand',
    topic: "I don't understand",
    lang: 'de',
    ask: ["i don't understand", 'dont understand', 'slower', 'say it again', 'repeat', 'speak slowly', 'do you speak english'],
    answer:
      'Lifesavers: "Ich verstehe nicht" (I don\'t understand), "Noch einmal, bitte" (again, please), "Langsamer, bitte" (slower, please) and "Sprechen Sie Englisch?" (Do you speak English?).',
    example: { text: 'Können Sie das bitte langsamer sagen?', translation: 'Could you say that more slowly, please?' },
    next: ['de.sorry'],
  },
  {
    id: 'de.please',
    topic: 'Please & thank you',
    lang: 'de',
    ask: ['please', 'thank you', 'thanks', "you're welcome", 'bitte meaning', 'danke'],
    answer:
      '"Bitte" means please, but also "you\'re welcome", "here you go" and "pardon?". "Danke" is thanks, and "Danke schön" is thank you very much. "Gern geschehen" is a friendly "you\'re welcome".',
    example: { text: 'Danke schön! – Bitte schön!', translation: "Thank you very much! – You're welcome!" },
    next: ['de.sorry'],
  },
  {
    id: 'de.weather',
    topic: 'Weather',
    lang: 'de',
    ask: ['weather', 'raining', 'sunny', 'cold', 'hot', 'wetter'],
    answer: 'Ask "Wie ist das Wetter?". Answers: "Es regnet" (it\'s raining), "Es ist sonnig" (sunny), "Es ist kalt" (cold) and "Es ist warm" (warm).',
    example: { text: 'Heute ist es kalt und es regnet.', translation: "Today it's cold and raining." },
  },
  {
    id: 'de.help',
    topic: 'Asking for help',
    lang: 'de',
    ask: ['ask for help', 'can you help me', 'help me in german', 'hilfe'],
    answer: 'Politely: "Können Sie mir helfen?" (Can you help me?). "Hilfe!" is only for real emergencies.',
    example: { text: 'Entschuldigung, können Sie mir helfen?', translation: 'Excuse me, can you help me?' },
  },
  {
    id: 'de.love',
    topic: 'I love you',
    lang: 'de',
    ask: ['i love you', 'love you', 'ich liebe dich', 'hab dich lieb'],
    answer:
      '"Ich liebe dich" is romantic love. For friends and family, Germans say "Ich hab dich lieb", which is warm but not romantic.',
    example: { text: 'Ich hab dich lieb, Mama.', translation: 'Love you, Mum.' },
  },
  {
    id: 'de.celebrate',
    topic: 'Birthday & cheers',
    lang: 'de',
    ask: ['happy birthday', 'birthday', 'cheers', 'good luck', 'congratulations'],
    answer: 'Happy birthday is "Alles Gute zum Geburtstag!". Cheers is "Prost!", good luck is "Viel Glück!" and congratulations is "Herzlichen Glückwunsch!".',
    example: { text: 'Alles Gute zum Geburtstag!', translation: 'Happy birthday!' },
  },

  /* ───────────────────────────── German sounds ───────────────────────────── */
  {
    id: 'de.umlaut',
    topic: 'ä, ö, ü',
    lang: 'de',
    chars: ['ä', 'ö', 'ü'],
    ask: ['umlaut', 'umlauts', 'how to say u with dots', 'pronounce u', 'pronounce o', 'dots on letters', 'ä ö ü'],
    answer:
      'ä sounds like the e in "bed". For ö, say "eh" while rounding your lips. For ü, say "ee" while rounding your lips like for "oo". No umlaut keys? Type ae, oe, ue. SpeakUp accepts that.',
    example: { text: 'müde, schön, Mädchen', translation: 'tired, beautiful, girl' },
    next: ['de.ch', 'de.letters'],
  },
  {
    id: 'de.ch',
    topic: 'The "ch" sound',
    lang: 'de',
    ask: ['ch sound', 'pronounce ch', 'ich ach', 'how to say ch'],
    answer:
      'After a, o and u, "ch" is a raspy sound in the back of the throat, as in "Bach". After other vowels it\'s a soft hiss, like a whispered "h" with the tongue high: "ich", "nicht". It is never "k" or the English "ch".',
    example: { text: 'ich, nicht, Buch, acht', translation: 'I, not, book, eight' },
    next: ['de.umlaut', 'de.letters'],
  },
  {
    id: 'de.letters',
    topic: 'Tricky letters',
    lang: 'de',
    ask: ['pronounce w', 'pronounce z', 'pronounce v', 'pronounce j', 'how to pronounce', 'pronunciation', 'letters sound', 'sch', 'sp st'],
    answer:
      'w sounds like English v (Wasser). v usually sounds like f (Vater). z sounds like "ts" (Zeit). j sounds like y (ja). sch is "sh", and at the start of a word sp and st sound like "shp" and "sht" (Sport, Straße).',
    example: { text: 'Wasser, Vater, Zeit, ja, Straße', translation: 'water, father, time, yes, street' },
    next: ['de.eiie', 'de.ch', 'de.umlaut'],
  },
  {
    id: 'de.eiie',
    topic: 'ei or ie',
    lang: 'de',
    ask: ['ei or ie', 'ei vs ie', 'ei sound', 'ie sound'],
    answer: 'Read the second letter in English: "ei" sounds like "eye" (mein, Wein), and "ie" sounds like "ee" (Liebe, Bier).',
    example: { text: 'mein Bier, dein Wein', translation: 'my beer, your wine' },
    next: ['de.letters'],
  },
  {
    id: 'de.eszett',
    topic: 'The letter ß',
    lang: 'de',
    chars: ['ß'],
    ask: ['ß', 'eszett', 'sharp s', 'scharfes s', 'what is ss'],
    answer: 'ß ("Eszett") is just a sharp "ss" sound. It comes after long vowels and ei/au/eu: Straße, heißen, groß. If you can\'t type it, write "ss".',
    example: { text: 'Die Straße ist groß.', translation: 'The street is big.' },
    next: ['de.letters'],
  },

  /* ───────────────────────────── Spanish ───────────────────────────── */
  {
    id: 'es.serestar',
    topic: 'ser or estar',
    lang: 'es',
    ask: ['ser or estar', 'ser vs estar', 'to be', 'estar', 'ser'],
    answer:
      'Both mean "to be". Use ser for what something is: identity, origin, job, character. Use estar for states and locations: how you feel, where something is.',
    example: { text: 'Soy de México, pero estoy en Madrid.', translation: "I'm from Mexico, but I'm in Madrid." },
    next: ['es.gender'],
  },
  {
    id: 'es.gender',
    topic: 'el or la',
    lang: 'es',
    ask: ['el or la', 'gender', 'articles', 'masculine', 'feminine', 'article'],
    answer:
      'Most nouns ending in -o are masculine (el libro) and most ending in -a are feminine (la casa). Watch for exceptions like el día, el problema and la mano. Learn each noun with its article.',
    example: { text: 'el libro, la casa, el día', translation: 'the book, the house, the day' },
    next: ['es.serestar'],
  },
  {
    id: 'es.porpara',
    topic: 'por or para',
    lang: 'es',
    ask: ['por or para', 'por vs para', 'para', 'por'],
    answer:
      'Para points to a goal or destination: for whom, in order to, by a deadline. Por is about the cause, the route or an exchange: because of, through, in exchange for.',
    example: { text: 'Este regalo es para ti. Gracias por todo.', translation: 'This gift is for you. Thanks for everything.' },
  },
  {
    id: 'es.tuusted',
    topic: 'tú or usted',
    lang: 'es',
    ask: ['tu or usted', 'tú vs usted', 'formal', 'informal', 'polite you'],
    answer: 'Use tú with friends and people your age, and usted with strangers, older people and at work. Usted takes the same verb form as él/ella.',
    example: { text: '¿Cómo estás? / ¿Cómo está usted?', translation: 'How are you? (informal / formal)' },
  },
  {
    id: 'es.marks',
    topic: '¿ and ¡',
    lang: 'es',
    ask: ['upside down question mark', 'upside down', '¿', '¡', 'question marks'],
    answer: 'Spanish opens questions and exclamations with an upside-down mark, so you know the tone from the start: ¿…? and ¡…!',
    example: { text: '¿Dónde está el baño? ¡Gracias!', translation: 'Where is the bathroom? Thanks!' },
  },
  {
    id: 'es.rr',
    topic: 'Rolling the r',
    lang: 'es',
    ask: ['roll r', 'rolled r', 'rr', 'trill', 'pronounce r'],
    answer:
      'A single r between vowels is a quick tap, like the "tt" in American "butter". rr, and r at the start of a word, is a trill: relax your tongue tip behind your top teeth and let air flutter it. Practise "pero" (but) against "perro" (dog).',
    example: { text: 'pero, perro', translation: 'but, dog' },
  },

  /* ───────────────────────────── How SpeakUp works ───────────────────────────── */
  {
    id: 'app.xp',
    topic: 'How XP works',
    lang: 'any',
    ask: ['xp', 'experience', 'how do i get xp', 'earn xp', 'why no xp', 'points'],
    answer:
      'In SpeakUp, XP only comes from speaking: +10 for a correct spoken answer, and +3 just for trying. Tapping answers earns no XP, so your rank really means "I can say it". Calls, the Pronunciation Lab and spoken exam answers all count.',
    next: ['app.gems', 'app.levels'],
  },
  {
    id: 'app.gems',
    topic: 'Gems',
    lang: 'any',
    ask: ['gems', 'gem', 'how to get gems', 'what are gems for', 'shop'],
    answer:
      'Every answer earns gems: +5 when you\'re right and +1 when you\'re not. Missions, village errands and the daily chest give extra. Spend them in the shop (tap your gem count), for example on a streak freeze or a full heart refill.',
    next: ['app.hearts', 'app.streak'],
  },
  {
    id: 'app.hearts',
    topic: 'Hearts',
    lang: 'any',
    ask: ['hearts', 'heart', 'lost a heart', 'out of hearts', 'lives', 'refill hearts'],
    answer:
      'You have 5 hearts and lose one for each wrong answer in a lesson. One comes back every 30 minutes, or you can refill all of them for 50 gems. Practice games still work when you\'re out of hearts.',
    next: ['app.gems'],
  },
  {
    id: 'app.streak',
    topic: 'Streaks',
    lang: 'any',
    ask: ['streak', 'day streak', 'lost my streak', 'streak freeze'],
    answer:
      'Your streak counts the days in a row you practise. A streak freeze from the shop protects it if you miss a day. Even one short lesson keeps it alive.',
    next: ['app.gems'],
  },
  {
    id: 'app.exams',
    topic: 'Exams',
    lang: 'any',
    ask: ['exam', 'exams', 'tests', 'test', 'pass mark', 'how do exams work', 'certification', 'locked exam'],
    answer:
      'There is one exam per level, A1 to C2. It opens when you finish that level\'s lessons, and it grades reading, listening, writing and speaking separately. The pass mark rises from 80% at A1 to 95% at C2. After 3 misses it locks until you\'ve done more lessons.',
    next: ['app.levels', 'app.lessons'],
  },
  {
    id: 'app.levels',
    topic: 'A1 to C2',
    lang: 'any',
    ask: ['cefr', 'what is a1', 'levels', 'a1 a2 b1', 'what level am i', 'b2', 'c1', 'c2'],
    answer:
      'CEFR is the international scale for language levels. A1/A2 is beginner (everyday basics), B1/B2 is independent (real conversations, work), and C1/C2 is advanced (near-native). Your Profile shows a live estimate of your level.',
    next: ['app.exams'],
  },
  {
    id: 'app.lessons',
    topic: 'Lessons & units',
    lang: 'any',
    ask: ['lessons', 'units', 'unit check', 'how many lessons', 'path', 'next lesson'],
    answer:
      'Each level has 50 lessons in 5 units of 10. Each unit goes through ten everyday topics, with less help each time round. Finish a lesson with 80% or more to open the next one.',
    next: ['app.exams', 'app.hints'],
  },
  {
    id: 'app.hints',
    topic: 'Hints',
    lang: 'any',
    ask: ['hint', 'hints', 'need a hint', 'word bank', 'does a hint count'],
    answer:
      'Using a hint is fine. The answer just counts as "assisted", so SpeakUp brings that word back sooner to check you\'ve really got it.',
    next: ['app.lessons'],
  },
  {
    id: 'app.classes',
    topic: 'Classes',
    lang: 'any',
    cloud: true,
    ask: ['class', 'classes', 'classroom', 'join a class', 'lecture', 'teacher', 'class code'],
    answer:
      'Open Classes to join with a 6-character code, or start your own class and share its code. When the teacher goes live, everyone sees a Join button that opens the lecture in a new tab. You log in with your Student ID and password.',
    next: ['app.studentid'],
  },
  {
    id: 'app.studentid',
    topic: 'Student ID',
    lang: 'any',
    ask: ['student id', 'my id', 'login', 'log in', 'password', 'other device'],
    answer:
      'Your Student ID (like SU-2026-8F2A91) is on the orange card on your Profile, and in Settings you can copy it. It keeps your progress together on this device.',
  },
  {
    id: 'app.village',
    topic: 'The Village',
    lang: 'any',
    ask: ['village', 'errands', 'buildings', 'bakery'],
    answer:
      'The Village is where you practise real-life moments: order at Bruno\'s bakery, ask the way at the station, and more. Each building is a short scene, and the daily errands give bonus gems.',
    next: ['app.call'],
  },
  {
    id: 'app.call',
    topic: 'Calls',
    lang: 'any',
    ask: ['call', 'call ping', 'speaking practice', 'conversation practice', 'talk to you'],
    answer:
      'In Call, I play the other person in a scene (café, hotel, being lost) and you answer out loud. Your answers earn XP, and the debrief shows what to fix. Captions and a "type instead" option are there if you need them.',
    next: ['app.xp'],
  },
  {
    id: 'app.tower',
    topic: 'The Tower',
    lang: 'any',
    ask: ['tower', 'floors', 'anchor', 'what is the tower'],
    answer:
      'The Tower shows what you have mastered: four floors per level (reading, listening, writing, speaking). The speaking floor closes each level and becomes an anchor you can never fall below.',
    next: ['app.exams'],
  },
];

/* ───────────────────────────── Matching ───────────────────────────── */

/** Lowercase, fold umlauts and ß, drop punctuation, squash spaces. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ß/g, 'ss')
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Edit distance with an early exit; only used for single words. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

export type KnowledgeMatch = { entry: KnowledgeEntry; score: number };

/**
 * Score every entry for this course against the question.
 * A whole phrase match counts most (longer phrases more); a single important
 * word that is one or two typos away still counts, so "artcles" finds articles.
 */
export function matchKnowledge(question: string, lang: string): KnowledgeMatch[] {
  const q = ` ${fold(question)} `;
  const words = q.trim().split(' ').filter(Boolean);
  const out: KnowledgeMatch[] = [];
  for (const entry of KNOWLEDGE) {
    if (entry.lang !== 'any' && entry.lang !== lang) continue;
    let score = 0;
    // "how do I say ü" — the letter itself is the topic, and folding would erase it.
    if (entry.chars?.some((c) => question.toLowerCase().includes(c)) && /(pronoun|say|sound|what is|letter|dots|type)/i.test(question))
      score = 5;
    for (const raw of entry.ask) {
      const phrase = fold(raw);
      if (!phrase) continue;
      const n = phrase.split(' ').length;
      if (q.includes(` ${phrase} `)) {
        score = Math.max(score, 2 + n);
      } else if (n === 1 && phrase.length >= 5) {
        const tol = phrase.length >= 8 ? 2 : 1;
        if (words.some((w) => w.length >= 4 && distance(w, phrase, tol) <= tol)) score = Math.max(score, 2.5);
      }
    }
    if (score > 0) out.push({ entry, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

export function knowledgeById(id: string): KnowledgeEntry | undefined {
  return KNOWLEDGE.find((e) => e.id === id);
}
