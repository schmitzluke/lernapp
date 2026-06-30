# lernapp

KI-gestützte Lern-App mit Gamification. Kurse zu Sprachen und Technik — generiert von Groq, interaktiv mit Quiz, Karteikarten und ausführbarem Code.

## Features

- Kurse per Chat-Eingabe generieren (KI plant Lektionsstruktur automatisch)
- Lektionstypen: Erklärung, Karteikarten (SM-2 Spaced Repetition), Quiz, Coding-Aufgaben
- Code direkt im Browser ausführen (Python via Pyodide/WASM, andere Sprachen via Wandbox)
- Markdown + KaTeX Rendering in Lektionen
- XP, Streaks, Level-System
- Organic Natural Dark Theme

## Stack

- Next.js 15 (App Router), TypeScript
- Prisma + PostgreSQL
- NextAuth v5
- Groq API (openai/gpt-oss-120b)
- Tailwind CSS v4

## Setup

### 1. Voraussetzungen

- Node.js 18+
- PostgreSQL (lokal oder remote)
- Groq API Key: https://console.groq.com (kostenlos)

### 2. Repo klonen & Abhängigkeiten installieren

```bash
git clone https://github.com/schmitzluke/lernapp.git
cd lernapp
npm install
```

### 3. Umgebungsvariablen

```bash
cp .env.example .env
```

.env ausfüllen:

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/lernapp"
AUTH_SECRET="..."          # openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"
GROQ_API_KEY="gsk_..."    # von console.groq.com
```

### 4. Datenbank einrichten

```bash
npx prisma db push
```

### 5. Starten

```bash
npm run dev
```

App läuft auf http://localhost:3000

## Projektstruktur

```
app/
  (app)/          # Authentifizierte Seiten
    courses/      # Kursübersicht + neuen Kurs erstellen
    learn/        # Lektionen (Text, Flashcards, Quiz, Coding)
    dashboard/    # XP, Streak, Fortschritt
  api/
    ai/           # Groq-Endpunkte (structure, lesson)
    run/          # Code-Ausführung via Wandbox
lib/
  auth.ts         # NextAuth Konfiguration
  prisma.ts       # Prisma Client
  sm2.ts          # Spaced Repetition Algorithmus
prisma/
  schema.prisma   # Datenbankschema
```
