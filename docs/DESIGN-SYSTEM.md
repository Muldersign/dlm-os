# Designsysteem

Laatst bijgewerkt: 26-11-2026 · Status: voorstel, merkwaarden overgenomen uit het oude Lovable-project en de teampagina

## 1. Karakter

Rustig, compact, zakelijk. Een werkomgeving die je acht uur per dag open hebt. De merkkleur wordt spaarzaam gebruikt: voor de actieve navigatie, primaire knoppen en focus. Informatie draagt de pagina, niet decoratie.

**Wel:** dichte tabellen met goede regelhoogte, duidelijke statuslabels, sidepanels voor details, sneltoetsen, één primaire actie per scherm.
**Niet:** welkomstbanners, grote afgeronde kaarten, gradients, decoratieve KPI's, emoji's, grote iconen, animaties die niets uitleggen, paars.

## 2. Design tokens

Alle waarden staan in `packages/ui/tokens.css` als CSS-variabelen en worden via Tailwind-thema gebruikt. Geen hardcoded kleuren of maten in componenten.

### 2.1 Kleur

| Token | Licht | Gebruik |
|---|---|---|
| `--brand` | `#871247` | Primaire knop, actieve navigatie, focusring |
| `--brand-strong` | `#6B0E39` | Hover op primair |
| `--brand-soft` | `#F7E8EF` | Geselecteerde rij, actief menu-item achtergrond |
| `--navy` | `#1F3F73` [A] | Secundair merkaccent (teampagina) |
| `--coral` | `#F28A6B` [A] | Klein warm accent, spaarzaam |
| `--bg` | `#FCFBFA` | Pagina-achtergrond (warm wit) |
| `--surface` | `#FFFFFF` | Tabellen, panelen |
| `--surface-muted` | `#F6F5F3` | Zijbalk, tabelkop |
| `--border` | `#E7E5E1` | Standaardlijnen |
| `--border-strong` | `#D4D1CB` | Invoervelden |
| `--text` | `#25242A` | Hoofdtekst |
| `--text-muted` | `#6B6A72` | Labels, metadata (contrast ≥ 4,5:1 op `--bg`) |
| `--success` / `-soft` | `#1F7A4D` / `#E6F4EC` | Afgerond, akkoord |
| `--warning` / `-soft` | `#A15C00` / `#FDF1DE` | Deadline nadert, wacht |
| `--danger` / `-soft` | `#B42318` / `#FDE8E7` | Achterstallig, geblokkeerd, afgewezen |
| `--info` / `-soft` | `#1D5FA8` / `#E7F0FA` | Informatief, in uitvoering |

Donkere modus [T]: tokens zijn zo opgezet dat een donker thema later alleen nieuwe waarden nodig heeft.

### 2.2 Typografie

- Lettertype: **Lufga** (merkfont, licentie controleren [O]) met fallback `Figtree, system-ui, sans-serif`. Cijfers in tabellen met `font-variant-numeric: tabular-nums`.
- Schaal (px / regelhoogte): 12/16 metadata · 13/20 tabel en standaardtekst · 14/20 formulieren · 16/24 sectiekop · 20/28 paginatitel. Geen titels groter dan 20 px in de applicatie.
- Gewichten: 400 tekst, 500 labels en knoppen, 600 koppen.

### 2.3 Ruimte, vorm, diepte

| Token | Waarde |
|---|---|
| Spacing-schaal | 2, 4, 6, 8, 12, 16, 20, 24, 32, 40 px |
| Radius | 4 px (badges, invoer), 6 px (knoppen, panelen), 8 px (modals). Niets ronder. |
| Schaduw | `--shadow-sm` alleen voor zwevende elementen (dropdown, popover, modal). Geen schaduw op vlakken in de pagina. |
| Rijhoogte tabel | 36 px compact (standaard), 44 px comfortabel (instelling) |
| Knophoogte | 28 px klein, 32 px standaard, 36 px groot |
| Iconen | Lucide, 16 px in tekst en knoppen, 14 px in tabellen, lijndikte 1,75 |

### 2.4 Statusweergave

Status is altijd **kleur + tekst** (nooit kleur alleen, voor toegankelijkheid). Vaste kleurtoewijzing:

| Groep | Statussen | Token |
|---|---|---|
| Neutraal | Concept, nog niet ingepland, ingepland | border/text-muted |
| Bezig | In uitvoering, interne controle | info |
| Wachten | Wacht op collega, wacht op klant, wacht op akkoord | warning |
| Probleem | Geblokkeerd, correcties vereist, achterstallig | danger |
| Klaar | Afgerond, akkoord | success |
| Uit | Geannuleerd | text-muted, doorgestreept |

Deadline-weergave: "vandaag", "morgen", "do 3 dec", "2 dagen te laat" (rood). Datumformaat `3 dec 2026`, valuta `€ 1.250,00`.

## 3. Layout

```
┌────────┬──────────────────────────────────────────────────────────┐
│        │ Klanten › JAV › SEO/GEO        [ Zoeken  Ctrl K ] [+ Vastleggen] 🔔 GM │
│ ZIJBALK├──────────────────────────────────────────────────────────┤
│ 232 px │ Paginatitel 20px          [Weergave ▾] [Filter] [Primaire actie] │
│ inklap │──────────────────────────────────────────────────────────│
│ → 56px │                                           │ SIDEPANEL     │
│        │   Inhoud: tabel / kanban / tijdlijn       │ 420 px, opent │
│        │   volle breedte, geen kaartenraster       │ bij klik op   │
│        │                                           │ een rij       │
└────────┴──────────────────────────────────────────────────────────┘
```

- Topbar 48 px. Breadcrumbs links, zoeken in het midden, **Vastleggen** (primair) en inbox rechts.
- Detail van een werkitem of werklog opent in een **sidepanel**, zodat je de lijst niet kwijtraakt. Volledige pagina via deeplink.
- Modals alleen voor korte, afgebakende acties (bevestigen, snel aanmaken).
- Tablet: zijbalk standaard ingeklapt, sidepanel als overlay. Mobiel: onderbalk met Werkplek, Inbox, Vastleggen, Klanten, Zoeken; tabellen worden lijsten.

## 4. Belangrijkste schermen (versie 1)

### 4.1 Mijn werkplek

```
Mijn werkplek                                          do 26 nov
┌ Achterstallig (2) ──────────────────────────────────────────────┐
│ ● Homepage feedback verwerken   Scholtmeijer   2 dagen te laat  │
└─────────────────────────────────────────────────────────────────┘
Wacht op mij (3)                        Ik wacht op (2)
 Verzoek  Hostingtoegang controleren     Rianne  Definitieve briefing
          Klein Transport · van Rianne           Scholtmeijer · 27 nov
          [Accepteren] [Info vragen] [▾]  Klant  Logo aanleveren
                                                 JAV · 4 dagen open
Vandaag (4)          Deze week (9)          Mijn klanten (7)
 tabel: titel · klant · status · deadline · geschatte tijd
```

Geen begroeting, geen grafieken. Lijsten met directe acties in de rij.

### 4.2 Klantomgeving: Overzicht

```
JAV                         Actief · PM Rianne · AM Serena    [Vastleggen ▾]
Overzicht  Klantkaart  Briefings  Diensten  Werk  Afspraken  Communicatie  Werklog  ...  SEO/GEO  Advertising  Website
──────────────────────────────────────────────────────────────────────────
AAN ZET  Glenn (2) · Klant (1) · Rianne (1)     Volgende update  1 dec
Blokkades  Search Console-toegang ontbreekt (wacht op klant, 4 dagen)

Diensten
 Website        opgeleverd 2025   onderhoud: nee          → websiteregister
 Google Ads     actief, maand     nov: in uitvoering 6/9  → periode
 SEO/GEO        nieuw project     briefing 64%  fase: nulmeting

Open werk (tabel, gegroepeerd per dienst)   │ Recent (werklog + communicatie)
```

### 4.3 Werkitem (sidepanel)

Titel, soort, status, wie is aan zet (groot en duidelijk), aanvrager → ontvanger, deadline en reactiedatum, gewenst resultaat, briefing en ontbrekende informatie (link), afhankelijkheden (blokkeert / wordt geblokkeerd door), checklist, opmerkingen, opleverbewijs, historie. Actieknoppen passen zich aan de status en rol aan: de ontvanger van een nieuw verzoek ziet **Accepteren · Info vragen · Andere deadline · Afwijzen**.

### 4.4 Vastleggen (Ctrl+K of knop)

Eén invoerveld met vier tabbladen: **Werkitem · Werklog · Communicatie · Notitie**. Klant wordt automatisch voorgesteld op basis van huidige pagina of afkorting. Enter bewaart. Doel: onder 30 seconden.

### 4.5 Communicatie verwerken

Links het geplakte bericht, rechts een lijst "Opvolging" waar je regels toevoegt (werkitem, afspraak, kans, wijziging klantkaart). Tekst selecteren in het bericht en "Maak actie" vult de titel. [T] AI stelt opvolgingen voor, de medewerker bevestigt.

## 5. Interactiepatronen

| Patroon | Gedrag |
|---|---|
| Inline bewerken | Klik op cel of veld, Enter of klik buiten = opslaan, Esc = annuleren |
| Autosave | Velden van klantkaart en briefing; indicator "Opgeslagen 14:02" |
| Undo | Toast met "Ongedaan maken" (8 s) bij statuswijziging, verplaatsen, archiveren, bulkactie |
| Bulkacties | Selecteren met checkbox of Shift-klik; toewijzen, status, deadline, archiveren |
| Sneltoetsen | `Ctrl K` zoeken/commando, `N` nieuw werkitem, `L` werklog, `G W` werkplek, `G K` klanten, `J/K` volgende/vorige rij, `E` bewerken, `?` overzicht |
| Opgeslagen weergaven | Filters, kolommen, sortering, groepering; persoonlijk of gedeeld |
| Favorieten en recent | Bovenaan zijbalk en in Ctrl K |
| Lege staten | Uitleg in één zin + de actie die ontbreekt ("Nog geen diensten. Dienst toevoegen") |
| Laadstatus | Skeleton in de vorm van de inhoud, geen spinners over de hele pagina |
| Fouten | Bij het veld, in gewone taal, met wat je kunt doen |

## 6. Toegankelijkheid (WCAG 2.2 AA)

Contrast tekst ≥ 4,5:1, UI-elementen ≥ 3:1. Volledig bedienbaar met toetsenbord, zichtbare focus (2 px `--brand`). Doelgrootte ≥ 24×24 px. Status nooit alleen met kleur. Formulierlabels altijd zichtbaar. Respecteert `prefers-reduced-motion`.

## 7. Schrijfregels interface

Nederlands, je/jij, kort. Knoppen beginnen met een werkwoord: "Verzoek versturen", "Overdragen aan Glenn", "Tijd vastleggen". Geen em dashes, geen marketingtaal. Foutmelding: wat er misging + wat je kunt doen.
