import { normalize } from './names/similarity.ts';

export const SKIPPABLE = ['domains', 'trademarks', 'handles', 'apps', 'companies', 'mentions', 'meaning'] as const;
export type Skippable = (typeof SKIPPABLE)[number];

export interface Options {
  names: string[];
  classes: number[];
  tlds: string[];
  skip: Skippable[];
  out: string | undefined;
}

// Software: 9 (downloadable software) and 42 (SaaS). Add 35 (online shops/ads) or 41 (education) when relevant.
const DEFAULT_CLASSES = [9, 42];
const DEFAULT_TLDS = ['com'];

export const USAGE = `Usage: brand-check <name> [<name>...] [options]
  --classes 9,42        Nice classes to check (default 9,42)
  --tlds com,dev,app    domain endings to check (default com)
  --skip apps,meaning   leave out groups of checks: ${SKIPPABLE.join(', ')}
  --no-trademarks       same as --skip trademarks
  --out report.md       also write the Markdown report to a file`;

const list = (value: string | undefined, flag: string): string[] => {
  if (!value) throw new Error(`${flag} needs a value`);
  return value.split(',').map((v) => v.trim()).filter(Boolean);
};

export function parseArgs(argv: string[]): Options {
  const opts: Options = { names: [], classes: DEFAULT_CLASSES, tlds: DEFAULT_TLDS, skip: [], out: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === '--classes') {
      opts.classes = list(argv[++i], arg).map(Number);
      if (opts.classes.some((c) => !Number.isInteger(c) || c < 1 || c > 45)) throw new Error('a Nice class is a number from 1 to 45');
    } else if (arg === '--tlds') {
      opts.tlds = list(argv[++i], arg).map((t) => t.replace(/^\./, '').toLowerCase());
      if (opts.tlds.some((t) => !/^[a-z]{2,63}$/.test(t))) throw new Error('a TLD is letters only, e.g. com,dev');
    } else if (arg === '--skip') {
      for (const group of list(argv[++i], arg)) {
        if (!(SKIPPABLE as readonly string[]).includes(group)) throw new Error(`you can skip: ${SKIPPABLE.join(', ')}`);
        if (!opts.skip.includes(group as Skippable)) opts.skip.push(group as Skippable);
      }
    } else if (arg === '--no-trademarks') {
      if (!opts.skip.includes('trademarks')) opts.skip.push('trademarks');
    } else if (arg === '--out') {
      opts.out = list(argv[++i], arg)[0];
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option ${arg}\n\n${USAGE}`);
    } else {
      if (!normalize(arg)) throw new Error(`"${arg}" needs at least one letter or digit`);
      opts.names.push(arg.trim());
    }
  }
  if (opts.names.length === 0) throw new Error(`give at least one name\n\n${USAGE}`);
  return opts;
}
