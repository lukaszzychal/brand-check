import type { DomainStatus } from './domains/rdap.ts';
import type { ManualCheck } from './manual.ts';
import type { CheckResult } from './sources/types.ts';
import type { Finding } from './trademarks/assess.ts';

export interface NameResult {
  name: string;
  domains: Array<{ domain: string; status: DomainStatus }>;
  findings: Finding[];
  trademarksChecked: boolean;
  /** Why trademarks were not checked (no key, not subscribed, limit reached). */
  trademarkNote?: string;
  checks: CheckResult[];
  manual: ManualCheck[];
}

export type Verdict = 'conflict' | 'unchecked' | 'review' | 'no-domain' | 'clear';

// A similar app or a live company with the name can block a launch; a blog mention or a dictionary word cannot.
const REVIEW_CATEGORIES = new Set(['app', 'company']);

export function verdict(r: NameResult): Verdict {
  if (r.findings.some((f) => f.risk === 'conflict')) return 'conflict';
  if (!r.trademarksChecked) return 'unchecked';
  if (r.findings.length > 0 || r.checks.some((c) => REVIEW_CATEGORIES.has(c.category) && c.status === 'found')) return 'review';
  if (r.domains.length > 0 && !r.domains.some((d) => d.status === 'available')) return 'no-domain';
  return 'clear';
}

// Registry and search data is third-party text: it must not inject Markdown, HTML or links into the report.
const inline = (s: string | undefined): string => (s ?? '').replace(/\r?\n/g, ' ').replace(/[\\`*_[\]()<>|]/g, '\\$&');
const link = (title: string, url: string | undefined): string =>
  url && /^https?:\/\//i.test(url) ? `[${inline(title)}](${url.replace(/[()\s]/g, (c) => encodeURIComponent(c))})` : inline(title);

const HANDLE_CATEGORIES = new Set(['handle', 'package']);

function takenHandles(r: NameResult): string {
  return r.checks.filter((c) => HANDLE_CATEGORIES.has(c.category) && c.status === 'taken').map((c) => `${c.source} ${c.target}`).join(', ') || '-';
}

function trademarkLines(r: NameResult): string[] {
  if (!r.trademarksChecked) return [`Not checked: ${inline(r.trademarkNote ?? 'TMview needs an EUIPO API key')}.`];
  if (r.findings.length === 0) return ['No live look-alike trademarks found.'];
  return [
    '| Risk | Mark | Office | Status | Classes | Owner | Similarity |',
    '|---|---|---|---|---|---|---|',
    ...r.findings.map((f) => {
      const m = f.record;
      return `| ${f.risk} | ${inline(m.name)} | ${inline(m.office)} | ${m.status} | ${m.classes.join(', ')} | ${inline(m.owner)} | ${Math.round(f.score * 100)}% |`;
    }),
  ];
}

const MAX_HITS_SHOWN = 10;

function checkLines(c: CheckResult): string[] {
  if (c.status === 'skipped') return [`- **${inline(c.source)}**: skipped${c.note ? `, ${inline(c.note)}` : ''}`];
  const head = `- **${inline(c.source)}** (${inline(c.target)}): ${c.status}${c.note ? `, ${inline(c.note)}` : ''}`;
  const shown = c.hits.slice(0, MAX_HITS_SHOWN).map((h) => `  - ${link(h.title, h.url)}${h.detail ? `: ${inline(h.detail)}` : ''}`);
  const rest = c.hits.length - MAX_HITS_SHOWN;
  return [head, ...shown, ...(rest > 0 ? [`  - and ${rest} more`] : [])];
}

function nameSection(r: NameResult): string[] {
  const handles = r.checks.filter((c) => HANDLE_CATEGORIES.has(c.category));
  const others = r.checks.filter((c) => !HANDLE_CATEGORIES.has(c.category));
  const out = ['', `## ${inline(r.name)}`, '', '### Domains', '', ...r.domains.map((d) => `- ${d.domain}: ${d.status}`), '', '### Trademarks (EU and national, TMview)', '', ...trademarkLines(r)];
  if (handles.length > 0) {
    out.push('', '### Handles and packages', '', '| Where | Name | Status |', '|---|---|---|');
    for (const c of handles) out.push(`| ${inline(c.source)} | ${c.status === 'taken' ? link(c.target, c.hits[0]?.url) : inline(c.target)} | ${c.status} |`);
  }
  if (others.length > 0) out.push('', '### Apps, companies, mentions and meaning', '', ...others.flatMap(checkLines));
  if (r.manual.length > 0) out.push('', '### Check by hand', '', ...r.manual.map((m) => `- [ ] ${link(m.label, m.url)}`));
  return out;
}

export function renderReport(results: NameResult[], { classes, date }: { classes: number[]; date: string }): string {
  const out = [
    `# Brand check ${date}`,
    '',
    `Nice classes checked: ${classes.join(', ')}. Pre-screen only, not legal advice: a trademark attorney should confirm the name you pick.`,
    '',
    '| Name | Verdict | Free domains | Taken handles |',
    '|---|---|---|---|',
    ...results.map((r) => `| ${inline(r.name)} | ${verdict(r)} | ${r.domains.filter((d) => d.status === 'available').map((d) => d.domain).join(', ') || '-'} | ${takenHandles(r)} |`),
    ...results.flatMap(nameSection),
  ];
  return `${out.join('\n')}\n`;
}
