/**
 * The Fluency Portfolio.
 *
 * Every Gatekeeper you clear pins your own recording to that floor, forever.
 * At floor 50 you can scroll down and hear yourself at floor 5 — which is the
 * only progress bar in the product that cannot be faked, gamed, or argued
 * with. Charts claim improvement; this one lets you hear it.
 *
 * IndexedDB rather than localStorage because audio is binary and would blow
 * the ~5MB string quota after a handful of clips.
 */

export type Clip = {
  /** `${lang}.${level}` — one clip per floor, the best attempt. */
  id: string;
  lang: string;
  level: number;
  blob: Blob;
  /** What the recognizer heard, so the portfolio is searchable without playback. */
  transcript: string;
  /** 0..1 intelligibility at the time. */
  score: number;
  at: number;
};

const DB = 'speakup.portfolio';
const STORE = 'clips';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const req = run(db.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export function saveClip(clip: Clip): Promise<unknown> {
  return tx('readwrite', (s) => s.put(clip));
}

/**
 * Voice recordings are biometric data under GDPR and BIPA, so deletion has to
 * be a real, reachable operation — not something only a devtools user can do.
 *
 * These live in IndexedDB, which `reset()` (a localStorage wipe) does not
 * touch: without this the app would tell someone their progress was erased
 * while quietly keeping their voice.
 */
export function deleteClip(id: string): Promise<unknown> {
  return tx('readwrite', (s) => s.delete(id));
}

export function clearClips(): Promise<unknown> {
  return tx('readwrite', (s) => s.clear());
}

export function allClips(): Promise<Clip[]> {
  return tx<Clip[]>('readonly', (s) => s.getAll() as IDBRequest<Clip[]>);
}

export function clipsForLang(lang: string): Promise<Clip[]> {
  return allClips().then((clips) =>
    clips.filter((c) => c.lang === lang).sort((a, b) => a.level - b.level),
  );
}

/** Recording is best-effort: a denied mic must never block passing a Gatekeeper. */
export async function recordWhile(signal: { stop: boolean }): Promise<Blob | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.start();

    await new Promise<void>((resolve) => {
      const tick = () => (signal.stop ? resolve() : window.setTimeout(tick, 120));
      tick();
    });

    return await new Promise<Blob>((resolve) => {
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        resolve(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
      };
      rec.stop();
    });
  } catch {
    return null;
  }
}
