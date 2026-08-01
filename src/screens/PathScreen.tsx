import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PathMap, PathSection } from '../components/PathMap';
import { RewardClaim } from '../components/RewardClaim';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { FlameIcon, SparkIcon } from '../components/ui/Icons';
import { riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode } from '../engine/content';
import {
  CEFR_LABEL,
  CEFR_ORDER,
  computeTower,
  floorBand,
  pendingRewards,
  rankFor,
  type Floor,
} from '../engine/tower';
import { testableFloor } from '../engine/test';
import { Button } from '../components/ui/Button';
import { CheckIcon } from '../components/ui/Icons';
import { useStore } from '../store';

/**
 * The road map: a winding climb through the current language's levels.
 *
 * This is the "what do I do next" view. The tower on /app/build is the "what
 * have I built" view — same floors, different question, so the two no longer
 * duplicate each other.
 */
export function PathScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const targetLang = useStore((s) => s.profile.targetLang);
  const skills = useStore((s) => s.skills);
  const streak = useStore((s) => s.streak);
  const claimedRewards = useStore((s) => s.claimedRewards);
  const claimReward = useStore((s) => s.claimReward);
  const lang = languageByCode(targetLang);

  const passedTests = useStore((s) => s.passedTests);
  const tower = useMemo(() => computeTower(targetLang, skills, passedTests), [targetLang, skills, passedTests]);
  const rewards = useMemo(
    () => pendingRewards([tower], claimedRewards, (l) => languageByCode(l).name),
    [tower, claimedRewards],
  );

  /*
    Split into units of MILESTONE_EVERY levels so a long climb has chapters,
    each with its own sticky banner — the same rhythm as a unit header.
  */
  /*
    Group the climb into CEFR bands (A1, A2, B1, …). Because the course is
    ordered easy → hard, consecutive floors share a band, so this reads as a
    real difficulty ladder rather than arbitrary "Unit N" blocks.
  */
  const bands = useMemo(() => {
    const out: Array<{ band: ReturnType<typeof floorBand>; floors: Floor[] }> = [];
    for (const f of tower.floors) {
      const band = floorBand(f);
      const last = out[out.length - 1];
      if (last && last.band === band) last.floors.push(f);
      else out.push({ band, floors: [f] });
    }
    return out;
  }, [tower.floors]);

  // CEFR bands above the current content — shown as "coming soon" so the ladder
  // always reads A1 → C2, even before those levels have material.
  const futureBands = useMemo(() => {
    if (!bands.length) return [];
    const top = CEFR_ORDER.indexOf(bands[bands.length - 1].band);
    return CEFR_ORDER.filter((_, i) => i > top);
  }, [bands]);

  const openFloor = (floor: Floor) => {
    if (floor.locked) return;
    // The path is the course: a node opens its lesson, not the practice games.
    navigate(`/app/lesson/${floor.level}`);
  };

  const currentSkill = useMemo(() => {
    const f = tower.floors.find((x) => !x.complete);
    const id = f?.skillIds[0];
    return id ? getSkill(id) : undefined;
  }, [tower.floors]);

  /** A floor is testable once its lesson has been worked, or when it lapses. */
  const canTest = useMemo(() => testableFloor(tower), [tower]);

  return (
    <motion.div
      variants={staggerParent(3)}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-5"
    >
      {rewards.length > 0 && (
        <motion.div variants={reduced ? staticVariants : riseIn}>
          <RewardClaim rewards={rewards} onClaim={(r) => claimReward(r.id, r.gems)} />
        </motion.div>
      )}

      {/* Sticky status bar — where you are, at a glance. */}
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="primary" icon={<SparkIcon size={13} />}>
                  {rankFor(tower.built, tower.height)}
                </Badge>
                {tower.retestDue > 0 && (
                  <Badge tone="warn">{tower.retestDue} to re-test</Badge>
                )}
              </div>
              <h2 className="text-title">
                {lang.nativeName}
                <span className="ml-2 text-lead text-fg-subtle">{lang.name}</span>
              </h2>
              <p className="mt-0.5 text-label text-fg-muted">
                Level <span className="tnum">{tower.built}</span> of{' '}
                <span className="tnum">{tower.height}</span>
                {currentSkill && ` · next up: ${currentSkill.label}`}
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-pill bg-elevated px-3.5 py-2 hairline">
              <FlameIcon size={16} className={streak > 0 ? 'text-warn' : 'text-fg-subtle'} />
              <span className="tnum text-body font-semibold">{streak}</span>
            </div>
          </div>

          {/*
            The test is how a floor gets certified under exam conditions. It
            surfaces the moment a level's lesson has been worked — passing it is
            what turns "learned" into "certified".
          */}
          {canTest && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-warn/30 bg-warn/8 px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-label font-medium">
                  {canTest.needsRetest
                    ? `Level ${canTest.level} needs re-testing`
                    : `Ready for the Level ${canTest.level} test`}
                </p>
                <p className="text-micro text-fg-subtle">
                  {canTest.needsRetest
                    ? 'Its certification has lapsed — a quick exam restores it.'
                    : `Pass to certify it. No hints, ${Math.round(0.8 * 100)}% to pass.`}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => navigate(`/app/test/${canTest.level}`)}
                icon={<CheckIcon size={16} />}
              >
                Take test
              </Button>
            </div>
          )}
        </Card>
      </motion.div>

      {/* The climb */}
      <motion.div variants={reduced ? staticVariants : riseIn} className="flex flex-col gap-8">
        {bands.map((band) => {
          const first = band.floors[0];
          const last = band.floors[band.floors.length - 1];
          const allDone = band.floors.every((f) => f.complete);
          return (
            <div key={band.band}>
              <PathSection
                subtitle={allDone ? 'Cleared' : `Levels ${first.level}–${last.level}`}
                title={`${band.band} · ${CEFR_LABEL[band.band]}`}
                tone={allDone ? 'mastery' : 'primary'}
              />
              <PathMap tower={{ ...tower, floors: band.floors }} onSelect={openFloor} />
            </div>
          );
        })}

        {/* The rest of the ladder — B2 / C1 / C2 — shown but not yet built. */}
        {futureBands.map((band) => (
          <div key={band} className="rounded-card border border-dashed border-line-strong/50 bg-elevated/30 px-4 py-6 text-center">
            <p className="text-micro font-bold uppercase tracking-widest text-fg-subtle">Coming soon</p>
            <p className="mt-0.5 font-display text-lead font-bold text-fg-muted">
              {band} · {CEFR_LABEL[band]}
            </p>
            <p className="mx-auto mt-1 max-w-xs text-micro text-fg-subtle">
              These levels unlock once {band} lessons are added to {lang.name}.
            </p>
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}
