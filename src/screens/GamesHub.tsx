import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ArrowRightIcon, ClockIcon, GameIcon, GraphIcon, KeyboardIcon, LettersIcon, MicIcon, SpeakerIcon } from '../components/ui/Icons';
import { duration, ease, riseIn, staggerParent, staticVariants } from '../design/motion';
import { ArticleDrill, articleNouns } from '../games/ArticleDrill';
import { ListeningDrill } from '../games/ListeningDrill';
import { SentenceBuilder } from '../games/SentenceBuilder';
import { SpeedRound } from '../games/SpeedRound';
import { TypeIt } from '../games/TypeIt';
import { WordMatch } from '../games/WordMatch';
import { cn } from '../lib/cn';
import { useStore, useTaughtVocab } from '../store';

type GameDef = {
  id: string;
  title: string;
  blurb: string;
  trains: string;
  minutes: string;
  Icon: (p: { size?: number; className?: string }) => React.ReactElement;
  tone: 'primary' | 'mastery' | 'warn' | 'info';
};

const GAMES: GameDef[] = [
  {
    id: 'match',
    title: 'Word match',
    blurb: 'Pair each word with its meaning. Tapping the target language plays it aloud.',
    trains: 'Vocabulary recall',
    minutes: '2 min',
    Icon: GameIcon,
    tone: 'primary',
  },
  {
    id: 'type',
    title: 'Type it',
    blurb: 'We show the meaning — you write the word from memory. The stickiest drill of all.',
    trains: 'Active recall',
    minutes: '3 min',
    Icon: KeyboardIcon,
    tone: 'primary',
  },
  {
    id: 'articles',
    title: 'der · die · das',
    blurb: 'Gender sprint: pick the right article, hear the word, fix the ones you keep missing.',
    trains: 'German articles',
    minutes: '2 min',
    Icon: LettersIcon,
    tone: 'warn',
  },
  {
    id: 'build',
    title: 'Sentence builder',
    blurb: 'Assemble the sentence from tiles seeded with plausible wrong words.',
    trains: 'Grammar & word order',
    minutes: '4 min',
    Icon: GraphIcon,
    tone: 'mastery',
  },
  {
    id: 'listen',
    title: 'Listening drill',
    blurb: 'Audio only. Spelling stays hidden until after you commit to an answer.',
    trains: 'Listening comprehension',
    minutes: '3 min',
    Icon: SpeakerIcon,
    tone: 'info',
  },
  {
    id: 'lab',
    title: 'Pronunciation lab',
    blurb: 'Say a word aloud and get a score per sound, with articulation tips.',
    trains: 'Pronunciation',
    minutes: '3 min',
    Icon: MicIcon,
    tone: 'info',
  },
  {
    id: 'speed',
    title: 'Speed round',
    blurb: '45 seconds, combo multiplier, one miss resets the streak.',
    trains: 'Retrieval speed',
    minutes: '1 min',
    Icon: ClockIcon,
    tone: 'warn',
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
  const taught = useTaughtVocab(targetLang);
  const visibleGames = useMemo(() => {
    const hasArticles = articleNouns(taught).length >= 4;
    return GAMES.filter((g) => g.id !== 'articles' || hasArticles);
  }, [taught]);

  return (
    <AnimatePresence mode="wait">
      {gameId ? (
        <motion.div
          key={gameId}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={reduced ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
        >
          {gameId === 'match' && <WordMatch onExit={exit} />}
          {gameId === 'type' && <TypeIt onExit={exit} />}
          {gameId === 'articles' && <ArticleDrill onExit={exit} />}
          {gameId === 'build' && <SentenceBuilder onExit={exit} />}
          {gameId === 'listen' && <ListeningDrill onExit={exit} />}
          {gameId === 'speed' && <SpeedRound onExit={exit} />}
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
          <motion.div variants={reduced ? staticVariants : riseIn}>
            <h2 className="text-headline">Practice</h2>
            <p className="mt-1.5 max-w-xl text-body text-fg-muted">
              Every mode pulls from the same mastery model — what you see is what the scheduler
              decided you were closest to forgetting.
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {visibleGames.map((game) => {
              const { Icon } = game;
              return (
                <motion.button
                  key={game.id}
                  variants={reduced ? staticVariants : riseIn}
                  whileHover={reduced ? undefined : { y: -3 }}
                  onClick={() => navigate(game.id === 'lab' ? '/app/lab' : `/app/play/${game.id}`)}
                  className="group cursor-pointer text-left"
                >
                  <Card className="h-full transition-colors duration-200 group-hover:border-line-strong">
                    <div className="flex items-start gap-4">
                      <span
                        className={cn(
                          'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
                          TONE_CLASSES[game.tone],
                        )}
                      >
                        <Icon size={22} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-lead font-semibold">{game.title}</h3>
                          <ArrowRightIcon
                            size={17}
                            className="mt-1 shrink-0 text-fg-subtle transition-transform duration-200 group-hover:translate-x-0.5"
                          />
                        </div>
                        <p className="mt-1.5 text-label text-fg-muted">{game.blurb}</p>
                        <div className="mt-3.5 flex flex-wrap gap-2">
                          <Badge tone={game.tone}>{game.trains}</Badge>
                          <Badge>{game.minutes}</Badge>
                        </div>
                      </div>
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
