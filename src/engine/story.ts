import type { LessonStep } from './lesson';
import type { Floor } from './tower';

export type LessonSceneId =
  | 'market'
  | 'street'
  | 'campus'
  | 'cafe'
  | 'station'
  | 'home'
  | 'clinic'
  | 'office'
  | 'festival'
  | 'library';

export type LessonScene = {
  id: LessonSceneId;
  label: string;
  location: string;
  role: string;
  partner: string;
  title: string;
  mission: string;
  opening: string;
  checkpoint: string;
  beatLabels: string[];
  targetLanguage: string;
};

type SceneTemplate = Omit<LessonScene, 'title' | 'mission' | 'opening' | 'checkpoint' | 'targetLanguage'> & {
  title: (floor: Floor) => string;
  mission: (langName: string) => string;
  opening: (langName: string) => string;
  checkpoint: (langName: string) => string;
};

const SCENES: SceneTemplate[] = [
  {
    id: 'market',
    label: 'Market errand',
    location: 'Corner shop',
    role: 'Customer',
    partner: 'Shopkeeper',
    title: (floor) => `Buy what you need: ${floor.title}`,
    mission: (langName) => `Ask, understand the reply, and leave the shop politely in ${langName}.`,
    opening: () => 'Ping walks you to the counter. The shopkeeper is busy, but friendly.',
    checkpoint: () => 'The shopkeeper understands you, smiles, and wraps the order.',
    beatLabels: ['Enter', 'Ask', 'Understand', 'Reply'],
  },
  {
    id: 'street',
    label: 'Street encounter',
    location: 'Village street',
    role: 'Traveler',
    partner: 'Stranger',
    title: (floor) => `Find your way: ${floor.title}`,
    mission: (langName) => `Stop someone kindly and make sense of the answer in ${langName}.`,
    opening: () => 'You and Ping step onto a busy street. Someone nearby can help.',
    checkpoint: () => 'The stranger points you in the right direction and the road opens.',
    beatLabels: ['Walk', 'Greet', 'Ask', 'Move'],
  },
  {
    id: 'campus',
    label: 'College day',
    location: 'Campus courtyard',
    role: 'New student',
    partner: 'Classmate',
    title: (floor) => `First day on campus: ${floor.title}`,
    mission: (langName) => `Meet a classmate, follow the topic, and answer clearly in ${langName}.`,
    opening: () => 'The bell rings across the courtyard. A classmate waves you over.',
    checkpoint: () => 'Your classmate understands you and saves you a seat.',
    beatLabels: ['Arrive', 'Meet', 'Study', 'Answer'],
  },
  {
    id: 'cafe',
    label: 'Cafe counter',
    location: 'Village cafe',
    role: 'Guest',
    partner: 'Barista',
    title: (floor) => `Order at the cafe: ${floor.title}`,
    mission: (langName) => `Order, confirm details, and respond naturally in ${langName}.`,
    opening: () => 'Steam rises behind the counter. Ping nudges you forward to order.',
    checkpoint: () => 'The barista gets the order right and calls your name.',
    beatLabels: ['Queue', 'Order', 'Confirm', 'Thanks'],
  },
  {
    id: 'station',
    label: 'Travel stop',
    location: 'Bus station',
    role: 'Passenger',
    partner: 'Ticket clerk',
    title: (floor) => `Catch the next ride: ${floor.title}`,
    mission: (langName) => `Handle a short travel exchange without losing the thread in ${langName}.`,
    opening: () => 'The next bus is almost here. The ticket window is still open.',
    checkpoint: () => 'The ticket clerk nods and your route is set.',
    beatLabels: ['Check', 'Ask', 'Listen', 'Board'],
  },
  {
    id: 'home',
    label: 'Home visit',
    location: 'Neighbor house',
    role: 'Guest',
    partner: 'Neighbor',
    title: (floor) => `Visit a neighbor: ${floor.title}`,
    mission: (langName) => `Handle a warm home conversation and respond with care in ${langName}.`,
    opening: () => 'A neighbor invites you inside. Ping waits by the doorway.',
    checkpoint: () => 'The visit goes smoothly and the neighbor invites you back.',
    beatLabels: ['Knock', 'Notice', 'Reply', 'Leave'],
  },
  {
    id: 'clinic',
    label: 'Help desk',
    location: 'Clinic desk',
    role: 'Visitor',
    partner: 'Receptionist',
    title: (floor) => `Explain what you need: ${floor.title}`,
    mission: (langName) => `Give clear information and understand the next step in ${langName}.`,
    opening: () => 'The clinic is calm but quick. The receptionist looks up from the desk.',
    checkpoint: () => 'The receptionist gives you the right form and the next instruction.',
    beatLabels: ['Arrive', 'Explain', 'Listen', 'Continue'],
  },
  {
    id: 'office',
    label: 'Workplace',
    location: 'Office lobby',
    role: 'Visitor',
    partner: 'Colleague',
    title: (floor) => `Start a workday: ${floor.title}`,
    mission: (langName) => `Keep a practical work conversation moving in ${langName}.`,
    opening: () => 'The lobby doors slide open. A colleague is waiting by the elevator.',
    checkpoint: () => 'Your colleague understands the plan and the meeting starts well.',
    beatLabels: ['Enter', 'Plan', 'Clarify', 'Go'],
  },
  {
    id: 'festival',
    label: 'Town square',
    location: 'Festival square',
    role: 'Visitor',
    partner: 'Local guide',
    title: (floor) => `Join the crowd: ${floor.title}`,
    mission: (langName) => `Talk with people around you and stay present in ${langName}.`,
    opening: () => 'Music carries across the square. Ping spots a local guide near the stalls.',
    checkpoint: () => 'The guide laughs, answers, and points you toward the next event.',
    beatLabels: ['Arrive', 'Notice', 'Ask', 'Join'],
  },
  {
    id: 'library',
    label: 'Study hall',
    location: 'Library desk',
    role: 'Student',
    partner: 'Librarian',
    title: (floor) => `Study with a guide: ${floor.title}`,
    mission: (langName) => `Ask for help, read the cue, and answer quietly in ${langName}.`,
    opening: () => 'The library is quiet. A librarian slides a note across the desk.',
    checkpoint: () => 'The librarian marks the page and you find exactly what you need.',
    beatLabels: ['Search', 'Read', 'Ask', 'Find'],
  },
];

function templateFor(floor: Floor): SceneTemplate {
  const title = floor.title.toLocaleLowerCase();
  if (/(shop|shopping|food|drink|order|ordering|cafe|bar|market)/.test(title)) return SCENES[0];
  if (/(place|direction|travel|street|around|lost|route|station)/.test(title)) return SCENES[1];
  if (/(college|campus|study|school|class|academic|learning)/.test(title)) return SCENES[2];
  if (/(work|job|office|professional)/.test(title)) return SCENES[7];
  if (/(health|body|clinic|wellbeing)/.test(title)) return SCENES[6];
  if (/(home|routine|neighbor|family|relationship)/.test(title)) return SCENES[5];
  return SCENES[(floor.level - 1) % SCENES.length];
}

export function lessonSceneFor(floor: Floor, langName: string): LessonScene {
  const template = templateFor(floor);
  return {
    ...template,
    title: template.title(floor),
    mission: template.mission(langName),
    opening: template.opening(langName),
    checkpoint: template.checkpoint(langName),
    targetLanguage: langName,
  };
}

export function storyCueForStep(scene: LessonScene, step: LessonStep): string {
  switch (step.kind) {
    case 'teach':
      return `${scene.partner} brings this phrase into the scene. Learn it before you answer.`;
    case 'recall':
      return `You notice "${step.item.term}" in the moment. What does it mean?`;
    case 'produce':
      return `${scene.partner} is waiting. Say "${step.item.translation}" in ${scene.targetLanguage}.`;
    case 'listen':
      return `${scene.partner} says a word aloud. Choose what you heard.`;
  }
}

export function guideLineForStep(scene: LessonScene, step: LessonStep): string {
  switch (step.kind) {
    case 'teach':
      return `This is the phrase that keeps the ${scene.location.toLocaleLowerCase()} scene moving.`;
    case 'recall':
      return `Read it like it is on a sign or message in front of you.`;
    case 'produce':
      return `Your turn. Answer like you are really the ${scene.role.toLocaleLowerCase()}.`;
    case 'listen':
      return `Listen once, then trust what you caught.`;
  }
}

export function storyResultLine(scene: LessonScene, passed: boolean): string {
  return passed
    ? scene.checkpoint
    : `${scene.partner} needs a clearer answer before this scene can continue.`;
}
