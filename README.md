# brand-check

Pre-screens brand names before you buy a domain: free domains (RDAP, no account needed) and live look-alike
trademarks in your Nice classes (TMview: EUIPO plus EU national offices such as the Polish UPRP).

It is a filter, not legal advice. Have a trademark attorney confirm the name you pick.

## Use

    npm install
    npm run check -- "Elzed Labs" "Off Hours Software" --tlds com,dev --out report.md

Options: `--classes 9,42` (default: software and SaaS), `--tlds com,dev,app`, `--no-trademarks`, `--out file.md`.

## What it compares

A mark counts as a look-alike from 80% similarity: same name in any spelling, one letter off, the same sound
(Quick and Kwik), or your name inside a longer mark. Generic words (Labs, Studio, Software) are ignored, so
"Elzed Labs" is judged by "Elzed". Expired, refused and withdrawn marks are skipped. A look-alike in one of your
classes is a **conflict**; in other classes it is a **review**.

## Trademark search: setup

1. Create a free EUIPO account and register an app on the API Portal, https://dev.euipo.europa.eu (sandbox first).
2. Subscribe it to the TMview Search API (about 600 searches a day).
3. Copy `.env.example` to `.env` and fill in the client id and secret. `.env` is git-ignored.

Status: the TMview adapter is not wired yet (endpoints get mapped against the portal docs once credentials exist).
Until then the report says "unchecked" instead of pretending there are no conflicts.

## Develop

    npm test && npm run typecheck
