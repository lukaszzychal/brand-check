# brand-check: notes for Claude

CLI that pre-screens brand names: domains (RDAP), handles and packages, App Store, Hacker News, Wikidata, Wiktionary,
UK companies (Companies House), EU trademarks (TMview, pending), plus a by-hand checklist. See README.md.

## Languages
- Code, comments, commits, README, docs/GUIDE.md: English. docs/GUIDE.pl.md: Polish. Talk to the owner in Polish.
- Keep docs/GUIDE.md and docs/GUIDE.pl.md in sync, and the README source table.

## Working rules
- TDD: tests first (Vitest), Detroit style, fake `fetch` from test/sources/helpers.ts; no network in tests.
- Before a commit: `npm test && npm run typecheck`, and `gitleaks git .` (the repo is public; `gitleaks dir .` also flags the ignored `.env`, which is expected).
- Keys live only in `.env` (git-ignored, every `.env*` except `.env.example`). Never print, log or echo a key; check
  presence with `grep -c '^NAME=.\+' .env`.
- Verify an API's terms and endpoints before writing an adapter. Never scrape sites whose terms forbid automation:
  those go to `src/manual.ts` as links.
- A source that did not search must report `skipped`/`unknown`/`unchecked`, never `none` or `clear`.
- New source: one file in `src/sources/` implementing `Source`, one line in `src/sources/index.ts`, tests, docs.

## Status (2026-12-14)
- Working: all keyless sources; Companies House with the owner's key (verified live).
- TMview adapter wired from the portal's OpenAPI (token, RSQL `=fuzzy=` query, record mapping); owner's production keys
  get a token, but the app still has to be subscribed to the TMview Search plan ("Not registered to plan" until then).
- USPTO: TSDR has no search by name (serial number only), so it stays by-hand; no key needed.
- CEIDG (`CEIDG_API_TOKEN`) pending: dane.biznes.gov.pl was down.
- KRS has no name-search API: by-hand only.
