# České křížovky — Spokojené hry

Samostatná webová hra pro české švédské křížovky.

## Struktura
- `index.html`, `styles.css`, `app.js` — veřejné herní rozhraní.
- `word-bank.js` — redakčně připravená banka nápověd a odpovědí.
- `crossword-generator.js` — první automatický generátor propojených mřížek.
- `crossword-engine.js` — herní stav, průsečíky a validace.
- `puzzle-data.js` — statická ukázková definice a záložní obsah.
- `editor/` — lokální ruční editor, exportuje definici křížovky do JSON.
- `tests/` — automatické testy generátoru a tokenizace CH.
- `.github/workflows/pages.yml` — kontrola JavaScriptu a nasazení veřejné části na GitHub Pages.

## Lokální spuštění
Otevři `index.html`, případně spusť `python -m http.server 8000` v kořeni projektu.

## Automatická tvorba
Generátor používá pouze redakčně připravenou zásobu hesel. Skládá odpovědi do propojené mřížky, umisťuje nápovědní políčka se směrovými šipkami a ořezává prázdné okraje. Pokud se z daného výběru nepodaří sestavit propojenou mřížku, zobrazí chybu místo neplatné křížovky.

Tokenizace zachází s českým CH jako s jedním políčkem. Průsečíky sdílejí jeden stav písmena, takže správně vyplněné písmeno platí v obou směrech.

## Ruční editor
Editor v `editor/index.html` slouží zatím lokálně. Umožňuje zadat rozměry, nápovědu, odpověď, směr a souřadnice prvního písmene. Kontroluje rozsah, kolize a shodu písmen v průsečících. Výslednou definici stáhne jako JSON. Není připojený k Supabase a nemá publikační oprávnění.

Veřejný Pages workflow záměrně kopíruje pouze herní soubory; editor ani testy nejsou součástí nasazovaného webu. Workflow se pokouší GitHub Pages automaticky povolit při prvním nasazení.

## Stav vývoje
Jde o první funkční prototyp generátoru a lokálního editoru, nikoli o produkční vydání. Ještě chybí:
1. důkladnější testování rozložení a kvality generovaných křížovek;
2. plnohodnotný vizuální editor a schvalovací workflow;
3. ukládání hostů do zařízení a přihlášených hráčů do Supabase;
4. redakční oprávnění a bezpečné publikování;
5. přístupnost, mobilní ladění a finální UX.
