import { motion, useReducedMotion } from 'framer-motion';
import { duration, ease } from '../design/motion';
import type { LessonStep } from '../engine/lesson';
import { guideLineForStep, type LessonScene } from '../engine/story';
import { cn } from '../lib/cn';
import { PingCharacterArt, type BuddyAction } from './PingCharacterArt';
import { Badge } from './ui/Badge';
import { SparkIcon } from './ui/Icons';

type LessonStoryStageProps = {
  scene: LessonScene;
  step: LessonStep;
  progress: number;
  activePhaseLabel: string;
  stepIndex: number;
  stepCount: number;
};

export function LessonStoryStage({
  scene,
  step,
  progress,
  activePhaseLabel,
  stepIndex,
  stepCount,
}: LessonStoryStageProps) {
  const reduced = useReducedMotion() ?? false;
  const buddyAction = actionForStep(step);

  return (
    <section className="relative overflow-hidden rounded-panel bg-surface/80 hairline shadow-e1">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-info/6 to-mastery/8" aria-hidden />
      <div className="relative grid gap-0 lg:grid-cols-[minmax(0,1.25fr)_minmax(270px,0.75fr)]">
        <div className="relative min-h-[300px] overflow-hidden bg-bg/35 sm:min-h-[340px]">
          <SceneBackdrop scene={scene} reduced={reduced} />

          <motion.div
            className="absolute bottom-8 left-5 sm:left-8"
            initial={reduced ? false : { opacity: 0, x: -14, y: 8 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: [0, -4, 0] }}
            transition={
              reduced
                ? undefined
                : {
                    opacity: { duration: duration.base, ease: ease.out },
                    x: { duration: duration.slow, ease: ease.out },
                    y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
          >
            <motion.span
              aria-hidden="true"
              style={{ x: '-50%' }}
              className="pointer-events-none absolute bottom-1 left-1/2 h-3 w-20 rounded-full bg-overlay/25"
              animate={reduced ? undefined : { scaleX: [0.9, 1.08, 0.9], opacity: [0.22, 0.34, 0.22] }}
              transition={reduced ? undefined : { duration: 2.7, repeat: Infinity, ease: 'easeInOut' }}
            />
            <PingCharacterArt action={buddyAction} size={102} reduced={reduced} speaking={step.kind === 'teach'} />
          </motion.div>

          <PartnerSprite scene={scene} reduced={reduced} />

          <motion.div
            key={`${scene.id}-${step.kind}-${step.item.id}`}
            className="absolute left-4 right-4 top-4 rounded-xl rounded-tl-sm bg-surface/95 px-3.5 py-3 text-label font-medium leading-normal text-fg hairline shadow-e2 backdrop-blur-sm sm:left-7 sm:right-auto sm:max-w-[300px]"
            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {guideLineForStep(scene, step)}
          </motion.div>
        </div>

        <div className="relative flex flex-col justify-between gap-5 border-t border-line bg-surface/75 p-4 sm:p-5 lg:border-l lg:border-t-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary" icon={<SparkIcon size={12} />}>{scene.label}</Badge>
              <span className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">
                {activePhaseLabel}
              </span>
            </div>
            <h2 className="mt-3 font-display text-title font-bold text-fg">{scene.location}</h2>
            <p className="mt-2 text-label text-fg-muted">{scene.mission}</p>
          </div>

          <div className="rounded-card bg-elevated/75 p-3 hairline">
            <p className="text-micro font-semibold uppercase tracking-widest text-fg-subtle">Current moment</p>
            <p className="mt-1 text-body font-medium text-fg">{storyMomentLabel(step)}</p>
            <p className="mt-1 text-micro leading-relaxed text-fg-muted">
              {scene.partner} is the person you are talking to here.
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3 text-micro text-fg-subtle">
              <span>Scene progress</span>
              <span className="tnum">{stepIndex} / {stepCount}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bg">
              <motion.div
                className="h-full rounded-full bg-primary"
                animate={{ width: `${Math.max(progress * 100, 1)}%` }}
                transition={{ duration: duration.base, ease: ease.out }}
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {scene.beatLabels.map((beat, index) => (
                <span
                  key={beat}
                  className={cn(
                    'truncate rounded-lg px-2 py-1.5 text-center text-micro hairline',
                    index <= Math.floor(progress * scene.beatLabels.length)
                      ? 'border-primary/25 bg-primary/10 text-primary'
                      : 'bg-bg/60 text-fg-subtle',
                  )}
                >
                  {beat}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function actionForStep(step: LessonStep): BuddyAction {
  if (step.kind === 'teach') return 'talk';
  if (step.kind === 'listen') return 'listen';
  if (step.kind === 'produce') return 'wave';
  return 'read';
}

function storyMomentLabel(step: LessonStep): string {
  if (step.kind === 'teach') return `Notice "${step.item.term}"`;
  if (step.kind === 'recall') return `Understand "${step.item.term}"`;
  if (step.kind === 'produce') return `Answer with "${step.item.translation}"`;
  return `Listen for "${step.item.term}"`;
}

function SceneBackdrop({ scene, reduced }: { scene: LessonScene; reduced: boolean }) {
  return (
    <svg
      viewBox="0 0 720 360"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="720" height="360" fill="rgb(var(--info))" fillOpacity="0.08" />
      <motion.g
        animate={reduced ? undefined : { x: [0, 10, 0] }}
        transition={reduced ? undefined : { duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        opacity={0.28}
      >
        <rect x="64" y="48" width="76" height="8" fill="rgb(var(--fg-muted))" />
        <rect x="510" y="70" width="110" height="8" fill="rgb(var(--fg-muted))" />
        <rect x="548" y="58" width="42" height="12" fill="rgb(var(--fg-muted))" />
      </motion.g>
      <rect x="0" y="240" width="720" height="120" fill="rgb(var(--mastery))" fillOpacity="0.1" />
      <path d="M0 292h720v68H0Z" fill="rgb(var(--surface))" fillOpacity="0.6" />
      <path d="M0 286c90 18 168 16 252 0 96-18 190-12 284 2 72 10 124 10 184-2v36H0Z" fill="rgb(var(--line-strong))" fillOpacity="0.08" />
      <GroundFlora reduced={reduced} />
      <SceneSet scene={scene} reduced={reduced} />
      <Crowd scene={scene} reduced={reduced} />
    </svg>
  );
}

function GroundFlora({ reduced }: { reduced: boolean }) {
  const tufts = [
    { x: 48, y: 286, delay: 0.1 },
    { x: 118, y: 298, delay: 0.4 },
    { x: 256, y: 292, delay: 0.7 },
    { x: 610, y: 294, delay: 0.2 },
    { x: 676, y: 286, delay: 0.8 },
  ];

  return (
    <g>
      <MiniSceneTree x={52} y={270} scale={0.54} reduced={reduced} />
      <MiniSceneTree x={662} y={274} scale={0.48} reduced={reduced} />

      {tufts.map((tuft) => (
        <motion.g
          key={`${tuft.x}-${tuft.y}`}
          transform={`translate(${tuft.x} ${tuft.y})`}
          animate={reduced ? undefined : { y: [0, -2, 0] }}
          transition={reduced ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: tuft.delay }}
        >
          <rect x="-14" y="0" width="28" height="5" fill="rgb(var(--mastery))" fillOpacity="0.34" />
          <rect x="-9" y="-9" width="4" height="12" fill="rgb(var(--mastery))" fillOpacity="0.55" />
          <rect x="-1" y="-14" width="4" height="17" fill="rgb(var(--mastery))" fillOpacity="0.64" />
          <rect x="7" y="-8" width="4" height="11" fill="rgb(var(--mastery))" fillOpacity="0.5" />
        </motion.g>
      ))}

      <rect x="184" y="300" width="22" height="7" rx="3" fill="rgb(var(--line-strong))" fillOpacity="0.18" />
      <rect x="542" y="302" width="26" height="8" rx="4" fill="rgb(var(--line-strong))" fillOpacity="0.18" />
      <rect x="330" y="286" width="13" height="5" rx="2" fill="rgb(var(--primary))" fillOpacity="0.18" />
    </g>
  );
}

function MiniSceneTree({
  x,
  y,
  scale,
  reduced,
}: {
  x: number;
  y: number;
  scale: number;
  reduced: boolean;
}) {
  return (
    <motion.g
      transform={`translate(${x} ${y}) scale(${scale})`}
      animate={reduced ? undefined : { y: [0, -3, 0] }}
      transition={reduced ? undefined : { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x="-7" y="-78" width="14" height="78" fill="rgb(var(--line-strong))" fillOpacity="0.56" />
      <rect x="-34" y="-112" width="68" height="46" fill="rgb(var(--mastery))" fillOpacity="0.68" />
      <rect x="-24" y="-132" width="48" height="22" fill="rgb(var(--mastery))" fillOpacity="0.78" />
      <rect x="-42" y="-96" width="10" height="24" fill="rgb(var(--info))" fillOpacity="0.26" />
      <rect x="32" y="-98" width="10" height="25" fill="rgb(var(--info))" fillOpacity="0.26" />
      <rect x="-12" y="-118" width="10" height="8" fill="rgb(var(--primary))" fillOpacity="0.24" />
      <rect x="10" y="-88" width="12" height="8" fill="rgb(var(--primary))" fillOpacity="0.2" />
      <rect x="-46" y="0" width="92" height="7" rx="3" fill="rgb(var(--overlay))" fillOpacity="0.14" />
    </motion.g>
  );
}

function SceneSet({ scene, reduced }: { scene: LessonScene; reduced: boolean }) {
  switch (scene.id) {
    case 'market':
      return <MarketSet reduced={reduced} />;
    case 'street':
      return <StreetSet reduced={reduced} />;
    case 'campus':
      return <CampusSet reduced={reduced} />;
    case 'cafe':
      return <CafeSet reduced={reduced} />;
    case 'station':
      return <StationSet reduced={reduced} />;
    case 'home':
      return <HomeSet reduced={reduced} />;
    case 'clinic':
      return <ClinicSet reduced={reduced} />;
    case 'office':
      return <OfficeSet reduced={reduced} />;
    case 'festival':
      return <FestivalSet reduced={reduced} />;
    case 'library':
      return <LibrarySet reduced={reduced} />;
  }
}

function WindowGlow({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <motion.rect
      x={x}
      y={y}
      width="34"
      height="24"
      fill="rgb(var(--warn))"
      fillOpacity="0.58"
      animate={{ opacity: [0.35, 0.8, 0.35] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay }}
    />
  );
}

function MarketSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="392" y="142" width="210" height="112" fill="rgb(var(--world-house))" />
      <path d="M372 142h250l-28-44H400Z" fill="rgb(var(--primary))" fillOpacity="0.85" />
      <rect x="392" y="142" width="210" height="18" fill="rgb(var(--danger))" fillOpacity="0.38" />
      <rect x="430" y="192" width="132" height="62" fill="rgb(var(--surface))" fillOpacity="0.9" />
      <rect x="448" y="210" width="28" height="18" fill="rgb(var(--mastery))" fillOpacity="0.7" />
      <rect x="490" y="206" width="30" height="22" fill="rgb(var(--warn))" fillOpacity="0.72" />
      <rect x="540" y="212" width="24" height="16" fill="rgb(var(--info))" fillOpacity="0.74" />
      <motion.rect
        x="414"
        y="126"
        width="48"
        height="10"
        fill="rgb(var(--warn))"
        animate={reduced ? undefined : { opacity: [0.45, 0.9, 0.45] }}
        transition={reduced ? undefined : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />
    </g>
  );
}

function StreetSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <path d="M286 360 414 360 382 236 330 236Z" fill="rgb(var(--line-strong))" fillOpacity="0.18" />
      <rect x="94" y="150" width="146" height="100" fill="rgb(var(--world-house))" fillOpacity="0.85" />
      <path d="M78 150 168 92 258 150Z" fill="rgb(var(--primary))" fillOpacity="0.8" />
      <rect x="526" y="136" width="116" height="116" fill="rgb(var(--world-house))" fillOpacity="0.78" />
      <path d="M514 136 584 92 654 136Z" fill="rgb(var(--danger))" fillOpacity="0.45" />
      <rect x="352" y="126" width="12" height="104" fill="rgb(var(--line-strong))" fillOpacity="0.65" />
      <rect x="324" y="118" width="68" height="28" fill="rgb(var(--surface))" fillOpacity="0.92" />
      <motion.path
        d="M328 134h58"
        stroke="rgb(var(--primary))"
        strokeWidth="4"
        animate={reduced ? undefined : { opacity: [0.35, 0.9, 0.35] }}
        transition={reduced ? undefined : { duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
      />
    </g>
  );
}

function CampusSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="338" y="104" width="236" height="150" fill="rgb(var(--surface))" fillOpacity="0.82" />
      <path d="M318 104h276L456 42Z" fill="rgb(var(--primary))" fillOpacity="0.65" />
      {[372, 420, 468, 516].map((x) => (
        <rect key={x} x={x} y="132" width="22" height="104" fill="rgb(var(--line-strong))" fillOpacity="0.45" />
      ))}
      <rect x="346" y="236" width="220" height="18" fill="rgb(var(--line-strong))" fillOpacity="0.35" />
      <rect x="128" y="218" width="112" height="14" fill="rgb(var(--line-strong))" fillOpacity="0.32" />
      <motion.rect
        x="160"
        y="188"
        width="46"
        height="30"
        fill="rgb(var(--primary))"
        fillOpacity="0.26"
        animate={reduced ? undefined : { y: [188, 184, 188] }}
        transition={reduced ? undefined : { duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
      />
    </g>
  );
}

function CafeSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="398" y="128" width="198" height="126" fill="rgb(var(--world-house))" />
      <rect x="410" y="152" width="174" height="74" fill="rgb(var(--surface))" fillOpacity="0.84" />
      <path d="M384 128h226l-18-46H402Z" fill="rgb(var(--warn))" fillOpacity="0.8" />
      <rect x="446" y="92" width="72" height="24" fill="rgb(var(--surface))" fillOpacity="0.92" />
      <motion.path
        d="M482 80c-8-10 8-16 0-28M504 80c-7-11 7-17 0-30"
        stroke="rgb(var(--fg-muted))"
        strokeOpacity="0.5"
        strokeWidth="4"
        fill="none"
        animate={reduced ? undefined : { y: [0, -5, 0], opacity: [0.25, 0.65, 0.25] }}
        transition={reduced ? undefined : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <rect x="142" y="222" width="92" height="12" fill="rgb(var(--line-strong))" fillOpacity="0.34" />
      <rect x="178" y="234" width="20" height="36" fill="rgb(var(--line-strong))" fillOpacity="0.25" />
    </g>
  );
}

function StationSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="78" y="114" width="280" height="28" fill="rgb(var(--line-strong))" fillOpacity="0.35" />
      <rect x="92" y="142" width="18" height="112" fill="rgb(var(--line-strong))" fillOpacity="0.35" />
      <rect x="314" y="142" width="18" height="112" fill="rgb(var(--line-strong))" fillOpacity="0.35" />
      <motion.g
        animate={reduced ? undefined : { x: [-10, 8, -10] }}
        transition={reduced ? undefined : { duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="398" y="172" width="204" height="66" rx="10" fill="rgb(var(--primary))" fillOpacity="0.68" />
        <rect x="424" y="186" width="42" height="24" fill="rgb(var(--surface))" fillOpacity="0.8" />
        <rect x="482" y="186" width="42" height="24" fill="rgb(var(--surface))" fillOpacity="0.8" />
        <circle cx="442" cy="244" r="12" fill="rgb(var(--line-strong))" fillOpacity="0.75" />
        <circle cx="558" cy="244" r="12" fill="rgb(var(--line-strong))" fillOpacity="0.75" />
      </motion.g>
    </g>
  );
}

function HomeSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="374" y="126" width="196" height="128" fill="rgb(var(--world-house))" />
      <path d="M348 126 472 48 596 126Z" fill="rgb(var(--primary))" fillOpacity="0.78" />
      <rect x="448" y="188" width="48" height="66" fill="rgb(var(--surface))" fillOpacity="0.88" />
      <WindowGlow x={404} y={158} />
      <WindowGlow x={512} y={158} delay={0.9} />
      <motion.rect
        x="148"
        y="218"
        width="86"
        height="18"
        fill="rgb(var(--mastery))"
        fillOpacity="0.38"
        animate={reduced ? undefined : { opacity: [0.24, 0.55, 0.24] }}
        transition={reduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />
    </g>
  );
}

function ClinicSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="356" y="98" width="222" height="156" fill="rgb(var(--surface))" fillOpacity="0.86" />
      <rect x="390" y="132" width="64" height="64" fill="rgb(var(--primary))" fillOpacity="0.12" />
      <rect x="414" y="146" width="16" height="36" fill="rgb(var(--danger))" fillOpacity="0.82" />
      <rect x="404" y="156" width="36" height="16" fill="rgb(var(--danger))" fillOpacity="0.82" />
      <rect x="494" y="146" width="44" height="32" fill="rgb(var(--info))" fillOpacity="0.28" />
      <motion.rect
        x="128"
        y="208"
        width="110"
        height="28"
        fill="rgb(var(--surface))"
        fillOpacity="0.74"
        animate={reduced ? undefined : { opacity: [0.5, 0.86, 0.5] }}
        transition={reduced ? undefined : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
    </g>
  );
}

function OfficeSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="370" y="68" width="182" height="186" fill="rgb(var(--line-strong))" fillOpacity="0.28" />
      {[96, 130, 164, 198].map((y, row) =>
        [396, 442, 488].map((x, col) => (
          <motion.rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="26"
            height="18"
            fill="rgb(var(--warn))"
            fillOpacity="0.34"
            animate={reduced ? undefined : { opacity: [0.22, 0.72, 0.22] }}
            transition={reduced ? undefined : { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: (row + col) * 0.18 }}
          />
        )),
      )}
      <rect x="120" y="220" width="126" height="14" fill="rgb(var(--line-strong))" fillOpacity="0.3" />
      <rect x="154" y="234" width="20" height="36" fill="rgb(var(--line-strong))" fillOpacity="0.22" />
    </g>
  );
}

function FestivalSet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <path d="M86 92c96 38 184 38 280 0s184-38 280 0" fill="none" stroke="rgb(var(--primary))" strokeOpacity="0.45" strokeWidth="5" />
      {[128, 188, 248, 418, 478, 538].map((x, index) => (
        <motion.path
          key={x}
          d={`M${x} 98l22 34h-44Z`}
          fill={index % 2 ? 'rgb(var(--warn))' : 'rgb(var(--mastery))'}
          fillOpacity="0.68"
          animate={reduced ? undefined : { y: [0, -4, 0] }}
          transition={reduced ? undefined : { duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.12 }}
        />
      ))}
      <rect x="402" y="168" width="170" height="86" fill="rgb(var(--world-house))" fillOpacity="0.86" />
      <path d="M386 168h202l-28-46H414Z" fill="rgb(var(--danger))" fillOpacity="0.42" />
      <rect x="128" y="214" width="108" height="40" fill="rgb(var(--primary))" fillOpacity="0.2" />
    </g>
  );
}

function LibrarySet({ reduced }: { reduced: boolean }) {
  return (
    <g>
      <rect x="358" y="104" width="224" height="150" fill="rgb(var(--surface))" fillOpacity="0.84" />
      <rect x="388" y="132" width="164" height="92" fill="rgb(var(--line-strong))" fillOpacity="0.28" />
      {[400, 426, 452, 478, 504].map((x, index) => (
        <motion.rect
          key={x}
          x={x}
          y="146"
          width="16"
          height="64"
          fill={index % 2 ? 'rgb(var(--primary))' : 'rgb(var(--warn))'}
          fillOpacity="0.56"
          animate={reduced ? undefined : { y: [146, 142, 146] }}
          transition={reduced ? undefined : { duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: index * 0.16 }}
        />
      ))}
      <rect x="134" y="222" width="112" height="16" fill="rgb(var(--line-strong))" fillOpacity="0.28" />
      <rect x="166" y="238" width="18" height="34" fill="rgb(var(--line-strong))" fillOpacity="0.22" />
    </g>
  );
}

function Crowd({ scene, reduced }: { scene: LessonScene; reduced: boolean }) {
  const colors = scene.id === 'campus' || scene.id === 'library' ? ['info', 'primary'] : ['warn', 'mastery'];
  return (
    <g opacity={0.64}>
      <TinyPerson x={292} y={254} color={colors[0]} reduced={reduced} delay={0.1} />
      <TinyPerson x={628} y={260} color={colors[1]} reduced={reduced} delay={0.8} />
    </g>
  );
}

function TinyPerson({
  x,
  y,
  color,
  reduced,
  delay,
}: {
  x: number;
  y: number;
  color: string;
  reduced: boolean;
  delay: number;
}) {
  return (
    <motion.g
      transform={`translate(${x} ${y})`}
      animate={reduced ? undefined : { y: [0, -3, 0] }}
      transition={reduced ? undefined : { duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay }}
    >
      <rect x="-7" y="-36" width="14" height="12" fill="rgb(var(--warn))" fillOpacity="0.8" />
      <rect x="-12" y="-24" width="24" height="22" fill={`rgb(var(--${color}))`} fillOpacity="0.64" />
      <rect x="-10" y="-2" width="8" height="18" fill="rgb(var(--line-strong))" fillOpacity="0.5" />
      <rect x="2" y="-2" width="8" height="18" fill="rgb(var(--line-strong))" fillOpacity="0.5" />
    </motion.g>
  );
}

function PartnerSprite({ scene, reduced }: { scene: LessonScene; reduced: boolean }) {
  return (
    <motion.div
      className="absolute bottom-10 right-8 flex flex-col items-center gap-1"
      initial={reduced ? false : { opacity: 0, x: 14, y: 6 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0, y: [0, -3, 0] }}
      transition={reduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="relative h-[86px] w-[58px]" style={{ imageRendering: 'pixelated' }} aria-hidden="true">
        <motion.span
          style={{ x: '-50%' }}
              className="absolute bottom-0 left-1/2 h-2.5 w-14 rounded-full bg-overlay/22"
          animate={reduced ? undefined : { scaleX: [0.92, 1.04, 0.92], opacity: [0.2, 0.3, 0.2] }}
          transition={reduced ? undefined : { duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <span className="absolute left-[19px] top-0 h-7 w-7 rounded-sm bg-warn/80 hairline" />
        <span className="absolute left-[13px] top-[25px] h-11 w-9 rounded-sm bg-info/70 hairline" />
        <span className="absolute left-[8px] top-[32px] h-7 w-2.5 bg-info/60" />
        <span className="absolute right-[8px] top-[32px] h-7 w-2.5 bg-info/60" />
        <span className="absolute left-[15px] bottom-0 h-6 w-2.5 bg-line-strong/60" />
        <span className="absolute right-[15px] bottom-0 h-6 w-2.5 bg-line-strong/60" />
        {scene.id === 'market' && <span className="absolute left-[9px] top-[20px] h-2 w-10 bg-primary/80" />}
        {scene.id === 'campus' && <span className="absolute left-[6px] top-[64px] h-3 w-12 bg-primary/50" />}
      </div>
      <span className="max-w-[120px] rounded-pill bg-surface/90 px-2.5 py-1 text-center text-micro font-semibold text-fg hairline backdrop-blur-sm">
        {scene.partner}
      </span>
    </motion.div>
  );
}
