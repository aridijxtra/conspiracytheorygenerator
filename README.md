# Conspiracy Theory Generator

Satirische website die laat zien hoe makkelijk een foto "bewijs" wordt.
Geen installatie, geen bouwstap: gewone HTML, CSS en JavaScript.

## Online zetten met GitHub Pages

1. Maak op github.com een nieuwe **openbare** repository (deze heet `conspiracytheorygenerator`).
2. Kies **Add file > Upload files** en sleep de *inhoud* van deze map erin
   (`index.html` moet bovenaan staan, niet in een submap). Klik **Commit changes**.
3. Ga naar **Settings > Pages**. Kies bij *Source* **Deploy from a branch**,
   daarna branch **main** en map **/(root)**. Klik **Save**.
4. Na een paar minuten staat de site op `https://aridijxtra.github.io/conspiracytheorygenerator/`.

## Wat staat waar

| Bestand | Inhoud |
|---|---|
| `photos.js` | De fotolijst: bestand, wat er echt te zien is, aanwijsplekken |
| `content.js` | Alle teksten: onderwerpen, koppen, bijschriften, uitleg van de trucs |
| `images/` | De foto's |
| `app.js` | De werking: tekenen, lijst, delen |
| `style.css` | Het uiterlijk |

## Een foto toevoegen

1. Upload de foto naar `images/` (liggend, ongeveer 1200 x 900).
2. Kopieer in `photos.js` een blok en pas `id`, `file` en `fact` aan.

Gebruik alleen foto's die je mag publiceren.

## Veel foto's tegelijk ophalen

Ga naar **Actions > Foto's ophalen > Run workflow** en vul in hoeveel foto's je per
categorie wilt. Het script zoekt alleen foto's in het publieke domein of met CC0 en zet
ze in `nieuw/`. Ze verschijnen pas op de site als ze zijn bekeken, beschreven en in
`photos.js` staan. De zoektermen staan bovenin `tools/fotos_ophalen.py`.

## Lokaal bekijken

Dubbelklik op `index.html`. Alles werkt dan, behalve delen: dat staat de browser
pas toe als de site online staat.

## Lettertypen

Archivo (SIL Open Font License, zie `fonts/`) en New Rocker (uit het oorspronkelijke Android-project).
