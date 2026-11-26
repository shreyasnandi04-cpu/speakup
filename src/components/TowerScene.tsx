import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { duration, ease } from '../design/motion';
import type { Tower } from '../engine/tower';

/**
 * One language as a building. Each floor is a level.
 *
 * The silhouette is the progress bar: built floors are solid, the floor you are
 * on glows (with a small crane marking it as active construction), floors above
 * are wireframe scaffolding you can see coming. Floors needing a re-test show a
 * lit window.
 *
 * Isometric SVG rather than 3D — the whole scene costs a few kB and animates
 * through the shared motion tokens. Floors are clickable when `onFloorClick` is
 * given, so the tower and the floor list below it read as one interface rather
 * than a picture next to a list.
 */

const W = 200;
const FOOT = 2.4;
const S = 26;

/**
 * Floor height is derived, not fixed. A fixed height turns a 32-floor tower
 * into a thin shard several times taller than it is wide; scaling to a target
 * total keeps the building a building at any height.
 */
const TARGET_TOWER_PX = 230;
const floorHeightFor = (count: number) =>
  Math.max(5, Math.min(22, TARGET_TOWER_PX / Math.max(count, 1)));

function isoAt(fh: number) {
  return (x: number, y: number, z: number): [number, number] => [
    (x - y) * S * 0.866,
    (x + y) * S * 0.5 - z * fh,
  ];
}

const pt = ([x, y]: [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;
const poly = (...points: Array<[number, number]>) => points.map(pt).join(' ');

/** Cap how many floors are drawn so any tall progress view stays legible. */
const MAX_DRAWN = 26;

export function TowerScene({
  tower,
  onFloorClick,
}: {
  tower: Tower;
  /** Optional — when given, floors become focusable/clickable and highlight on hover. */
  onFloorClick?: (level: number) => void;
}) {
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);
  const [justBuilt, setJustBuilt] = useState<number | null>(null);
  const previousBuilt = useRef(tower.built);

  useEffect(() => {
    if (tower.built <= previousBuilt.current) {
      previousBuilt.current = tower.built;
      return;
    }

    previousBuilt.current = tower.built;
    setJustBuilt(tower.built);
    const id = window.setTimeout(() => setJustBuilt(null), 1800);
    return () => window.clearTimeout(id);
  }, [tower.built]);

  /*
    Tall towers are sampled rather than drawn floor-by-floor: past ~26 floors
    each one is under two pixels and the building reads as a smear. Sampling
    keeps the silhouette honest — the proportion built stays correct.
  */
  const drawn = useMemo(() => {
    const floors = tower.floors;
    if (floors.length <= MAX_DRAWN) return floors;
    const indexes = new Set(
      Array.from({ length: MAX_DRAWN }, (_, i) =>
        Math.round((i * (floors.length - 1)) / (MAX_DRAWN - 1)),
      ),
    );

    // Sampling keeps a tall tower legible, but the learner should never lose
    // sight of the floor being built or the floor that just finished.
    for (const level of [tower.built, tower.built + 1]) {
      const index = floors.findIndex((floor) => floor.level === level);
      if (index >= 0) indexes.add(index);
    }

    return [...indexes]
      .sort((a, b) => a - b)
      .map((index) => floors[index]);
  }, [tower.built, tower.floors]);

  const FLOOR_H = useMemo(() => floorHeightFor(drawn.length), [drawn.length]);
  const iso = useMemo(() => isoAt(FLOOR_H), [FLOOR_H]);
  const sceneId = tower.lang.replace(/[^a-z0-9]/gi, '-');

  const frame = useMemo(() => {
    const topZ = drawn.length + 1.6;
    const [, topY] = iso(0, 0, topZ);
    const [, bottomY] = iso(FOOT, FOOT, 0);
    return {
      x: -W / 2,
      y: topY - 30,
      w: W,
      h: bottomY - topY + 60,
    };
  }, [drawn.length, iso]);

  /** The floor under active construction — gets the crane. */
  const currentIndex = drawn.findIndex((f) => f.level === tower.built + 1);
  const craneAnchor =
    currentIndex >= 0 && !tower.toppedOut ? iso(FOOT, FOOT * 0.5, currentIndex + 1) : null;

  return (
    <svg
      viewBox={`${frame.x.toFixed(1)} ${frame.y.toFixed(1)} ${frame.w.toFixed(1)} ${frame.h.toFixed(1)}`}
      className="h-auto w-full"
      style={{ aspectRatio: `${frame.w} / ${frame.h}` }}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Tower: ${tower.built} of ${tower.height} floors built`}
    >
      <defs>
        <linearGradient id={`tower-l-${sceneId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.72" />
          <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`tower-roof-${sceneId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--mastery))" stopOpacity="0.95" />
          <stop offset="100%" stopColor="rgb(var(--mastery))" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id={`tower-sky-${sceneId}`} cx="50%" cy="15%" r="75%">
          <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.14" />
          <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" />
        </radialGradient>
        <pattern id={`tower-grid-${sceneId}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="rgb(var(--primary))" strokeOpacity="0.12" strokeWidth="0.6" />
        </pattern>
        <filter id={`tower-glow-${sceneId}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient glow behind the building — draws the eye up the tower. */}
      <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill={`url(#tower-sky-${sceneId})`} />
      <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill={`url(#tower-grid-${sceneId})`} opacity={0.35} />

      {/* Ground shadow, then the plaza itself. */}
      <motion.ellipse
        cx={0}
        cy={iso(FOOT / 2, FOOT / 2, 0)[1] + 5}
        rx={W * 0.32}
        ry={7}
        initial={{ rx: W * 0.32 }}
        fill="rgb(0 0 0)"
        fillOpacity={0.18}
        animate={reduced ? undefined : { opacity: [0.12, 0.22, 0.12], rx: [W * 0.3, W * 0.34, W * 0.3] }}
        transition={reduced ? undefined : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <polygon
        points={poly(iso(0, 0, 0), iso(FOOT, 0, 0), iso(FOOT, FOOT, 0), iso(0, FOOT, 0))}
        fill="rgb(var(--line-strong))"
        fillOpacity={0.4}
        stroke="rgb(var(--line-strong))"
        strokeWidth={1.2}
      />

      {drawn.map((floor, i) => {
        const z0 = i;
        const z1 = i + 1;

        /*
          Setbacks: real towers taper as they rise. Insetting each floor
          slightly by height is what stops the stack reading as an extruded
          rectangle — it is the single biggest cue that this is a building.
        */
        const inset = (i / Math.max(drawn.length, 1)) * FOOT * 0.22;
        const a = inset;
        const b = FOOT - inset;
        const insetNext = ((i + 1) / Math.max(drawn.length, 1)) * FOOT * 0.22;
        const a1 = insetNext;
        const b1 = FOOT - insetNext;

        const left = poly(iso(a, b, z0), iso(b, b, z0), iso(b1, b1, z1), iso(a1, b1, z1));
        const right = poly(iso(b, b, z0), iso(b, a, z0), iso(b1, a1, z1), iso(b1, b1, z1));
        const top = poly(iso(a1, a1, z1), iso(b1, a1, z1), iso(b1, b1, z1), iso(a1, b1, z1));
        const [labelX, labelY] = iso((a1 + b1) / 2, (a1 + b1) / 2, z1);

        // Window band — three lit slots per face, only on finished floors.
        const windows: Array<[number, number]> = [];
        if (floor.complete && FLOOR_H >= 7) {
          for (let w = 0; w < 3; w++) {
            const t = a + ((b - a) * (w + 0.5)) / 3;
            windows.push(iso(t, b, z0 + 0.5));
            windows.push(iso(b, t, z0 + 0.5));
          }
        }

        const isCurrent = floor.level === tower.built + 1;
        const built = floor.complete;
        const isJustBuilt = floor.level === justBuilt;
        const isHovered = hovered === floor.level;
        const showLabel = FLOOR_H >= 11 && (floor.isMilestone || isCurrent);
        const clickable = Boolean(onFloorClick);

        return (
          <motion.g
            key={floor.level}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{
              opacity: isHovered ? 0.82 : isJustBuilt && !reduced ? [0.18, 1, 1] : 1,
              y: isJustBuilt && !reduced ? [10, 0] : 0,
            }}
            whileHover={clickable && !reduced ? { y: -2 } : undefined}
            whileTap={clickable && !reduced ? { scale: 0.985 } : undefined}
            transition={
              reduced
                ? { duration: 0 }
                : isJustBuilt
                  ? { duration: 0.82, ease: ease.out }
                  : { duration: duration.slow, ease: ease.out, delay: 0.04 + i * 0.035 }
            }
            onClick={clickable ? () => onFloorClick?.(floor.level) : undefined}
            onMouseEnter={clickable ? () => setHovered(floor.level) : undefined}
            onMouseLeave={clickable ? () => setHovered(null) : undefined}
            onFocus={clickable ? () => setHovered(floor.level) : undefined}
            onBlur={clickable ? () => setHovered(null) : undefined}
            onKeyDown={
              clickable
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onFloorClick?.(floor.level);
                    }
                  }
                : undefined
            }
            tabIndex={clickable ? 0 : undefined}
            role={clickable ? 'button' : undefined}
            aria-label={
              clickable
                ? `Floor ${floor.level}${built ? ', certified' : isCurrent ? ', in progress' : floor.locked ? ', locked' : ''}`
                : undefined
            }
            style={clickable ? { cursor: 'pointer', outline: 'none' } : undefined}
          >
            {/*
              Hit target drawn first (so painted detail layers on top of it).
              Unbuilt floors are stroke-only (fill="none"), which is
              deliberately invisible but is ALSO not hit-tested by the
              browser — without this, clicking the middle of a scaffolded
              floor misses entirely and the nearest neighbour's stroke (or
              nothing) catches the click instead.
            */}
            {clickable && (
              <>
                <polygon points={left} fill="transparent" />
                <polygon points={right} fill="transparent" />
              </>
            )}
            {built ? (
              <>
                {/* Two faces at different values — the light comes from one side. */}
                <polygon points={left} fill={`url(#tower-l-${sceneId})`} />
                <polygon points={right} fill="rgb(var(--primary))" fillOpacity={0.3} />
                {/* Slab edge: a thin lit line at each floor level, so you can
                    count storeys the way you can on a real facade. */}
                <polygon points={top} fill="rgb(255 255 255)" fillOpacity={0.07} />

                {isJustBuilt && !reduced && (
                  <motion.polygon
                    points={top}
                    fill="rgb(var(--mastery))"
                    stroke="rgb(var(--mastery))"
                    strokeWidth={1.2}
                    filter={`url(#tower-glow-${sceneId})`}
                    initial={{ opacity: 0.9, y: 1 }}
                    animate={{ opacity: [0.9, 0.2, 0], y: [1, -3, -7] }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                  />
                )}

                {windows.map(([wx, wy], w) => (
                  <motion.rect
                    key={w}
                    x={wx - 1.4}
                    y={wy - FLOOR_H * 0.34}
                    width={2.8}
                    height={Math.max(1.6, FLOOR_H * 0.32)}
                    rx={0.6}
                    fill="rgb(var(--warn))"
                    fillOpacity={0.55}
                    animate={reduced ? undefined : { fillOpacity: [0.38, 0.8, 0.38] }}
                    transition={reduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: (i + w) * 0.08 }}
                  />
                ))}

                {/* Milestone floors get a band so the 25s are countable. */}
                {floor.isMilestone && (
                  <polygon points={top} fill="rgb(var(--warn))" fillOpacity={0.5} />
                )}
                {/* Decay haze — never collapse. */}
                {floor.decay > 0.05 && (
                  <g opacity={Math.min(floor.decay, 0.5)} style={{ pointerEvents: 'none' }}>
                    <polygon points={left} fill="rgb(120 120 130)" fillOpacity={0.55} />
                    <polygon points={right} fill="rgb(120 120 130)" fillOpacity={0.45} />
                  </g>
                )}
              </>
            ) : (
              <>
                {/* Under construction: partial fill shows progress within the floor. */}
                {floor.progress > 0.02 && (
                  <polygon
                    points={left}
                    fill="rgb(var(--primary))"
                    fillOpacity={0.15 + floor.progress * 0.35}
                  />
                )}
                <polygon
                  points={left}
                  fill="none"
                  stroke="rgb(var(--line-strong))"
                  strokeWidth={0.8}
                  strokeDasharray="3 3"
                  strokeOpacity={isCurrent ? 0.9 : 0.4}
                />
                <polygon
                  points={right}
                  fill="none"
                  stroke="rgb(var(--line-strong))"
                  strokeWidth={0.8}
                  strokeDasharray="3 3"
                  strokeOpacity={isCurrent ? 0.7 : 0.3}
                />
              </>
            )}

            {/* The floor you are working on pulses. */}
            {isCurrent && !reduced && (
              <motion.polygon
                points={top}
                fill="rgb(var(--primary))"
                animate={{ opacity: [0.15, 0.45, 0.15] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {isCurrent && !reduced && (
              <motion.ellipse
                cx={labelX}
                cy={labelY + 1}
                rx={S * 0.9}
                ry={S * 0.42}
                initial={{ rx: S * 0.9 }}
                fill="none"
                stroke="rgb(var(--primary))"
                strokeWidth={1.2}
                filter={`url(#tower-glow-${sceneId})`}
                animate={{ opacity: [0.25, 0.8, 0.25], rx: [S * 0.82, S * 1.04, S * 0.82] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {/* A lit window marks a floor whose certification has lapsed. */}
            {floor.needsRetest && (
              <motion.circle
                cx={iso(FOOT, FOOT / 2, z0)[0]}
                cy={iso(FOOT, FOOT / 2, z0)[1] - FLOOR_H * 0.4}
                r={2.2}
                fill="rgb(var(--warn))"
                animate={reduced ? undefined : { opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}

            {/* Floor number — only where there is room, on milestones and the active floor. */}
            {showLabel && (
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="rgb(var(--fg))"
                fillOpacity={built ? 0.8 : 0.65}
                style={{ fontSize: Math.min(9, FLOOR_H * 0.48), fontWeight: 700 }}
              >
                {floor.level}
              </text>
            )}

            {/* Hover ring — only meaningful once floors are interactive. */}
            {clickable && isHovered && (
              <polygon points={top} fill="none" stroke="rgb(var(--fg))" strokeOpacity={0.35} strokeWidth={1} />
            )}
          </motion.g>
        );
      })}

      {/* Construction crane — marks the floor actually being worked on. */}
      {craneAnchor && (
        <motion.g
          opacity={0.6}
          style={{ pointerEvents: 'none' }}
          animate={reduced ? undefined : { opacity: [0.55, 0.9, 0.55], x: [0, 1.5, 0] }}
          transition={reduced ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <line
            x1={craneAnchor[0]}
            y1={craneAnchor[1]}
            x2={craneAnchor[0]}
            y2={craneAnchor[1] - FLOOR_H * 3.4}
            stroke="rgb(var(--line-strong))"
            strokeWidth={1}
          />
          <line
            x1={craneAnchor[0] - 5}
            y1={craneAnchor[1] - FLOOR_H * 3.4}
            x2={craneAnchor[0] + 15}
            y2={craneAnchor[1] - FLOOR_H * 3.4}
            stroke="rgb(var(--line-strong))"
            strokeWidth={1}
          />
          <line
            x1={craneAnchor[0] - 5}
            y1={craneAnchor[1] - FLOOR_H * 3.4}
            x2={craneAnchor[0] - 5}
            y2={craneAnchor[1] - FLOOR_H * 3.4 + 3.5}
            stroke="rgb(var(--line-strong))"
            strokeWidth={1}
          />
          <motion.line
            x1={craneAnchor[0] + 12}
            y1={craneAnchor[1] - FLOOR_H * 3.4}
            x2={craneAnchor[0] + 12}
            initial={{ y2: craneAnchor[1] - FLOOR_H * 1.7 }}
            animate={
              reduced
                ? undefined
                : {
                    y2: [
                      craneAnchor[1] - FLOOR_H * 1.7,
                      craneAnchor[1] - FLOOR_H * 1.25,
                      craneAnchor[1] - FLOOR_H * 1.7,
                    ],
                  }
            }
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            stroke="rgb(var(--warn))"
            strokeWidth={1}
          />
          <motion.rect
            x={craneAnchor[0] + 9}
            y={craneAnchor[1] - FLOOR_H * 1.7}
            width={6}
            height={4}
            rx={0.8}
            fill="rgb(var(--warn))"
            fillOpacity={0.85}
            animate={reduced ? undefined : { y: [craneAnchor[1] - FLOOR_H * 1.7, craneAnchor[1] - FLOOR_H * 1.25, craneAnchor[1] - FLOOR_H * 1.7] }}
            transition={reduced ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.g>
      )}

      {/* Roof — only once every floor is certified. */}
      {tower.toppedOut && (
        <motion.polygon
          points={poly(
            iso(0, FOOT, drawn.length),
            iso(FOOT, FOOT, drawn.length),
            iso(FOOT / 2, FOOT / 2, drawn.length + 1.5),
          )}
          fill={`url(#tower-roof-${sceneId})`}
          initial={reduced ? false : { opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 20 }}
        />
      )}

      {tower.toppedOut && !reduced && (
        <motion.circle
          cx={iso(FOOT / 2, FOOT / 2, drawn.length + 1.5)[0]}
          cy={iso(FOOT / 2, FOOT / 2, drawn.length + 1.5)[1] - 4}
          r={2.2}
          fill="rgb(var(--mastery))"
          initial={{ r: 2.2 }}
          filter={`url(#tower-glow-${sceneId})`}
          animate={{ opacity: [0.35, 1, 0.35], r: [1.8, 2.8, 1.8] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </svg>
  );
}
