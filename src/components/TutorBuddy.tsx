import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { languageByCode } from '../engine/content';
import { TUTOR_GREETING, tutorReply, type TutorTurn } from '../engine/tutor';
import { spring } from '../design/motion';
import { cn } from '../lib/cn';
import { speak } from '../lib/speech';
import { playClick } from '../lib/audio';
import { useStore } from '../store';
import { CloseIcon, SparkIcon, SpeakerIcon } from './ui/Icons';

type Expr = 'idle' | 'happy' | 'wink' | 'talk';

/**
 * Ping — a friendly study buddy pinned to the corner. It doesn't wander; it
 * sits, bobs, blinks and changes expression so it feels alive, and reacts when
 * you tap it. Tapping opens a chat that explains words from your course, gives a
 * study tip, or a fun fact — in plain, simple words.
 */
export function TutorBuddy() {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);

  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState<Expr>('idle');
  const [hint, setHint] = useState(false);
  const [messages, setMessages] = useState<TutorTurn[]>([]);
  const [input, setInput] = useState('');
  const seedRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const talkTimer = useRef<number | undefined>(undefined);

  // Idle liveliness — cycle a quick happy/wink now and then, and pop a little
  // "need help?" nudge occasionally so the buddy invites interaction.
  useEffect(() => {
    if (open || reduced) return;
    let alive = true;
    const beat = () => {
      if (!alive) return;
      const roll = seedRef.current++ % 3;
      setExpr(roll === 0 ? 'happy' : roll === 1 ? 'wink' : 'idle');
      window.setTimeout(() => alive && setExpr('idle'), 1100);
    };
    const id = window.setInterval(beat, 5000);
    const hintId = window.setInterval(() => {
      if (!alive) return;
      setHint(true);
      window.setTimeout(() => alive && setHint(false), 3200);
    }, 16000);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.clearInterval(hintId);
    };
  }, [open, reduced]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => () => window.clearTimeout(talkTimer.current), []);

  const say = (turn: TutorTurn) => {
    setMessages((m) => [...m, turn]);
    if (turn.from === 'tutor') {
      setExpr('talk');
      window.clearTimeout(talkTimer.current);
      talkTimer.current = window.setTimeout(() => setExpr('happy'), 1000);
    }
  };

  const openChat = () => {
    playClick();
    setHint(false);
    setExpr('happy');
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
    window.setTimeout(() => say(reply), reduced ? 0 : 360);
  };

  const QUICK = [
    { label: 'Fun fact', q: 'tell me a fun fact' },
    { label: 'Study tip', q: 'give me a study tip' },
    { label: 'der/die/das?', q: 'der die das' },
    { label: 'Cheer me up', q: 'encourage me' },
  ];

  return (
    <>
      {/* Ping — pinned bottom-right, above the mobile nav bar */}
      <div className="fixed bottom-24 right-4 z-[60] flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
        <AnimatePresence>
          {hint && !open && (
            <motion.button
              onClick={openChat}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.9 }}
              className="glass-modal max-w-[180px] rounded-2xl rounded-br-sm px-3 py-2 text-left text-micro font-medium text-fg cursor-pointer"
            >
              Need help? Ask me a word! 👋
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          onClick={open ? () => setOpen(false) : openChat}
          onHoverStart={() => !open && setExpr('happy')}
          onHoverEnd={() => !open && setExpr('idle')}
          aria-label={open ? 'Close the study buddy' : 'Open Ping, your study buddy'}
          className="grid h-[60px] w-[60px] place-items-center rounded-full cursor-pointer"
          whileHover={reduced ? undefined : { scale: 1.1 }}
          whileTap={reduced ? undefined : { scale: 0.9 }}
        >
          <motion.div
            animate={reduced ? undefined : { y: [0, -5, 0] }}
            transition={reduced ? undefined : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
          >
            <PingFace expr={open ? 'happy' : expr} reduced={!!reduced} />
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
      </div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            transition={spring.soft}
            className="glass-modal fixed bottom-44 right-4 z-[60] flex w-[min(92vw,360px)] flex-col overflow-hidden rounded-card lg:bottom-24 lg:right-6"
            role="dialog"
            aria-label="Ping, your study buddy"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="shrink-0">
                <PingFace expr={expr} reduced={!!reduced} size={34} />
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
                placeholder="Ask a word, or how to say something…"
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

/** The buddy's face — a glowing toy that blinks, smiles, winks and talks. */
function PingFace({ expr, reduced, size = 56 }: { expr: Expr; reduced: boolean; size?: number }) {
  const openEyes = expr === 'idle' || expr === 'talk';
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <defs>
        <radialGradient id="ping-body" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="rgb(var(--mastery))" />
          <stop offset="60%" stopColor="rgb(var(--primary))" />
          <stop offset="100%" stopColor="rgb(var(--primary-hover))" />
        </radialGradient>
      </defs>

      <circle cx="28" cy="28" r="26" fill="rgb(var(--primary))" opacity="0.18" />

      {/* antenna */}
      <line x1="28" y1="8" x2="28" y2="3" stroke="rgb(var(--primary))" strokeWidth="2" strokeLinecap="round" />
      <motion.circle
        cx="28"
        cy="3"
        r="2.6"
        fill="rgb(var(--mastery))"
        animate={reduced ? undefined : { opacity: [0.5, 1, 0.5], y: [0, -1.2, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* body */}
      <circle cx="28" cy="30" r="21" fill="url(#ping-body)" />

      {/* cheeks — brighter when happy */}
      <circle cx="17.5" cy="33" r="3.2" fill="#ff7a59" opacity={expr === 'happy' ? 0.75 : 0.5} />
      <circle cx="38.5" cy="33" r="3.2" fill="#ff7a59" opacity={expr === 'happy' ? 0.75 : 0.5} />

      {/* eyes */}
      {openEyes ? (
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
      ) : expr === 'happy' ? (
        // happy: upturned arcs ^ ^
        <g fill="none" stroke="#2b1b12" strokeWidth="2.4" strokeLinecap="round">
          <path d="M17 27 Q21 22.5 25 27" />
          <path d="M31 27 Q35 22.5 39 27" />
        </g>
      ) : (
        // wink: left closed, right open
        <g>
          <path d="M17 26.5 Q21 23 25 26.5" fill="none" stroke="#2b1b12" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="35" cy="26" r="5" fill="#fff" />
          <circle cx="36.2" cy="26.6" r="2.4" fill="#2b1b12" />
          <circle cx="37.1" cy="25.6" r="0.8" fill="#fff" />
        </g>
      )}

      {/* mouth */}
      {expr === 'talk' ? (
        <motion.ellipse
          cx="28"
          cy="37"
          rx="4.5"
          ry="3.2"
          fill="#2b1b12"
          animate={reduced ? undefined : { ry: [3.2, 1.4, 3.2] }}
          transition={{ duration: 0.32, repeat: Infinity, ease: 'easeInOut' }}
        />
      ) : (
        <path
          fill="none"
          stroke="#2b1b12"
          strokeWidth="2"
          strokeLinecap="round"
          d={expr === 'happy' ? 'M21 35 Q28 43 35 35' : 'M23 36 Q28 39.5 33 36'}
        />
      )}
    </svg>
  );
}
