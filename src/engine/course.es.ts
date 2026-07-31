import type { Skill, VocabItem, SentenceItem } from './content';

/**
 * Spanish course content.
 *
 * Written as a real beginner course rather than a demo sample: themed units,
 * roughly 10–14 words each, so a single lesson actually teaches something a
 * learner could use. The previous catalogue held seven Spanish words in total,
 * which made every level three words long no matter how the levels were sized.
 *
 * Each unit is one skill. A lesson covers one unit, so "finish a level" means
 * "can handle greetings" rather than "saw three flashcards".
 */

export const ES_SKILLS: Skill[] = [
  { id: 'es.u1', lang: 'es', label: 'Greetings & courtesy', cefr: 'A1', kind: 'vocab' },
  { id: 'es.u2', lang: 'es', label: 'People & introductions', cefr: 'A1', kind: 'vocab' },
  { id: 'es.u3', lang: 'es', label: 'Numbers & time', cefr: 'A1', kind: 'vocab' },
  { id: 'es.u4', lang: 'es', label: 'Food & drink', cefr: 'A1', kind: 'vocab' },
  { id: 'es.u5', lang: 'es', label: 'Ordering out', cefr: 'A1', kind: 'vocab' },
  { id: 'es.u6', lang: 'es', label: 'Getting around', cefr: 'A2', kind: 'vocab' },
  { id: 'es.u7', lang: 'es', label: 'Home & everyday objects', cefr: 'A2', kind: 'vocab' },
  { id: 'es.u8', lang: 'es', label: 'Feelings & states', cefr: 'A2', kind: 'vocab' },
  { id: 'es.u9', lang: 'es', label: 'Ser vs. estar', cefr: 'A2', kind: 'grammar' },
  { id: 'es.u10', lang: 'es', label: 'Present tense verbs', cefr: 'A2', kind: 'grammar' },
  { id: 'es.u11', lang: 'es', label: 'Past tense (preterite)', cefr: 'B1', kind: 'grammar' },
  { id: 'es.u12', lang: 'es', label: 'Rolled r & soft d', cefr: 'A2', kind: 'phonology' },
  { id: 'es.u13', lang: 'es', label: 'Fast speech decoding', cefr: 'B1', kind: 'listening' },
];

const v = (
  id: string,
  skillId: string,
  term: string,
  translation: string,
  ipa: string,
  phonemes: string[],
): VocabItem => ({ id, skillId, term, translation, ipa, phonemes });

export const ES_VOCAB: VocabItem[] = [
  // ── Unit 1: Greetings & courtesy ──
  v('es1.1', 'es.u1', 'hola', 'hello', 'ˈo.la', ['o', 'l', 'a']),
  v('es1.2', 'es.u1', 'buenos días', 'good morning', 'ˈbwe.nos ˈdi.as', ['b', 'we', 'n', 'o', 's']),
  v('es1.3', 'es.u1', 'buenas tardes', 'good afternoon', 'ˈbwe.nas ˈtaɾ.ðes', ['t', 'a', 'ɾ', 'ð', 'e', 's']),
  v('es1.4', 'es.u1', 'buenas noches', 'good evening', 'ˈbwe.nas ˈno.tʃes', ['n', 'o', 'tʃ', 'e', 's']),
  v('es1.5', 'es.u1', 'adiós', 'goodbye', 'aˈðjos', ['a', 'ð', 'j', 'o', 's']),
  v('es1.6', 'es.u1', 'hasta luego', 'see you later', 'ˈas.ta ˈlwe.ɣo', ['a', 's', 't', 'a', 'ɣ', 'o']),
  v('es1.7', 'es.u1', 'por favor', 'please', 'poɾ faˈβoɾ', ['p', 'o', 'ɾ', 'f', 'a', 'β']),
  v('es1.8', 'es.u1', 'gracias', 'thank you', 'ˈɡɾa.sjas', ['ɡ', 'ɾ', 'a', 's', 'j', 'a', 's']),
  v('es1.9', 'es.u1', 'de nada', "you're welcome", 'de ˈna.ða', ['d', 'e', 'n', 'a', 'ð', 'a']),
  v('es1.10', 'es.u1', 'perdón', 'sorry', 'peɾˈðon', ['p', 'e', 'ɾ', 'ð', 'o', 'n']),
  v('es1.11', 'es.u1', 'con permiso', 'excuse me', 'kon peɾˈmi.so', ['k', 'o', 'n', 'p', 'e', 'ɾ']),
  v('es1.12', 'es.u1', 'sí', 'yes', 'si', ['s', 'i']),
  v('es1.13', 'es.u1', 'no', 'no', 'no', ['n', 'o']),

  // ── Unit 2: People & introductions ──
  v('es2.1', 'es.u2', 'me llamo', 'my name is', 'me ˈʝa.mo', ['m', 'e', 'ʝ', 'a', 'm', 'o']),
  v('es2.2', 'es.u2', '¿cómo te llamas?', "what's your name?", 'ˈko.mo te ˈʝa.mas', ['k', 'o', 'm', 'o']),
  v('es2.3', 'es.u2', 'mucho gusto', 'nice to meet you', 'ˈmu.tʃo ˈɡus.to', ['m', 'u', 'tʃ', 'o']),
  v('es2.4', 'es.u2', 'el hombre', 'the man', 'el ˈom.bɾe', ['o', 'm', 'b', 'ɾ', 'e']),
  v('es2.5', 'es.u2', 'la mujer', 'the woman', 'la muˈxeɾ', ['m', 'u', 'x', 'e', 'ɾ']),
  v('es2.6', 'es.u2', 'el amigo', 'the friend', 'el aˈmi.ɣo', ['a', 'm', 'i', 'ɣ', 'o']),
  v('es2.7', 'es.u2', 'la familia', 'the family', 'la faˈmi.lja', ['f', 'a', 'm', 'i', 'l', 'j', 'a']),
  v('es2.8', 'es.u2', 'la madre', 'the mother', 'la ˈma.ðɾe', ['m', 'a', 'ð', 'ɾ', 'e']),
  v('es2.9', 'es.u2', 'el padre', 'the father', 'el ˈpa.ðɾe', ['p', 'a', 'ð', 'ɾ', 'e']),
  v('es2.10', 'es.u2', 'la hermana', 'the sister', 'la eɾˈma.na', ['e', 'ɾ', 'm', 'a', 'n', 'a']),
  v('es2.11', 'es.u2', 'el hermano', 'the brother', 'el eɾˈma.no', ['e', 'ɾ', 'm', 'a', 'n', 'o']),
  v('es2.12', 'es.u2', '¿de dónde eres?', 'where are you from?', 'de ˈdon.de ˈe.ɾes', ['d', 'o', 'n', 'd', 'e']),

  // ── Unit 3: Numbers & time ──
  v('es3.1', 'es.u3', 'uno', 'one', 'ˈu.no', ['u', 'n', 'o']),
  v('es3.2', 'es.u3', 'dos', 'two', 'dos', ['d', 'o', 's']),
  v('es3.3', 'es.u3', 'tres', 'three', 'tɾes', ['t', 'ɾ', 'e', 's']),
  v('es3.4', 'es.u3', 'cuatro', 'four', 'ˈkwa.tɾo', ['k', 'w', 'a', 't', 'ɾ', 'o']),
  v('es3.5', 'es.u3', 'cinco', 'five', 'ˈsiŋ.ko', ['s', 'i', 'ŋ', 'k', 'o']),
  v('es3.6', 'es.u3', 'diez', 'ten', 'djes', ['d', 'j', 'e', 's']),
  v('es3.7', 'es.u3', 'hoy', 'today', 'oj', ['o', 'j']),
  v('es3.8', 'es.u3', 'mañana', 'tomorrow', 'maˈɲa.na', ['m', 'a', 'ɲ', 'a', 'n', 'a']),
  v('es3.9', 'es.u3', 'ayer', 'yesterday', 'aˈʝeɾ', ['a', 'ʝ', 'e', 'ɾ']),
  v('es3.10', 'es.u3', 'la hora', 'the hour / time', 'la ˈo.ɾa', ['o', 'ɾ', 'a']),
  v('es3.11', 'es.u3', 'la semana', 'the week', 'la seˈma.na', ['s', 'e', 'm', 'a', 'n', 'a']),
  v('es3.12', 'es.u3', 'ahora', 'now', 'aˈo.ɾa', ['a', 'o', 'ɾ', 'a']),

  // ── Unit 4: Food & drink ──
  v('es4.1', 'es.u4', 'el agua', 'the water', 'el ˈa.ɣwa', ['a', 'ɣ', 'w', 'a']),
  v('es4.2', 'es.u4', 'el café', 'the coffee', 'el kaˈfe', ['k', 'a', 'f', 'e']),
  v('es4.3', 'es.u4', 'el pan', 'the bread', 'el pan', ['p', 'a', 'n']),
  v('es4.4', 'es.u4', 'la leche', 'the milk', 'la ˈle.tʃe', ['l', 'e', 'tʃ', 'e']),
  v('es4.5', 'es.u4', 'el queso', 'the cheese', 'el ˈke.so', ['k', 'e', 's', 'o']),
  v('es4.6', 'es.u4', 'la carne', 'the meat', 'la ˈkaɾ.ne', ['k', 'a', 'ɾ', 'n', 'e']),
  v('es4.7', 'es.u4', 'el pescado', 'the fish', 'el pesˈka.ðo', ['p', 'e', 's', 'k', 'a', 'ð', 'o']),
  v('es4.8', 'es.u4', 'la fruta', 'the fruit', 'la ˈfɾu.ta', ['f', 'ɾ', 'u', 't', 'a']),
  v('es4.9', 'es.u4', 'la manzana', 'the apple', 'la manˈsa.na', ['m', 'a', 'n', 's', 'a', 'n', 'a']),
  v('es4.10', 'es.u4', 'el desayuno', 'breakfast', 'el de.saˈʝu.no', ['d', 'e', 's', 'a', 'ʝ', 'u', 'n', 'o']),
  v('es4.11', 'es.u4', 'la comida', 'lunch / food', 'la koˈmi.ða', ['k', 'o', 'm', 'i', 'ð', 'a']),
  v('es4.12', 'es.u4', 'la cena', 'dinner', 'la ˈse.na', ['s', 'e', 'n', 'a']),

  // ── Unit 5: Ordering out ──
  v('es5.1', 'es.u5', 'quisiera', "I'd like", 'kiˈsje.ɾa', ['k', 'i', 's', 'je', 'ɾ', 'a']),
  v('es5.2', 'es.u5', 'la cuenta', 'the bill', 'la ˈkwen.ta', ['k', 'we', 'n', 't', 'a']),
  v('es5.3', 'es.u5', 'para llevar', 'to take away', 'ˈpa.ɾa ʝeˈβaɾ', ['ʝ', 'e', 'β', 'a', 'ɾ']),
  v('es5.4', 'es.u5', 'la mesa', 'the table', 'la ˈme.sa', ['m', 'e', 's', 'a']),
  v('es5.5', 'es.u5', 'el menú', 'the menu', 'el meˈnu', ['m', 'e', 'n', 'u']),
  v('es5.6', 'es.u5', 'sin gluten', 'gluten-free', 'sin ˈɡlu.ten', ['ɡ', 'l', 'u', 't', 'e', 'n']),
  v('es5.7', 'es.u5', 'está rico', "it's delicious", 'esˈta ˈri.ko', ['r', 'i', 'k', 'o']),
  v('es5.8', 'es.u5', 'otra vez', 'again', 'ˈo.tɾa βes', ['o', 't', 'ɾ', 'a', 'β']),
  v('es5.9', 'es.u5', '¿cuánto cuesta?', 'how much is it?', 'ˈkwan.to ˈkwes.ta', ['k', 'w', 'a', 'n', 't', 'o']),
  v('es5.10', 'es.u5', 'el camarero', 'the waiter', 'el ka.maˈɾe.ɾo', ['k', 'a', 'm', 'a', 'ɾ', 'e', 'ɾ', 'o']),

  // ── Unit 6: Getting around ──
  v('es6.1', 'es.u6', 'la calle', 'the street', 'la ˈka.ʝe', ['k', 'a', 'ʝ', 'e']),
  v('es6.2', 'es.u6', 'la parada', 'the stop', 'la paˈɾa.ða', ['p', 'a', 'ɾ', 'a', 'ð', 'a']),
  v('es6.3', 'es.u6', 'el tren', 'the train', 'el tɾen', ['t', 'ɾ', 'e', 'n']),
  v('es6.4', 'es.u6', 'el autobús', 'the bus', 'el au̯toˈβus', ['a', 'u', 't', 'o', 'β', 'u', 's']),
  v('es6.5', 'es.u6', 'a la derecha', 'to the right', 'a la deˈɾe.tʃa', ['d', 'e', 'ɾ', 'e', 'tʃ', 'a']),
  v('es6.6', 'es.u6', 'a la izquierda', 'to the left', 'a la isˈkjeɾ.ða', ['i', 's', 'k', 'je', 'ɾ', 'ð', 'a']),
  v('es6.7', 'es.u6', 'todo recto', 'straight ahead', 'ˈto.ðo ˈrek.to', ['r', 'e', 'k', 't', 'o']),
  v('es6.8', 'es.u6', 'cerca', 'near', 'ˈseɾ.ka', ['s', 'e', 'ɾ', 'k', 'a']),
  v('es6.9', 'es.u6', 'lejos', 'far', 'ˈle.xos', ['l', 'e', 'x', 'o', 's']),
  v('es6.10', 'es.u6', '¿dónde está?', 'where is it?', 'ˈdon.de esˈta', ['d', 'o', 'n', 'd', 'e']),
  v('es6.11', 'es.u6', 'el aeropuerto', 'the airport', 'el a.e.ɾoˈpweɾ.to', ['a', 'e', 'ɾ', 'o', 'p', 'we', 'ɾ']),
  v('es6.12', 'es.u6', 'perderse', 'to get lost', 'peɾˈðeɾ.se', ['p', 'e', 'ɾ', 'ð', 'e', 'ɾ', 's', 'e']),

  // ── Unit 7: Home & everyday objects ──
  v('es7.1', 'es.u7', 'la casa', 'the house', 'la ˈka.sa', ['k', 'a', 's', 'a']),
  v('es7.2', 'es.u7', 'la puerta', 'the door', 'la ˈpweɾ.ta', ['p', 'we', 'ɾ', 't', 'a']),
  v('es7.3', 'es.u7', 'la ventana', 'the window', 'la benˈta.na', ['b', 'e', 'n', 't', 'a', 'n', 'a']),
  v('es7.4', 'es.u7', 'la silla', 'the chair', 'la ˈsi.ʝa', ['s', 'i', 'ʝ', 'a']),
  v('es7.5', 'es.u7', 'la cama', 'the bed', 'la ˈka.ma', ['k', 'a', 'm', 'a']),
  v('es7.6', 'es.u7', 'el libro', 'the book', 'el ˈli.βɾo', ['l', 'i', 'β', 'ɾ', 'o']),
  v('es7.7', 'es.u7', 'el teléfono', 'the phone', 'el teˈle.fo.no', ['t', 'e', 'l', 'e', 'f', 'o', 'n', 'o']),
  v('es7.8', 'es.u7', 'la llave', 'the key', 'la ˈʝa.βe', ['ʝ', 'a', 'β', 'e']),
  v('es7.9', 'es.u7', 'el dinero', 'the money', 'el diˈne.ɾo', ['d', 'i', 'n', 'e', 'ɾ', 'o']),
  v('es7.10', 'es.u7', 'la ropa', 'the clothes', 'la ˈro.pa', ['r', 'o', 'p', 'a']),

  // ── Unit 8: Feelings & states ──
  v('es8.1', 'es.u8', 'bien', 'well / fine', 'bjen', ['b', 'j', 'e', 'n']),
  v('es8.2', 'es.u8', 'mal', 'badly', 'mal', ['m', 'a', 'l']),
  v('es8.3', 'es.u8', 'cansado', 'tired', 'kanˈsa.ðo', ['k', 'a', 'n', 's', 'a', 'ð', 'o']),
  v('es8.4', 'es.u8', 'contento', 'happy', 'konˈten.to', ['k', 'o', 'n', 't', 'e', 'n', 't', 'o']),
  v('es8.5', 'es.u8', 'triste', 'sad', 'ˈtɾis.te', ['t', 'ɾ', 'i', 's', 't', 'e']),
  v('es8.6', 'es.u8', 'enfermo', 'ill', 'emˈfeɾ.mo', ['e', 'm', 'f', 'e', 'ɾ', 'm', 'o']),
  v('es8.7', 'es.u8', 'tengo hambre', "I'm hungry", 'ˈteŋ.ɡo ˈam.bɾe', ['t', 'e', 'ŋ', 'ɡ', 'o']),
  v('es8.8', 'es.u8', 'tengo sed', "I'm thirsty", 'ˈteŋ.ɡo seð', ['s', 'e', 'ð']),
  v('es8.9', 'es.u8', 'tengo frío', "I'm cold", 'ˈteŋ.ɡo ˈfɾi.o', ['f', 'ɾ', 'i', 'o']),
  v('es8.10', 'es.u8', 'tengo calor', "I'm hot", 'ˈteŋ.ɡo kaˈloɾ', ['k', 'a', 'l', 'o', 'ɾ']),

  // ── Unit 12: pronunciation drills ──
  v('es12.1', 'es.u12', 'perro', 'dog', 'ˈpe.ro', ['p', 'e', 'r', 'r', 'o']),
  v('es12.2', 'es.u12', 'pero', 'but', 'ˈpe.ɾo', ['p', 'e', 'ɾ', 'o']),
  v('es12.3', 'es.u12', 'carro', 'car', 'ˈka.ro', ['k', 'a', 'r', 'o']),
  v('es12.4', 'es.u12', 'caro', 'expensive', 'ˈka.ɾo', ['k', 'a', 'ɾ', 'o']),
  v('es12.5', 'es.u12', 'ferrocarril', 'railway', 'fe.ro.kaˈril', ['f', 'e', 'r', 'o', 'k', 'a', 'r', 'i', 'l']),
  v('es12.6', 'es.u12', 'nada', 'nothing', 'ˈna.ða', ['n', 'a', 'ð', 'a']),
  v('es12.7', 'es.u12', 'ciudad', 'city', 'sjuˈðað', ['s', 'j', 'u', 'ð', 'a', 'ð']),
  v('es12.8', 'es.u12', 'verdad', 'truth', 'beɾˈðað', ['b', 'e', 'ɾ', 'ð', 'a', 'ð']),
];

const st = (
  id: string,
  skillId: string,
  words: string[],
  translation: string,
  distractors: string[],
): SentenceItem => ({ id, skillId, words, translation, distractors });

export const ES_SENTENCES: SentenceItem[] = [
  st('ess.1', 'es.u9', ['La', 'sopa', 'está', 'fría'], 'The soup is cold.', ['es', 'son', 'frío']),
  st('ess.2', 'es.u9', ['Mi', 'hermana', 'es', 'alta'], 'My sister is tall.', ['está', 'están', 'alto']),
  st('ess.3', 'es.u9', ['Estoy', 'muy', 'cansado', 'hoy'], 'I am very tired today.', ['Soy', 'Es', 'cansada']),
  st('ess.4', 'es.u9', ['El', 'café', 'es', 'caro'], 'The coffee is expensive.', ['está', 'son', 'cara']),
  st('ess.5', 'es.u10', ['Yo', 'como', 'pan', 'cada', 'día'], 'I eat bread every day.', ['come', 'comes', 'comer']),
  st('ess.6', 'es.u10', ['Nosotros', 'vivimos', 'en', 'Madrid'], 'We live in Madrid.', ['vive', 'vivo', 'viven']),
  st('ess.7', 'es.u10', ['Ella', 'bebe', 'agua', 'fría'], 'She drinks cold water.', ['bebo', 'bebes', 'beber']),
  st('ess.8', 'es.u11', ['Ayer', 'fuimos', 'al', 'mercado'], 'Yesterday we went to the market.', ['vamos', 'iremos', 'a']),
  st('ess.9', 'es.u11', ['Comí', 'pescado', 'en', 'la', 'cena'], 'I ate fish at dinner.', ['Como', 'Comeré', 'del']),
  st('ess.10', 'es.u11', ['Ellos', 'llegaron', 'muy', 'tarde'], 'They arrived very late.', ['llegan', 'llegarán', 'temprano']),
  st('ess.11', 'es.u6', ['¿Dónde', 'está', 'la', 'parada?'], 'Where is the stop?', ['Cuándo', 'es', 'el']),
  st('ess.12', 'es.u5', ['Quisiera', 'un', 'café', 'por', 'favor'], "I'd like a coffee please.", ['Quiero', 'una', 'con']),
];
