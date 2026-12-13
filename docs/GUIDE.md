# brand-check: user guide

brand-check screens a brand name before you buy a domain: which domains are still free, and whether someone already
holds a trademark that looks or sounds like your name in your line of business. It is a first filter, not legal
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
npm run check -- "Elzed" --no-trademarks                        # domains only, no EUIPO key needed
```

Put names with spaces in quotes. The `--` after `npm run check` is needed so that npm passes the options on.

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
| `review` | a similar mark exists, but in other classes | usually fine; look at what the owner does |
| `conflict` | a similar live mark in **your** classes | look for another name |
| `no-domain` | trademarks fine, but none of the requested domains is free | try other endings (`--tlds`) |
| `unchecked` | trademarks were not searched | add the EUIPO key (below) |

"Similar" means at least 80% similarity: the same name spelled differently, one letter off, a similar sound, or
your name inside a longer mark. Generic words (Labs, Studio, Software) are left out, so "Elzed Labs" is compared
as "Elzed".

## Trademark search key (EUIPO, free)

1. Create an account on https://dev.euipo.europa.eu and register an application (start in the sandbox).
2. Subscribe it to the **TMview Search** API (about 600 searches a day for free). TMview covers EU marks and
   national marks of EU countries, including the Polish office (UPRP).
3. Copy the settings file and fill in your application's client id and secret:

   ```sh
   cp .env.example .env
   ```

`.env` never goes into git. Do not paste the secret anywhere else.

Status: the TMview connection is not finished yet. Until it is, trademarks show as `unchecked`; the tool never
says `clear` without having searched.

## Beyond this tool

Before you commit to a name, also check by hand:

- **other trademark registers** for markets you sell in: USPTO (United States), UKIPO (United Kingdom), WIPO
  Madrid Monitor (international registrations);
- **company registers**: names are protected even without a trademark (in Poland KRS and CEIDG; in the UK
  Companies House; worldwide OpenCorporates);
- **actual use**: a web search for the name with "app" or "software", Product Hunt, Crunchbase, and the app
  stores (App Store, Google Play, Chrome Web Store);
- **handles**: GitHub, npm and the social networks you plan to use;
- **meaning** in the languages of your markets.

## Troubleshooting

- **Domains show `unknown`:** the registry did not answer or rate-limited the request. Wait a minute and run again.
- **`a Nice class is a number from 1 to 45`:** a typo in `--classes`, e.g. write `9,42` without spaces.
- **`needs at least one letter or digit`:** the name consists only of special characters.

## License

Apache 2.0. You may use, change and redistribute it, also commercially, as long as you keep the `NOTICE` file
(with the author and a link to the repository) and the license text, and mark the files you changed.
