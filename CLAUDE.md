# LernApp — Projektregeln für Claude

## Tech Stack

- **Next.js 15** (App Router, Server Components wo möglich)
- **TypeScript** — strikt, keine `any`
- **Tailwind CSS v4** — nur für Utilities, Design-Token via CSS Custom Properties
- **Framer Motion** — für alle Animationen
- **Prisma** — ORM, PostgreSQL
- **NextAuth v5** — Authentifizierung

## Design-System

### Fonts (via next/font/google)
- **Syne** (800/700/600) — Headlines, Numbers, Wordmark
- **Outfit** (400/500/600) — Body, UI-Text
- **JetBrains Mono** — Code

### Farb-Tokens (in globals.css definiert)
- `--bg: #0a0a0a` — Hintergrund (neutral dark, kein Blau-Stich)
- `--surface: #111111` — Karten, Sidebar
- `--surface-2: #1a1a1a` — Inputs, sekundäre Flächen
- `--accent: #f59e0b` — Amber, Primärfarbe für CTAs, Highlights
- `--success: #10b981` — Grün für Fortschritt/Abschluss
- `--text: #ededed`, `--text-2: #a1a1a1`, `--text-3: #555555`

### Komponenten-Klassen (in globals.css)
- `.link-card` — Karte mit Hover-State (kein onMouseEnter!)
- `.link-amber` — Amber-CTA-Karte
- `.btn-primary` — Amber-Button (Text schwarz)
- `.input` — Formular-Input
- `.badge-neutral`, `.badge-amber`, `.badge-green` — Status-Pills
- `.progress-track` + `.progress-fill` — Fortschrittsbalken

## Design-Regeln (WICHTIG)

### DO
- Große Typografie für Zahlen (XP, Streak, Level) — Syne 800, min 28px
- Klare Hierarchie: eine visuelle Hauptaussage pro Seite
- Framer Motion `motion.div` mit `initial`, `animate`, `transition` für Einblendungen
- Hover-States über CSS-Klassen (nicht `onMouseEnter` in Server Components)
- Eigene SVG-Icons statt Emoji als Logo/Icon
- Split-Layout für Auth-Seiten (Links: Branding, Rechts: Form)

### DON'T (Anti-AI-Slop-Regeln)
- ❌ Keine generischen Indigo/Lila-Gradienten
- ❌ Kein Inter oder System-UI als Hauptfont
- ❌ Keine uniform-gradienten Karten überall
- ❌ Kein `onMouseEnter`/`onMouseLeave` in Server Components
- ❌ Kein Emoji als App-Logo (`🧠` etc.) — eigene Icons
- ❌ Keine `box-shadow: 0 0 30px rgba(99,102,241,0.5)` Glow-Effekte überall
- ❌ Nicht alles in Grid-Karten packen — auch Listen, Stats-Rows, Split-Layouts nutzen

## Dateistruktur

```
app/
  (auth)/          — Login, Register (kein Sidebar-Layout)
  (app)/           — Alle App-Seiten mit Sidebar-Layout
    layout.tsx     — Sidebar via AppSidebar-Component
    dashboard/
    courses/
    learn/
components/
  AppSidebar.tsx   — Client Component, Sidebar-Navigation
lib/
  auth.ts          — NextAuth Config
  prisma.ts        — Prisma Client
  xp.ts            — XP/Level-System
prisma/
  schema.prisma
  seed.ts          — 32 Türkisch-Lektionen A0→A2
```

## Animationen mit Framer Motion

```tsx
// Standard Einblendung
<motion.div
  initial={{ opacity: 0, y: 12 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
>

// Gestaffelt (i = Index)
<motion.div
  initial={{ opacity: 0, y: 8 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.35, delay: i * 0.05 }}
>

// Hover-Karte
<motion.div whileHover={{ y: -2, borderColor: "rgba(255,255,255,0.12)" }}>
```

## Aktiver Kurs

**Türkisch A0→A2** — 32 Lektionen, 720 XP total
- Slug: `tuerkisch-a0-a2`
- 5 Units: Basics, Ich & andere, Alltag, Grammatik, Survival Turkish
- Islamische Vokabeln enthalten (inşallah, cami etc.)
