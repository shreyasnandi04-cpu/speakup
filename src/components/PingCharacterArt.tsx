import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

/*
  Frames are WebP (about 25 KB each instead of 155 KB PNG) and resolved against
  Vite's base URL, so they also load when the site is served from a subpath
  such as GitHub Pages' /speakup/.
*/
const FRAMES = `${import.meta.env.BASE_URL}characters/frames/`;

// Warm the cache so switching poses never flashes an empty frame.
if (typeof window !== 'undefined') {
  for (const f of ['idle', 'walk-1', 'walk-2', 'think', 'celebrate', 'wave']) {
    const img = new Image();
    img.src = `${FRAMES}${f}.webp`;
  }
}

export type BuddyAction =
  | 'idle'
  | 'wave'
  | 'read'
  | 'build'
  | 'mine'
  | 'thinking'
  | 'talk'
  | 'celebrate'
  | 'listen'
  | 'walk'
  | 'sleep'
  | 'burrow'
  | 'emerge';

interface PingCharacterArtProps {
  action: BuddyAction;
  facing?: 'left' | 'right';
  size?: number;
  reduced?: boolean;
  boosted?: boolean;
  speaking?: boolean;
}

export function PingCharacterArt({
  action,
  facing = 'right',
  size = 84,
  reduced = false,
  boosted = false,
  speaking = false,
}: PingCharacterArtProps) {
  const [walkStep, setWalkStep] = useState(0);

  // Walk cycle animation: alternates between walk-1 and walk-2
  useEffect(() => {
    if (action !== 'walk' && action !== 'mine' && action !== 'build') {
      setWalkStep(0);
      return;
    }
    const interval = window.setInterval(() => {
      setWalkStep((prev) => (prev === 0 ? 1 : 0));
    }, 220);
    return () => window.clearInterval(interval);
  }, [action]);

  const isLeft = facing === 'left';
  const isWalking = action === 'walk';
  const isMining = action === 'mine' || action === 'build';
  const isThinking = action === 'thinking';
  const isListening = action === 'listen';
  const isCelebrating = action === 'celebrate';
  const isWaving = action === 'wave';
  const isTalking = speaking || action === 'talk';
  // sleep state handled by MinerBurrow
  const isBurrowing = action === 'burrow';

  // Determine frame image
  let frameSrc = `${FRAMES}idle.webp`;
  if (isWalking) {
    frameSrc = walkStep === 0 ? `${FRAMES}walk-1.webp` : `${FRAMES}walk-2.webp`;
  } else if (isMining) {
    frameSrc = walkStep === 0 ? `${FRAMES}walk-1.webp` : `${FRAMES}walk-2.webp`;
  } else if (isWaving) {
    frameSrc = `${FRAMES}idle.webp`;
  } else if (isThinking) {
    frameSrc = `${FRAMES}think.webp`;
  } else if (isCelebrating) {
    frameSrc = `${FRAMES}celebrate.webp`;
  } else if (isTalking) {
    frameSrc = `${FRAMES}idle.webp`;
  } else if (isListening) {
    frameSrc = `${FRAMES}think.webp`;
  }

  const flipScaleX = isLeft ? -1 : 1;

  return (
    <div
      className="relative select-none pointer-events-none"
      style={{
        width: size,
        height: size,
        imageRendering: 'pixelated',
      }}
      aria-hidden="true"
    >
      {/* 1. Clash of Clans Miner Burrow / Dirt Mound & Particles */}
      {isBurrowing && !reduced && (
        <motion.div
          style={{ x: '-50%' }}
              className="absolute bottom-0 left-1/2 z-20"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.8, 1.1, 0.8], opacity: 1 }}
          transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Dirt mound */}
          <div className="relative h-6 w-16 rounded-full border border-line-strong bg-line-strong/90 shadow-md">
            <span className="absolute top-1 left-2 h-2 w-3 rounded-full bg-line/80" />
            <span className="absolute top-2 right-3 h-2 w-4 rounded-full bg-line" />
          </div>
          {/* Dirt flying specks */}
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute -top-2 h-1.5 w-1.5 rounded-full bg-line"
              style={{ left: 10 + i * 16 }}
              animate={{ y: [0, -10, 0], x: [0, (i - 1) * 6, (i - 1) * 12], opacity: [1, 0] }}
              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.12 }}
            />
          ))}
        </motion.div>
      )}

      {/* 2. Walking footstep dust particles */}
      {isWalking && !reduced && (
        <motion.div
          className="absolute bottom-1.5 z-0"
          style={{
            left: isLeft ? '64%' : '12%',
          }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{
            opacity: [0, 0.8, 0],
            x: isLeft ? [0, 8, 14] : [0, -8, -14],
            y: [0, -2, -4],
            scale: [0.6, 1, 1.3],
          }}
          transition={{ duration: 0.55, repeat: Infinity, ease: 'easeOut' }}
        >
          <div className="flex gap-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-line-strong/60" />
            <span className="mt-1 h-1 w-1 rounded-full bg-line/40" />
          </div>
        </motion.div>
      )}

      {/* 3. Mining & Building Clash of Clans Strike Sparks & Ore Debris */}
      {isMining && !reduced && (
        <motion.div
          className="absolute z-30"
          style={{
            top: '32%',
            left: isLeft ? '6%' : '76%',
          }}
          animate={{
            scale: [0, 1.25, 0],
            opacity: [0, 1, 0],
            rotate: [0, 60, 120],
          }}
          transition={{ duration: 0.45, repeat: Infinity, ease: 'easeOut' }}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M11 0L13 8.5L22 11L13 13.5L11 22L9 13.5L0 11L9 8.5L11 0Z" fill="rgb(var(--primary))" />
            <circle cx="11" cy="11" r="3.5" fill="rgb(var(--warn))" />
          </svg>
        </motion.div>
      )}

      {/* 4. Listening audio sonar wave rings */}
      {isListening && !reduced && (
        <motion.div
          className="absolute -top-1 z-30 flex items-center gap-1"
          style={{
            right: isLeft ? 'auto' : '-4px',
            left: isLeft ? '-4px' : 'auto',
          }}
        >
          {[0, 0.2, 0.4].map((delay, idx) => (
            <motion.span
              key={idx}
              className="w-1 rounded-full bg-info shadow-xs"
              style={{ height: 7 + idx * 4 }}
              animate={{
                opacity: [0.3, 1, 0.3],
                scaleY: [0.6, 1.35, 0.6],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay,
                ease: 'easeInOut',
              }}
            />
          ))}
        </motion.div>
      )}

      {/* 5. Thinking floating thought dots */}
      {isThinking && !reduced && (
        <motion.div
          className="absolute -top-4 z-30 flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 shadow-sm border border-primary/25 backdrop-blur-xs"
          style={{
            right: isLeft ? 'auto' : '0px',
            left: isLeft ? '0px' : 'auto',
          }}
          initial={{ opacity: 0, y: 4, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
        >
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="h-1.5 w-1.5 rounded-full bg-primary"
              animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
              transition={{
                duration: 0.7,
                repeat: Infinity,
                delay: dot * 0.15,
                ease: 'easeInOut',
              }}
            />
          ))}
        </motion.div>
      )}

      {/* 6. Celebration sparkles & gold stars */}
      {(isCelebrating || boosted) && !reduced && (
        <motion.div
          className="pointer-events-none absolute -top-5 inset-x-0 flex justify-around z-30"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
        >
          <motion.span
            className="text-mastery font-bold"
            style={{ fontSize: '13px' }}
            animate={{ y: [0, -12], rotate: [0, 120] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          >
            ✦
          </motion.span>
          <motion.span
            className="text-primary font-bold"
            style={{ fontSize: '11px' }}
            animate={{ y: [0, -16], rotate: [0, -180] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: 0.18 }}
          >
            ★
          </motion.span>
          <motion.span
            className="text-warn font-bold"
            style={{ fontSize: '13px' }}
            animate={{ y: [0, -10], rotate: [0, 90] }}
            transition={{ duration: 0.85, repeat: Infinity, delay: 0.35 }}
          >
            ✦
          </motion.span>
        </motion.div>
      )}

      {/* Main Original Character Sprite with Directional Horizontal Scale */}
      <motion.div
        className="w-full h-full flex items-end justify-center origin-bottom"
        style={{
          transform: `scaleX(${flipScaleX})`,
        }}
        animate={
          reduced
            ? undefined
            : isWalking
              ? {
                  y: [0, -4, 0, -4, 0],
                  rotate: [0, -2, 2, -2, 0],
                }
              : isCelebrating
                ? {
                    y: [0, -14, 0, -8, 0],
                    rotate: [0, -3, 3, -2, 0],
                    scale: [1, 1.06, 0.96, 1.03, 1],
                  }
                : isTalking
                  ? {
                      y: [0, -2.5, 0, -1.5, 0],
                      rotate: [0, 1.5, -1, 0],
                    }
                  : isWaving
                    ? {
                        y: [0, -2.5, 0],
                        rotate: [0, -3, 3, 0],
                      }
                    : isThinking
                      ? {
                          y: [0, 1, 0],
                          rotate: [0, -2.5, 2.5, 0],
                        }
                      : isListening
                        ? {
                            y: [0, -1.5, 0],
                            rotate: [0, 3, 0],
                          }
                        : isMining
                          ? {
                              y: [0, -4, 1, 0],
                              rotate: [0, -4, 3, 0],
                            }
                          : {
                              // Gentle idle breathing
                              y: [0, -1.8, 0],
                              scaleY: [1, 1.015, 1],
                            }
        }
        transition={
          reduced
            ? undefined
            : isWalking
              ? { duration: 0.44, repeat: Infinity, ease: 'easeInOut' }
              : isCelebrating
                ? { duration: 0.65, repeat: Infinity, ease: 'easeOut' }
                : isTalking
                  ? { duration: 0.5, repeat: Infinity, ease: 'easeInOut' }
                  : isWaving
                    ? { duration: 0.75, repeat: Infinity, ease: 'easeInOut' }
                    : isMining
                      ? { duration: 0.5, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <img
          src={frameSrc}
          alt="Ping, your study buddy"
          className="h-full w-auto object-contain select-none pointer-events-none drop-shadow-md"
          style={{
            imageRendering: 'pixelated',
          }}
          draggable={false}
        />
      </motion.div>
    </div>
  );
}
