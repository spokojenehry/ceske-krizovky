# České křížovky — Spokojené hry

Samostatná webová hra pro švédské křížovky.

## Spuštění
Otevři `index.html` v moderním prohlížeči. Pro lokální vývoj lze použít `python -m http.server 8000`.

## Struktura
- `index.html` — vstupní stránka hry
- `styles.css` — vizuální styl podle portálu Spokojené hry
- `puzzle-data.js` — definice ukázkové křížovky
- `crossword-engine.js` — logika a validace definice
- `app.js` — vykreslení a ovládání

## Stav
První vývojová verze rozhraní a herního jádra. Obsahuje základní práci s českými znaky a rezervuje token CH jako samostatnou jednotku. Zatím není produkční generátor ani redakční editor.

## Další vývoj
1. Univerzální model buněk včetně skutečných průsečíků.
2. Automatický generátor švédských mřížek a validátor.
3. Ruční redakční editor nad stejným formátem.
4. Lokální ukládání hostů a cloudové ukládání přihlášených hráčů.
5. Supabase autentizace, RLS a testy.
