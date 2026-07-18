import { useCallback, useEffect, useRef, useState } from 'react';
import type { PhonemeScore } from '../components/ui/Waveform';

/* ────────────────────────────  Text to speech  ──────────────────────────── */

let voicesCache: SpeechSynthesisVoice[] = [];

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const existing = speechSynthesis.getVoices();
    if (existing.length) {
      voicesCache = existing;
      resolve(existing);
      return;
    }
    // Chrome populates voices asynchronously on first call.
    const handler = () => {
      voicesCache = speechSynthesis.getVoices();
      speechSynthesis.removeEventListener('voiceschanged', handler);
      resolve(voicesCache);
    };
    speechSynthesis.addEventListener('voiceschanged', handler);
  });
}

/** Best available voice for a locale, falling back to the base language. */
async function pickVoice(locale: string): Promise<SpeechSynthesisVoice | undefined> {
  const voices = voicesCache.length ? voicesCache : await loadVoices();
  const base = locale.split('-')[0];
  return (
    voices.find((v) => v.lang.replace('_', '-') === locale) ??
    voices.find((v) => v.lang.replace('_', '-').startsWith(base))
  );
}

export type SpeakOptions = {
  locale?: string;
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
  onBoundary?: (charIndex: number) => void;
};

export async function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  if (!('speechSynthesis' in window)) {
    opts.onEnd?.();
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

  if (opts.onBoundary) {
    utter.onboundary = (e) => opts.onBoundary?.(e.charIndex);
  }
  utter.onend = () => opts.onEnd?.();
  utter.onerror = () => opts.onEnd?.();

  speechSynthesis.speak(utter);
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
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
