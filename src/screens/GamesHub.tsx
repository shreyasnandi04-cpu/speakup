import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  ArrowRightIcon,
  BrainIcon,
  ClockIcon,
  CompassIcon,
  FlameIcon,
  GameIcon,
  GemIcon,
  GraphIcon,
  KeyboardIcon,
  LettersIcon,
  MicIcon,
  SpeakerIcon,
  CheckIcon,
} from '../components/ui/Icons';
import { duration, ease, riseIn, staggerParent, staticVariants } from '../design/motion';
import { ArticleDrill } from '../games/ArticleDrill';
import { articleNouns } from '../games/utils';
import { ListeningDrill } from '../games/ListeningDrill';
import { SentenceBuilder } from '../games/SentenceBuilder';
import { SpeedRound } from '../games/SpeedRound';
import { TypeIt } from '../games/TypeIt';
import { WordMatch } from '../games/WordMatch';
import { cn } from '../lib/cn';
import { notify } from '../lib/notify';
import { useDueCount, usePacing, useStore, useTaughtVocab } from '../store';
import { MemoryGrid } from '../games/MemoryGrid';
import { SceneSwitch } from '../games/SceneSwitch';
import { WordDuel } from '../games/WordDuel';
import { CastCharacter } from '../components/cast/Cast';
import { type CastId } from '../components/cast/castData';
import { PingCharacterArt } from '../components/PingCharacterArt';

/** Which cast member hosts each game. */
const GAME_HOST: Record<string, CastId> = {
  duel: 'rook',
  match: 'bruno',
  scene: 'bruno',
  memory: 'kiki',
  speed: 'kiki',
  type: 'tortle',
  articles: 'tortle',
  build: 'tortle',
  listen: 'nova',
  lab: 'nova',
};

const HOST_PITCH: Record<CastId, string> = {
  bruno: 'Warm up with me first. Fresh words, straight from the oven!',
  kiki: 'Ready, set, go! Beat my combo if you can.',
  tortle: 'Precision before speed, young climber. Shall we?',
  nova: 'Beep! Calibrating your ears. Let us listen closely.',
  rook: 'Heh. You practising? I already did three rounds.',
};

type GameDef = {
  id: string;
  title: string;
  blurb: string;
  trains: string;
  minutes: string;
  Icon: (p: { size?: number; className?: string }) => React.ReactElement;
  tone: 'primary' | 'mastery' | 'warn' | 'info';
  level: 'Quick' | 'Focus' | 'Deep';
  reward: number;
  group: GameGroup;
  /** Speech answers are the only ones that earn XP. */
  speaks?: boolean;
};

type GameGroup = 'Recall' | 'Listening' | 'Speaking' | 'Grammar & context';
const GROUPS: GameGroup[] = ['Recall', 'Listening', 'Speaking', 'Grammar & context'];

const GAMES: GameDef[] = [
  {
    id: 'duel',
    title: 'Word duel',
    blurb: 'Battle Rook head to head. Fast, correct answers strike; mistakes let him hit back.',
    trains: 'Recall under pressure',
    minutes: '3 min',
    Icon: GameIcon,
    tone: 'warn',
    level: 'Quick',
    reward: 40,
    group: 'Recall',
  },
  {
    id: 'match',
    title: 'Word match',
    blurb: 'Pair each word with its meaning. Tapping the target language plays it aloud.',
    trains: 'Vocabulary recall',
    minutes: '2 min',
    Icon: GameIcon,
    tone: 'primary',
    level: 'Quick',
    reward: 10,
    group: 'Recall',
  },
  {
    id: 'scene',
    title: 'Scene switch',
    blurb: 'Step into a real-world moment and choose the phrase that keeps the conversation moving.',
    trains: 'Context & recall',
    minutes: '4 min',
    Icon: CompassIcon,
    tone: 'info',
    level: 'Deep',
    reward: 18,
    group: 'Grammar & context',
  },
  {
    id: 'memory',
    title: 'Memory grid',
    blurb: 'Hold a word board in your head, then hunt down the card that matches its meaning.',
    trains: 'Working memory',
    minutes: '3 min',
    Icon: BrainIcon,
    tone: 'mastery',
    level: 'Focus',
    reward: 14,
    group: 'Recall',
  },
  {
    id: 'type',
    title: 'Type it',
    blurb: 'We show the meaning — you write the word from memory. The stickiest drill of all.',
    trains: 'Active recall',
    minutes: '3 min',
    Icon: KeyboardIcon,
    tone: 'primary',
    level: 'Deep',
    reward: 16,
    group: 'Recall',
  },
  {
    id: 'articles',
    title: 'der · die · das',
    blurb: 'Gender sprint: pick the right article, hear the word, fix the ones you keep missing.',
    trains: 'German articles',
    minutes: '2 min',
    Icon: LettersIcon,
    tone: 'warn',
    level: 'Focus',
    reward: 10,
    group: 'Grammar & context',
  },
  {
    id: 'build',
    title: 'Sentence builder',
    blurb: 'Assemble the sentence from tiles seeded with plausible wrong words.',
    trains: 'Grammar & word order',
    minutes: '4 min',
    Icon: GraphIcon,
    tone: 'mastery',
    level: 'Deep',
    reward: 18,
    group: 'Grammar & context',
  },
  {
    id: 'listen',
    title: 'Listening drill',
    blurb: 'Audio only. Spelling stays hidden until after you commit to an answer.',
    trains: 'Listening comprehension',
    minutes: '3 min',
    Icon: SpeakerIcon,
    tone: 'info',
    level: 'Focus',
    reward: 14,
    group: 'Listening',
  },
  {
    id: 'lab',
    title: 'Pronunciation lab',
    blurb: 'Say a word aloud and get a score per sound, with articulation tips.',
    trains: 'Pronunciation',
    minutes: '3 min',
    Icon: MicIcon,
    tone: 'info',
    level: 'Deep',
    reward: 20,
    group: 'Speaking',
    speaks: true,
  },
  {
    id: 'speed',
    title: 'Speed round',
    blurb: '45 seconds, combo multiplier, one miss resets the streak.',
    trains: 'Retrieval speed',
    minutes: '1 min',
    Icon: ClockIcon,
    tone: 'warn',
    level: 'Quick',
    reward: 12,
    group: 'Recall',
  },
];

const TONE_CLASSES: Record<GameDef['tone'], string> = {
  primary: 'bg-primary/12 text-primary',
  mastery: 'bg-mastery/12 text-mastery',
  warn: 'bg-warn/12 text-warn',
  info: 'bg-info/12 text-info',
};

export function GamesHub() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const exit = () => navigate('/app/play');

  // The article drill only makes sense where nouns carry der/die/das (German).
  const targetLang = useStore((s) => s.profile.targetLang);
  const attempts = useStore((s) => s.attempts);
  const dueCount = useDueCount();
  const pacing = usePacing();
  const [filter, setFilter] = useState<'All' | GameGroup>('All');
  const taught = useTaughtVocab(targetLang);
  const visibleGames = useMemo(() => {
    const hasArticles = articleNouns(taught).length >= 4;
    return GAMES.filter((g) => g.id !== 'articles' || hasArticles);
  }, [taught]);

  const todayAnswers = useMemo(() => {
    const today = new Date().toDateString();
    return attempts.filter((attempt) => new Date(attempt.at).toDateString() === today).length;
  }, [attempts]);

  const recommendedGame = useMemo(() => {
    const preferred = dueCount > 0 ? 'match' : pacing.state === 'flowing' ? 'speed' : 'scene';
    return visibleGames.find((game) => game.id === preferred) ?? visibleGames[0];
  }, [dueCount, pacing.state, visibleGames]);

  const filteredGames = useMemo(
    () => (filter === 'All' ? visibleGames : visibleGames.filter((game) => game.group === filter)),
    [filter, visibleGames],
  );

  const knownGame = !gameId || GAMES.some((game) => game.id === gameId);

  return (
    <AnimatePresence mode="wait">
      {!knownGame ? (
        <Navigate to="/app/play" replace />
      ) : gameId ? (
        <motion.div
          key={gameId}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={reduced ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
        >
          {gameId === 'match' && <WordMatch onExit={exit} />}
          {gameId === 'scene' && <SceneSwitch onExit={exit} />}
          {gameId === 'memory' && <MemoryGrid onExit={exit} />}
          {gameId === 'type' && <TypeIt onExit={exit} />}
          {gameId === 'articles' && <ArticleDrill onExit={exit} />}
          {gameId === 'build' && <SentenceBuilder onExit={exit} />}
          {gameId === 'listen' && <ListeningDrill onExit={exit} />}
          {gameId === 'speed' && <SpeedRound onExit={exit} />}
          {gameId === 'duel' && <WordDuel onExit={exit} />}
        </motion.div>
      ) : (
        <motion.div
          key="hub"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={reduced ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
          >
          <motion.div
          variants={staggerParent(visibleGames.length)}
          initial="hidden"
          animate="show"
          className="flex flex-col gap-5"
        >
          {/* Redesigned Practice: header, arena + mission heroes, daily missions, then the games. */}
          <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-headline">Practice</h2>
              <p className="mt-1 max-w-xl text-body text-fg-muted">
                Games that replay the words you are closest to forgetting.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-pill bg-elevated px-3.5 py-2 text-label hairline">
              <ClockIcon size={15} className="text-mastery" />
              <span className="tnum font-semibold">{todayAnswers}</span>
              <span className="text-fg-muted">answers today</span>
            </div>
          </motion.div>

          <motion.div variants={reduced ? staticVariants : riseIn} className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            {/* The arena: today's featured battle */}
            <Card padded={false} className="relative overflow-hidden border-primary/35">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/22 via-warn/8 to-danger/12" aria-hidden />
              <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <Badge tone="warn" icon={<FlameIcon size={13} />}>
                    Arena · Daily duel
                  </Badge>
                  <h3 className="mt-3 font-display text-title font-bold">Word Duel vs Rook</h3>
                  <p className="mt-1 max-w-sm text-label text-fg-muted">
                    Fast, correct answers strike. Every third hit in a row is a critical. Miss, and Rook hits back.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button onClick={() => navigate('/app/play/duel')} icon={<GameIcon size={16} />}>
                      Fight Rook
                    </Button>
                    <Badge tone="mastery" icon={<GemIcon size={12} />}>
                      up to +40 gems
                    </Badge>
                  </div>
                </div>
                <div className="flex shrink-0 items-end justify-center gap-1 max-sm:-mt-2 max-sm:scale-[0.8] sm:pr-2" aria-hidden>
                  <motion.div
                    animate={reduced ? undefined : { x: [0, 6, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <PingCharacterArt action="idle" size={84} reduced={!!reduced} />
                  </motion.div>
                  <motion.span
                    className="mb-9 font-display text-title font-black text-danger"
                    animate={reduced ? undefined : { scale: [1, 1.18, 1], rotate: [0, -6, 6, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  >
                    VS
                  </motion.span>
                  <motion.div
                    animate={reduced ? undefined : { x: [0, -6, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <CastCharacter id="rook" mood="idle" size={78} />
                  </motion.div>
                </div>
              </div>
            </Card>

            {/* Recommended mission from the scheduler */}
            {recommendedGame && (
              <Card className="flex flex-col justify-between">
                <div className="flex items-start gap-3">
                  <div className="shrink-0">
                    <CastCharacter id={GAME_HOST[recommendedGame.id] ?? 'kiki'} mood="talk" size={64} />
                  </div>
                  <div className="min-w-0">
                    <Badge tone="primary" icon={<CompassIcon size={13} />}>
                      Recommended
                    </Badge>
                    <h3 className="mt-2 text-lead font-semibold">{recommendedGame.title}</h3>
                    <p className="mt-1 text-label text-fg-muted">{HOST_PITCH[GAME_HOST[recommendedGame.id] ?? 'kiki']}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-micro text-fg-subtle">
                    {dueCount > 0 ? `${dueCount} words due for review` : pacing.state === 'flowing' ? 'You are on a roll' : 'Good warm-up'}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(recommendedGame.id === 'lab' ? '/app/lab' : `/app/play/${recommendedGame.id}`)}
                    icon={<ArrowRightIcon size={15} />}
                  >
                    Start
                  </Button>
                </div>
              </Card>
            )}
          </motion.div>

          <motion.div variants={reduced ? staticVariants : riseIn}>
            <MissionsStrip />
          </motion.div>

          <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lead font-semibold">All games</h3>
              <p className="mt-0.5 text-micro text-fg-subtle">Every game replays words you have been taught. Only speaking earns XP.</p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter games by skill">
              {(['All', ...GROUPS] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={filter === option}
                  onClick={() => setFilter(option)}
                  className={cn(
                    'min-h-[40px] cursor-pointer rounded-pill px-3 text-micro font-semibold transition-colors',
                    filter === option ? 'bg-primary text-on-primary' : 'bg-elevated text-fg-muted hairline hover:text-fg',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredGames.map((game) => {
              const { Icon } = game;
              return (
                <motion.button
                  key={game.id}
                  variants={reduced ? staticVariants : riseIn}
                  whileTap={reduced ? undefined : { scale: 0.99 }}
                  onClick={() => navigate(game.id === 'lab' ? '/app/lab' : `/app/play/${game.id}`)}
                  className="group h-full cursor-pointer text-left focus-visible:outline-none"
                >
                  <Card className="flex h-full flex-col transition-[border-color,box-shadow,transform] duration-300 group-hover:-translate-y-0.5 group-hover:border-line-strong group-hover:shadow-e2 group-focus-visible:border-primary">
                    <div className="flex items-start gap-3">
                      <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', TONE_CLASSES[game.tone])}>
                        <Icon size={21} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lead font-semibold leading-tight">{game.title}</h3>
                        <p className="mt-0.5 text-micro font-medium text-fg-subtle">{game.trains}</p>
                      </div>
                      <ArrowRightIcon
                        size={17}
                        className="mt-1 shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                      />
                    </div>
                    <p className="mt-3 text-label text-fg-muted">{game.blurb}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-micro text-fg-muted">
                      <span className="flex items-center gap-1">
                        <ClockIcon size={12} />
                        {game.minutes}
                      </span>
                      <span className="flex items-center gap-1 text-info">
                        <GemIcon size={12} />+{game.reward}
                      </span>
                      {game.speaks && (
                        <span className="flex items-center gap-1 font-semibold text-primary">
                          <MicIcon size={12} />
                          Earns XP
                        </span>
                      )}
                    </div>
                  </Card>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Today's missions as a compact strip (replaces the large "Daily focus" card). */
function MissionsStrip() {
  const reduced = useReducedMotion();
  const quests = useStore((s) => s.dailyQuests);
  const completeQuest = useStore((s) => s.completeQuest);
  if (!quests.length) {
    return (
      <Card className="flex items-center gap-3 py-4">
        <CheckIcon size={18} className="text-mastery" />
        <p className="text-label text-fg-muted">All of today&apos;s missions are claimed. New ones arrive tomorrow.</p>
      </Card>
    );
  }
  return (
    <Card className="py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-lead font-semibold">Daily missions</h3>
        <span className="text-micro text-fg-subtle">Reset at midnight</span>
      </div>
      <div className="grid gap-2.5 md:grid-cols-3">
        {quests.map((q) => {
          const pct = Math.min(1, q.current / q.target);
          return (
            <div key={q.id} className="rounded-card bg-elevated/70 px-3.5 py-3 hairline">
              <div className="flex items-start justify-between gap-2">
                <p className="text-label font-medium leading-snug">{q.text}</p>
                <span className="flex shrink-0 items-center gap-1 text-micro font-semibold text-info">
                  <GemIcon size={12} />+{q.reward}
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg">
                  <motion.div
                    className={cn('h-full rounded-full', q.completed ? 'bg-mastery' : 'bg-primary')}
                    initial={reduced ? false : { width: 0 }}
                    animate={{ width: `${pct * 100}%` }}
                    transition={{ duration: 0.6 }}
                  />
                </div>
                {q.completed ? (
                  <button
                    type="button"
                    onClick={() => {
                      completeQuest(q.id);
                      notify.success(`+${q.reward} gems`, { description: q.text });
                    }}
                    className="cursor-pointer rounded-pill bg-mastery px-2.5 py-0.5 text-micro font-bold text-bg"
                  >
                    Claim
                  </button>
                ) : (
                  <span className="tnum text-micro text-fg-subtle">
                    {q.current}/{q.target}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
