import type { DomainStatus } from './domains/rdap.ts';
import type { Finding } from './trademarks/assess.ts';

export interface NameResult {
  name: string;
  domains: Array<{ domain: string; status: DomainStatus }>;
  findings: Finding[];
  trademarksChecked: boolean;
}

export type Verdict = 'conflict' | 'unchecked' | 'review' | 'no-domain' | 'clear';

export function verdict(r: NameResult): Verdict {
  if (r.findings.some((f) => f.risk === 'conflict')) return 'conflict';
  if (!r.trademarksChecked) return 'unchecked';
  if (r.findings.length > 0) return 'review';
  if (!r.domains.some((d) => d.status === 'available')) return 'no-domain';
  return 'clear';
}

// Registry data is third-party text: keep it from breaking the Markdown table.
const cell = (s: string | undefined): string => (s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

export function renderReport(results: NameResult[], { classes, date }: { classes: number[]; date: string }): string {
  const out = [
    `# Brand check ${date}`,
    '',
    `Nice classes checked: ${classes.join(', ')}. Pre-screen only, not legal advice: a trademark attorney should confirm the name you pick.`,
    '',
    '| Name | Verdict | Free domains |',
    '|---|---|---|',
    ...results.map((r) => `| ${cell(r.name)} | ${verdict(r)} | ${r.domains.filter((d) => d.status === 'available').map((d) => d.domain).join(', ') || '-'} |`),
  ];
  for (const r of results) {
    out.push('', `## ${cell(r.name)}`, '', ...r.domains.map((d) => `- ${d.domain}: ${d.status}`), '');
    if (!r.trademarksChecked) out.push('Trademarks not checked.');
    else if (r.findings.length === 0) out.push('No live look-alike trademarks found.');
    else {
      out.push('| Risk | Mark | Office | Status | Classes | Owner | Similarity |', '|---|---|---|---|---|---|---|');
      for (const f of r.findings) {
        const m = f.record;
        out.push(`| ${f.risk} | ${cell(m.name)} | ${cell(m.office)} | ${m.status} | ${m.classes.join(', ')} | ${cell(m.owner)} | ${Math.round(f.score * 100)}% |`);
      }
    }
  }
  return `${out.join('\n')}\n`;
}
