import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { MicIcon, MicOffIcon, SparkIcon, SpeakerIcon } from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { LiveWaveform, PhonemeTrack, type PhonemeScore } from '../components/ui/Waveform';
import { popIn, riseIn, staggerParent, staticVariants } from '../design/motion';
import { getSkill, languageByCode, vocabForLang, type VocabItem } from '../engine/content';
import { cn } from '../lib/cn';
import {
  scorePronunciation,
  speak,
  speechRecognitionSupported,
  stopSpeaking,
  useMicAnalyser,
  useSpeechRecognition,
} from '../lib/speech';
import { useStore } from '../store';
import { CastHost } from '../components/cast/Cast';

export function PronunciationLab() {
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const answer = useStore((s) => s.answer);
  const lang = languageByCode(targetLang);

  const items = useMemo(() => vocabForLang(targetLang), [targetLang]);
  const [index, setIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [scores, setScores] = useState<PhonemeScore[] | null>(null);
  const [overall, setOverall] = useState(0);
  const [heard, setHeard] = useState('');
  const [selectedPhoneme, setSelectedPhoneme] = useState<number | null>(null);

  const { analyser, denied } = useMicAnalyser(recording);
  const recognition = useSpeechRecognition(lang.locale);
  const supported = speechRecognitionSupported();

  const current: VocabItem | undefined = items[index];
  const skill = current ? getSkill(current.skillId) : undefined;

  useEffect(() => {
    setScores(null);
    setHeard('');
    setSelectedPhoneme(null);
  }, [index]);

  useEffect(() => () => stopSpeaking(), []);

  if (!current) {
    return (
      <Card>
        <p className="py-16 text-center text-body text-fg-muted">
          No pronunciation items loaded for {lang.name}.
        </p>
      </Card>
    );
  }

  const start = () => {
    setScores(null);
    setHeard('');
    recognition.setTranscript('');
    recognition.start();
    setRecording(true);
  };

  const stop = () => {
    recognition.stop();
    setRecording(false);

    const said = (recognition.transcript || recognition.interim).trim();
    setHeard(said);

    const { overall: ov, scores: ph } = scorePronunciation(current.term, said, current.phonemes);
    setOverall(ov);
    setScores(ph);

    // A speaking attempt with speech-tuned BKT params — recognition noise is
    // treated as slip, not as "does not know it".
    answer(current.skillId, ov >= 0.62, 4000, 'speech');
  };

  const weakest = scores
    ? scores.reduce((min, p, i) => (p.score < scores[min].score ? i : min), 0)
    : null;
  const focus = selectedPhoneme ?? weakest;

  return (
    <motion.div variants={staggerParent(4)} initial="hidden" animate="show" className="flex flex-col gap-5">
      <motion.div variants={reduced ? staticVariants : riseIn}>
        <h2 className="text-headline">Pronunciation lab</h2>
        <p className="mt-1.5 max-w-xl text-body text-fg-muted">
          Say the word out loud. You get a score per sound, not one number for the whole
          utterance, plus what to do with your tongue.
        </p>
        <CastHost
          id="nova"
          className="mt-4"
          size={68}
          mood={recording ? 'think' : !scores ? 'talk' : overall >= 0.62 ? 'cheer' : 'sad'}
          line={
            recording
              ? 'Listening… beep boop. Every sound counts.'
              : !scores
                ? `Press the mic and say "${current.term}". I will score it sound by sound.`
                : overall >= 0.8
                  ? 'Crystal clear! My sensors are very happy.'
                  : overall >= 0.62
                    ? 'Good! One sound to polish and it is perfect.'
                    : 'Hmm, a few sounds slipped. Check the red one below and try again.'
          }
        />
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              {skill && (
                <div className="mb-2.5 flex flex-wrap gap-2">
                  <Badge tone="primary">{skill.label}</Badge>
                  <Badge>{skill.cefr}</Badge>
                </div>
              )}
              <p className="font-display text-display leading-tight">{current.term}</p>
              <p className="mt-1.5 font-mono text-body text-fg-muted">/{current.ipa}/</p>
              <p className="mt-1 text-label text-fg-subtle">{current.translation}</p>
            </div>

            <Button
              variant="secondary"
              onClick={() => void speak(current.term, { locale: lang.locale, rate: 0.75 })}
              icon={<SpeakerIcon size={18} />}
            >
              Hear it
            </Button>
          </div>

          <div className="mt-6 rounded-card bg-elevated p-4 hairline">
            <LiveWaveform analyser={analyser} active={recording} height={72} tone={recording ? 'primary' : 'mastery'} />
            <div className="mt-2 min-h-[22px] text-center">
              {recording ? (
                <p className="text-label text-fg-muted" aria-live="polite">
                  {(recognition.transcript || recognition.interim).trim() || 'Listening…'}
                </p>
              ) : heard ? (
                <p className="text-label text-fg-subtle">
                  Heard: <span className="text-fg">{heard}</span>
                </p>
              ) : (
                <p className="text-label text-fg-subtle">Press record and say it aloud</p>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button
              size="lg"
              variant={recording ? 'danger' : 'primary'}
              onClick={recording ? stop : start}
              disabled={!supported}
              icon={recording ? <MicOffIcon size={19} /> : <MicIcon size={19} />}
            >
              {recording ? 'Stop & score' : 'Record'}
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
            >
              Next word
            </Button>
          </div>

          {denied && (
            <p className="mt-4 rounded-card border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-label text-danger">
              Microphone access was blocked. Allow it in your browser&apos;s site settings, then
              press record again.
            </p>
          )}
          {!supported && (
            <p className="mt-4 rounded-card border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-label text-warn">
              Speech recognition is unavailable in this browser. Chrome or Edge will let you
              record and score.
            </p>
          )}
        </Card>
      </motion.div>

      <AnimatePresence>
        {scores && (
          <motion.div variants={reduced ? staticVariants : popIn} initial="hidden" animate="show" exit="exit">
            <Card>
              <CardHeader
                title="Sound by sound"
                subtitle="Tap any sound for the articulation tip."
                action={<ProgressRing value={overall} size={56} stroke={5} label="Overall" tone={overall > 0.75 ? 'mastery' : 'warn'} />}
              />

              <div className="rounded-card bg-elevated p-4 hairline">
                <PhonemeTrack phonemes={scores} onSelect={setSelectedPhoneme} selected={focus} />
              </div>

              {focus !== null && scores[focus] && (
                <motion.div
                  key={focus}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'mt-4 flex items-start gap-3 rounded-card p-4 hairline',
                    scores[focus].score < 0.6
                      ? 'border-danger/30 bg-danger/10'
                      : 'border-primary/30 bg-primary/10',
                  )}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-overlay/10 font-mono text-label">
                    {scores[focus].symbol}
                  </span>
                  <div className="min-w-0">
                    <p className="text-body font-medium">
                      {scores[focus].score < 0.6
                        ? 'This is the one holding you back'
                        : 'Close — refine this'}
                      <span className="tnum ml-2 text-label text-fg-muted">
                        {Math.round(scores[focus].score * 100)}%
                      </span>
                    </p>
                    <p className="mt-1 text-label text-fg-muted">
                      {scores[focus].tip ??
                        'Slow the word down and exaggerate this sound three times, then say it at normal speed.'}
                    </p>
                  </div>
                </motion.div>
              )}

              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button size="sm" onClick={start} icon={<MicIcon size={16} />}>
                  Try again
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void speak(current.term, { locale: lang.locale, rate: 0.6 })}
                  icon={<SpeakerIcon size={16} />}
                >
                  Hear it slowly
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card>
          <CardHeader title="Queue" subtitle={`${items.length} items for ${lang.name}`} />
          <div className="flex flex-wrap gap-2">
            {items.map((item, i) => (
              <button
                key={item.id}
                onClick={() => setIndex(i)}
                aria-current={i === index ? 'true' : undefined}
                className={cn(
                  'min-h-[44px] cursor-pointer rounded-pill px-3.5 text-label transition-colors',
                  i === index
                    ? 'border border-primary/45 bg-primary/12 text-primary'
                    : 'bg-elevated text-fg-muted hairline hover:border-line-strong',
                )}
              >
                {item.term}
              </button>
            ))}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={reduced ? staticVariants : riseIn}>
        <Card className="bg-elevated/50">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
              <SparkIcon size={18} />
            </span>
            <div>
              <p className="text-body font-medium">How this scoring works</p>
              <p className="mt-1 text-label text-fg-muted">
                Browser speech APIs only return a transcript, so the per-sound breakdown is
                derived from transcript similarity weighted by which sounds are known to be hard
                for learners. A production build swaps in a forced-aligner model over the raw
                audio — the interface stays the same.
              </p>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
