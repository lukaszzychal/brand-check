# brand-check: instrukcja po polsku

Narzędzie sprawdza nazwę marki, zanim kupisz domenę: które domeny, nazwy kont i pakietów są wolne, czy istnieje już
podobnie wyglądający lub brzmiący znak towarowy, aplikacja albo firma, i co to słowo znaczy w innych językach. To wstępne sito, nie opinia prawna: nazwę,
którą wybierzesz, potwierdź u rzecznika patentowego.

## Instalacja (raz)

Potrzebny Node.js 22 lub nowszy (`node --version`).

```sh
git clone https://github.com/lukaszzychal/brand-check.git
cd brand-check
npm install
```

## Sprawdzanie nazw

```sh
npm run check -- "Elzed Labs"                                   # domena .com, klasy 9 i 42
npm run check -- "Elzed Labs" "Long Game" --tlds com,dev,app    # kilka nazw i końcówek
npm run check -- "Elzed" --classes 9,35,42 --out raport.md      # dodatkowa klasa, zapis do pliku
npm run check -- "Elzed" --skip apps,mentions,meaning           # pominięcie wybranych grup
```

Grupy do pominięcia: `domains`, `trademarks`, `handles`, `apps`, `companies`, `mentions`, `meaning`
(`--no-trademarks` to skrót od `--skip trademarks`). Nazwy ze spacjami bierz w cudzysłów. `--` po `npm run check` jest potrzebne, żeby npm przekazał opcje dalej.

### Jakie klasy (klasyfikacja nicejska)?

| Klasa | Kiedy |
|---|---|
| 9 | oprogramowanie do pobrania, aplikacje mobilne i desktopowe |
| 42 | SaaS, aplikacje w przeglądarce, usługi programistyczne |
| 35 | sklepy internetowe, reklama, marketing |
| 41 | kursy, szkolenia, edukacja |
| 38 | komunikatory, przesyłanie wiadomości |

Dla aplikacji zwykle wystarczy domyślne 9 i 42.

## Jak czytać wynik

| Werdykt | Co znaczy | Co zrobić |
|---|---|---|
| `clear` | brak podobnych żywych znaków, jest wolna domena | kandydat do sprawdzenia u rzecznika |
| `review` | podobny znak w innych klasach albo podobna aplikacja lub aktywna firma w UK | zwykle OK; zobacz, kto jest właścicielem |
| `conflict` | podobny żywy znak w **Twoich** klasach | szukaj innej nazwy |
| `no-domain` | znaki OK, ale żadna z podanych domen nie jest wolna | sprawdź inne końcówki (`--tlds`) |
| `unchecked` | znaki nie zostały sprawdzone | dodaj klucz EUIPO (niżej) |

„Podobny” to co najmniej 80% podobieństwa: ta sama nazwa w innym zapisie, jedna litera różnicy, podobne brzmienie
albo Twoja nazwa w dłuższym znaku. Słowa ogólne (Labs, Studio, Software) są pomijane, więc „Elzed Labs” jest
porównywane jako „Elzed”.

## Co jest w raporcie

Dla każdej nazwy:

1. **Domeny**: wolne lub zajęte.
2. **Znaki towarowe** (TMview: unijne i krajowe, w tym polskie z UPRP): podobne znaki z właścicielem i klasami.
3. **Konta i pakiety**: GitHub, Bluesky, npm, PyPI, crates.io, Packagist; przy zajętych jest link do właściciela.
4. **Aplikacje, firmy, wzmianki i znaczenie**: podobne aplikacje w App Store (iOS i macOS), aktywne firmy w UK,
   wpisy na Hacker News i w Wikidata z tą nazwą oraz znaczenie każdego słowa w innych językach (Wiktionary).
   Przeczytaj znaczenia: ładne u nas słowo bywa gdzie indziej wulgarne albo śmieszne.
5. **Do sprawdzenia ręcznie**: lista linków z wpisanym już wyszukiwaniem, dla miejsc bez API albo z regulaminem
   zabraniającym automatyzacji: Google, Google Play, Chrome Web Store, Product Hunt, X, Instagram, LinkedIn, KRS,
   CEIDG, EUIPO eSearch, WIPO Global Brand Database, USPTO.

## Klucze (wszystkie opcjonalne)

Bez żadnego klucza działają: domeny, konta, pakiety, App Store, Hacker News, Wikidata i Wiktionary. Skopiuj plik
ustawień i wpisz klucze, które masz:

```sh
cp .env.example .env
```

| Zmienna | Skąd | Stan |
|---|---|---|
| `EUIPO_CLIENT_ID`, `EUIPO_CLIENT_SECRET` | https://dev.euipo.europa.eu: zarejestruj aplikację (najpierw piaskownica) i zasubskrybuj **TMview Search** (ok. 600 wyszukiwań dziennie za darmo) | połączenie jeszcze niegotowe |
| `COMPANIES_HOUSE_API_KEY` | https://developer.company-information.service.gov.uk: za darmo, kilka minut | działa |
| `USPTO_API_KEY` | https://account.uspto.gov/api-manager | połączenie jeszcze niegotowe |
| `CEIDG_API_TOKEN` | wniosek na https://www.biznes.gov.pl | połączenie jeszcze niegotowe |

Plik `.env` nie trafia do gita. Nie wklejaj sekretów nigdzie indziej. Sprawdzenie bez klucza ma status `skipped`
(a znaki `unchecked`); narzędzie nigdy nie napisze `clear`, jeśli czegoś nie sprawdziło.

## Problemy

- **Domeny lub konta mają status `unknown`:** serwis nie odpowiedział albo ograniczył liczbę zapytań (GitHub
  pozwala na 60 sprawdzeń na godzinę bez logowania, Apple na ok. 20 wyszukiwań na minutę). Odczekaj chwilę i
  uruchom ponownie.
- **`a Nice class is a number from 1 to 45`:** literówka w `--classes`, np. `9,42` bez spacji.
- **`needs at least one letter or digit`:** nazwa złożona z samych znaków specjalnych.

## Licencja

Apache 2.0. Możesz używać, zmieniać i rozpowszechniać, także komercyjnie, pod warunkiem że zachowasz plik `NOTICE`
(z autorem i linkiem do repozytorium) oraz tekst licencji i oznaczysz zmienione pliki.
