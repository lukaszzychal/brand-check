# brand-check: user guide

brand-check screens a brand name before you buy a domain: which domains, handles and package names are still free,
whether a trademark, app or company that looks or sounds like your name already exists, and what the word means in
other languages. It is a first filter, not legal
advice: have a trademark attorney confirm the name you choose.

## Install (once)

You need Node.js 22 or newer (`node --version`).

```sh
git clone https://github.com/lukaszzychal/brand-check.git
cd brand-check
npm install
```

## Checking names

```sh
npm run check -- "Elzed Labs"                                   # .com domain, classes 9 and 42
npm run check -- "Elzed Labs" "Long Game" --tlds com,dev,app    # several names and endings
npm run check -- "Elzed" --classes 9,35,42 --out report.md      # extra class, save to a file
npm run check -- "Elzed" --skip apps,mentions,meaning           # leave out groups of checks
```

Groups you can skip: `domains`, `trademarks`, `handles`, `apps`, `companies`, `mentions`, `meaning`
(`--no-trademarks` is short for `--skip trademarks`). Put names with spaces in quotes. The `--` after `npm run check` is needed so that npm passes the options on.

### Which classes (Nice classification)?

| Class | When |
|---|---|
| 9 | downloadable software, mobile and desktop apps |
| 42 | SaaS, browser apps, software development services |
| 35 | online shops, advertising, marketing |
| 41 | courses, training, education |
| 38 | messaging, communication services |

For apps the default 9 and 42 is usually enough.

## Reading the result

| Verdict | Meaning | What to do |
|---|---|---|
| `clear` | no similar live marks, a domain is free | a candidate for your attorney to confirm |
| `review` | a similar mark in other classes, or a similar app or active UK company | usually fine; look at who owns it |
| `conflict` | a similar live mark in **your** classes | look for another name |
| `no-domain` | trademarks fine, but none of the requested domains is free | try other endings (`--tlds`) |
| `unchecked` | trademarks were not searched | add the EUIPO key (below) |

"Similar" means at least 80% similarity: the same name spelled differently, one letter off, a similar sound, or
your name inside a longer mark. Generic words (Labs, Studio, Software) are left out, so "Elzed Labs" is compared
as "Elzed".

## What the report contains

For each name:

1. **Domains**: free or taken.
2. **Trademarks** (TMview: EU and national marks, including the Polish UPRP): look-alike marks with owner and classes.
3. **Handles and packages**: GitHub, Bluesky, npm, PyPI, crates.io, Packagist; taken ones link to the owner.
4. **Apps, companies, mentions and meaning**: similar App Store apps (iOS and macOS), active UK companies,
   Hacker News stories and Wikidata entries using the name, and what each word means in other languages
   (Wiktionary). Read the meanings: a nice word at home can be rude or odd elsewhere.
5. **Check by hand**: a checklist of links with the search already filled in, for places without an API or whose
   terms forbid automated queries: Google, Google Play, Chrome Web Store, Product Hunt, X, Instagram, LinkedIn,
   KRS, CEIDG, EUIPO eSearch, WIPO Global Brand Database, USPTO.

## Keys (all optional)

Without any key you get domains, handles, packages, App Store, Hacker News, Wikidata and Wiktionary. Copy the
settings file and fill in the keys you have:

```sh
cp .env.example .env
```

| Variable | Where to get it | Status |
|---|---|---|
| `EUIPO_CLIENT_ID`, `EUIPO_CLIENT_SECRET` | https://dev.euipo.europa.eu: register an app (sandbox first) and subscribe it to **TMview Search** (about 600 searches a day free) | connection not finished yet |
| `COMPANIES_HOUSE_API_KEY` | https://developer.company-information.service.gov.uk: free, a few minutes | works |
| `USPTO_API_KEY` | https://account.uspto.gov/api-manager | connection not finished yet |
| `CEIDG_API_TOKEN` | applied for on https://www.biznes.gov.pl | connection not finished yet |

`.env` never goes into git. Do not paste a secret anywhere else. A check without a key shows as `skipped` (or
`unchecked` for trademarks); the tool never says `clear` without having searched.

## Troubleshooting

- **Domains or handles show `unknown`:** the service did not answer or rate-limited the request (GitHub allows
  60 checks an hour without a login, Apple about 20 searches a minute). Wait a little and run again.
- **`a Nice class is a number from 1 to 45`:** a typo in `--classes`, e.g. write `9,42` without spaces.
- **`needs at least one letter or digit`:** the name consists only of special characters.

## License

Apache 2.0. You may use, change and redistribute it, also commercially, as long as you keep the `NOTICE` file
(with the author and a link to the repository) and the license text, and mark the files you changed.
