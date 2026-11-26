import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CastCharacter } from '../components/cast/Cast';
import { CAST, type CastId, type Mood } from '../components/cast/castData';
import { announceSessionEnd } from '../lib/session';
import { PingCharacterArt, type BuddyAction } from '../components/PingCharacterArt';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Confetti } from '../components/ui/Confetti';
import { CheckIcon, CloseIcon, GemIcon, LockIcon, MicIcon, MicOffIcon, SpeakerIcon } from '../components/ui/Icons';
import { languageByCode, personasForLang, vocabForLang, type VocabItem } from '../engine/content';
import { useTaughtVocab } from '../store';
import {
  getScript,
  respond,
  suggestionsFor,
  type ScenarioScript,
} from '../engine/conversation';
import { cn } from '../lib/cn';
import { speak, speechRecognitionSupported, stopSpeaking, useSpeechRecognition } from '../lib/speech';
import { dayKey, useStore } from '../store';

/*
  Village: SpeakUp's story mode.

  The learner walks around a small village and steps into everyday places:
  the bakery, the station, the neighbour's house, the diner. Each one is a
  short scripted conversation in the target language with the character who
  lives there. Other buildings lead to the rest of the app (tests, lab, duel).

  Three buildings a day carry an errand ("!"). Finishing an errand pays gems.
*/

type Speaker = CastId | 'ping';

type Building = {
  id: string;
  name: string;
  /** What you do there, in plain words. */
  activity: string;
  speaker: Speaker;
  /** Conversation scenario, or a route for buildings that open another screen. */
  scenarioId?: string;
  to?: string;
  art: BuildingArt;
};

type BuildingArt = { wall: string; roof: string; trim: string; kind: 'bakery' | 'station' | 'house' | 'diner' | 'library' | 'lab' | 'arena' };

type Village = {
  id: string;
  /** The CEFR stage this village teaches. Its band exam is the gate out of it. */
  band: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  name: string;
  tagline: string;
  buildings: Building[];
  /** For chapters still being written: what the learner will do there. */
  preview?: string[];
};

const ARRIVAL: Building[] = [
  { id: 'bakery', name: 'Bruno’s Bakery', activity: 'Order breakfast', speaker: 'bruno', scenarioId: 'sc.cafe', art: { wall: '#F3DDBF', roof: '#C2552D', trim: '#8E4A1C', kind: 'bakery' } },
  { id: 'station', name: 'Train Station', activity: 'Ask for directions', speaker: 'kiki', scenarioId: 'sc.lost', art: { wall: '#D8E4DC', roof: '#2F7D6B', trim: '#1F5246', kind: 'station' } },
  { id: 'house', name: 'Ping’s House', activity: 'Meet your neighbour', speaker: 'ping', scenarioId: 'sc.smalltalk', art: { wall: '#F6E7C8', roof: '#B45309', trim: '#7C3A0A', kind: 'house' } },
  { id: 'diner', name: 'Rook’s Diner', activity: 'Sort out a bad order', speaker: 'rook', scenarioId: 'sc.complaint', art: { wall: '#E7DFF5', roof: '#6D4BC2', trim: '#3F2A7A', kind: 'diner' } },
  { id: 'library', name: 'The Library', activity: 'Take a level exam', speaker: 'tortle', to: '/app/tests', art: { wall: '#E9E4CF', roof: '#4E7A35', trim: '#33521F', kind: 'library' } },
  { id: 'lab', name: 'Sound Lab', activity: 'Tune your pronunciation', speaker: 'nova', to: '/app/lab', art: { wall: '#E3E9EC', roof: '#4B5A61', trim: '#2C363B', kind: 'lab' } },
  { id: 'arena', name: 'The Arena', activity: 'Duel Rook', speaker: 'rook', to: '/app/play/duel', art: { wall: '#F2D9D3', roof: '#B4433A', trim: '#7A231C', kind: 'arena' } },
];

const MARKET: Building[] = [
  { id: 'market', name: 'Kiki’s Fruit Stall', activity: 'Buy fruit and pay', speaker: 'kiki', scenarioId: 'sc.market', art: { wall: '#FDE8D0', roof: '#E9772E', trim: '#7A3410', kind: 'bakery' } },
  { id: 'hotel', name: 'Hotel Sonne', activity: 'Check in for the night', speaker: 'tortle', scenarioId: 'sc.hotel', art: { wall: '#F3EBD8', roof: '#8A5A2B', trim: '#5B3416', kind: 'station' } },
  { id: 'pharmacy', name: 'Nova’s Pharmacy', activity: 'Get something for a headache', speaker: 'nova', scenarioId: 'sc.pharmacy', art: { wall: '#E3F3EC', roof: '#2F9E7A', trim: '#1F5246', kind: 'house' } },
  exam('A2', '#E9E4CF', '#E9772E', '#7A3410'),
  arena('arena2'),
];

/*
  One village per CEFR stage, the same six stages for every language. To leave
  a village you need both halves: every conversation in it, and that stage's
  band exam (reading, listening, writing and speaking) from the Library.
*/
function exam(band: string, wall: string, roof: string, trim: string): Building {
  return {
  id: `exam-${band}`,
  name: 'Exam Hall',
  activity: `Take the ${band} exam`,
  speaker: 'tortle',
  to: `/app/exam/${band}`,
  art: { wall, roof, trim, kind: 'library' },
  };
}
function arena(id: string): Building {
  return {
  id,
  name: 'The Arena',
  activity: 'Duel Rook',
  speaker: 'rook',
  to: '/app/play/duel',
  art: { wall: '#F2D9D3', roof: '#B4433A', trim: '#7A231C', kind: 'arena' },
  };
}

const HARBOUR: Building[] = [
  { id: 'flat', name: 'Harbour Flats', activity: 'View a flat to rent', speaker: 'rook', scenarioId: 'sc.flat', art: { wall: '#E6EEF2', roof: '#3D6B80', trim: '#24495A', kind: 'house' } },
  { id: 'doctor', name: 'Dr. Nova’s Practice', activity: 'See the doctor', speaker: 'nova', scenarioId: 'sc.doctor', art: { wall: '#EEF6F2', roof: '#2F9E7A', trim: '#1F5246', kind: 'lab' } },
  { id: 'train', name: 'Harbour Station', activity: 'Your train is late', speaker: 'kiki', scenarioId: 'sc.train', art: { wall: '#D8E4DC', roof: '#2F7D6B', trim: '#1F5246', kind: 'station' } },
  exam('B1', '#E9E4CF', '#3D6B80', '#24495A'),
  arena('arena-b1'),
];

const CAMPUS: Building[] = [
  { id: 'seminar', name: 'Lecture Hall', activity: 'Debate in a seminar', speaker: 'tortle', scenarioId: 'sc.seminar', art: { wall: '#EFE7DA', roof: '#7A4E2D', trim: '#4E301A', kind: 'library' } },
  { id: 'interview', name: 'Startup Loft', activity: 'Job interview', speaker: 'nova', scenarioId: 'sc.interview', art: { wall: '#E9E9F2', roof: '#5B5FC7', trim: '#373A8A', kind: 'lab' } },
  { id: 'dispute', name: 'Student Flats', activity: 'Sort it out with a neighbour', speaker: 'rook', scenarioId: 'sc.dispute', art: { wall: '#F3E5DE', roof: '#B4433A', trim: '#7A231C', kind: 'house' } },
  exam('B2', '#E9E4CF', '#7A4E2D', '#4E301A'),
  arena('arena-b2'),
];

const CAPITAL: Building[] = [
  { id: 'presentation', name: 'Headquarters', activity: 'Present your results', speaker: 'tortle', scenarioId: 'sc.presentation', art: { wall: '#E7EAEE', roof: '#2C363B', trim: '#1B2226', kind: 'station' } },
  { id: 'negotiation', name: 'The Boardroom', activity: 'Negotiate your salary', speaker: 'rook', scenarioId: 'sc.negotiation', art: { wall: '#EDE5F6', roof: '#6D4BC2', trim: '#3F2A7A', kind: 'diner' } },
  { id: 'formal', name: 'City Hall', activity: 'Make a formal complaint', speaker: 'bruno', scenarioId: 'sc.formal', art: { wall: '#F1EAD8', roof: '#8A5A2B', trim: '#5B3416', kind: 'library' } },
  exam('C1', '#E9E4CF', '#2C363B', '#1B2226'),
  arena('arena-c1'),
];

const SUMMIT: Building[] = [
  { id: 'panel', name: 'Grand Forum', activity: 'Debate on a panel', speaker: 'tortle', scenarioId: 'sc.panel', art: { wall: '#F5EEDC', roof: '#B7862B', trim: '#7A5718', kind: 'library' } },
  { id: 'mediation', name: 'Peace Pavilion', activity: 'Mediate a conflict', speaker: 'bruno', scenarioId: 'sc.mediation', art: { wall: '#EAF3E6', roof: '#4E7A35', trim: '#33521F', kind: 'house' } },
  { id: 'story', name: 'Story Theatre', activity: 'Tell a story on stage', speaker: 'ping', scenarioId: 'sc.story', art: { wall: '#F6E1E1', roof: '#B4433A', trim: '#7A231C', kind: 'arena' } },
  exam('C2', '#E9E4CF', '#B7862B', '#7A5718'),
  arena('arena-c2'),
];

const VILLAGES: Village[] = [
  { id: 'arrival', band: 'A1', name: 'Arrival Village', tagline: 'A1 · First steps: coffee, directions, neighbours.', buildings: ARRIVAL },
  { id: 'market', band: 'A2', name: 'Market Town', tagline: 'A2 · Everyday errands: the market, a hotel, the pharmacy.', buildings: MARKET },
  { id: 'harbour', band: 'B1', name: 'Harbour City', tagline: 'B1 · Independent life: renting a flat, the doctor, a late train.', buildings: HARBOUR },
  { id: 'campus', band: 'B2', name: 'University Quarter', tagline: 'B2 · Opinions and arguments: a seminar debate, a job interview, a neighbour.', buildings: CAMPUS },
  { id: 'capital', band: 'C1', name: 'The Capital', tagline: 'C1 · Professional life: presenting, negotiating, a formal complaint.', buildings: CAPITAL },
  { id: 'summit', band: 'C2', name: 'The Summit', tagline: 'C2 · Mastery: a panel debate, mediation, telling a story with style.', buildings: SUMMIT },
];

const BUILDINGS = [...ARRIVAL, ...MARKET, ...HARBOUR, ...CAMPUS, ...CAPITAL, ...SUMMIT];

const ERRAND_GEMS = 15;

/** Deterministic daily pick so errands don't reshuffle on every render. */
function errandsFor(day: string, ids: string[]): string[] {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [...ids];
  const out: string[] = [];
  while (pool.length && out.length < 3) {
    h = (h * 1103515245 + 12345) >>> 0;
    out.push(pool.splice(h % pool.length, 1)[0]);
  }
  return out;
}

export function VillageScreen() {
  const navigate = useNavigate();
  const reduced = !!useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const villageDay = useStore((s) => s.villageDay);
  const villageVisited = useStore((s) => s.villageVisited);
  const metBuildings = useStore((s) => s.metBuildings);
  const clearedBands = useStore((s) => s.clearedBands);
  const lang = languageByCode(targetLang);
  const [open, setOpen] = useState<Building | null>(null);

  const today = dayKey(Date.now());
  const visited = villageDay === today ? villageVisited : [];

  // A village unlocks once every conversation in the one before it is done.
  const villageState = useMemo(
    () =>
      VILLAGES.map((v, i) => {
        const talks = v.buildings.filter((b) => b.scenarioId && getScript(b.scenarioId, targetLang));
        const met = talks.filter((b) => metBuildings.includes(`${targetLang}:${b.id}`)).length;
        return { village: v, talks: talks.length, met, index: i };
      }),
    [targetLang, metBuildings],
  );
  const bandPassed = (band: string) => clearedBands.includes(`${targetLang}.${band}`);
  let unlockedUpTo = 0;
  for (let i = 1; i < villageState.length; i++) {
    const prev = villageState[i - 1];
    if (prev.talks > 0 && prev.met >= prev.talks && bandPassed(prev.village.band)) unlockedUpTo = i;
    else break;
  }
  const current = villageState[unlockedUpTo];
  const nextLocked = villageState[unlockedUpTo + 1];
  const [villageIdx, setVillageIdx] = useState(() => unlockedUpTo);
  // Locked villages can be previewed but not entered.
  const village = VILLAGES[villageIdx];
  const villageLocked = villageIdx > unlockedUpTo;
  const [walking, setWalking] = useState(false);

  const talkable = useMemo(
    () => village.buildings.filter((b) => b.scenarioId && getScript(b.scenarioId, targetLang)).map((b) => b.id),
    [targetLang, village],
  );
  const errands = useMemo(() => (villageLocked ? [] : errandsFor(today, talkable)), [today, talkable, villageLocked]);
  const errandsDone = errands.filter((e) => visited.includes(e)).length;

  const enter = (b: Building) => {
    if (b.to) navigate(b.to);
    else if (b.scenarioId && getScript(b.scenarioId, targetLang)) setOpen(b);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-headline">The Village</h2>
          <p className="mt-1.5 max-w-xl text-body text-fg-muted">
            Walk in, talk to the locals, and handle real life in {lang.name}. Each village is one CEFR stage.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-card bg-surface px-4 py-2.5 hairline">
          <div>
            <p className="text-micro text-fg-subtle">Today&apos;s errands</p>
            <p className="tnum text-label font-semibold">
              {errandsDone}/{errands.length} done
            </p>
          </div>
          <div className="flex gap-1">
            {errands.map((e) => (
              <span
                key={e}
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-full text-micro font-bold',
                  visited.includes(e) ? 'bg-mastery/15 text-mastery' : 'bg-warn/15 text-warn',
                )}
                title={BUILDINGS.find((b) => b.id === e)?.name}
              >
                {visited.includes(e) ? <CheckIcon size={13} /> : '!'}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Village picker: the road between villages */}
      <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Villages">
        {villageState.map(({ village: v, talks, met, index }) => {
          const locked = index > unlockedUpTo;
          const active = v.id === village.id;
          const prev = villageState[index - 1];
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (active) return;
                setWalking(true);
                window.setTimeout(() => {
                  setVillageIdx(index);
                  setWalking(false);
                }, reduced ? 0 : 650);
              }}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-pill px-3 py-2 text-left transition-colors',
                active ? 'bg-primary text-on-primary' : locked ? 'bg-elevated/60 text-fg-subtle' : 'bg-elevated text-fg hairline hover:bg-elevated/70',
              )}
            >
              <span className={cn('rounded px-1 font-mono text-micro font-bold', active ? 'bg-on-primary/20' : 'bg-bg/60')}>{v.band}</span>
              <span className="text-label font-semibold">{v.name}</span>
              {locked ? (
                <LockIcon size={13} className="text-fg-subtle" aria-label="locked" />
              ) : (
                <span className={cn('tnum text-micro', active ? 'text-on-primary/80' : 'text-fg-subtle')}>
                  {met}/{talks}
                </span>
              )}
              {locked && prev && <span className="sr-only">Unlocks after {prev.village.name}</span>}
            </button>
          );
        })}
      </div>

      {/* What it takes to reach the next village */}
      {nextLocked && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-card border border-dashed border-line-strong/60 bg-elevated/40 px-4 py-3">
          <p className="text-label font-semibold">To reach {nextLocked.village.name} ({nextLocked.village.band}):</p>
          <span className={cn('flex items-center gap-1.5 text-label', current.met >= current.talks && current.talks > 0 ? 'text-mastery' : 'text-fg-muted')}>
            {current.met >= current.talks && current.talks > 0 ? <CheckIcon size={14} /> : <span className="tnum">{current.met}/{current.talks}</span>}
            Talk to everyone in {current.village.name}
          </span>
          <button
            type="button"
            onClick={() => navigate(`/app/exam/${current.village.band}`)}
            className={cn('flex cursor-pointer items-center gap-1.5 text-label hover:underline', bandPassed(current.village.band) ? 'text-mastery' : 'text-fg-muted')}
          >
            {bandPassed(current.village.band) ? <CheckIcon size={14} /> : <span className="font-mono text-micro font-bold">{current.village.band}</span>}
            Pass the {current.village.band} exam in the Library
          </button>
        </div>
      )}

      {/* The map */}
      <motion.div
        key={village.id}
        initial={reduced ? false : { opacity: 0, x: 40 }}
        animate={walking && !reduced ? { opacity: 0, x: -40 } : { opacity: 1, x: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-panel border border-line bg-surface bg-gradient-to-b from-info/10 via-surface to-mastery/12 p-4 shadow-e1 sm:p-6"
      >
        <p className="relative mb-4 text-label text-fg-muted">
          {village.tagline}
          {villageLocked && <span className="ml-2 font-semibold text-warn">Locked: clear the stage before it first.</span>}
        </p>
        {village.buildings.length === 0 && village.preview && (
          <div className="relative grid gap-2 sm:grid-cols-2">
            {village.preview.map((p) => (
              <div key={p} className="rounded-card bg-surface/70 px-4 py-3 text-label text-fg-muted hairline">{p}</div>
            ))}
            <p className="text-micro text-fg-subtle sm:col-span-2">This chapter is being written.</p>
          </div>
        )}

        <div className="relative grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {village.buildings.map((b, i) => {
            const isTalk = !!b.scenarioId;
            const available = !villageLocked && (!isTalk || talkable.includes(b.id));
            const isErrand = errands.includes(b.id);
            const done = visited.includes(b.id);
            return (
              <motion.button
                key={b.id}
                type="button"
                onClick={() => enter(b)}
                disabled={!available}
                initial={reduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reduced ? 0 : i * 0.07, type: 'spring', stiffness: 260, damping: 22 }}
                whileHover={reduced || !available ? undefined : { y: -5 }}
                whileTap={reduced || !available ? undefined : { scale: 0.97 }}
                className="group relative flex cursor-pointer flex-col items-center text-center disabled:cursor-not-allowed disabled:opacity-55"
                aria-label={`${b.name}: ${b.activity}${isErrand && !done ? ', errand today' : ''}${done ? ', done today' : ''}${!available ? `, not available in ${lang.name} yet` : ''}`}
              >
                <div className="relative">
                  <BuildingSvg art={b.art} />
                  {/* Resident standing at the door */}
                  <div className="absolute -bottom-1 -right-3 transition-transform duration-300 group-hover:-translate-y-1">
                    {b.speaker === 'ping' ? (
                      <PingCharacterArt action="wave" size={54} reduced={reduced} />
                    ) : (
                      <CastCharacter id={b.speaker} size={54} mood="idle" />
                    )}
                  </div>
                  {/* Errand marker */}
                  {isErrand && available && (
                    <motion.span
                      style={{ x: '-50%' }}
              className={cn(
                        'absolute -top-3 left-1/2 grid h-8 w-8 place-items-center rounded-full text-label font-black shadow-e2',
                        done ? 'bg-mastery text-white' : 'bg-warn text-white',
                      )}
                      animate={reduced || done ? undefined : { y: [0, -6, 0] }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      {done ? <CheckIcon size={15} /> : '!'}
                    </motion.span>
                  )}
                </div>
                <p className="mt-2 text-label font-semibold">{b.name}</p>
                <p className="text-micro text-fg-muted">
                  {available ? b.activity : villageLocked ? 'Locked' : `Opens soon in ${lang.name}`}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* village path */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-mastery/25" />
      </motion.div>

      {/*
        Portal to <body>: the page wrapper animates with a transform, which
        would otherwise trap this fixed overlay under the mobile nav bar.
      */}
      {createPortal(
        <AnimatePresence>
          {open && <Visit building={open} onClose={() => setOpen(null)} isErrand={errands.includes(open.id)} />}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

/* ───────────────────────────── A visit ───────────────────────────── */

type Line = { id: number; from: 'them' | 'you'; text: string; translation?: string; good?: boolean };

function Visit({ building, onClose, isErrand }: { building: Building; onClose: () => void; isErrand: boolean }) {
  const reduced = !!useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const learnerName = useStore((s) => s.profile.name);
  const answer = useStore((s) => s.answer);
  const completeVisit = useStore((s) => s.completeVisit);
  const lang = languageByCode(targetLang);
  const persona = personasForLang(targetLang)[0];
  const script = getScript(building.scenarioId ?? '', targetLang) as ScenarioScript;

  const [lines, setLines] = useState<Line[]>([]);
  const [beat, setBeat] = useState(0);
  const [misses, setMisses] = useState(0);
  const [mood, setMood] = useState<Mood>('talk');
  const [busy, setBusy] = useState(true);
  const [finished, setFinished] = useState(false);
  const [paid, setPaid] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(false);
  const [stage, setStage] = useState<'warmup' | 'talk'>('warmup');
  const [typing, setTyping] = useState(false);
  const taught = useTaughtVocab(targetLang);
  // Warm-up words: what you've been taught, topped up from the course.
  const warmupWords = useMemo(() => {
    // Top up from the START of the course (it is ordered easy → hard), so a
    // brand-new A1 learner gets "hallo" and "danke", not B-level words.
    const pool =
      taught.length >= 4
        ? taught
        : [...taught, ...vocabForLang(targetLang).filter((v) => !taught.includes(v)).slice(0, 8)];
    const uniq = new Map<string, VocabItem>();
    for (const v of [...pool].sort(() => 0.5 - Math.random())) if (!uniq.has(v.translation)) uniq.set(v.translation, v);
    return [...uniq.values()].slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [typed, setTyped] = useState('');
  const [micOn, setMicOn] = useState(false);
  const recognition = useSpeechRecognition(persona?.voiceLocale ?? lang.locale);
  const micSupported = speechRecognitionSupported();
  const logRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  const say = (text: string, translation?: string) => {
    setLines((l) => [...l, { id: ++seq.current, from: 'them', text, translation }]);
    setMood('talk');
    void speak(text, { locale: persona?.voiceLocale ?? lang.locale, rate: 0.9 });
    window.setTimeout(() => {
      setMood('idle');
      setBusy(false);
    }, reduced ? 100 : 900);
  };

  // Opening line once the warm-up is done (or skipped).
  useEffect(() => {
    if (stage !== 'talk' || !script || !persona) return;
    const first = script.beats[0];
    const t = window.setTimeout(() => say(first.say[persona.id] ?? Object.values(first.say)[0], first.translation), reduced ? 0 : 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [lines, reduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Answer choices: the right reply plus two that belong to other moments.
  const choices = useMemo(() => {
    if (!script || finished) return [];
    const right = suggestionsFor(script, beat, learnerName)[0];
    if (!right) return [];
    const others: string[] = [];
    for (const sid of ['sc.cafe', 'sc.lost', 'sc.smalltalk', 'sc.complaint']) {
      const sc = getScript(sid, targetLang);
      sc?.beats.forEach((_, i) => {
        if (sc === script && i === beat) return;
        others.push(...suggestionsFor(sc, i, learnerName));
      });
    }
    const distractors = others.filter((o) => o !== right).sort(() => 0.5 - Math.random()).slice(0, 2);
    return [right, ...distractors].sort(() => 0.5 - Math.random());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script, beat, finished, targetLang]);

  const reply = async (text: string, kind: 'choice' | 'typed' | 'speech') => {
    if (!text.trim() || busy || finished || !script || !persona) return;
    setBusy(true);
    const res = await respond(script, persona, beat, text, misses);
    setLines((l) => [...l, { id: ++seq.current, from: 'you', text, good: res.advanced }]);
    if (res.skillId) answer(res.skillId, res.advanced, kind === 'speech' ? 6000 * (1 - res.match) + 2500 : 3500, kind);

    if (res.advanced) {
      setMisses(0);
      setMood('cheer');
    } else {
      setMisses((m) => m + 1);
      setMood('think');
    }
    setBeat(res.nextBeat);
    window.setTimeout(() => {
      say(res.reply, res.translation);
      if (res.finished) {
        setFinished(true);
        window.setTimeout(() => {
          setMood('cheer');
          setConfetti(true);
          // Always record the visit (it unlocks new villages); only errands pay.
          setPaid(completeVisit(building.id, isErrand ? ERRAND_GEMS : 0));
          announceSessionEnd();
        }, reduced ? 200 : 1400);
      }
    }, reduced ? 150 : 700);
  };

  const toggleMic = () => {
    if (micOn) {
      const said = (recognition.transcript || recognition.interim).trim();
      recognition.stop();
      setMicOn(false);
      recognition.setTranscript('');
      void reply(said, 'speech');
    } else {
      recognition.start();
      setMicOn(true);
    }
  };

  const pingAction: BuddyAction = mood === 'cheer' ? 'celebrate' : mood === 'think' ? 'thinking' : mood === 'talk' ? 'talk' : 'idle';
  const speakerName = building.speaker === 'ping' ? 'Ping' : CAST[building.speaker].name;

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-bg/70 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${building.name}: ${building.activity}`}
    >
      <Confetti active={confetti} onComplete={() => setConfetti(false)} />
      <motion.div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-panel border border-line bg-surface shadow-2xl sm:rounded-panel"
        initial={reduced ? { opacity: 0 } : { y: 80, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="min-w-0">
            <p className="text-micro uppercase tracking-widest text-fg-subtle">{building.activity}</p>
            <h3 className="truncate text-title">{building.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            {isErrand && <Badge tone="warn">Errand +{ERRAND_GEMS}</Badge>}
            <button
              type="button"
              onClick={onClose}
              aria-label="Leave"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-pill text-fg-muted hover:bg-elevated hover:text-fg"
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        {/*
          Everything below the header scrolls as one area. Squeezing the scene
          on short windows made the speaker column spill over the answers.
          The big speaker column only shows on wide AND tall screens.
        */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* Scene */}
        <div className="grid sm:[@media(min-height:640px)]:grid-cols-[200px_1fr]">
          <div className="relative hidden min-h-[260px] flex-col items-center justify-end overflow-hidden border-r border-line bg-gradient-to-b from-transparent to-elevated/60 pb-4 sm:[@media(min-height:640px)]:flex">
            <div className="absolute inset-x-4 top-6 opacity-30">
              <BuildingSvg art={building.art} />
            </div>
            <div className="relative">
              {building.speaker === 'ping' ? (
                <PingCharacterArt action={pingAction} size={140} boosted reduced={reduced} speaking={mood === 'talk'} />
              ) : (
                <CastCharacter id={building.speaker} mood={mood} size={130} />
              )}
            </div>
            <p className="relative mt-1 text-label font-semibold">{speakerName}</p>
          </div>

          <div ref={logRef} className={cn('flex max-h-[42dvh] flex-col gap-3 overflow-y-auto px-4 sm:max-h-[420px]', stage === 'warmup' ? 'py-3' : 'min-h-[160px] py-4')}>
            {/* Phones and short windows: small speaker strip */}
            <div className="flex items-center gap-2 sm:[@media(min-height:640px)]:hidden">
              {building.speaker === 'ping' ? (
                <PingCharacterArt action={pingAction} size={52} reduced={reduced} />
              ) : (
                <CastCharacter id={building.speaker} mood={mood} size={48} />
              )}
              <p className="text-label font-semibold">{speakerName}</p>
            </div>
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.div
                  key={l.id}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={cn('max-w-[85%]', l.from === 'you' ? 'self-end' : 'self-start')}
                >
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-2.5',
                      l.from === 'them'
                        ? 'rounded-bl-sm bg-elevated'
                        : l.good
                          ? 'rounded-br-sm bg-primary text-on-primary'
                          : 'rounded-br-sm border border-warn/40 bg-warn/10',
                    )}
                  >
                    <p className="text-body">{l.text}</p>
                    {l.from === 'them' && l.translation && (
                      <p className="mt-0.5 text-micro text-fg-muted">{l.translation}</p>
                    )}
                  </div>
                  {l.from === 'them' && (
                    <button
                      type="button"
                      onClick={() => void speak(l.text, { locale: persona?.voiceLocale ?? lang.locale, rate: 0.8 })}
                      className="mt-1 flex cursor-pointer items-center gap-1 text-micro text-fg-subtle hover:text-primary"
                    >
                      <SpeakerIcon size={12} /> Hear again
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Reply area */}
        <div className="border-t border-line bg-bg/40 px-4 py-4">
          {stage === 'warmup' ? (
            <div>
              <p className="mb-1 text-label font-semibold">
                {speakerName} shows you around first. Match each word to its meaning.
              </p>
              <MatchColumns
                words={warmupWords}
                locale={persona?.voiceLocale ?? lang.locale}
                onDone={() => setStage('talk')}
              />
              <button
                type="button"
                onClick={() => setStage('talk')}
                className="mt-3 cursor-pointer text-micro font-semibold text-fg-subtle hover:text-fg"
              >
                Skip warm-up
              </button>
            </div>
          ) : finished && paid !== null ? (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left"
            >
              <div>
                <p className="text-title">Conversation complete!</p>
                <p className="text-label text-fg-muted">
                  {paid > 0 ? 'Errand done.' : isErrand ? 'Errand already done today.' : 'Nicely handled.'} {speakerName} will remember you.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {paid > 0 && (
                  <Badge tone="primary" icon={<GemIcon size={13} />}>
                    +{paid} gems
                  </Badge>
                )}
                <Button onClick={onClose}>Back to the village</Button>
              </div>
            </motion.div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                  {micOn
                    ? 'Listening…'
                    : typing
                      ? `Reply in ${lang.name}`
                      : beat % 2 === 1
                        ? 'Build your reply'
                        : 'Choose your reply'}
                </p>
                <button
                  type="button"
                  onClick={() => setTyping((v) => !v)}
                  aria-pressed={typing}
                  className={cn(
                    'cursor-pointer rounded-pill px-2.5 py-1 text-micro font-semibold',
                    typing ? 'bg-primary/15 text-primary' : 'text-fg-muted hover:bg-elevated',
                  )}
                >
                  {typing ? 'Use tiles' : 'Type instead'}
                </button>
              </div>

              {!typing && beat % 2 === 1 && choices[0] ? (
                <SentenceTiles
                  key={`tiles-${beat}-${misses}`}
                  target={suggestionsFor(script, beat, learnerName)[0] ?? ''}
                  extras={choices.filter((c) => c !== suggestionsFor(script, beat, learnerName)[0])}
                  disabled={busy}
                  onSubmit={(t) => void reply(t, 'typed')}
                />
              ) : !typing ? (
                <div className="grid gap-2">
                  {choices.map((c, i) => (
                    <motion.button
                      key={`${beat}-${c}`}
                      type="button"
                      disabled={busy}
                      onClick={() => void reply(c, 'choice')}
                      initial={reduced ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: reduced ? 0 : 0.05 * i }}
                      whileHover={reduced || busy ? undefined : { x: 4 }}
                      whileTap={reduced || busy ? undefined : { scale: 0.98 }}
                      className="cursor-pointer rounded-card border-2 border-line bg-surface px-4 py-2.5 text-left text-body transition-colors hover:border-primary/50 disabled:cursor-wait disabled:opacity-60"
                    >
                      {c}
                    </motion.button>
                  ))}
                </div>
              ) : (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = typed;
                    setTyped('');
                    void reply(t, 'typed');
                  }}
                >
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    placeholder={`Write in ${lang.name}…`}
                    aria-label={`Your reply in ${lang.name}`}
                    lang={lang.locale}
                    className="min-w-0 flex-1 rounded-pill border border-line bg-surface px-4 py-2.5 text-body outline-none focus:border-primary"
                  />
                  <Button type="submit" disabled={busy || !typed.trim()}>
                    Send
                  </Button>
                </form>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {micSupported ? (
                  <Button
                    size="sm"
                    variant={micOn ? 'danger' : 'secondary'}
                    onClick={toggleMic}
                    disabled={busy && !micOn}
                    icon={micOn ? <MicOffIcon size={16} /> : <MicIcon size={16} />}
                  >
                    {micOn ? 'Send what I said' : 'Say it out loud (earns XP)'}
                  </Button>
                ) : (
                  <span className="text-micro text-fg-subtle">Speaking needs Chrome or Edge. Picking and typing work everywhere.</span>
                )}
                {micOn && <span className="text-label text-fg-muted">{recognition.transcript || recognition.interim}</span>}
              </div>
            </>
          )}
        </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ───────────────────────────── Buildings ───────────────────────────── */

function BuildingSvg({ art }: { art: BuildingArt }) {
  const { wall, roof, trim, kind } = art;
  return (
    <svg viewBox="0 0 120 100" className="h-auto w-[120px] sm:w-[132px]" aria-hidden>
      <ellipse cx="60" cy="96" rx="50" ry="4" fill="#000" opacity="0.08" />
      {/* walls */}
      {kind === 'library' ? (
        <g>
          <rect x="14" y="44" width="92" height="50" fill={wall} stroke={trim} strokeWidth="2" />
          {[24, 44, 64, 84].map((x) => (
            <rect key={x} x={x} y="48" width="8" height="42" fill="#FFFFFF" opacity="0.7" stroke={trim} strokeWidth="1" />
          ))}
          <path d="M8 46 L60 18 L112 46 Z" fill={roof} stroke={trim} strokeWidth="2" />
          <rect x="52" y="70" width="16" height="24" rx="2" fill={trim} />
        </g>
      ) : kind === 'arena' ? (
        <g>
          <path d="M12 94 L12 52 Q60 30 108 52 L108 94 Z" fill={wall} stroke={trim} strokeWidth="2" />
          {[18, 34, 50, 66, 82, 98].map((x) => (
            <rect key={x} x={x} y="46" width="6" height="8" fill={roof} />
          ))}
          <path d="M44 94 L44 70 Q60 58 76 70 L76 94 Z" fill={trim} />
          <path d="M60 30 L60 12" stroke={trim} strokeWidth="2" />
          <path d="M60 12 L76 17 L60 22 Z" fill={roof} />
          <path d="M18 46 L18 30 M102 46 L102 30" stroke={trim} strokeWidth="2" />
          <path d="M18 30 L28 33 L18 36 Z M102 30 L112 33 L102 36 Z" fill={roof} />
        </g>
      ) : kind === 'lab' ? (
        <g>
          <rect x="22" y="46" width="76" height="48" rx="6" fill={wall} stroke={trim} strokeWidth="2" />
          <path d="M30 48 Q60 8 90 48 Z" fill={roof} stroke={trim} strokeWidth="2" />
          <path d="M60 22 L60 8" stroke={trim} strokeWidth="2" />
          <circle cx="60" cy="7" r="4" fill="#33D1A0" />
          <rect x="32" y="58" width="22" height="14" rx="3" fill="#2C363B" />
          <path d="M35 65 L39 65 L41 60 L44 70 L47 62 L51 65" stroke="#33D1A0" strokeWidth="1.6" fill="none" />
          <rect x="66" y="66" width="18" height="28" rx="3" fill={trim} />
        </g>
      ) : (
        <g>
          <rect x="18" y="44" width="84" height="50" rx="3" fill={wall} stroke={trim} strokeWidth="2" />
          <path d="M10 46 L60 14 L110 46 Z" fill={roof} stroke={trim} strokeWidth="2" strokeLinejoin="round" />
          {kind === 'house' && <rect x="80" y="18" width="10" height="18" fill={trim} />}
          {/* windows */}
          <rect x="26" y="56" width="20" height="16" rx="2" fill="#FFF7D6" stroke={trim} strokeWidth="1.5" />
          <path d="M36 56 L36 72 M26 64 L46 64" stroke={trim} strokeWidth="1" />
          {/* door */}
          <rect x="62" y="64" width="18" height="30" rx="2" fill={trim} />
          <circle cx="76" cy="80" r="1.5" fill="#F4C04E" />
          {kind === 'bakery' && (
            <g>
              <path d="M18 46 L102 46 L98 54 L22 54 Z" fill="#FFFFFF" />
              {[22, 38, 54, 70, 86].map((x) => (
                <path key={x} d={`M${x} 46 L${x + 8} 46 L${x + 7} 54 L${x + 1} 54 Z`} fill={roof} />
              ))}
              <ellipse cx="36" cy="80" rx="9" ry="5" fill="#E8A33D" stroke={trim} strokeWidth="1" />
            </g>
          )}
          {kind === 'station' && (
            <g>
              <circle cx="60" cy="32" r="8" fill="#FFFFFF" stroke={trim} strokeWidth="2" />
              <path d="M60 32 L60 27 M60 32 L64 34" stroke={trim} strokeWidth="1.6" strokeLinecap="round" />
              <rect x="26" y="78" width="28" height="4" rx="2" fill={trim} />
            </g>
          )}
          {kind === 'diner' && (
            <g>
              <rect x="30" y="30" width="60" height="10" rx="5" fill="#FFFFFF" stroke={roof} strokeWidth="2" />
              <circle cx="40" cy="35" r="2" fill="#F472B6" />
              <circle cx="60" cy="35" r="2" fill="#F472B6" />
              <circle cx="80" cy="35" r="2" fill="#F472B6" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

/* ───────────────────────────── Mini-games inside a visit ───────────────────────────── */

/** Match the columns: words on the left, meanings on the right. */
function MatchColumns({ words, locale, onDone }: { words: VocabItem[]; locale: string; onDone: () => void }) {
  const reduced = !!useReducedMotion();
  const answer = useStore((s) => s.answer);
  const right = useMemo(() => [...words].sort(() => 0.5 - Math.random()), [words]);
  const [sel, setSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (words.length && matched.length === words.length) {
      const t = window.setTimeout(onDone, reduced ? 100 : 700);
      return () => window.clearTimeout(t);
    }
  }, [matched, words.length, onDone, reduced]);

  const pickLeft = (id: string) => {
    if (matched.includes(id)) return;
    setSel(id);
    const v = words.find((w) => w.id === id);
    if (v) void speak(v.term, { locale, rate: 0.85 });
  };
  const pickRight = (id: string) => {
    if (!sel || matched.includes(id)) return;
    const left = words.find((w) => w.id === sel)!;
    const ok = id === sel;
    answer(left.skillId, ok, Date.now() - startedAt.current, 'choice');
    startedAt.current = Date.now();
    if (ok) {
      setMatched((m) => [...m, id]);
      setSel(null);
    } else {
      setWrong(id);
      window.setTimeout(() => setWrong(null), 450);
    }
  };

  const tile = (active: boolean, done: boolean, bad: boolean) =>
    cn(
      'min-h-[46px] w-full cursor-pointer rounded-card border-2 px-3 py-2 text-left text-label font-medium transition-colors',
      done ? 'border-mastery/40 bg-mastery/10 text-mastery' : bad ? 'border-danger bg-danger/10' : active ? 'border-primary bg-primary/10' : 'border-line bg-surface hover:border-primary/40',
    );

  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      <div className="flex flex-col gap-2">
        {words.map((w) => (
          <motion.button
            key={w.id}
            type="button"
            onClick={() => pickLeft(w.id)}
            animate={reduced ? undefined : matched.includes(w.id) ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            className={tile(sel === w.id, matched.includes(w.id), false)}
            lang={locale}
          >
            {w.term}
          </motion.button>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {right.map((w) => (
          <motion.button
            key={w.id}
            type="button"
            onClick={() => pickRight(w.id)}
            animate={reduced ? undefined : wrong === w.id ? { x: [0, -6, 6, -3, 0] } : matched.includes(w.id) ? { scale: [1, 1.06, 1] } : { x: 0 }}
            className={tile(false, matched.includes(w.id), wrong === w.id)}
          >
            {w.translation}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/** Frame the sentence: tap word tiles in order to build your reply. */
function SentenceTiles({
  target,
  extras,
  disabled,
  onSubmit,
}: {
  target: string;
  extras: string[];
  disabled: boolean;
  onSubmit: (text: string) => void;
}) {
  const reduced = !!useReducedMotion();
  const tiles = useMemo(() => {
    const words = target.split(/\s+/).filter(Boolean);
    // Two decoy words taken from the other replies, not already in the target.
    const decoys = extras
      .flatMap((e) => e.split(/\s+/))
      .filter((w) => !words.includes(w))
      .sort(() => 0.5 - Math.random())
      .slice(0, 2);
    return [...words, ...decoys].map((w, i) => ({ id: `${i}-${w}`, w })).sort(() => 0.5 - Math.random());
  }, [target, extras]);
  const [built, setBuilt] = useState<string[]>([]);
  const used = new Set(built);

  return (
    <div>
      <div className="flex min-h-[52px] flex-wrap items-center gap-1.5 rounded-card border-b-2 border-dashed border-line px-1 pb-2">
        <AnimatePresence initial={false}>
          {built.map((id) => {
            const t = tiles.find((x) => x.id === id)!;
            return (
              <motion.button
                layout
                key={id}
                type="button"
                onClick={() => setBuilt((b) => b.filter((x) => x !== id))}
                initial={reduced ? false : { scale: 0.6, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.6, opacity: 0 }}
                className="cursor-pointer rounded-lg border-2 border-primary/40 bg-primary/10 px-2.5 py-1.5 text-label font-medium"
              >
                {t.w}
              </motion.button>
            );
          })}
        </AnimatePresence>
        {built.length === 0 && <span className="px-1 text-micro text-fg-subtle">Tap the words in order…</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tiles.map((t) => (
          <motion.button
            key={t.id}
            type="button"
            disabled={used.has(t.id)}
            onClick={() => setBuilt((b) => [...b, t.id])}
            whileTap={reduced ? undefined : { scale: 0.92 }}
            className={cn(
              'cursor-pointer rounded-lg border-2 px-2.5 py-1.5 text-label font-medium transition-opacity',
              used.has(t.id) ? 'border-line bg-elevated text-transparent opacity-50' : 'border-line bg-surface hover:border-primary/50',
            )}
          >
            {t.w}
          </motion.button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          disabled={disabled || built.length === 0}
          onClick={() => onSubmit(built.map((id) => tiles.find((x) => x.id === id)!.w).join(' '))}
        >
          Check
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setBuilt([])} disabled={built.length === 0}>
          Clear
        </Button>
      </div>
    </div>
  );
}
