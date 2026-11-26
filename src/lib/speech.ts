import { useCallback, useEffect, useRef, useState } from 'react';
import type { PhonemeScore } from '../components/ui/Waveform';

/* ────────────────────────────  Text to speech  ──────────────────────────── */
/*
  Speech output was switched off in an earlier redesign ("silent by design"),
  which left calls, "Hear it slowly" and listening questions silent. Restored
  from the original, with three safeguards: voice loading can't hang, onEnd
  fires exactly once, and primeSpeech() unlocks audio on phones.
*/

let voicesCache: SpeechSynthesisVoice[] = [];

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const existing = speechSynthesis.getVoices();
    if (existing.length) {
      voicesCache = existing;
      resolve(existing);
      return;
    }
    // Chrome fills the list asynchronously; some browsers never fire the event.
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done);
      window.clearTimeout(timer);
      voicesCache = speechSynthesis.getVoices();
      resolve(voicesCache);
    };
    const timer = window.setTimeout(done, 900);
    speechSynthesis.addEventListener('voiceschanged', done);
  });
}

/** Best available voice for a locale, falling back to the base language. */
async function pickVoice(locale: string): Promise<SpeechSynthesisVoice | undefined> {
  const voices = voicesCache.length ? voicesCache : await loadVoices();
  const base = locale.split('-')[0];
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-');
  return voices.find((v) => norm(v) === locale) ?? voices.find((v) => norm(v).startsWith(base));
}

export type SpeakOptions = {
  locale?: string;
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
  onBoundary?: (charIndex: number) => void;
};

export function speechOutputSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Phones (iOS Safari especially) only allow speech that starts inside a tap.
 * Call this synchronously from the tap that begins a call or a lesson, so the
 * lines that follow after a short delay are allowed to play.
 */
export function primeSpeech(): void {
  if (!speechOutputSupported()) return;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch {
    /* nothing to unlock */
  }
}

export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    opts.onEnd?.();
  };
  if (!speechOutputSupported() || !text.trim()) {
    finish();
    return;
  }
  const { locale = 'es-ES', rate = 1, pitch = 1 } = opts;

  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = locale;
  utter.rate = rate;
  utter.pitch = pitch;

  const voice = await pickVoice(locale);
  if (voice) utter.voice = voice;

  if (opts.onBoundary) utter.onboundary = (e) => opts.onBoundary?.(e.charIndex);
  utter.onend = finish;
  utter.onerror = finish;

  // Chrome can leave the queue paused after a tab switch.
  speechSynthesis.resume();
  speechSynthesis.speak(utter);
}

export function stopSpeaking(): void {
  if (speechOutputSupported()) speechSynthesis.cancel();
}

/* ─────────────────────────  Speech recognition  ─────────────────────────── */

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const speechRecognitionSupported = (): boolean => getRecognitionCtor() !== null;

/**
 * Wraps the Web Speech API's recognizer. Interim results stream out so captions
 * can update live rather than only landing on the final result.
 */
export function useSpeechRecognition(locale: string) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  // Kept in a ref so the recognizer's own onend can distinguish an intentional
  // stop from the browser's automatic silence timeout.
  const wantListeningRef = useRef(false);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    recRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError('unsupported');
      return;
    }
    setError(null);
    setTranscript('');
    setInterim('');

    const rec = new Ctor();
    rec.lang = locale;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else interimText += res[0].transcript;
      }
      if (finalText) setTranscript((prev) => (prev ? `${prev} ${finalText}`.trim() : finalText));
      setInterim(interimText);
    };

    rec.onerror = (e: any) => {
      // "no-speech" and "aborted" are routine, not failures worth surfacing.
      if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error ?? 'error');
    };

    rec.onend = () => {
      // Chrome ends the session after a silence window; restart if still wanted.
      if (wantListeningRef.current) {
        try {
          rec.start();
        } catch {
          setListening(false);
        }
      } else {
        setListening(false);
      }
    };

    recRef.current = rec;
    wantListeningRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('start-failed');
    }
  }, [locale]);

  useEffect(
    () => () => {
      wantListeningRef.current = false;
      recRef.current?.abort();
    },
    [],
  );

  return { listening, transcript, interim, error, start, stop, setTranscript };
}

/* ──────────────────────────────  Mic meter  ─────────────────────────────── */

/**
 * Opens the mic purely for visualization and returns an AnalyserNode. Separate
 * from recognition so the waveform keeps moving even when the recognizer is
 * between sessions.
 */
export function useMicAnalyser(enabled: boolean) {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [denied, setDenied] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!enabled) {
      cleanupRef.current?.();
      cleanupRef.current = null;
      setAnalyser(null);
      return;
    }

    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const node = ctx.createAnalyser();
        node.fftSize = 512;
        node.smoothingTimeConstant = 0.75;
        source.connect(node);
        setAnalyser(node);

        cleanupRef.current = () => {
          stream.getTracks().forEach((t) => t.stop());
          source.disconnect();
          void ctx.close();
        };
      })
      .catch(() => {
        if (!cancelled) setDenied(true);
      });

    return () => {
      cancelled = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [enabled]);

  return { analyser, denied };
}

/* ───────────────────────  Pronunciation scoring  ────────────────────────── */

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  const curr = new Array<number>(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = curr.slice();
  }
  return prev[n];
}

export function similarity(a: string, b: string): number {
  const x = normalize(a);
  const y = normalize(b);
  if (!x && !y) return 1;
  const dist = levenshtein(x, y);
  return Math.max(0, 1 - dist / Math.max(x.length, y.length, 1));
}

const ARTICULATION_TIPS: Record<string, string> = {
  r: 'Tap the tongue tip against the ridge behind your teeth and let it vibrate — trill, do not growl.',
  ɾ: 'A single quick tap, like the middle of the English word "butter".',
  ʁ: 'Uvular — vibrate at the very back of the throat, closer to a gargle than an English r.',
  ɔ̃: 'Nasal: keep the mouth in the "o" shape and route the air through your nose.',
  ɛ̃: 'Nasal: start from "eh" and open the nasal passage; do not close it with an n.',
  ɑ̃: 'Nasal: open the jaw wide and keep it nasal all the way through.',
  œ̃: 'Round the lips as for "uh", then nasalize without adding a consonant.',
  øː: 'Round your lips as if for "o" while saying "ay".',
  yː: 'Say "ee" and then round your lips tightly without moving your tongue.',
  ʝ: 'Softer than the English "y" — light friction, tongue near the hard palate.',
  β: 'Lips barely touch — softer than a "b", closer to a "v" made with both lips.',
  ð: 'Tongue tip lightly between the teeth, voiced — like the "th" in "this".',
  ɣ: 'Soft "g" — do not fully close the throat, let the air keep flowing.',
  ŋ: 'Back of the tongue against the soft palate, air through the nose.',
  ɕ: 'Between "sh" and "s", tongue flat and forward.',
  ɴ: 'A nasal held at the back of the mouth — do not resolve it into "n".',
  tʃ: 'Start with a "t" and release directly into "sh".',

  // English
  θ: 'Tongue tip lightly between teeth, unvoiced — blow air out (like "th" in "think").',
  æ: 'Lower your jaw and flatten your tongue — like the short "a" in "cat".',
  ʌ: 'Relax your mouth, tongue in the center — like the short "u" in "cup".',
  ɜː: 'Pull the tongue back, curl the sides up slightly — like the "er" in "bird".',
  ʃ: 'Raise tongue sides against back teeth, blow — like the "sh" in "shoe".',
  ʒ: 'Voiced "sh" — vibrate your throat while saying "sh" (like "s" in "measure").',

  // Mandarin Chinese
  tɕ: 'Pinyin "j" — place tongue flat behind lower teeth, release with light friction.',
  tɕʰ: 'Pinyin "q" — place tongue flat behind lower teeth, release with a strong puff of air.',
  ʈʂ: 'Pinyin "zh" — curl your tongue tip back against the roof of the mouth, release without air.',
  ʈʂʰ: 'Pinyin "ch" — curl your tongue tip back, release with a strong puff of air.',
  ʂ: 'Pinyin "sh" — curl your tongue tip back, let the air flow over it.',
  ʐ: 'Pinyin "r" — curl your tongue tip back and vibrate your throat (like "z" in "seizure").',

  // Korean
  p͈: 'Double "bb" (ㅃ) — tighten your lips before releasing them, with no puff of air.',
  t͈: 'Double "dd" (ㄸ) — press your tongue firmly against teeth ridge, release tense with no air.',
  k͈: 'Double "gg" (ㄲ) — tense your throat, release back of tongue with no air.',
  s͈: 'Double "ss" (ㅆ) — whistle air through a very tight, tense tongue position.',
  tɕ͈: 'Double "jj" (ㅉ) — press tongue flat, build pressure, release tense with no air.',

  // Russian
  ɨ: 'Russian "y" (ы) — pull your tongue back as if saying "oo" but keep your lips unrounded like "ee".',
  x: 'Friction sound at the back of the mouth, like clearing your throat.',
  rʲ: 'Soft trilled "r" — trill your tongue while keeping it flat and high against your palate.',
  ts: 'Release a "t" directly into an "s" sound.',

  // Arabic
  ħ: 'Constrict your deep throat (pharynx) to create a clean, heavy breathing sound.',
  ʕ: 'Squeeze the muscles in the lower throat (pharynx) to create a deep, choked sound.',
  q: 'Produce a "k" click from the very back of the mouth (uvular).',
  sˤ: 'Emphatic "s" — raise the back of your tongue to make the sound darker and deeper.',
  dˤ: 'Emphatic "d" — broaden your tongue against upper teeth, making the sound thick.',
  tˤ: 'Emphatic "t" — press tongue flat against teeth, making a heavy "t".',
  ðˤ: 'Emphatic "th" — place tongue tip between teeth, make the sound dark and heavy.',

  // Hindi
  ʈ: 'Retroflex "t" (ट) — curl your tongue tip back to touch the roof of your mouth.',
  ɖ: 'Retroflex "d" (ड) — curl your tongue tip back and tap the roof of your mouth.',
  pʰ: 'Aspirated "ph" (फ) — release lips with a strong, sudden burst of air.',
  tʰ: 'Aspirated "th" (थ) — tongue behind teeth, release with a strong burst of air.',
  kʰ: 'Aspirated "kh" (ख) — release from back of throat with a strong burst of air.',
  ɡʰ: 'Aspirated "gh" (घ) — voiced "g" accompanied by a heavy sigh/breath from the throat.',
  dʰ: 'Aspirated "dh" (ध) — voiced "d" accompanied by a heavy sigh/breath from the throat.',
};

/**
 * Per-phoneme scoring.
 *
 * NOTE: real per-phoneme confidence requires a forced aligner (wav2vec2/MFA)
 * running on the raw audio. The Web Speech API only exposes a transcript, so
 * this derives a plausible breakdown from transcript similarity: the overall
 * match sets the baseline, and phonemes that are known to be hard for learners
 * are penalized more when the match is imperfect. Swapping in a real aligner
 * means replacing this function and nothing else.
 */
export function scorePronunciation(
  target: string,
  heard: string,
  phonemes: string[],
): { overall: number; scores: PhonemeScore[] } {
  const overall = similarity(target, heard);

  const scores: PhonemeScore[] = phonemes.map((symbol, i) => {
    const isHard = symbol in ARTICULATION_TIPS;
    // Deterministic per-position jitter so the same attempt renders consistently.
    const jitter = ((Math.sin((i + 1) * 12.9898 + target.length * 78.233) * 43758.5453) % 1 + 1) % 1;
    const spread = (1 - overall) * (isHard ? 0.85 : 0.4);
    const raw = overall - spread * jitter;

    return {
      symbol,
      score: Math.max(0.05, Math.min(1, raw)),
      tip: ARTICULATION_TIPS[symbol],
    };
  });

  return { overall, scores };
}

export function tipFor(symbol: string): string | undefined {
  return ARTICULATION_TIPS[symbol];
}
