import type { Persona, Scenario } from './content';
import { similarity } from '../lib/speech';
import { STAGE_SCRIPTS } from './scripts.stages';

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
  /**
   * Model replies offered as tappable chips (heard via TTS, never auto-sent).
   * `{name}` is replaced with the learner's name. Falls back to the quoted
   * text in `hint` when absent.
   */
  suggestions?: string[];
  skillId: string;
};

export type ScenarioScript = {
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
          'p.es.lucia': 'Hola, creo que somos vecinos. Me llamo Ping. ¿Y tú?',
          'p.es.valen': '¡Hola! Sos nuevo acá, ¿no? Soy Ping.',
        },
        translation: "Hi, I think we're neighbours. I'm Ping. And you?",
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
  /* ───────────── German ───────────── */
  {
    scenarioId: 'sc.cafe',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Hallo! Was darf’s sein?' },
        translation: 'Hello! What can I get you?',
        cues: ['hätte gern', 'hätte gerne', 'möchte', 'kaffee', 'cappuccino', 'tee', 'nehme'],
        hint: 'Try: "Ich hätte gern einen Kaffee, bitte."',
        suggestions: ['Ich hätte gern einen Kaffee, bitte.', 'Einen Cappuccino, bitte.'],
        skillId: 'de.cases',
      },
      {
        say: { 'p.de.jonas': 'Gern. Zum Hiertrinken oder zum Mitnehmen?' },
        translation: 'Sure. For here or to take away?',
        cues: ['mitnehmen', 'hier', 'hiertrinken', 'to go'],
        hint: 'Try: "Zum Mitnehmen, bitte."',
        suggestions: ['Zum Mitnehmen, bitte.', 'Für hier, bitte.'],
        skillId: 'de.cases',
      },
      {
        say: { 'p.de.jonas': 'Das macht drei Euro zwanzig. Zahlen Sie bar oder mit Karte?' },
        translation: 'That comes to three euros twenty. Cash or card?',
        cues: ['karte', 'bar', 'mit karte', 'in bar'],
        hint: 'Try: "Mit Karte, bitte."',
        suggestions: ['Mit Karte, bitte.', 'Bar, bitte. Stimmt so.'],
        skillId: 'de.greet',
      },
    ],
    closing: { 'p.de.jonas': 'Danke schön! Einen schönen Tag noch!' },
  },
  {
    scenarioId: 'sc.lost',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Hallo, kann ich Ihnen helfen? Sie sehen ein bisschen verloren aus.' },
        translation: 'Hello, can I help you? You look a little lost.',
        cues: ['wo ist', 'wo finde', 'ich suche', 'suche', 'bahnhof', 'wie komme'],
        hint: 'Try: "Ja, bitte. Wo ist der Bahnhof?"',
        suggestions: ['Ja, bitte. Wo ist der Bahnhof?', 'Ich suche den Bahnhof.'],
        skillId: 'de.order',
      },
      {
        say: { 'p.de.jonas': 'Der Bahnhof? Gehen Sie geradeaus und dann die zweite Straße links.' },
        translation: 'The station? Go straight ahead and then take the second street on the left.',
        cues: ['geradeaus', 'links', 'verstanden', 'danke', 'alles klar', 'noch einmal', 'langsamer', 'wiederholen'],
        hint: 'Confirm it back: "Geradeaus und dann links, richtig?"',
        suggestions: ['Geradeaus und dann links, richtig?', 'Können Sie das bitte wiederholen?'],
        skillId: 'de.order',
      },
      {
        say: { 'p.de.jonas': 'Genau. Es sind ungefähr fünf Minuten zu Fuß.' },
        translation: "Exactly. It's about five minutes on foot.",
        cues: ['danke', 'vielen dank', 'super', 'prima', 'toll'],
        hint: 'Try: "Vielen Dank für Ihre Hilfe!"',
        suggestions: ['Vielen Dank für Ihre Hilfe!'],
        skillId: 'de.greet',
      },
    ],
    closing: { 'p.de.jonas': 'Gern geschehen. Gute Reise!' },
  },
  {
    scenarioId: 'sc.smalltalk',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Hallo! Ich glaube, wir sind Nachbarn. Ich heiße Ping. Und du?' },
        translation: "Hi! I think we're neighbours. I'm Ping. And you?",
        cues: ['ich heiße', 'ich heisse', 'ich bin', 'mein name', 'freut mich'],
        hint: 'Try: "Ich heiße … Freut mich!"',
        suggestions: ['Hallo Ping, ich heiße {name}. Freut mich!'],
        skillId: 'de.greet',
      },
      {
        say: { 'p.de.jonas': 'Freut mich auch! Woher kommst du?' },
        translation: 'Nice to meet you too! Where are you from?',
        cues: ['ich komme aus', 'komme aus', 'ich bin aus', 'wohne in', 'aus indien'],
        hint: 'Try: "Ich komme aus Indien."',
        suggestions: ['Ich komme aus Indien.', 'Ich komme aus Indien, aber ich wohne jetzt hier.'],
        skillId: 'de.greet',
      },
      {
        say: { 'p.de.jonas': 'Cool! Und was machst du hier in Deutschland?' },
        translation: 'Cool! And what are you doing here in Germany?',
        cues: ['studiere', 'arbeite', 'student', 'studentin', 'ich lerne', 'master'],
        hint: 'Try: "Ich studiere hier."',
        suggestions: ['Ich studiere hier in München.', 'Ich arbeite hier und lerne Deutsch.'],
        skillId: 'de.order',
      },
    ],
    closing: { 'p.de.jonas': 'Super! Dann sehen wir uns bestimmt mal. Tschüss!' },
  },
  {
    scenarioId: 'sc.complaint',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Hallo, ist alles in Ordnung mit Ihrem Essen?' },
        translation: 'Hello, is everything all right with your food?',
        cues: ['nicht', 'leider', 'kalt', 'falsch', 'problem', 'entschuldigung'],
        hint: 'Try: "Entschuldigung, die Suppe ist leider kalt."',
        suggestions: ['Entschuldigung, die Suppe ist leider kalt.', 'Leider ist das nicht meine Bestellung.'],
        skillId: 'de.cases',
      },
      {
        say: { 'p.de.jonas': 'Oh, das tut mir leid! Soll ich Ihnen eine neue bringen?' },
        translation: "Oh, I'm sorry! Shall I bring you a new one?",
        cues: ['ja', 'gern', 'bitte', 'danke', 'das wäre nett'],
        hint: 'Try: "Ja, bitte. Das wäre nett."',
        suggestions: ['Ja, bitte. Das wäre nett.'],
        skillId: 'de.greet',
      },
      {
        say: { 'p.de.jonas': 'Kommt sofort. Möchten Sie noch etwas trinken? Das geht aufs Haus.' },
        translation: "Coming right up. Would you like something to drink? It's on the house.",
        cues: ['ja', 'nein', 'wasser', 'gern', 'danke', 'cola', 'saft'],
        hint: 'Try: "Ja, gern. Ein Wasser, bitte."',
        suggestions: ['Ja, gern. Ein Wasser, bitte.', 'Nein, danke. Das ist sehr nett.'],
        skillId: 'de.cases',
      },
    ],
    closing: { 'p.de.jonas': 'Nochmals Entschuldigung. Guten Appetit!' },
  },

  /* ───────────── Spanish: complaint ───────────── */
  {
    scenarioId: 'sc.complaint',
    lang: 'es',
    beats: [
      {
        say: { 'p.es.lucia': 'Hola, ¿todo bien con la comida?', 'p.es.mateo': '¿Qué tal, todo bien con la comida?' },
        translation: 'Hi, is everything okay with the food?',
        cues: ['no', 'frío', 'fría', 'problema', 'perdón', 'disculpe', 'equivocado'],
        hint: 'Try: "Disculpe, la sopa está fría."',
        suggestions: ['Disculpe, la sopa está fría.', 'Perdón, esto no es lo que pedí.'],
        skillId: 'es.food',
      },
      {
        say: { 'p.es.lucia': '¡Ay, lo siento mucho! ¿Le traigo otra?', 'p.es.mateo': '¡Uy, perdón! ¿Le traigo otra?' },
        translation: "Oh, I'm so sorry! Shall I bring you another?",
        cues: ['sí', 'si', 'por favor', 'gracias', 'vale'],
        hint: 'Try: "Sí, por favor. Gracias."',
        suggestions: ['Sí, por favor. Gracias.'],
        skillId: 'es.greet',
      },
    ],
    closing: { 'p.es.lucia': '¡Ahora mismo! Disculpe las molestias.', 'p.es.mateo': '¡Ya mero sale! Disculpe.' },
  },

  /* ───────────── English ───────────── */
  {
    scenarioId: 'sc.cafe',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': 'Hi there! What can I get for you?' },
        translation: 'Hi there! What can I get for you?',
        cues: ['i would like', "i'd like", 'can i have', 'could i have', 'coffee', 'tea', 'latte'],
        hint: 'Try: "I\'d like a latte, please."',
        suggestions: ["I'd like a latte, please.", 'Could I have a coffee, please?'],
        skillId: 'en.food',
      },
      {
        say: { 'p.en.emma': 'Lovely. Is that for here or to take away?' },
        translation: 'Lovely. Is that for here or to take away?',
        cues: ['take away', 'takeaway', 'to go', 'for here', 'here'],
        hint: 'Try: "To take away, please."',
        suggestions: ['To take away, please.', 'For here, please.'],
        skillId: 'en.food',
      },
      {
        say: { 'p.en.emma': "That's three pounds forty. Card or cash?" },
        translation: "That's three pounds forty. Card or cash?",
        cues: ['card', 'cash', 'contactless'],
        hint: 'Try: "Card, please."',
        suggestions: ['Card, please.', "Cash. Keep the change."],
        skillId: 'en.greet',
      },
    ],
    closing: { 'p.en.emma': 'Brilliant, here you go. Have a lovely day!' },
  },
  {
    scenarioId: 'sc.lost',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': 'Excuse me, you look a bit lost. Can I help?' },
        translation: 'Excuse me, you look a bit lost. Can I help?',
        cues: ['where is', "where's", 'looking for', 'how do i get', 'station', 'museum'],
        hint: 'Try: "Yes, please. Where is the station?"',
        suggestions: ['Yes, please. Where is the station?', "I'm looking for the museum."],
        skillId: 'en.travel',
      },
      {
        say: { 'p.en.emma': "Go straight on, then take the second left. It's next to the bank." },
        translation: "Go straight on, then take the second left. It's next to the bank.",
        cues: ['straight', 'left', 'got it', 'thank', 'sorry', 'repeat', 'slowly'],
        hint: 'Confirm it back: "Straight on, then second left?"',
        suggestions: ['Straight on, then the second left. Thank you!', 'Sorry, could you say that more slowly?'],
        skillId: 'en.travel',
      },
    ],
    closing: { 'p.en.emma': 'No problem at all. Enjoy your trip!' },
  },
  {
    scenarioId: 'sc.smalltalk',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': "Hi! I think we're neighbours. I'm Ping. What's your name?" },
        translation: "Hi! I think we're neighbours. I'm Ping. What's your name?",
        cues: ["i'm", 'i am', 'my name', 'nice to meet'],
        hint: 'Try: "I\'m … Nice to meet you!"',
        suggestions: ["Hi Ping, I'm {name}. Nice to meet you!"],
        skillId: 'en.greet',
      },
      {
        say: { 'p.en.emma': 'Nice to meet you too! Where are you from?' },
        translation: 'Nice to meet you too! Where are you from?',
        cues: ["i'm from", 'i am from', 'i come from', 'from india', 'i live'],
        hint: 'Try: "I\'m from India, but I live here now."',
        suggestions: ["I'm from India, but I live here now."],
        skillId: 'en.greet',
      },
    ],
    closing: { 'p.en.emma': 'Oh, how lovely! See you around, then.' },
  },
  /* ───────────── Market Town (German + English) ───────────── */
  {
    scenarioId: 'sc.market',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Guten Morgen! Frisches Obst heute. Was hätten Sie gern?' },
        translation: 'Good morning! Fresh fruit today. What would you like?',
        cues: ['äpfel', 'apfel', 'bananen', 'erdbeeren', 'kilo', 'hätte gern', 'möchte'],
        hint: 'Try: "Ich hätte gern ein Kilo Äpfel."',
        suggestions: ['Ich hätte gern ein Kilo Äpfel, bitte.', 'Ich möchte drei Bananen.'],
        skillId: 'de.cases',
      },
      {
        say: { 'p.de.jonas': 'Sehr gern. Sonst noch etwas?' },
        translation: 'With pleasure. Anything else?',
        cues: ['was kostet', 'wie viel', 'kostet', 'nein', 'das ist alles', 'danke'],
        hint: 'Try: "Nein, danke. Was kostet das?"',
        suggestions: ['Nein, danke. Was kostet das?', 'Das ist alles. Wie viel kostet das?'],
        skillId: 'de.order',
      },
      {
        say: { 'p.de.jonas': 'Das macht vier Euro fünfzig.' },
        translation: 'That comes to four euros fifty.',
        cues: ['hier', 'bitte', 'karte', 'bar', 'stimmt so', 'danke'],
        hint: 'Try: "Hier, bitte. Stimmt so."',
        suggestions: ['Hier, bitte. Stimmt so.', 'Kann ich mit Karte zahlen?'],
        skillId: 'de.greet',
      },
    ],
    closing: { 'p.de.jonas': 'Danke! Schönen Tag noch und bis bald!' },
  },
  {
    scenarioId: 'sc.hotel',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Guten Abend, willkommen im Hotel Sonne. Haben Sie reserviert?' },
        translation: 'Good evening, welcome to Hotel Sonne. Do you have a reservation?',
        cues: ['reserviert', 'reservierung', 'ja', 'mein name', 'ich heiße', 'auf den namen'],
        hint: 'Try: "Ja, ich habe auf den Namen … reserviert."',
        suggestions: ['Ja, ich habe auf den Namen {name} reserviert.'],
        skillId: 'de.greet',
      },
      {
        say: { 'p.de.jonas': 'Ah, ja. Zimmer zwölf, für zwei Nächte. Haben Sie noch Fragen?' },
        translation: 'Ah, yes. Room twelve, for two nights. Any other questions?',
        cues: ['frühstück', 'wann', 'wlan', 'wifi', 'passwort', 'aufzug'],
        hint: 'Try: "Wann gibt es Frühstück?"',
        suggestions: ['Wann gibt es Frühstück?', 'Wie ist das WLAN-Passwort?'],
        skillId: 'de.order',
      },
    ],
    closing: { 'p.de.jonas': 'Frühstück gibt es von sieben bis zehn Uhr. Gute Nacht!' },
  },
  {
    scenarioId: 'sc.pharmacy',
    lang: 'de',
    beats: [
      {
        say: { 'p.de.jonas': 'Hallo, wie kann ich Ihnen helfen?' },
        translation: 'Hello, how can I help you?',
        cues: ['kopfschmerzen', 'halsschmerzen', 'erkältet', 'brauche', 'tabletten', 'etwas gegen'],
        hint: 'Try: "Ich brauche etwas gegen Kopfschmerzen."',
        suggestions: ['Ich brauche etwas gegen Kopfschmerzen.', 'Ich habe Halsschmerzen.'],
        skillId: 'de.greet',
      },
      {
        say: { 'p.de.jonas': 'Nehmen Sie eine Tablette, dreimal am Tag, nach dem Essen.' },
        translation: 'Take one tablet three times a day, after meals.',
        cues: ['dreimal', 'nach dem essen', 'verstanden', 'danke', 'alles klar', 'wie oft'],
        hint: 'Confirm it back: "Dreimal am Tag nach dem Essen, danke."',
        suggestions: ['Dreimal am Tag nach dem Essen. Danke!', 'Wie oft, bitte?'],
        skillId: 'de.order',
      },
    ],
    closing: { 'p.de.jonas': 'Gute Besserung!' },
  },
  {
    scenarioId: 'sc.market',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': 'Morning! Lovely fresh fruit today. What can I get you?' },
        translation: 'Morning! Lovely fresh fruit today. What can I get you?',
        cues: ['apples', 'bananas', 'strawberries', 'a kilo', "i'd like", 'i would like'],
        hint: 'Try: "I\'d like a kilo of apples, please."',
        suggestions: ["I'd like a kilo of apples, please.", 'Three bananas, please.'],
        skillId: 'en.food',
      },
      {
        say: { 'p.en.emma': 'There you go. Anything else?' },
        translation: 'There you go. Anything else?',
        cues: ['how much', 'that is all', "that's all", 'no', 'thanks'],
        hint: 'Try: "No, thanks. How much is that?"',
        suggestions: ['No, thanks. How much is that?'],
        skillId: 'en.food',
      },
    ],
    closing: { 'p.en.emma': "That's four pounds fifty. Cheers, see you soon!" },
  },
  {
    scenarioId: 'sc.hotel',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': 'Good evening, welcome to the Sun Hotel. Do you have a booking?' },
        translation: 'Good evening, welcome to the Sun Hotel. Do you have a booking?',
        cues: ['booking', 'booked', 'reservation', 'under the name', 'yes', 'my name'],
        hint: 'Try: "Yes, it\'s under the name …"',
        suggestions: ["Yes, it's under the name {name}."],
        skillId: 'en.travel',
      },
      {
        say: { 'p.en.emma': 'Room twelve, two nights. Any questions?' },
        translation: 'Room twelve, two nights. Any questions?',
        cues: ['breakfast', 'wifi', 'password', 'what time', 'when'],
        hint: 'Try: "What time is breakfast?"',
        suggestions: ['What time is breakfast?', "What's the wifi password?"],
        skillId: 'en.travel',
      },
    ],
    closing: { 'p.en.emma': 'Breakfast is from seven till ten. Sleep well!' },
  },
  {
    scenarioId: 'sc.pharmacy',
    lang: 'en',
    beats: [
      {
        say: { 'p.en.emma': 'Hello, how can I help?' },
        translation: 'Hello, how can I help?',
        cues: ['headache', 'sore throat', 'cold', 'i need', 'something for'],
        hint: 'Try: "I need something for a headache."',
        suggestions: ['I need something for a headache.', 'I have a sore throat.'],
        skillId: 'en.greet',
      },
      {
        say: { 'p.en.emma': 'Take one tablet three times a day, after food.' },
        translation: 'Take one tablet three times a day, after food.',
        cues: ['three times', 'after food', 'got it', 'thank', 'how often'],
        hint: 'Confirm: "Three times a day after food. Thanks!"',
        suggestions: ['Three times a day after food. Thanks!', 'Sorry, how often?'],
        skillId: 'en.greet',
      },
    ],
    closing: { 'p.en.emma': 'Get well soon!' },
  },
];

/** Core A1/A2 scenes plus the per-stage village scenes (A2 Spanish, B1 to C2). */
const ALL_SCRIPTS: ScenarioScript[] = [...SCRIPTS, ...STAGE_SCRIPTS];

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
  return ALL_SCRIPTS.find((s) => s.scenarioId === scenarioId && s.lang === lang);
}

export function scenariosAvailable(lang: string, all: Scenario[]): Scenario[] {
  return all.filter((scenario) =>
    ALL_SCRIPTS.some((script) => script.lang === lang && script.scenarioId === scenario.id),
  );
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
    lang: 'de',
    pattern: /\bich habe \d+ jahre\b/i,
    shouldBe: 'ich bin … Jahre alt',
    note: 'Age uses sein in German: "Ich bin 25 Jahre alt", not "ich habe".',
    skillId: 'de.greet',
  },
  {
    lang: 'de',
    pattern: /\bich bin (kalt|heiß|heiss|warm)\b/i,
    shouldBe: 'mir ist kalt / mir ist warm',
    note: '"Ich bin kalt" describes your personality. For feeling cold, say "Mir ist kalt."',
    skillId: 'de.cases',
  },
  {
    lang: 'de',
    pattern: /\b(gern|gerne|möchte|nehme)\s+ein kaffee\b/i,
    shouldBe: 'einen Kaffee',
    note: 'Kaffee is masculine, and as the object of the sentence it becomes "einen Kaffee".',
    skillId: 'de.cases',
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

const SPACED = /[a-zà-öø-ÿäöüßœ]/i;

/** Matches a cue in the utterance. */
function cueMatch(utterance: string, cues: string[]): number {
  const u = utterance.toLowerCase().replace(/[.,!?¿¡;:"“”]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = u.split(' ');
  let best = 0;
  for (const raw of cues) {
    const cue = raw.toLowerCase();
    // Short cues in spaced scripts must match a whole word, or "no" would
    // match inside "bueno" and "si" inside "visita".
    if (SPACED.test(cue) && cue.length <= 3) {
      if (words.includes(cue)) return 1;
      continue;
    }
    if (u.includes(cue)) return 1;
    // Near-misses: compare the cue against same-length word windows of the
    // utterance, so a slightly misheard phrase inside a long sentence still
    // advances. (Comparing against the whole sentence never could.)
    // Only longer cues get fuzzy credit, and only for a close hearing (one or
    // two letters off): short words were too easy to "match" by accident, so
    // random sentences could advance the scene.
    if (cue.length < 5) continue;
    const n = Math.max(1, cue.split(' ').length);
    for (let i = 0; i + n <= words.length; i++) {
      const sim = similarity(cue, words.slice(i, i + n).join(' '));
      if (sim >= 0.75) best = Math.max(best, sim);
    }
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
  /** How many times the learner has already missed this beat (rotates the reprompt). */
  attempt = 0,
): Promise<RespondResult> {
  if (!script) {
    return {
      reply: 'Thanks! That is all for this call.',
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
      reply: reprompt(persona, attempt),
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
function reprompt(persona: Persona, attempt = 0): string {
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
  // Rotate so a second miss doesn't get the identical line back.
  const start = persona.pace === 'slow' ? 0 : options.length - 1;
  return options[(start + attempt) % options.length];
}

export function hintFor(script: ScenarioScript | undefined, beatIndex: number): string | undefined {
  return script?.beats[beatIndex]?.hint;
}

/** Model replies for the current beat, with {name} filled in. */
export function suggestionsFor(
  script: ScenarioScript | undefined,
  beatIndex: number,
  learnerName = '',
): string[] {
  const beat = script?.beats[beatIndex];
  if (!beat) return [];
  const raw = beat.suggestions?.length
    ? beat.suggestions
    : [...beat.hint.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const name = learnerName.trim() || 'Alex';
  return raw.map((r) => r.replace(/\{name\}/g, name));
}
