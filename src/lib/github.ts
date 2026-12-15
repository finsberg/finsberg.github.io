import { readCache, withCache } from './cache';

export type RepoInfo = {
  repo: string;
  url: string;
  description: string | null;
  stars: number;
  homepage: string | null;
  pushedAt: string;
  latestRelease: { tag: string; date: string; url: string } | null;
};

interface FetchOpts { fetchImpl?: typeof fetch; token?: string }

function headers(token?: string): HeadersInit {
  const h: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'personal-website-build' };
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

export async function fetchRepo(repo: string, { fetchImpl = fetch, token }: FetchOpts = {}): Promise<RepoInfo> {
  const base = `https://api.github.com/repos/${repo}`;
  const res = await fetchImpl(base, { headers: headers(token) });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}`);
  const d = await res.json();
  const rel = await fetchImpl(`${base}/releases/latest`, { headers: headers(token) });
  let latestRelease: RepoInfo['latestRelease'] = null;
  if (rel.ok) {
    const r = await rel.json();
    latestRelease = { tag: r.tag_name, date: r.published_at, url: r.html_url };
  } else if (rel.status !== 404) {
    throw new Error(`GitHub ${rel.status} for ${repo} releases`);
  }
  return {
    repo,
    url: d.html_url,
    description: d.description || null,
    stars: d.stargazers_count ?? 0,
    homepage: d.homepage || null,
    pushedAt: d.pushed_at,
    latestRelease,
  };
}

interface GetReposOpts extends FetchOpts { dir?: string; log?: (m: string) => void; memo?: boolean }

let memo: Promise<Record<string, RepoInfo>> | null = null;

/** Metadata for all repos, fetched in one cached batch (falls back to src/data/cache/github.json). */
export function getRepos(repos: string[], opts: GetReposOpts = {}): Promise<Record<string, RepoInfo>> {
  const useMemo = opts.memo ?? true;
  if (useMemo && memo) return memo;
  const token = opts.token ?? process.env.GITHUB_TOKEN;
  const run = withCache(
    'github',
    async () => {
      // Fetch each repo independently: a renamed/deleted repo must not discard the others' live data.
      const settled = await Promise.allSettled(repos.map((r) => fetchRepo(r, { fetchImpl: opts.fetchImpl, token })));
      if (settled.every((s) => s.status === 'rejected')) throw (settled[0] as PromiseRejectedResult)?.reason ?? new Error('no repos');
      const cached = readCache<Record<string, RepoInfo>>('github', opts.dir) ?? {};
      const out: Record<string, RepoInfo> = {};
      settled.forEach((s, i) => {
        const repo = repos[i];
        if (s.status === 'fulfilled') out[repo] = s.value;
        else {
          (opts.log ?? console.warn)(`[github] ${repo}: ${s.reason instanceof Error ? s.reason.message : s.reason}${cached[repo] ? ' (using cached entry)' : ' (omitted)'}`);
          if (cached[repo]) out[repo] = cached[repo];
        }
      });
      return out;
    },
    { fallback: {} as Record<string, RepoInfo>, dir: opts.dir, log: opts.log },
  ).then((r) => r.data);
  if (useMemo) memo = run;
  return run;
}
