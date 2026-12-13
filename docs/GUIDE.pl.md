# brand-check: instrukcja po polsku

Narzędzie sprawdza nazwę marki, zanim kupisz domenę: które domeny są wolne i czy ktoś nie ma już zarejestrowanego
znaku towarowego, który wygląda lub brzmi podobnie, w Twojej branży. To wstępne sito, nie opinia prawna: nazwę,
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
npm run check -- "Elzed" --no-trademarks                        # tylko domeny, bez klucza EUIPO
```

Nazwy z spacjami bierz w cudzysłów. `--` po `npm run check` jest potrzebne, żeby npm przekazał opcje dalej.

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
| `review` | podobny znak istnieje, ale w innych klasach | zwykle OK; zobacz, czym zajmuje się właściciel |
| `conflict` | podobny żywy znak w **Twoich** klasach | szukaj innej nazwy |
| `no-domain` | znaki OK, ale żadna z podanych domen nie jest wolna | sprawdź inne końcówki (`--tlds`) |
| `unchecked` | znaki nie zostały sprawdzone | dodaj klucz EUIPO (niżej) |

„Podobny” to co najmniej 80% podobieństwa: ta sama nazwa w innym zapisie, jedna litera różnicy, podobne brzmienie
albo Twoja nazwa w dłuższym znaku. Słowa ogólne (Labs, Studio, Software) są pomijane, więc „Elzed Labs” jest
porównywane jako „Elzed”.

## Klucz do wyszukiwania znaków (EUIPO, za darmo)

1. Załóż konto na https://dev.euipo.europa.eu i zarejestruj aplikację (najpierw w piaskownicy, „sandbox”).
2. Zasubskrybuj dla niej API **TMview Search** (około 600 wyszukiwań dziennie za darmo). TMview obejmuje znaki
   unijne i krajowe z UE, w tym polskie z UPRP.
3. Skopiuj ustawienia i wpisz identyfikator oraz sekret aplikacji:

   ```sh
   cp .env.example .env
   ```

Plik `.env` nie trafia do gita. Nie wklejaj sekretu nigdzie indziej.

Stan: połączenie z TMview nie jest jeszcze gotowe. Do tego czasu znaki pokazują się jako `unchecked`; narzędzie
nigdy nie napisze `clear`, jeśli niczego nie sprawdziło.

## Poza tym narzędziem

Zanim zdecydujesz się na nazwę, sprawdź też ręcznie:

- **inne rejestry znaków** na rynkach, gdzie sprzedajesz: USPTO (USA), UKIPO (Wielka Brytania), WIPO Madrid
  Monitor (rejestracje międzynarodowe);
- **rejestry firm**: nazwa firmy jest chroniona nawet bez znaku towarowego (w Polsce KRS i CEIDG, w Wielkiej
  Brytanii Companies House, na świecie OpenCorporates);
- **faktyczne używanie**: wyszukiwarka z dopiskiem „app” lub „software”, Product Hunt, Crunchbase i sklepy z
  aplikacjami (App Store, Google Play, Chrome Web Store);
- **nazwy kont**: GitHub, npm i sieci społecznościowe, z których chcesz korzystać;
- **znaczenie** nazwy w językach Twoich rynków.

## Problemy

- **Domeny mają status `unknown`:** serwer rejestru nie odpowiedział lub ograniczył liczbę zapytań. Odczekaj
  minutę i uruchom ponownie.
- **`a Nice class is a number from 1 to 45`:** literówka w `--classes`, np. `9,42` bez spacji.
- **`needs at least one letter or digit`:** nazwa złożona z samych znaków specjalnych.

## Licencja

Apache 2.0. Możesz używać, zmieniać i rozpowszechniać, także komercyjnie, pod warunkiem że zachowasz plik `NOTICE`
(z autorem i linkiem do repozytorium) oraz tekst licencji i oznaczysz zmienione pliki.
