import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { languageByCode } from '../engine/content';
import { TUTOR_GREETING, tutorReply, type TutorTurn } from '../engine/tutor';
import { spring } from '../design/motion';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { playClick } from '../lib/audio';
import { useStore } from '../store';
import { CloseIcon, SparkIcon, SpeakerIcon } from './ui/Icons';

/** Peripheral resting spots (viewport fractions) Ping drifts between when idle. */
const SPOTS = [
  { rx: 0.9, ry: 0.74 },
  { rx: 0.92, ry: 0.4 },
  { rx: 0.1, ry: 0.74 },
  { rx: 0.5, ry: 0.86 },
  { rx: 0.93, ry: 0.58 },
];
const SIZE = 60;
const BOTTOM_RESERVE = 96; // clear the mobile nav bar

/**
 * Ping — a little study buddy that roams the screen, blinks, and reacts when you
 * tap it. Tapping opens a friendly chat that explains word meanings from your
 * course, shares a fun fact, or gives a study tip — in plain, simple words.
 */
export function TutorBuddy() {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);

  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState(0);
  const [tick, setTick] = useState(0); // bump on resize to recompute position
  const [talking, setTalking] = useState(false);
  const [messages, setMessages] = useState<TutorTurn[]>([]);
  const [input, setInput] = useState('');
  const hoveredRef = useRef(false);
  const seedRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Recompute anchor pixels on resize.
  useEffect(() => {
    const onResize = () => setTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Drift between spots while idle (paused when the chat is open or hovered).
  useEffect(() => {
    if (open || reduced) return;
    const id = window.setInterval(() => {
      if (!hoveredRef.current) setSpot((s) => (s + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [open, reduced]);

  const pos = useMemo(() => {
    void tick;
    const w = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const h = typeof window !== 'undefined' ? window.innerHeight : 800;
    const s = open ? { rx: 0.92, ry: 0.72 } : SPOTS[spot];
    const left = Math.min(Math.max(s.rx * w - SIZE / 2, 12), w - SIZE - 12);
    const top = Math.min(Math.max(s.ry * h - SIZE / 2, 12), h - SIZE - BOTTOM_RESERVE);
    return { left, top };
  }, [spot, open, tick]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const say = (turn: TutorTurn) => {
    setMessages((m) => [...m, turn]);
    if (turn.from === 'tutor') {
      setTalking(true);
      window.setTimeout(() => setTalking(false), 900);
    }
  };

  const openChat = () => {
    playClick();
    setOpen(true);
    if (messages.length === 0) say(TUTOR_GREETING(targetLang));
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    say({ from: 'you', text });
    setInput('');
    seedRef.current += 1;
    const reply = tutorReply(text, targetLang, seedRef.current);
    // A tiny delay reads as "thinking", which makes the buddy feel alive.
    window.setTimeout(() => say(reply), reduced ? 0 : 380);
  };

  const QUICK = [
    { label: 'Fun fact', q: 'tell me a fun fact' },
    { label: 'Study tip', q: 'give me a study tip' },
    { label: 'Cheer me up', q: 'encourage me' },
  ];

  return (
    <>
      {/* Ping */}
      <motion.button
        onClick={open ? () => setOpen(false) : openChat}
        onHoverStart={() => (hoveredRef.current = true)}
        onHoverEnd={() => (hoveredRef.current = false)}
        aria-label={open ? 'Close the study buddy' : 'Open Ping, your study buddy'}
        className="fixed z-[60] grid place-items-center rounded-full cursor-pointer"
        style={{ width: SIZE, height: SIZE }}
        initial={{ left: pos.left, top: pos.top }}
        animate={{ left: pos.left, top: pos.top }}
        transition={reduced ? { duration: 0 } : { duration: 2.2, ease: [0.4, 0, 0.2, 1] }}
        whileHover={reduced ? undefined : { scale: 1.1 }}
        whileTap={reduced ? undefined : { scale: 0.9 }}
      >
        <motion.div
          animate={reduced ? undefined : { y: [0, -5, 0], rotate: talking ? [0, -4, 4, 0] : 0 }}
          transition={
            reduced
              ? undefined
              : { y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 0.5 } }
          }
          className="drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
        >
          <PingFace talking={talking || open} reduced={!!reduced} />
        </motion.div>
        {!open && (
          <motion.span
            aria-hidden
            className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-on-primary"
            animate={reduced ? undefined : { scale: [1, 1.15, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <SparkIcon size={11} />
          </motion.span>
        )}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            transition={spring.soft}
            className="glass-modal fixed bottom-24 right-4 z-[60] flex w-[min(92vw,360px)] flex-col overflow-hidden rounded-card lg:bottom-6"
            role="dialog"
            aria-label="Ping, your study buddy"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="shrink-0">
                <PingFace talking={talking} reduced={!!reduced} size={34} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-label font-semibold text-fg">Ping</p>
                <p className="text-micro text-fg-subtle">your {languageByCode(targetLang).name} buddy</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
              >
                <CloseIcon size={16} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex max-h-[46vh] min-h-[140px] flex-col gap-2.5 overflow-y-auto px-4 py-3.5">
              {messages.map((m, i) => (
                <div key={i} className={cn('flex', m.from === 'you' ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2 text-label',
                      m.from === 'you'
                        ? 'rounded-br-sm bg-primary text-on-primary'
                        : 'rounded-bl-sm bg-elevated text-fg hairline',
                    )}
                  >
                    <p>{m.text}</p>
                    {m.example && (
                      <button
                        onClick={() => void speak(m.example!.text, { locale: languageByCode(targetLang).locale, rate: 0.85 })}
                        className="mt-1.5 flex w-full items-start gap-1.5 rounded-lg bg-bg/40 px-2 py-1.5 text-left transition-colors hover:bg-bg/70 cursor-pointer"
                      >
                        <SpeakerIcon size={13} className="mt-0.5 shrink-0 text-fg-subtle" />
                        <span>
                          <span className="font-display text-fg">{m.example.text}</span>
                          <span className="block text-micro text-fg-subtle">{m.example.translation}</span>
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {QUICK.map((qa) => (
                <button
                  key={qa.label}
                  onClick={() => send(qa.q)}
                  className="rounded-pill bg-elevated px-2.5 py-1 text-micro font-medium text-fg-muted transition-colors hover:text-fg hairline cursor-pointer"
                >
                  {qa.label}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t border-line px-3 py-2.5"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask what a word means…"
                aria-label="Message Ping"
                className="min-w-0 flex-1 rounded-pill bg-elevated px-3.5 py-2 text-label text-fg outline-none hairline placeholder:text-fg-subtle focus-visible:border-primary"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-pill bg-primary text-on-primary transition-opacity hover:bg-primary-hover disabled:opacity-40 cursor-pointer"
              >
                <SparkIcon size={16} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** The buddy's face — a friendly glowing toy that blinks and smiles. */
function PingFace({ talking, reduced, size = 56 }: { talking: boolean; reduced: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <defs>
        <radialGradient id="ping-body" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="rgb(var(--mastery))" />
          <stop offset="60%" stopColor="rgb(var(--primary))" />
          <stop offset="100%" stopColor="rgb(var(--primary-hover))" />
        </radialGradient>
      </defs>

      {/* soft aura */}
      <circle cx="28" cy="28" r="26" fill="rgb(var(--primary))" opacity="0.18" />

      {/* antenna */}
      <line x1="28" y1="8" x2="28" y2="3" stroke="rgb(var(--primary))" strokeWidth="2" strokeLinecap="round" />
      <motion.circle
        cx="28"
        cy="3"
        r="2.6"
        fill="rgb(var(--mastery))"
        animate={reduced ? undefined : { opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* body */}
      <circle cx="28" cy="30" r="21" fill="url(#ping-body)" />

      {/* cheeks */}
      <circle cx="17.5" cy="33" r="3.2" fill="#ff7a59" opacity="0.55" />
      <circle cx="38.5" cy="33" r="3.2" fill="#ff7a59" opacity="0.55" />

      {/* eyes (blink by squashing) */}
      <motion.g
        style={{ transformOrigin: '28px 26px' }}
        animate={reduced ? undefined : { scaleY: [1, 1, 0.12, 1] }}
        transition={{ duration: 4.4, repeat: Infinity, times: [0, 0.92, 0.96, 1], ease: 'easeInOut' }}
      >
        <circle cx="21" cy="26" r="5" fill="#fff" />
        <circle cx="35" cy="26" r="5" fill="#fff" />
        <circle cx="22.4" cy="26.6" r="2.4" fill="#2b1b12" />
        <circle cx="36.4" cy="26.6" r="2.4" fill="#2b1b12" />
        <circle cx="23.3" cy="25.6" r="0.8" fill="#fff" />
        <circle cx="37.3" cy="25.6" r="0.8" fill="#fff" />
      </motion.g>

      {/* mouth — a wider smile while talking */}
      <path
        fill="none"
        stroke="#2b1b12"
        strokeWidth="2"
        strokeLinecap="round"
        d={talking ? 'M22 36 Q28 42 34 36' : 'M23 36 Q28 39.5 33 36'}
      />
    </svg>
  );
}
