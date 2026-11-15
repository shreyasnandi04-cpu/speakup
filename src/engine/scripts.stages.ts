import type { Beat, ScenarioScript } from './conversation';

/*
  Village conversations for Market Town in Spanish and for the B1 to C2
  villages (German and English). Difficulty follows the CEFR stage:

    A2  short transactions
    B1  independent life: renting, the doctor, a cancelled train
    B2  opinions and arguments: seminar debate, job interview, a neighbour
    C1  professional life: presenting, negotiating, a formal complaint
    C2  nuance and style: a panel debate, mediation, storytelling

  Lines are keyed to each language's first persona; `pick` falls back to the
  first entry, so any persona can voice them.
*/

type B = [say: string, translation: string, cues: string[], suggestions: string[], skillId: string];

function script(lang: string, scenarioId: string, persona: string, beats: B[], closing: string): ScenarioScript {
  return {
    scenarioId,
    lang,
    beats: beats.map(
      ([say, translation, cues, suggestions, skillId]): Beat => ({
        say: { [persona]: say },
        translation,
        cues,
        hint: `Try: "${suggestions[0]}"`,
        suggestions,
        skillId,
      }),
    ),
    closing: { [persona]: closing },
  };
}

const DE = 'p.de.jonas';
const EN = 'p.en.emma';
const ES = 'p.es.lucia';

export const STAGE_SCRIPTS: ScenarioScript[] = [
  /* ═════════════ A2 Market Town · Spanish ═════════════ */
  script('es', 'sc.market', ES, [
    ['¡Buenos días! Fruta fresca hoy. ¿Qué le pongo?', 'Good morning! Fresh fruit today. What can I get you?', ['manzanas', 'plátanos', 'un kilo', 'quiero', 'quisiera', 'me pone'], ['Quisiera un kilo de manzanas, por favor.', 'Me pone tres plátanos, por favor.'], 'es.food'],
    ['Aquí tiene. ¿Algo más?', 'Here you are. Anything else?', ['cuánto', 'nada más', 'no', 'es todo'], ['No, gracias. ¿Cuánto es?', 'Nada más. ¿Cuánto le debo?'], 'es.food'],
  ], 'Son tres euros. ¡Que tenga un buen día!'),
  script('es', 'sc.hotel', ES, [
    ['Buenas noches, bienvenido al Hotel Sol. ¿Tiene reserva?', 'Good evening, welcome to Hotel Sol. Do you have a booking?', ['reserva', 'sí', 'a nombre de', 'me llamo'], ['Sí, tengo una reserva a nombre de {name}.'], 'es.travel'],
    ['Habitación doce, dos noches. ¿Alguna pregunta?', 'Room twelve, two nights. Any questions?', ['desayuno', 'wifi', 'contraseña', 'a qué hora'], ['¿A qué hora es el desayuno?', '¿Cuál es la contraseña del wifi?'], 'es.travel'],
  ], 'El desayuno es de siete a diez. ¡Buenas noches!'),
  script('es', 'sc.pharmacy', ES, [
    ['Hola, ¿en qué le puedo ayudar?', 'Hello, how can I help you?', ['dolor de cabeza', 'me duele', 'necesito', 'algo para', 'garganta'], ['Necesito algo para el dolor de cabeza.', 'Me duele la garganta.'], 'es.greet'],
    ['Tome una pastilla tres veces al día, después de comer.', 'Take one tablet three times a day, after meals.', ['tres veces', 'después de comer', 'entendido', 'gracias', 'cada cuánto'], ['Tres veces al día después de comer. ¡Gracias!', 'Perdón, ¿cada cuánto?'], 'es.ser-estar'],
  ], '¡Que se mejore!'),

  /* ═════════════ B1 Harbour City ═════════════ */
  script('de', 'sc.flat', DE, [
    ['Willkommen! Das ist die Wohnung: zwei Zimmer, Küche, Bad. Was möchten Sie wissen?', 'Welcome! This is the flat: two rooms, kitchen, bathroom. What would you like to know?', ['miete', 'kostet', 'nebenkosten', 'kaution'], ['Wie hoch ist die Miete?', 'Sind die Nebenkosten in der Miete enthalten?'], 'de.cases'],
    ['Die Kaltmiete beträgt 750 Euro, dazu kommen 150 Euro Nebenkosten.', 'The base rent is 750 euros, plus 150 euros for utilities.', ['ab wann', 'frei', 'einziehen', 'haustiere', 'balkon'], ['Ab wann ist die Wohnung frei?', 'Darf man hier Haustiere halten?'], 'de.order'],
    ['Ab dem ersten Dezember. Haben Sie Interesse?', 'From the first of December. Are you interested?', ['interesse', 'unterlagen', 'bewerben', 'gern'], ['Ja, ich habe großes Interesse. Welche Unterlagen brauchen Sie?'], 'de.order'],
  ], 'Schicken Sie mir einfach Ihre Unterlagen per E-Mail. Ich melde mich bald!'),
  script('de', 'sc.doctor', DE, [
    ['Guten Tag, was führt Sie zu mir?', 'Good afternoon, what brings you here?', ['seit', 'schmerzen', 'fieber', 'husten', 'tut weh', 'tun weh'], ['Ich habe seit drei Tagen Fieber und Husten.', 'Mir tut seit gestern der Rücken weh.'], 'de.greet'],
    ['Verstehe. Nehmen Sie schon Medikamente?', 'I see. Are you already taking any medication?', ['keine', 'nehme', 'ibuprofen', 'tabletten', 'nein'], ['Nein, ich nehme keine Medikamente.', 'Ja, ich nehme seit gestern Ibuprofen.'], 'de.cases'],
    ['Gut. Ich schreibe Sie für drei Tage krank. Brauchen Sie eine Bescheinigung für Ihren Arbeitgeber?', "Good. I'll sign you off sick for three days. Do you need a certificate for your employer?", ['bescheinigung', 'arbeitgeber', 'bitte', 'hilfreich', 'nein'], ['Ja, bitte. Das wäre sehr hilfreich.'], 'de.order'],
  ], 'Hier, bitte. Trinken Sie viel und ruhen Sie sich aus. Gute Besserung!'),
  script('de', 'sc.train', DE, [
    ['Guten Tag. Leider hat Ihr Zug nach Hamburg vierzig Minuten Verspätung.', 'Hello. Unfortunately your train to Hamburg is forty minutes late.', ['anschluss', 'verpasse', 'umsteigen', 'verbindung', 'alternative'], ['Dann verpasse ich meinen Anschluss. Gibt es eine andere Verbindung?'], 'de.order'],
    ['Sie können den Regionalexpress um 14:10 Uhr nehmen und in Bremen umsteigen.', 'You can take the regional express at 14:10 and change in Bremen.', ['gilt', 'ticket', 'fahrkarte', 'gültig', 'reservierung'], ['Gilt mein Ticket auch für den Regionalexpress?'], 'de.cases'],
    ['Ja, wegen der Verspätung ist Ihre Zugbindung aufgehoben.', 'Yes, because of the delay your ticket is no longer tied to that train.', ['entschädigung', 'erstattung', 'danke', 'super'], ['Super, vielen Dank! Kann ich eine Entschädigung beantragen?'], 'de.greet'],
  ], 'Ja, das Formular finden Sie in der App. Gute Fahrt!'),

  script('en', 'sc.flat', EN, [
    ['Come in! Two bedrooms, a kitchen and a bathroom. What would you like to know?', 'Come in! Two bedrooms, a kitchen and a bathroom. What would you like to know?', ['rent', 'how much', 'bills', 'deposit'], ['How much is the rent?', 'Are the bills included in the rent?'], 'en.travel'],
    ["It's 1,200 a month, bills not included, plus a month's deposit.", "It's 1,200 a month, bills not included, plus a month's deposit.", ['move in', 'available', 'when', 'pets', 'balcony'], ['When is it available to move in?', 'Are pets allowed?'], 'en.travel'],
    ['From the first of December. Shall I put you down?', 'From the first of December. Shall I put you down?', ['interested', 'documents', 'references', 'yes'], ["Yes, I'm very interested. What documents do you need?"], 'en.greet'],
  ], "Just email me your references and I'll be in touch."),
  script('en', 'sc.doctor', EN, [
    ['Hello, what seems to be the problem?', 'Hello, what seems to be the problem?', ['since', 'fever', 'cough', 'pain', 'hurts', 'ache'], ["I've had a fever and a cough for three days.", 'My back has been hurting since yesterday.'], 'en.past'],
    ['I see. Are you taking anything for it?', 'I see. Are you taking anything for it?', ['nothing', 'taking', 'paracetamol', 'ibuprofen', 'no'], ["No, I'm not taking anything.", "I've been taking paracetamol since yesterday."], 'en.past'],
    ["I'll sign you off for three days. Do you need a note for work?", "I'll sign you off for three days. Do you need a note for work?", ['note', 'work', 'please', 'helpful', 'no'], ['Yes, please. That would be really helpful.'], 'en.greet'],
  ], 'Here you go. Plenty of fluids and rest. Get well soon!'),
  script('en', 'sc.train', EN, [
    ["I'm afraid your train to Manchester is running forty minutes late.", "I'm afraid your train to Manchester is running forty minutes late.", ['connection', 'miss', 'change', 'another train', 'alternative'], ["Then I'll miss my connection. Is there another train?"], 'en.travel'],
    ['You could take the 14:10 and change at Birmingham.', 'You could take the 14:10 and change at Birmingham.', ['ticket', 'valid', 'still', 'reservation'], ['Is my ticket still valid on that train?'], 'en.travel'],
    ["Yes, with a delay like this you can travel on any service.", 'Yes, with a delay like this you can travel on any service.', ['refund', 'compensation', 'claim', 'thanks'], ['Great, thanks. Can I claim compensation?'], 'en.greet'],
  ], 'You can, through Delay Repay on the website. Safe travels!'),

  /* ═════════════ B2 University Quarter ═════════════ */
  script('de', 'sc.seminar', DE, [
    ['Unser Thema heute: Sollte das Studium in Deutschland gebührenfrei bleiben? Was meinen Sie?', 'Our topic today: should university in Germany stay free of fees? What do you think?', ['meiner meinung nach', 'ich finde', 'ich bin der meinung', 'einerseits', 'ich denke'], ['Meiner Meinung nach sollte Bildung kostenlos bleiben, weil sie allen die gleichen Chancen gibt.', 'Ich finde, einerseits ist es fair, andererseits fehlt den Unis Geld.'], 'de.order'],
    ['Interessant. Aber wer soll die Universitäten dann finanzieren?', 'Interesting. But who should fund the universities then?', ['staat', 'steuern', 'finanzieren', 'unternehmen'], ['Der Staat sollte das über Steuern finanzieren, denn Akademiker zahlen später mehr Steuern.'], 'de.order'],
    ['Ein starkes Argument. Sehen Sie auch Nachteile?', 'A strong argument. Do you see any drawbacks too?', ['nachteil', 'allerdings', 'jedoch', 'zwar', 'überfüllt'], ['Zwar ist das System fair, allerdings sind viele Hörsäle überfüllt.'], 'de.cases'],
  ], 'Sehr differenziert argumentiert. Danke für Ihren Beitrag!'),
  script('de', 'sc.interview', DE, [
    ['Erzählen Sie mir bitte etwas über sich.', 'Please tell me a little about yourself.', ['ich studiere', 'erfahrung', 'master', 'praktikum', 'ich habe'], ['Ich studiere Big Data im Master und habe bereits Erfahrung in der Webentwicklung.'], 'de.greet'],
    ['Warum möchten Sie gerade bei uns arbeiten?', 'Why do you want to work for us in particular?', ['weil', 'begeistert', 'begeistern', 'interessiert', 'möchte'], ['Weil mich Ihre KI-Projekte begeistern und ich bei Ihnen viel lernen kann.'], 'de.order'],
    ['Was sind Ihre Stärken und Schwächen?', 'What are your strengths and weaknesses?', ['stärke', 'schwäche', 'ungeduldig', 'zuverlässig', 'arbeite daran'], ['Meine Stärke ist, dass ich schnell lerne. Manchmal bin ich ungeduldig, aber daran arbeite ich.'], 'de.cases'],
  ], 'Vielen Dank für das Gespräch. Wir melden uns bis Ende der Woche.'),
  script('de', 'sc.dispute', DE, [
    ['Entschuldigung, aber Ihre Musik war gestern bis zwei Uhr nachts sehr laut.', 'Excuse me, but your music was very loud last night until two in the morning.', ['tut mir leid', 'entschuldigung', 'wusste ich nicht', 'nicht wieder'], ['Das tut mir wirklich leid. Das wird nicht wieder vorkommen.'], 'de.greet'],
    ['Ich muss um sechs aufstehen. Könnten Sie ab zehn Uhr leiser sein?', 'I have to get up at six. Could you keep it down after ten?', ['natürlich', 'selbstverständlich', 'ab zehn', 'versprochen', 'leiser'], ['Selbstverständlich. Ab zehn Uhr achte ich darauf, versprochen.'], 'de.order'],
    ['Danke. Und am Samstag feiern Sie wieder?', 'Thanks. And you are having another party on Saturday?', ['geburtstag', 'vorbeikommen', 'eingeladen', 'bescheid'], ['Ja, ich habe Geburtstag. Möchten Sie vielleicht vorbeikommen?'], 'de.cases'],
  ], 'Oh, wie nett! Dann komme ich gern auf ein Glas vorbei.'),

  script('en', 'sc.seminar', EN, [
    ["Today's motion: university tuition should be free for everyone. Where do you stand?", "Today's motion: university tuition should be free for everyone. Where do you stand?", ['in my view', 'i believe', 'i would argue', 'on the one hand', 'i think'], ['In my view, education should be free because it gives everyone the same chances.', 'On the one hand it is fair, on the other universities need funding.'], 'en.greet'],
    ['Fair enough. But who should pay for it, then?', 'Fair enough. But who should pay for it, then?', ['taxes', 'government', 'state', 'funded'], ['It should be funded through taxes, since graduates go on to pay more tax.'], 'en.greet'],
    ['A strong point. Can you see any downsides?', 'A strong point. Can you see any downsides?', ['downside', 'however', 'admittedly', 'although', 'overcrowded'], ['Admittedly, free places can lead to overcrowded lecture halls.'], 'en.past'],
  ], 'A nuanced answer. Thanks for your contribution!'),
  script('en', 'sc.interview', EN, [
    ['So, tell me a bit about yourself.', 'So, tell me a bit about yourself.', ["i'm studying", 'i am studying', 'experience', 'master', 'internship'], ["I'm doing a master's in big data and I have experience in web development."], 'en.greet'],
    ['Why do you want to work here?', 'Why do you want to work here?', ['because', 'excited', 'passionate', 'interested', 'learn'], ["Because I'm genuinely excited about your AI projects and I'd learn a lot here."], 'en.greet'],
    ["What would you say is your biggest weakness?", "What would you say is your biggest weakness?", ['weakness', 'impatient', 'working on', 'tend to'], ["I tend to be impatient, but I'm working on it by planning more carefully."], 'en.past'],
  ], "Thanks for coming in. We'll be in touch by the end of the week."),
  script('en', 'sc.dispute', EN, [
    ['Sorry to bother you, but your music was really loud until two last night.', 'Sorry to bother you, but your music was really loud until two last night.', ['sorry', 'apologise', "didn't realise", 'won’t happen', "won't happen"], ["I'm really sorry. It won't happen again."], 'en.greet'],
    ['I have to be up at six. Could you keep it down after ten?', 'I have to be up at six. Could you keep it down after ten?', ['of course', 'absolutely', 'after ten', 'promise'], ['Absolutely. After ten it will be quiet, I promise.'], 'en.greet'],
    ['Thanks. Are you having another party on Saturday?', 'Thanks. Are you having another party on Saturday?', ['birthday', 'come over', 'join', 'invite'], ["It's my birthday, actually. Would you like to come over?"], 'en.greet'],
  ], "Oh, that's kind! I'll pop by for a drink."),

  /* ═════════════ C1 The Capital ═════════════ */
  script('de', 'sc.presentation', DE, [
    ['Sie haben das Wort. Bitte stellen Sie kurz die Ergebnisse Ihrer Analyse vor.', 'The floor is yours. Please briefly present the results of your analysis.', ['ergebnisse', 'zeigen', 'im vergleich', 'gestiegen', 'gesunken', 'prozent'], ['Die Ergebnisse zeigen, dass die Kundenzufriedenheit im Vergleich zum Vorjahr um zwölf Prozent gestiegen ist.'], 'de.order'],
    ['Worauf führen Sie diesen Anstieg zurück?', 'What do you attribute this increase to?', ['zurückzuführen', 'liegt daran', 'hauptsächlich', 'aufgrund'], ['Das ist hauptsächlich darauf zurückzuführen, dass wir den Kundenservice digitalisiert haben.'], 'de.cases'],
    ['Welche Empfehlung leiten Sie daraus ab?', 'What recommendation do you draw from that?', ['empfehle', 'empfehlen', 'schlage vor', 'sollten'], ['Ich empfehle, das Budget für digitale Kanäle im nächsten Quartal aufzustocken.'], 'de.order'],
  ], 'Überzeugend präsentiert. Das nehmen wir mit in die nächste Vorstandssitzung.'),
  script('de', 'sc.negotiation', DE, [
    ['Wir können Ihnen ein Einstiegsgehalt von 48.000 Euro anbieten.', 'We can offer you a starting salary of 48,000 euros.', ['vorgestellt', 'gehofft', 'angesichts', 'etwas mehr', 'marktüblich'], ['Vielen Dank. Angesichts meiner Erfahrung hatte ich mir eher 54.000 Euro vorgestellt.'], 'de.cases'],
    ['Das liegt über unserem Budget. Wo sehen Sie Spielraum?', "That's above our budget. Where do you see room to move?", ['homeoffice', 'weiterbildung', 'entgegenkommen', 'kompromiss'], ['Wenn Sie mir zwei Tage Homeoffice und ein Weiterbildungsbudget anbieten, könnte ich Ihnen entgegenkommen.'], 'de.order'],
    ['Einverstanden: 51.000 Euro und zwei Tage Homeoffice. Passt das für Sie?', 'Agreed: 51,000 euros and two days working from home. Does that work for you?', ['einverstanden', 'abgemacht', 'passt', 'freue mich'], ['Abgemacht. Ich freue mich auf die Zusammenarbeit.'], 'de.greet'],
  ], 'Wunderbar. Den Vertrag schicken wir Ihnen morgen zu.'),
  script('de', 'sc.formal', DE, [
    ['Bürgeramt, guten Tag. Worum geht es?', 'Citizens’ office, good afternoon. What is it about?', ['beschweren', 'beschwerde', 'seit', 'antrag', 'keine antwort'], ['Ich möchte mich beschweren: Ich warte seit sechs Wochen auf eine Antwort zu meinem Antrag.'], 'de.cases'],
    ['Das tut mir leid. Haben Sie eine Vorgangsnummer?', "I'm sorry about that. Do you have a reference number?", ['vorgangsnummer', 'aktenzeichen', 'lautet', 'nummer'], ['Ja, die Vorgangsnummer lautet 4711-B.'], 'de.order'],
    ['Ich sehe, es fehlt noch eine Meldebescheinigung. Können Sie diese nachreichen?', 'I see a registration certificate is still missing. Can you submit it?', ['nachreichen', 'selbstverständlich', 'hochladen', 'noch heute'], ['Selbstverständlich, ich reiche sie noch heute online nach.'], 'de.order'],
  ], 'Prima. Danach wird Ihr Antrag innerhalb von fünf Werktagen bearbeitet.'),

  script('en', 'sc.presentation', EN, [
    ['The floor is yours. Could you briefly walk us through your findings?', 'The floor is yours. Could you briefly walk us through your findings?', ['findings', 'show', 'compared', 'increased', 'per cent', 'percent'], ['Our findings show that customer satisfaction increased by twelve per cent compared to last year.'], 'en.past'],
    ['What would you attribute that to?', 'What would you attribute that to?', ['attribute', 'largely', 'due to', 'mainly', 'because'], ['We attribute it largely to the digitalisation of our customer service.'], 'en.past'],
    ['And what do you recommend we do next?', 'And what do you recommend we do next?', ['recommend', 'suggest', 'propose', 'should'], ['I recommend increasing the budget for digital channels next quarter.'], 'en.greet'],
  ], "Very convincing. We'll take this to the next board meeting."),
  script('en', 'sc.negotiation', EN, [
    ['We can offer you a starting salary of fifty thousand.', 'We can offer you a starting salary of fifty thousand.', ['hoping', 'expecting', 'given my', 'in mind', 'closer to'], ['Thank you. Given my experience, I was hoping for something closer to fifty-six.'], 'en.greet'],
    ["That's beyond our budget. Where's the flexibility on your side?", "That's beyond our budget. Where's the flexibility on your side?", ['remote', 'training', 'meet you', 'compromise', 'if you'], ['If you can offer two remote days and a training budget, I could meet you halfway.'], 'en.greet'],
    ['Fifty-three, two remote days. Do we have a deal?', 'Fifty-three, two remote days. Do we have a deal?', ['deal', 'agreed', 'sounds good', 'look forward'], ["It's a deal. I look forward to working with you."], 'en.greet'],
  ], "Excellent. We'll send the contract over tomorrow."),
  script('en', 'sc.formal', EN, [
    ['Council services, how can I help?', 'Council services, how can I help?', ['complaint', 'complain', 'weeks', 'application', 'no response'], ["I'd like to make a complaint: I've been waiting six weeks for a response to my application."], 'en.past'],
    ["I'm sorry to hear that. Do you have a reference number?", "I'm sorry to hear that. Do you have a reference number?", ['reference', 'number', "it's", 'it is'], ["Yes, it's 4711-B."], 'en.greet'],
    ["I can see we're still missing proof of address. Could you send that in?", "I can see we're still missing proof of address. Could you send that in?", ['of course', 'certainly', 'upload', 'today'], ["Certainly, I'll upload it today."], 'en.greet'],
  ], "Thank you. Your application will be processed within five working days."),

  /* ═════════════ C2 The Summit ═════════════ */
  script('de', 'sc.panel', DE, [
    ['Willkommen auf dem Podium. Wird künstliche Intelligenz das Sprachenlernen überflüssig machen?', 'Welcome to the panel. Will artificial intelligence make learning languages unnecessary?', ['keineswegs', 'im gegenteil', 'dennoch', 'meines erachtens', 'überflüssig'], ['Keineswegs. Zwar übersetzt KI immer besser, dennoch ersetzt sie nicht das Gefühl, wirklich verstanden zu werden.'], 'de.order'],
    ['Ihr Vorredner sieht das anders. Wie entkräften Sie sein Argument?', 'The previous speaker disagrees. How do you counter his argument?', ['entgegenhalten', 'außer acht', 'übersieht', 'verkennt'], ['Ich würde ihm entgegenhalten, dass er die kulturelle Dimension von Sprache völlig außer Acht lässt.'], 'de.cases'],
    ['Zum Schluss: Ihr Rat an alle, die eine Sprache lernen?', 'Finally: your advice to everyone learning a language?', ['traut euch', 'fehler', 'sprechen', 'mut', 'dranbleiben'], ['Traut euch zu sprechen. Fehler sind kein Scheitern, sondern der eigentliche Lernprozess.'], 'de.greet'],
  ], 'Ein wunderbares Schlusswort. Applaus, bitte!'),
  script('de', 'sc.mediation', DE, [
    ['Herr Weber meint, Frau Kaya habe seine Idee als ihre eigene präsentiert. Wie gehen wir damit um?', 'Mr Weber says Ms Kaya presented his idea as her own. How do we handle this?', ['sichtweise', 'zunächst', 'anhören', 'schlage vor', 'beide seiten'], ['Ich schlage vor, dass wir zunächst beide Sichtweisen anhören, ohne zu unterbrechen.'], 'de.order'],
    ['Frau Kaya sagt, die Idee sei gemeinsam entstanden. Und nun?', 'Ms Kaya says the idea came about jointly. What now?', ['missverständnis', 'künftig', 'vereinbaren', 'transparent'], ['Offenbar liegt ein Missverständnis vor. Lassen Sie uns künftig vereinbaren, Beiträge transparent zu benennen.'], 'de.order'],
  ], 'Beide nicken. Sehr diplomatisch gelöst, Hut ab.'),
  script('de', 'sc.story', DE, [
    ['Heute Abend: Geschichten! Erzählen Sie von einem Moment, in dem Sie ins Fettnäpfchen getreten sind.', 'Tonight: stories! Tell us about a time you put your foot in it.', ['fettnäpfchen', 'als ich', 'einmal', 'neulich', 'peinlich'], ['Als ich neu in Deutschland war, habe ich meinen Professor geduzt. Ein klassisches Fettnäpfchen!'], 'de.greet'],
    ['Ha! Und wie hat er reagiert?', 'Ha! And how did he react?', ['miene', 'verzogen', 'gelacht', 'er hat', 'reagiert'], ['Er hat keine Miene verzogen und gesagt: Wir sind hier nicht auf dem Fußballplatz.'], 'de.cases'],
    ['Und was haben Sie daraus gelernt?', 'And what did you learn from it?', ['gelernt', 'seitdem', 'im zweifel', 'lieber'], ['Seitdem gilt für mich: Im Zweifel lieber siezen.'], 'de.order'],
  ], 'Herrlich erzählt! Sie haben den ganzen Saal im Griff.'),

  script('en', 'sc.panel', EN, [
    ['Welcome to the panel. Will AI make learning languages obsolete?', 'Welcome to the panel. Will AI make learning languages obsolete?', ['by no means', 'far from it', 'nevertheless', 'obsolete', 'on the contrary'], ['Far from it. Machines may translate words, but they cannot make you feel understood.'], 'en.greet'],
    ['The previous speaker disagrees. How would you rebut him?', 'The previous speaker disagrees. How would you rebut him?', ['overlooks', 'fails to', 'counter', 'disregards'], ['I would counter that he entirely overlooks the cultural dimension of language.'], 'en.greet'],
    ['Finally, your advice to anyone learning a language?', 'Finally, your advice to anyone learning a language?', ['speak', 'mistakes', 'courage', 'keep going', 'dare'], ['Dare to speak. Mistakes are not failure; they are the learning itself.'], 'en.greet'],
  ], 'A wonderful closing thought. A round of applause, please!'),
  script('en', 'sc.mediation', EN, [
    ['Tom claims Priya passed his idea off as her own. How do we approach this?', 'Tom claims Priya passed his idea off as her own. How do we approach this?', ['both sides', 'first', 'hear', 'suggest', 'perspective'], ['I suggest we first hear both perspectives without interruption.'], 'en.greet'],
    ['Priya says it was a joint idea. Where do we go from here?', 'Priya says it was a joint idea. Where do we go from here?', ['misunderstanding', 'going forward', 'agree', 'credit', 'transparent'], ['It sounds like a misunderstanding. Going forward, let us agree to credit contributions openly.'], 'en.greet'],
  ], 'Both of them nod. Beautifully handled.'),
  script('en', 'sc.story', EN, [
    ['Story night! Tell us about a time you really put your foot in it.', 'Story night! Tell us about a time you really put your foot in it.', ['when i', 'once', 'embarrassing', 'foot in it'], ['When I first moved abroad, I called my professor by his first name. Classic foot-in-mouth moment.'], 'en.past'],
    ['Ha! How did he take it?', 'Ha! How did he take it?', ['straight face', 'laughed', 'he said', 'didn’t', "didn't"], ['He kept a straight face and said: "We are not at the pub, young man."'], 'en.past'],
    ['And the moral of the story?', 'And the moral of the story?', ['since then', 'when in doubt', 'learned', 'learnt'], ['Since then, my rule is: when in doubt, stay formal.'], 'en.past'],
  ], "Brilliantly told! You've got the whole room."),
  /* ═════════════ A1 Arrival Village · English diner ═════════════ */
  script('en', 'sc.complaint', EN, [
    ['Hiya, is everything alright with your meal?', 'Hiya, is everything alright with your meal?', ['cold', 'not what', 'ordered', 'sorry', 'problem', 'wrong'], ["Sorry, but my soup is cold.", "I'm afraid this isn't what I ordered."], 'en.food'],
    ['Oh no, I do apologise! Shall I bring you a fresh one?', 'Oh no, I do apologise! Shall I bring you a fresh one?', ['yes', 'please', 'lovely', 'thank'], ['Yes, please. That would be lovely.'], 'en.greet'],
  ], 'Coming right up, and dessert is on the house.'),

  /* ═════════════ Spanish · B1 to C2 ═════════════ */
  script('es', 'sc.flat', ES, [
    ['¡Pase! Dos habitaciones, cocina y baño. ¿Qué quiere saber?', 'Come in! Two bedrooms, kitchen and bathroom. What would you like to know?', ['alquiler', 'cuánto', 'gastos', 'fianza'], ['¿Cuánto cuesta el alquiler?', '¿Los gastos están incluidos?'], 'es.food'],
    ['Son 800 euros al mes, gastos aparte, y un mes de fianza.', "It's 800 euros a month, bills extra, plus a month's deposit.", ['cuándo', 'libre', 'mudarme', 'mascotas'], ['¿Desde cuándo está libre el piso?', '¿Se permiten mascotas?'], 'es.ser-estar'],
    ['Desde el uno de diciembre. ¿Le interesa?', 'From the first of December. Are you interested?', ['interesa', 'documentos', 'papeles'], ['Sí, me interesa mucho. ¿Qué documentos necesita?'], 'es.greet'],
  ], 'Mándeme los documentos por correo y le llamo pronto.'),
  script('es', 'sc.doctor', ES, [
    ['Buenas tardes, ¿qué le pasa?', "Good afternoon, what's wrong?", ['desde hace', 'fiebre', 'tos', 'me duele', 'dolor'], ['Tengo fiebre y tos desde hace tres días.', 'Me duele la espalda desde ayer.'], 'es.pret'],
    ['Entiendo. ¿Está tomando algún medicamento?', 'I see. Are you taking any medication?', ['ninguno', 'tomando', 'ibuprofeno', 'pastillas', 'no'], ['No, no estoy tomando ningún medicamento.', 'Sí, tomo ibuprofeno desde ayer.'], 'es.ser-estar'],
    ['Le doy la baja por tres días. ¿Necesita un justificante para el trabajo?', "I'll sign you off for three days. Do you need a note for work?", ['justificante', 'trabajo', 'por favor', 'útil'], ['Sí, por favor. Me sería muy útil.'], 'es.greet'],
  ], 'Aquí tiene. Beba mucha agua y descanse. ¡Que se mejore!'),
  script('es', 'sc.train', ES, [
    ['Lo siento, su tren a Barcelona lleva cuarenta minutos de retraso.', "I'm sorry, your train to Barcelona is forty minutes late.", ['conexión', 'perder', 'perderé', 'otro tren', 'alternativa'], ['Entonces perderé mi conexión. ¿Hay otro tren?'], 'es.travel'],
    ['Puede tomar el regional de las 14:10 y hacer transbordo en Zaragoza.', 'You can take the 14:10 regional train and change in Zaragoza.', ['billete', 'válido', 'sirve', 'reserva'], ['¿Mi billete es válido para ese tren?'], 'es.travel'],
    ['Sí, por el retraso puede viajar en cualquier tren.', 'Yes, because of the delay you can travel on any train.', ['reembolso', 'indemnización', 'reclamar', 'gracias'], ['Genial, gracias. ¿Puedo pedir una indemnización?'], 'es.greet'],
  ], 'Sí, el formulario está en la aplicación. ¡Buen viaje!'),
  script('es', 'sc.seminar', ES, [
    ['Debate de hoy: ¿la universidad debería ser gratuita para todos? ¿Usted qué opina?', "Today's debate: should university be free for everyone? What do you think?", ['en mi opinión', 'creo que', 'considero', 'por un lado', 'pienso'], ['En mi opinión, la educación debería ser gratuita porque da las mismas oportunidades a todos.'], 'es.subj'],
    ['Interesante. ¿Y quién debería financiarla?', 'Interesting. And who should pay for it?', ['estado', 'impuestos', 'financiar', 'empresas'], ['El Estado debería financiarla con impuestos, ya que los titulados pagan más impuestos después.'], 'es.subj'],
    ['Buen argumento. ¿Ve algún inconveniente?', 'Good argument. Do you see any drawbacks?', ['inconveniente', 'sin embargo', 'aunque', 'masificadas'], ['Aunque es justo, sin embargo muchas aulas están masificadas.'], 'es.subj'],
  ], 'Muy bien argumentado. ¡Gracias por su aportación!'),
  script('es', 'sc.interview', ES, [
    ['Cuénteme un poco sobre usted.', 'Tell me a little about yourself.', ['estudio', 'experiencia', 'máster', 'prácticas'], ['Estudio un máster en big data y tengo experiencia en desarrollo web.'], 'es.greet'],
    ['¿Por qué quiere trabajar con nosotros?', 'Why do you want to work with us?', ['porque', 'me apasiona', 'me interesa', 'aprender'], ['Porque me apasionan sus proyectos de IA y aquí aprendería mucho.'], 'es.subj'],
    ['¿Cuál diría que es su mayor debilidad?', 'What would you say is your biggest weakness?', ['debilidad', 'impaciente', 'trabajando', 'mejorar'], ['A veces soy impaciente, pero estoy trabajando en ello.'], 'es.ser-estar'],
  ], 'Gracias por venir. Le contestamos antes del viernes.'),
  script('es', 'sc.dispute', ES, [
    ['Perdone, pero anoche su música estuvo muy alta hasta las dos.', 'Excuse me, but your music was very loud last night until two.', ['lo siento', 'perdone', 'no volverá', 'no sabía'], ['Lo siento muchísimo. No volverá a pasar.'], 'es.pret'],
    ['Me levanto a las seis. ¿Podría bajar el volumen a partir de las diez?', 'I get up at six. Could you turn it down after ten?', ['claro', 'por supuesto', 'a partir de las diez', 'prometo'], ['Por supuesto. A partir de las diez, silencio, se lo prometo.'], 'es.subj'],
  ], '¡Gracias! Así da gusto tener vecinos.'),
  script('es', 'sc.presentation', ES, [
    ['Tiene la palabra. Presente brevemente los resultados de su análisis.', 'You have the floor. Briefly present the results of your analysis.', ['resultados', 'muestran', 'en comparación', 'ha aumentado', 'por ciento'], ['Los resultados muestran que la satisfacción del cliente ha aumentado un doce por ciento en comparación con el año pasado.'], 'es.pret'],
    ['¿A qué atribuye este aumento?', 'What do you attribute this increase to?', ['se debe', 'principalmente', 'gracias a', 'atribuyo'], ['Se debe principalmente a la digitalización del servicio al cliente.'], 'es.ser-estar'],
    ['¿Y qué recomienda?', 'And what do you recommend?', ['recomiendo', 'propongo', 'sugiero', 'deberíamos'], ['Recomiendo que aumentemos el presupuesto digital el próximo trimestre.'], 'es.subj'],
  ], 'Muy convincente. Lo llevaremos a la próxima reunión de dirección.'),
  script('es', 'sc.negotiation', ES, [
    ['Podemos ofrecerle un salario inicial de 38.000 euros.', 'We can offer you a starting salary of 38,000 euros.', ['esperaba', 'dada mi', 'teniendo en cuenta', 'algo más'], ['Gracias. Teniendo en cuenta mi experiencia, esperaba algo más cercano a 44.000.'], 'es.subj'],
    ['Eso supera nuestro presupuesto. ¿Dónde ve margen?', "That's over our budget. Where do you see room?", ['teletrabajo', 'formación', 'si me ofrecen', 'acuerdo', 'compromiso'], ['Si me ofrecen dos días de teletrabajo y formación, podríamos llegar a un acuerdo.'], 'es.subj'],
    ['De acuerdo: 41.000 y dos días de teletrabajo. ¿Trato hecho?', 'Agreed: 41,000 and two remote days. Deal?', ['trato hecho', 'de acuerdo', 'perfecto', 'encantado'], ['Trato hecho. Estoy encantado de unirme al equipo.'], 'es.greet'],
  ], 'Excelente. Le enviamos el contrato mañana.'),
  script('es', 'sc.formal', ES, [
    ['Ayuntamiento, buenos días. ¿En qué puedo ayudarle?', 'City hall, good morning. How can I help?', ['reclamación', 'quejarme', 'llevo', 'solicitud', 'respuesta'], ['Quiero presentar una reclamación: llevo seis semanas esperando respuesta a mi solicitud.'], 'es.pret'],
    ['Lo siento. ¿Tiene el número de expediente?', "I'm sorry. Do you have the file number?", ['expediente', 'número', 'es el'], ['Sí, el número de expediente es el 4711-B.'], 'es.ser-estar'],
    ['Falta el certificado de empadronamiento. ¿Puede enviarlo?', 'The registration certificate is missing. Can you send it?', ['por supuesto', 'hoy mismo', 'enviar', 'subir'], ['Por supuesto, lo envío hoy mismo.'], 'es.greet'],
  ], 'Perfecto. Su solicitud se tramitará en cinco días hábiles.'),
  script('es', 'sc.panel', ES, [
    ['Bienvenido al debate. ¿La inteligencia artificial hará innecesario aprender idiomas?', 'Welcome to the debate. Will AI make learning languages unnecessary?', ['en absoluto', 'al contrario', 'sin embargo', 'innecesario'], ['En absoluto. Aunque la IA traduzca cada vez mejor, no sustituye la sensación de ser comprendido.'], 'es.subj'],
    ['El ponente anterior opina lo contrario. ¿Cómo le rebatiría?', 'The previous speaker thinks the opposite. How would you rebut him?', ['pasa por alto', 'le diría', 'olvida', 'no tiene en cuenta'], ['Le diría que pasa por alto la dimensión cultural del idioma.'], 'es.subj'],
  ], '¡Un cierre magnífico! Un aplauso, por favor.'),
  script('es', 'sc.mediation', ES, [
    ['Marta dice que Luis presentó su idea como propia. ¿Cómo lo abordamos?', 'Marta says Luis presented her idea as his own. How do we approach it?', ['ambas partes', 'primero', 'escuchar', 'propongo'], ['Propongo que primero escuchemos a ambas partes sin interrumpir.'], 'es.subj'],
    ['Luis dice que la idea fue de los dos. ¿Y ahora?', 'Luis says the idea was both of theirs. Now what?', ['malentendido', 'en adelante', 'acordemos', 'transparente'], ['Parece un malentendido. En adelante, acordemos reconocer cada aportación de forma transparente.'], 'es.subj'],
  ], 'Los dos asienten. Muy diplomático, enhorabuena.'),
  script('es', 'sc.story', ES, [
    ['¡Noche de historias! Cuéntenos una vez que metió la pata.', 'Story night! Tell us about a time you put your foot in it.', ['meter la pata', 'metí la pata', 'una vez', 'cuando'], ['Una vez, recién llegado, tuteé a mi profesor. ¡Metí la pata hasta el fondo!'], 'es.pret'],
    ['¡Ja! ¿Y cómo reaccionó?', 'Ha! And how did he react?', ['se rió', 'serio', 'me dijo', 'reaccionó'], ['Se quedó serio y me dijo: esto no es un bar, joven.'], 'es.pret'],
    ['¿Y qué aprendió?', 'And what did you learn?', ['aprendí', 'desde entonces', 'en caso de duda'], ['Desde entonces, en caso de duda, siempre trato de usted.'], 'es.pret'],
  ], '¡Qué bien contado! Tiene a todo el público en el bolsillo.'),
];
