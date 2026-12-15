/** Append a "current" badge to every <li> whose text mentions "present" (e.g. "2023 - Present: …"). */
export function markCurrent(html: string): string {
  return html.replace(/<li>([\s\S]*?)<\/li>/g, (m, inner: string) =>
    /present/i.test(inner.replace(/<[^>]+>/g, '')) ? `<li>${inner} <span class="badge">current</span></li>` : m);
}
