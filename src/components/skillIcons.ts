import { BrainIcon, LettersIcon, MicIcon, SpeakerIcon } from './ui/Icons';

/** One icon per skill, shared by exam parts and path nodes. */
export const SKILL_ICONS = {
  reading: BrainIcon,
  listening: SpeakerIcon,
  writing: LettersIcon,
  speaking: MicIcon,
} as const;
