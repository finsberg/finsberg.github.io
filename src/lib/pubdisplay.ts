import type { PubKind, Publication } from './openalex';

export const KIND_LABEL: Record<PubKind, string> = { journal: 'Journal', preprint: 'Preprint', book: 'Book', conference: 'Conference', thesis: 'Thesis' };
export const KIND_ORDER: PubKind[] = ['journal', 'preprint', 'book', 'conference', 'thesis'];

export type AuthorItem = { name: string; isMe: boolean } | { more: number };

/** Long author lists: first 8 and "+N", but Henrik always stays visible. */
export function displayAuthors(authors: Publication['authors'], max = 12, head = 8): AuthorItem[] {
  if (authors.length <= max) return authors;
  const me = authors.findIndex((a) => a.isMe);
  if (me < head) return [...authors.slice(0, head), { more: authors.length - head }];
  return [...authors.slice(0, head - 1), { more: me - (head - 1) }, authors[me], ...(me < authors.length - 1 ? [{ more: authors.length - me - 1 }] : [])];
}
