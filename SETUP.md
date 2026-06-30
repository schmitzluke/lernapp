# LernApp — Lokales Setup

## 1. Dependencies installieren

```bash
cd lernapp
npm install
```

## 2. PostgreSQL starten (Docker)

```bash
docker run --name lernapp-db \
  -e POSTGRES_USER=lernapp \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=lernapp \
  -p 5432:5432 \
  -d postgres:16
```

Kein Docker? → PostgreSQL direkt installieren: https://postgresql.org

## 3. .env erstellen

```bash
cp .env.example .env
```

Dann in `.env` eintragen:
```
DATABASE_URL="postgresql://lernapp:password@localhost:5432/lernapp"
AUTH_SECRET="generiere mit: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
```

## 4. Datenbank aufsetzen

```bash
npm run db:push    # Schema auf DB anwenden
npm run db:seed    # Demo-Daten + Türkisch-Kurs laden
```

## 5. App starten

```bash
npm run dev
```

→ http://localhost:3000

Demo-Login: demo@lernapp.de / demo12345

---

## Dateistruktur (das Wichtigste)

```
app/
  (auth)/login/       → Login-Seite
  (auth)/register/    → Registrierung
  (app)/dashboard/    → Hauptseite mit XP, Streak, Kursen
  (app)/courses/new/  → Kurs-Editor
  (app)/courses/[slug]/ → Kurs-Detailseite
  (app)/learn/[lessonId]/ → Lern-Session (Text, Flashcards, Quiz)
  api/
    auth/             → NextAuth
    register/         → Registrierung
    courses/          → Kurse erstellen/abrufen
    progress/         → XP + Streak speichern
    lessons/[id]/     → Einzelne Lektion abrufen

lib/
  prisma.ts    → Datenbankverbindung
  auth.ts      → NextAuth-Konfiguration
  xp.ts        → XP/Level-Logik
  sm2.ts       → Spaced Repetition Algorithmus
  utils.ts     → Hilfsfunktionen

prisma/
  schema.prisma → Datenbankschema
  seed.ts       → Demo-Daten + Türkisch-Kurs
```
