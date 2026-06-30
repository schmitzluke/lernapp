# lernapp

KI-gestützte Lern-App mit Gamification — Kurse zu Sprachen und Technik, generiert von Groq. Interaktive Lektionen mit Quiz, Karteikarten und ausführbarem Code direkt im Browser.

---

## Setup (copy-paste, der Reihe nach)

### 1. Repo klonen

```bash
git clone git@github.com:schmitzluke/lernapp.git
cd lernapp
```

### 2. Dependencies installieren

```bash
npm install
```

### 3. Datenbank starten (Docker)

```bash
docker run --name lernapp-db \
  -e POSTGRES_USER=lernapp \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=lernapp \
  -p 5432:5432 \
  -d postgres:16
```

> Kein Docker? PostgreSQL direkt installieren: https://www.postgresql.org/download  
> Dann Datenbank `lernapp` manuell anlegen und die URL in Schritt 4 anpassen.

### 4. Umgebungsvariablen

```bash
cp .env.example .env
```

`.env` öffnen und ausfüllen:

```env
DATABASE_URL="postgresql://lernapp:password@localhost:5432/lernapp"
AUTH_SECRET="HIER_EINEN_ZUFALLSSTRING_EINTRAGEN"
NEXTAUTH_URL="http://localhost:3000"
GROQ_API_KEY="gsk_..."
```

**AUTH_SECRET generieren:**
```bash
openssl rand -base64 32
```

**Groq API Key:** kostenlos unter https://console.groq.com → API Keys → Create API Key

### 5. Datenbankschema anlegen

```bash
npm run db:push
```

### 6. App starten

```bash
npm run dev
```

→ http://localhost:3000

Registrieren, einloggen, ersten Kurs erstellen — fertig.

---

## Features

- Kurs per Texteingabe generieren lassen (KI plant Lektionsstruktur automatisch)
- Lektionstypen: Erklärung (Markdown + KaTeX), Karteikarten (SM-2 Spaced Repetition), Quiz, Coding
- Code direkt im Browser ausführen — Python via Pyodide (WASM, kein Server nötig), andere Sprachen via Wandbox
- XP, Level, Streaks

## Stack

- Next.js 15, TypeScript, Tailwind CSS v4
- Prisma + PostgreSQL
- NextAuth v5
- Groq API (`openai/gpt-oss-120b`)
