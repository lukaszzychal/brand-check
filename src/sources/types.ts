export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export type Category = 'handle' | 'package' | 'app' | 'company' | 'mention' | 'meaning' | 'trademark';

/**
 * free/taken: an exact name is (not) available (handles, packages).
 * found/none: a search returned (no) look-alikes (apps, companies, mentions, meaning).
 * unknown: the source did not answer usefully; skipped: not run (no key, name unusable there).
 */
export type CheckStatus = 'free' | 'taken' | 'found' | 'none' | 'unknown' | 'skipped';

export interface Hit {
  title: string;
  detail?: string;
  url?: string;
}

export interface CheckResult {
  source: string;
  category: Category;
  target: string;
  status: CheckStatus;
  hits: Hit[];
  note?: string;
}

export interface Context {
  fetch: Fetch;
  env: Record<string, string | undefined>;
}

export interface Source {
  id: string;
  category: Category;
  run(name: string, ctx: Context): Promise<CheckResult[]>;
}
