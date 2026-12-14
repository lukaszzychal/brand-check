#!/usr/bin/env -S npx tsx
import { writeFileSync } from 'node:fs';
import { parseArgs } from './cli-args.ts';
import { checkDomain } from './domains/rdap.ts';
import { normalize, spellings } from './names/similarity.ts';
import { assess, distinctivePart } from './trademarks/assess.ts';
import type { TrademarkRecord, TrademarkRegistry } from './trademarks/registry.ts';
import { registryFromEnv, TrademarkSearchError } from './trademarks/tmview.ts';
import { manualChecks } from './manual.ts';
import { renderReport, type NameResult } from './report.ts';
import { runChecks } from './sources/index.ts';

async function searchAll(registry: TrademarkRegistry, name: string, classes: number[]): Promise<TrademarkRecord[]> {
  // Ask without class filter: a look-alike in another class is still worth a "review".
  const terms = [...new Set([...spellings(name), ...spellings(distinctivePart(name))])];
  const pages = await Promise.all(terms.map((t) => registry.search(t, classes)));
  return pages.flat();
}

function loadDotEnv(): void {
  try {
    process.loadEnvFile('.env');
  } catch (e) {
    // No .env is normal (domains-only use); anything else, like a malformed file, must be visible.
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
  }
}

async function main(): Promise<void> {
  loadDotEnv();
  const opts = parseArgs(process.argv.slice(2));
  const wantTrademarks = !opts.skip.includes('trademarks');
  const setup = wantTrademarks ? registryFromEnv(process.env) : {};
  if (wantTrademarks && !setup.registry) console.error(`Trademarks skipped: ${setup.reason}`);
  const ctx = { fetch, env: process.env };

  const results: NameResult[] = [];
  for (const name of opts.names) {
    const domains = [];
    for (const tld of opts.skip.includes('domains') ? [] : opts.tlds) {
      const domain = `${normalize(name)}.${tld}`;
      domains.push({ domain, status: await checkDomain(domain) }); // one at a time: rdap.org rate-limits bursts
    }
    let findings: ReturnType<typeof assess> = [];
    let trademarksChecked = false;
    let trademarkNote = setup.reason;
    if (setup.registry) {
      try {
        findings = assess(name, await searchAll(setup.registry, name, opts.classes), opts.classes);
        trademarksChecked = true;
      } catch (e) {
        // A refused or failed search must read as "not checked", never as "no conflicts".
        if (!(e instanceof TrademarkSearchError)) throw e;
        trademarkNote = e.message;
        console.error(`Trademarks not checked for ${name}: ${e.message}`);
      }
    }
    const checks = await runChecks(name, ctx, opts.skip);
    results.push({ name, domains, findings, trademarksChecked, trademarkNote, checks, manual: manualChecks(name) });
  }

  const report = renderReport(results, { classes: opts.classes, date: new Date().toISOString().slice(0, 10) });
  process.stdout.write(report);
  if (opts.out) writeFileSync(opts.out, report);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
});
