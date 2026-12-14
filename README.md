# brand-check

[![CI](https://github.com/lukaszzychal/brand-check/actions/workflows/ci.yml/badge.svg)](https://github.com/lukaszzychal/brand-check/actions/workflows/ci.yml)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-339933)

**Check a brand name before you fall in love with it.** One command tells you which domains, handles and package
names are still free, whether a live trademark, app or company that looks or sounds like your name already exists,
and what the word means in other languages.

📖 [User guide](docs/GUIDE.md) · 🇵🇱 [Instrukcja po polsku](docs/GUIDE.pl.md)

```text
$ npm run check -- "Example Labs" "Sample Software" --tlds com,dev      # illustrative output

| Name            | Verdict  | Free domains       | Taken handles        |
|-----------------|----------|--------------------|----------------------|
| Example Labs    | clear    | examplelabs.dev    | -                    |
| Sample Software | conflict | samplesoftware.dev | GitHub samplesoftware |
```

Each name then gets its own section: domains, look-alike trademarks (office, status, classes, owner, similarity),
a table of handles and package names, similar apps, companies and mentions with links, dictionary meanings, and a
checklist of ready-made search links for the places that cannot be checked automatically.

> **Pre-screen, not legal advice.** It narrows a long list down to a few good candidates. Have a trademark
> attorney confirm the one you pick before you spend money on the brand.

## Why

Naming usually goes: think of a name, find the `.com` taken, try twenty more, find one, and months later learn
that a company in the same field registered something that sounds just like it. brand-check puts both checks in
one report, so you drop bad names in minutes instead of after the logo is made.

## What it checks

| Check | Source | Key needed |
|---|---|---|
| **Domains** (`.com`, `.dev`, `.app`, any TLD) | [RDAP](https://about.rdap.org/), the registries' own successor to WHOIS | no |
| **Handles**: GitHub, Bluesky | GitHub API, Bluesky (AT Protocol) | no |
| **Package names**: npm, PyPI, crates.io, Packagist | the registries' public APIs | no |
| **Apps**: App Store (iOS and macOS) | [iTunes Search API](https://performance-partners.apple.com/search-api) | no |
| **Mentions**: startups and projects using the name | [Hacker News search](https://hn.algolia.com/api), [Wikidata](https://www.wikidata.org/) | no |
| **Meaning** in other languages | [Wiktionary](https://en.wiktionary.org/) | no |
| **Trademarks**: EU and national marks of EU countries (including the Polish UPRP) | [TMview](https://www.tmdn.org/tmview/) API by the EUIPO | free key, [setup](#keys) |
| **UK companies** | [Companies House](https://developer.company-information.service.gov.uk/) | free key, [setup](#keys) |
| **US trademarks**, **Polish sole traders** | USPTO, CEIDG | planned, [setup](#keys) |

**Checked by hand** (no API, or the site's terms forbid automated queries): Google, Google Play, Chrome Web Store,
Product Hunt, X, Instagram, LinkedIn, KRS, CEIDG, EUIPO eSearch, WIPO Global Brand Database and USPTO search.
The report lists them as a checklist with the search already filled in.

### How "looks alike" is decided

Examiners do not compare names letter by letter, and neither does brand-check. A mark is a look-alike from 80%
similarity, which catches:

- the same name in any spelling: `Off Hours`, `OFF-HOURS`, `offhours`;
- one letter off: `Elzed` and `Elsed`;
- the same sound: `Quick` and `Kwik`, `Phonics` and `Fonix`;
- your name inside a longer mark: `Elzed` in `Elzed Systems`.

Generic words (Labs, Studio, Software, Apps) are left out, so `Elzed Labs` is judged by `Elzed`, as a trademark
examiner would do. Expired, refused and withdrawn marks are ignored.

### Verdicts

| Verdict | Meaning |
|---|---|
| `clear` | no live look-alike, at least one domain free |
| `review` | a look-alike mark in other classes, or a similar App Store app or active UK company: worth a look |
| `conflict` | a live look-alike in one of **your** classes: pick another name |
| `no-domain` | trademarks fine, but none of the domains you asked for is free |
| `unchecked` | trademarks were not searched (no API key yet, or `--no-trademarks`) |

## Install

Needs [Node.js](https://nodejs.org/) 22 or newer.

```sh
git clone https://github.com/lukaszzychal/brand-check.git
cd brand-check
npm install
```

## Use

```sh
npm run check -- "Elzed Labs"                                  # .com, software classes 9 and 42
npm run check -- "Elzed Labs" "Long Game" --tlds com,dev,app   # several names and endings
npm run check -- "Elzed" --classes 9,35,42 --out report.md     # extra class, save the report
npm run check -- "Elzed" --skip apps,mentions,meaning          # leave out groups of checks
```

| Option | Default | |
|---|---|---|
| `--tlds com,dev,app` | `com` | domain endings to check |
| `--classes 9,42` | `9,42` | [Nice classes](https://www.wipo.int/classifications/nice/nclpub/en/fr/) of your business, 1 to 45 |
| `--out report.md` | none | also write the Markdown report to a file |
| `--skip apps,meaning` | none | leave out groups: `domains`, `trademarks`, `handles`, `apps`, `companies`, `mentions`, `meaning` |
| `--no-trademarks` | off | same as `--skip trademarks` |

Which classes? For software, **9** (downloadable software, apps) and **42** (SaaS, hosted software) cover most
cases. Add **35** for online shops and advertising, **41** for courses and education, **38** for messaging.

## Keys

Everything except the checks below works without any account. Keys go into `.env` (git-ignored; never commit it
or paste a secret anywhere):

```sh
cp .env.example .env
```

| Variable | Where to get it | Status |
|---|---|---|
| `EUIPO_CLIENT_ID`, `EUIPO_CLIENT_SECRET` | [EUIPO API Portal](https://dev.euipo.europa.eu): register an app (sandbox first), subscribe it to **TMview Search** (about 600 searches a day free) | adapter not wired yet |
| `COMPANIES_HOUSE_API_KEY` | [Companies House developer hub](https://developer.company-information.service.gov.uk): free, a few minutes | works |
| `USPTO_API_KEY` | [USPTO API Key Manager](https://account.uspto.gov/api-manager) | adapter not wired yet |
| `CEIDG_API_TOKEN` | applied for on [biznes.gov.pl](https://www.biznes.gov.pl) | adapter not wired yet |

A check that has no key, or whose adapter is not wired yet, shows as `skipped` or `unchecked`; the tool never
reports `clear` for something it did not search.

## Development

```sh
npm test            # unit tests (Vitest)
npm run typecheck   # TypeScript, strict
```

```text
src/
  cli.ts                  entry point: reads options, runs checks, prints the report
  cli-args.ts             option parsing and validation
  names/similarity.ts     spelling, sound and containment similarity (pure)
  trademarks/assess.ts    turns registry records into conflict / review findings (pure)
  trademarks/registry.ts  the TrademarkRegistry port and record types
  trademarks/tmview.ts    TMview adapter (credentials from .env)
  domains/rdap.ts         domain availability over RDAP
  sources/                handles, packages, App Store, Hacker News, Wikidata, Wiktionary, Companies House
  sources/index.ts        the list of sources and --skip groups
  manual.ts               search links for the by-hand checklist
  report.ts               verdicts and the Markdown report
```

The core (similarity, assessment, report) has no I/O, so it is tested without network access; every source takes
an injectable `fetch`. Adding a source means one file implementing `Source` in `src/sources/` and one line in
`src/sources/index.ts`. Contributions are welcome: open an issue first for anything larger than a fix.

## License and attribution

Licensed under the [Apache License 2.0](LICENSE). You may use, modify and redistribute it, also commercially,
provided that you:

- keep the [NOTICE](NOTICE) file, which names the author and links to this repository, with any copy or
  derivative work you distribute;
- keep the license text and mark the files you changed.

Copyright 2026 [Łukasz Zychal](https://github.com/lukaszzychal) ·
[github.com/lukaszzychal/brand-check](https://github.com/lukaszzychal/brand-check)
