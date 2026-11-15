import { type VocabItem } from '../engine/content';

export const ARTICLES = ['der', 'die', 'das'] as const;
export type Article = (typeof ARTICLES)[number];

export type ArticleNoun = {
  item: VocabItem;
  article: Article;
  noun: string;
};

/** Fisher-Yates — unbiased, unlike sort(() => Math.random() - 0.5). */
export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function rotateByNonce<T>(items: T[], nonce: number): T[] {
  if (!items.length) return items;
  const offset = nonce % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

export function articleNouns(vocab: VocabItem[]): ArticleNoun[] {
  const out: ArticleNoun[] = [];
  for (const item of vocab) {
    const m = /^(der|die|das)\s+(.+)$/.exec(item.term);
    if (m) out.push({ item, article: m[1] as Article, noun: m[2] });
  }
  return out;
}
