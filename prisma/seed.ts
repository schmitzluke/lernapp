import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ─── DEMO USER ──────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("demo12345", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@lernapp.de" },
    update: {},
    create: {
      email: "demo@lernapp.de",
      username: "demo",
      passwordHash,
      xp: 340,
      level: 1,
      streak: 3,
      longestStreak: 7,
    },
  });

  // ─── BADGES ─────────────────────────────────────────────────────────────────
  const badges = [
    { name: "Erste Schritte",  description: "Erste Lektion abgeschlossen",      icon: "🌱", condition: { type: "lessons",   value: 1    }, rarity: "common"    },
    { name: "5 Lektionen",     description: "5 Lektionen abgeschlossen",        icon: "📖", condition: { type: "lessons",   value: 5    }, rarity: "common"    },
    { name: "25 Lektionen",    description: "25 Lektionen abgeschlossen",       icon: "🎓", condition: { type: "lessons",   value: 25   }, rarity: "rare"      },
    { name: "7-Tage-Streak",   description: "7 Tage in Folge gelernt",          icon: "🔥", condition: { type: "streak",    value: 7    }, rarity: "rare"      },
    { name: "30-Tage-Streak",  description: "30 Tage in Folge gelernt",         icon: "🌟", condition: { type: "streak",    value: 30   }, rarity: "epic"      },
    { name: "100-Tage-Streak", description: "100 Tage in Folge gelernt",        icon: "💎", condition: { type: "streak",    value: 100  }, rarity: "legendary" },
    { name: "Sprachschüler",   description: "Ersten Sprachkurs abgeschlossen",  icon: "🗣️", condition: { type: "courses",   value: 1    }, rarity: "rare"      },
    { name: "Polyglot",        description: "2 Sprachen gelernt",               icon: "🌍", condition: { type: "languages", value: 2    }, rarity: "epic"      },
    { name: "XP-Sammler",      description: "1.000 XP erreicht",                icon: "⚡", condition: { type: "xp",        value: 1000 }, rarity: "rare"      },
    { name: "Legende",         description: "Level 50 erreicht",                icon: "👑", condition: { type: "level",     value: 50   }, rarity: "legendary" },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { name: badge.name },
      update: {},
      create: badge,
    });
  }

  // ─── TÜRKISCH-KURS A0→A2 ────────────────────────────────────────────────────
  // Alte Kurse bereinigen
  for (const slug of ["tuerkisch-a0-a2", "tuerkisch-basics"]) {
    const old = await prisma.course.findUnique({ where: { slug } });
    if (old) await prisma.course.delete({ where: { slug } });
  }

  await prisma.course.create({
    data: {
      slug: "tuerkisch-a0-a2",
      title: "Türkisch: A0 → A2",
      description: "Von null auf Konversation. 32 Lektionen mit dem 80/20-Prinzip — das Wichtigste zuerst. Vokalharmonie, Präsens, Alltag, Survival-Türkisch.",
      category: "LANGUAGE",
      language: "tr",
      difficulty: 2,
      coverEmoji: "🇹🇷",
      coverColor: "#e30a17",
      isPublished: true,
      totalXp: 720,
      creatorId: user.id,
      lessons: {
        create: [

          // ══════════════════════════════════════════════════
          // UNIT 1 — BASICS
          // ══════════════════════════════════════════════════

          {
            order: 0,
            title: "Begrüßungen & Abschied",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 1 · Basics",
              text: `🇹🇷 Begrüßungen auf Türkisch

Das 80/20-Prinzip: Diese Phrasen decken 80% aller Alltagssituationen ab.

━━━━━━━━━━━━━━━━━━

BEGRÜSSEN
• Merhaba — Hallo (jederzeit, überall)
• Selam — Hi (informell, unter Freunden)
• Günaydın — Guten Morgen
• İyi günler — Guten Tag
• İyi akşamlar — Guten Abend
• İyi geceler — Gute Nacht

WIE GEHT'S?
• Nasılsın? — Wie geht's? (du)
• Nasılsınız? — Wie geht's? (Sie / ihr)
• İyiyim, teşekkürler — Gut, danke
• Fena değil — Nicht schlecht
• Çok iyiyim — Sehr gut

VERABSCHIEDEN
• Görüşürüz — Bis später
• Hoşça kal — Tschüss (sagt der Gehende)
• Güle güle — Tschüss (sagt der Bleibende)

HÖFLICHKEIT
• Teşekkürler — Danke
• Teşekkür ederim — Vielen Dank (formeller)
• Rica ederim — Bitte sehr / Gern geschehen
• Lütfen — Bitte (Bitte um etwas)
• Özür dilerim — Entschuldigung

━━━━━━━━━━━━━━━━━━

💡 "Merhaba" → klingt wie "Mir habe" — merken!
💡 "Güle güle" = buchstäblich "lachend lachend" — schöne Verabschiedung.`,
            },
          },

          {
            order: 1,
            title: "Begrüßungen üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 1 · Basics",
              cards: [
                { front: "Merhaba", back: "Hallo" },
                { front: "Selam", back: "Hi (informell)" },
                { front: "Günaydın", back: "Guten Morgen" },
                { front: "İyi günler", back: "Guten Tag" },
                { front: "İyi akşamlar", back: "Guten Abend" },
                { front: "İyi geceler", back: "Gute Nacht" },
                { front: "Nasılsın?", back: "Wie geht's dir?" },
                { front: "İyiyim", back: "Mir geht's gut" },
                { front: "Fena değil", back: "Nicht schlecht" },
                { front: "Teşekkürler", back: "Danke" },
                { front: "Rica ederim", back: "Bitte sehr / Gern geschehen" },
                { front: "Lütfen", back: "Bitte (um etwas)" },
                { front: "Özür dilerim", back: "Entschuldigung" },
                { front: "Görüşürüz", back: "Bis später" },
                { front: "Güle güle", back: "Tschüss (sagt der Bleibende)" },
              ],
            },
          },

          {
            order: 2,
            title: "Zahlen 1–1000",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 1 · Basics",
              text: `🔢 Türkische Zahlen

Das System ist streng logisch — lern 1–10, alles andere kombinierst du.

━━━━━━━━━━━━━━━━━━

1–10
1 – bir      6 – altı
2 – iki      7 – yedi
3 – üç       8 – sekiz
4 – dört     9 – dokuz
5 – beş      10 – on

11–19: "on + Einer"
11 – on bir     15 – on beş
12 – on iki     19 – on dokuz

ZEHNER
20 – yirmi      60 – altmış
30 – otuz       70 – yetmiş
40 – kırk       80 – seksen
50 – elli       90 – doksan

GROSSE ZAHLEN
100 – yüz       1.000 – bin
200 – iki yüz   2.000 – iki bin
500 – beş yüz

BEISPIELE
42 – kırk iki
375 – üç yüz yetmiş beş

━━━━━━━━━━━━━━━━━━

💡 Türkisch hat KEINE Ausnahmen bei Zahlen.
"21" = yirmi bir (zwanzig-eins) — immer gleich.`,
            },
          },

          {
            order: 3,
            title: "Zahlen üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 1 · Basics",
              cards: [
                { front: "bir", back: "1" },
                { front: "iki", back: "2" },
                { front: "üç", back: "3" },
                { front: "dört", back: "4" },
                { front: "beş", back: "5" },
                { front: "altı", back: "6" },
                { front: "yedi", back: "7" },
                { front: "sekiz", back: "8" },
                { front: "dokuz", back: "9" },
                { front: "on", back: "10" },
                { front: "yirmi", back: "20" },
                { front: "otuz", back: "30" },
                { front: "kırk", back: "40" },
                { front: "elli", back: "50" },
                { front: "altmış", back: "60" },
                { front: "yüz", back: "100" },
                { front: "bin", back: "1.000" },
                { front: "kırk iki", back: "42" },
              ],
            },
          },

          {
            order: 4,
            title: "Vokalharmonie — Das Fundament",
            type: "TEXT",
            xpReward: 20,
            content: {
              unit: "Unit 1 · Basics",
              text: `🔑 Vokalharmonie (Ünlü Uyumu)

Das ist die wichtigste Regel im Türkischen.
Wenn du sie verstehst, wird ALLES andere logisch.

━━━━━━━━━━━━━━━━━━

DIE REGEL
Suffixe passen sich an den letzten Vokal des Wortstamms an.

Türkische Vokale in zwei Gruppen:
• HINTEN (a, ı, o, u) → Suffix nutzt a / ı / u
• VORNE  (e, i, ö, ü) → Suffix nutzt e / i / ü

━━━━━━━━━━━━━━━━━━

BEISPIEL: Plural-Suffix "-ler" / "-lar"

Endet auf Hintervokale (a, ı, o, u):
• araba (Auto)  → arabalar (Autos)
• okul (Schule) → okullar (Schulen)

Endet auf Vordervokale (e, i, ö, ü):
• ev (Haus)     → evler (Häuser)
• köy (Dorf)    → köyler (Dörfer)

━━━━━━━━━━━━━━━━━━

MERKHILFE
Das Suffix "hört" den letzten Vokal und passt sich an — wie ein Echo.

a/ı/o/u → Suffix klingt "dunkel" (a, u)
e/i/ö/ü → Suffix klingt "hell" (e, ü)

━━━━━━━━━━━━━━━━━━

WARUM SO WICHTIG?
Fast alle Suffixe folgen dieser Regel:
Plural (-ler/-lar), Dativ (-e/-a), Lokativ (-de/-da),
Präsens (-iyor/-ıyor/-uyor/-üyor), Verneinung (-me/-ma)`,
            },
          },

          {
            order: 5,
            title: "Vokalharmonie üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 1 · Basics",
              cards: [
                { front: "araba → Plural?", back: "arabalar (a → -lar)" },
                { front: "ev → Plural?", back: "evler (e → -ler)" },
                { front: "okul → Plural?", back: "okullar (u → -lar)" },
                { front: "köy → Plural?", back: "köyler (ö → -ler)" },
                { front: "kitap → Plural?", back: "kitaplar (a → -lar)" },
                { front: "şehir → Plural?", back: "şehirler (i → -ler)" },
                { front: "Hintervokale sind...?", back: "a, ı, o, u → Suffix mit a/ı/u" },
                { front: "Vordervokale sind...?", back: "e, i, ö, ü → Suffix mit e/i/ü" },
                { front: "Vokalharmonie auf Türkisch?", back: "Ünlü Uyumu" },
                { front: "ev → 'in' (Lokativ)?", back: "evde (e → -de)" },
                { front: "araba → 'in' (Lokativ)?", back: "arabada (a → -da)" },
              ],
            },
          },

          {
            order: 6,
            title: "Unit 1 – Quiz",
            type: "QUIZ",
            xpReward: 30,
            content: {
              unit: "Unit 1 · Basics",
              question: "Wie lautet der Plural von 'kitap' (Buch)?",
              options: [
                { text: "kitapler", correct: false },
                { text: "kitaplar", correct: true },
                { text: "kitaplar", correct: false },
                { text: "kitapleri", correct: false },
              ],
              explanation: "kitap endet auf 'a' — Hintervokal → -lar. Ergebnis: kitaplar.",
            },
          },

          // ══════════════════════════════════════════════════
          // UNIT 2 — ICH & ANDERE
          // ══════════════════════════════════════════════════

          {
            order: 7,
            title: "Sich vorstellen",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 2 · Ich & andere",
              text: `👤 Sich vorstellen auf Türkisch

━━━━━━━━━━━━━━━━━━

GRUNDFORMELN
• Benim adım ... — Mein Name ist ...
• Ben ... 'yım — Ich bin ...
• ... yaşındayım — Ich bin ... Jahre alt
• ... 'den geliyorum — Ich komme aus ...
• ... 'de yaşıyorum — Ich wohne in ...

BEISPIELDIALOG
A: Merhaba! Benim adım Ayşe. Sen kimsin?
B: Merhaba! Ben Luke. Almanya'dan geliyorum.
A: Kaç yaşındasın?
B: Yirmi üç yaşındayım.

━━━━━━━━━━━━━━━━━━

NÜTZLICHE WÖRTER
• isim / ad — Name
• yaş — Alter
• şehir — Stadt
• ülke — Land
• meslek — Beruf
• öğrenci — Student/Schüler
• öğretmen — Lehrer
• mühendis — Ingenieur
• doktor — Arzt

FRAGEN
• Adın ne? — Wie heißt du? (informell)
• Kaç yaşındasın? — Wie alt bist du?
• Nerelisin? — Woher kommst du?
• Ne iş yapıyorsun? — Was arbeitest du?

━━━━━━━━━━━━━━━━━━

💡 "Almanya" = Deutschland
   "Türkiye" = Türkei
   "Almanca" = Deutsch (die Sprache)
   "Türkçe" = Türkisch (die Sprache)`,
            },
          },

          {
            order: 8,
            title: "Vorstellen — Vokabular",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 2 · Ich & andere",
              cards: [
                { front: "Benim adım ...", back: "Mein Name ist ..." },
                { front: "Kaç yaşındasın?", back: "Wie alt bist du?" },
                { front: "yaşındayım", back: "Ich bin ... Jahre alt" },
                { front: "Nerelisin?", back: "Woher kommst du?" },
                { front: "Almanya'dan geliyorum", back: "Ich komme aus Deutschland" },
                { front: "öğrenci", back: "Student / Schüler" },
                { front: "öğretmen", back: "Lehrer" },
                { front: "mühendis", back: "Ingenieur" },
                { front: "Türkiye", back: "Türkei" },
                { front: "Almanya", back: "Deutschland" },
                { front: "Almanca", back: "Deutsch (Sprache)" },
                { front: "Türkçe", back: "Türkisch (Sprache)" },
                { front: "Sen kimsin?", back: "Wer bist du?" },
                { front: "Ne iş yapıyorsun?", back: "Was arbeitest du?" },
              ],
            },
          },

          {
            order: 9,
            title: "Familie & Beziehungen",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 2 · Ich & andere",
              text: `👨‍👩‍👧 Familie auf Türkisch

━━━━━━━━━━━━━━━━━━

KERNFAMILIE
• anne — Mutter
• baba — Vater
• abi / ağabey — älterer Bruder
• abla — ältere Schwester
• erkek kardeş — jüngerer Bruder
• kız kardeş — jüngere Schwester
• büyükanne — Großmutter (mütterlicherseits)
• babaanne — Großmutter (väterlicherseits)
• dede — Großvater
• çocuk — Kind
• aile — Familie

BEZIEHUNGEN
• eş — Ehepartner
• arkadaş — Freund (allgemein)
• sevgili — Partner/in

━━━━━━━━━━━━━━━━━━

VAR / YOK — Haben / Nicht haben
• var = es gibt / vorhanden
• yok = es gibt nicht / nicht vorhanden

Beispiele:
• Bir kardeşim var. — Ich habe einen Bruder/Schwester.
• İki çocuğum var. — Ich habe zwei Kinder.
• param yok — ich habe kein Geld
• vaktim yok — ich habe keine Zeit

━━━━━━━━━━━━━━━━━━

💡 "var/yok" ist eine der nützlichsten Konstruktionen
im Türkischen. Merke sie gut!`,
            },
          },

          {
            order: 10,
            title: "Familie üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 2 · Ich & andere",
              cards: [
                { front: "anne", back: "Mutter" },
                { front: "baba", back: "Vater" },
                { front: "abi / ağabey", back: "älterer Bruder" },
                { front: "abla", back: "ältere Schwester" },
                { front: "kardeş", back: "Geschwister" },
                { front: "büyükanne", back: "Großmutter" },
                { front: "dede", back: "Großvater" },
                { front: "çocuk", back: "Kind" },
                { front: "aile", back: "Familie" },
                { front: "arkadaş", back: "Freund (allgemein)" },
                { front: "var", back: "gibt es / vorhanden (ich habe)" },
                { front: "yok", back: "gibt es nicht / nicht vorhanden" },
                { front: "Bir kardeşim var.", back: "Ich habe einen Bruder/Schwester." },
                { front: "param yok", back: "Ich habe kein Geld" },
              ],
            },
          },

          {
            order: 11,
            title: "Pronomen & 'Sein'",
            type: "TEXT",
            xpReward: 20,
            content: {
              unit: "Unit 2 · Ich & andere",
              text: `📐 Pronomen & das Verb "sein"

Im Türkischen gibt es kein eigenes Verb "sein" —
es wird als Suffix ans Nomen angehängt!

━━━━━━━━━━━━━━━━━━

PERSONALPRONOMEN
ben — ich        biz — wir
sen — du         siz — ihr / Sie (formell)
o — er/sie/es   onlar — sie (Plural)

━━━━━━━━━━━━━━━━━━

SEIN — POSITIV
ben öğrenciyim    — ich bin Student
sen öğrencisin    — du bist Student
o öğrenci(dir)    — er/sie ist Student
biz öğrenciyiz    — wir sind Studenten
siz öğrencisiniz  — ihr/Sie seid Studenten
onlar öğrenci     — sie sind Studenten

━━━━━━━━━━━━━━━━━━

SEIN — VERNEINUNG mit "değil"
ben yorgun değilim  — ich bin nicht müde
sen yorgun değilsin — du bist nicht müde
o yorgun değil      — er/sie ist nicht müde

━━━━━━━━━━━━━━━━━━

SEIN — FRAGE mit "-mı/-mi/-mu/-mü"
Türk müsün?   — Bist du Türke?
Yorgun musun? — Bist du müde?
İyi misin?    — Geht es dir gut?

ANTWORTEN
Evet, öğrenciyim. — Ja, ich bin Student.
Hayır, değilim.   — Nein, bin ich nicht.

━━━━━━━━━━━━━━━━━━

💡 Fragesuffix Vokalharmonie:
a/ı → mı | e/i → mi | o/u → mu | ö/ü → mü`,
            },
          },

          {
            order: 12,
            title: "Pronomen & Sein üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 2 · Ich & andere",
              cards: [
                { front: "ben", back: "ich" },
                { front: "sen", back: "du" },
                { front: "o", back: "er / sie / es" },
                { front: "biz", back: "wir" },
                { front: "siz", back: "ihr / Sie (formell)" },
                { front: "onlar", back: "sie (Plural)" },
                { front: "Ben öğrenciyim.", back: "Ich bin Student." },
                { front: "Sen nerelisin?", back: "Woher bist du?" },
                { front: "değil", back: "nicht (Verneinung bei sein)" },
                { front: "Ben yorgun değilim.", back: "Ich bin nicht müde." },
                { front: "Türk müsün?", back: "Bist du Türke?" },
                { front: "İyi misin?", back: "Geht es dir gut?" },
                { front: "Evet, öğrenciyim.", back: "Ja, ich bin Student." },
                { front: "Hayır, değilim.", back: "Nein, bin ich nicht." },
              ],
            },
          },

          {
            order: 13,
            title: "Unit 2 – Quiz",
            type: "QUIZ",
            xpReward: 30,
            content: {
              unit: "Unit 2 · Ich & andere",
              question: "Wie sagt man 'Ich bin nicht müde' auf Türkisch?",
              options: [
                { text: "Ben yorgun değilim", correct: true },
                { text: "Ben yorgun değil", correct: false },
                { text: "Ben yorgunum değil", correct: false },
                { text: "Yorgun benim değil", correct: false },
              ],
              explanation: "Bei 'ich' (ben): değilim (değil + Personalsuffix -im). Das Subjekt steht vor değil.",
            },
          },

          // ══════════════════════════════════════════════════
          // UNIT 3 — ALLTAG
          // ══════════════════════════════════════════════════

          {
            order: 14,
            title: "Essen & Restaurant",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 3 · Alltag",
              text: `🍽️ Essen & Restaurant

━━━━━━━━━━━━━━━━━━

ESSEN & GETRÄNKE
• ekmek — Brot
• su — Wasser
• çay — Tee (türkischer Schwarztee!)
• kahve — Kaffee
• et — Fleisch
• tavuk — Hähnchen
• balık — Fisch
• sebze — Gemüse
• meyve — Obst
• pilav — Reis
• çorba — Suppe

TÜRKISCHE SPEZIALITÄTEN
• döner — Döner
• kebap — Kebab
• börek — Blätterteig-Gebäck
• baklava — Baklava
• ayran — Joghurtgetränk (kalt, salzig)
• simit — Sesamkringel

IM RESTAURANT
• Menü alabilir miyim? — Kann ich die Speisekarte haben?
• Ne tavsiye edersiniz? — Was empfehlen Sie?
• Hesap lütfen. — Die Rechnung bitte.
• Çok lezzetli! — Sehr lecker!
• Afiyet olsun! — Guten Appetit!

━━━━━━━━━━━━━━━━━━

💡 Çay-Kultur: In der Türkei trinkt man Tee aus kleinen
Tulpengläsern. Bei Besuchen, nach dem Essen, im Büro —
Tee ist überall. Ablehnen gilt als unhöflich!`,
            },
          },

          {
            order: 15,
            title: "Essen & Getränke üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 3 · Alltag",
              cards: [
                { front: "ekmek", back: "Brot" },
                { front: "su", back: "Wasser" },
                { front: "çay", back: "Tee" },
                { front: "kahve", back: "Kaffee" },
                { front: "et", back: "Fleisch" },
                { front: "tavuk", back: "Hähnchen" },
                { front: "balık", back: "Fisch" },
                { front: "sebze", back: "Gemüse" },
                { front: "meyve", back: "Obst" },
                { front: "çorba", back: "Suppe" },
                { front: "pilav", back: "Reis" },
                { front: "Afiyet olsun!", back: "Guten Appetit!" },
                { front: "Çok lezzetli!", back: "Sehr lecker!" },
                { front: "Hesap lütfen.", back: "Die Rechnung bitte." },
                { front: "ayran", back: "Joghurtgetränk (salzig)" },
              ],
            },
          },

          {
            order: 16,
            title: "Einkaufen & Farben",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 3 · Alltag",
              text: `🛒 Einkaufen, Adjektive & Farben

━━━━━━━━━━━━━━━━━━

WICHTIGE FRAGEN
• Ne kadar? — Wie viel kostet das?
• Kaç lira? — Wie viele Lira?
• İndirim var mı? — Gibt es einen Rabatt?
• Daha ucuz var mı? — Gibt es etwas Billigeres?

ADJEKTIVE
• ucuz — billig / günstig
• pahalı — teuer
• büyük — groß
• küçük — klein
• yeni — neu
• eski — alt / gebraucht
• güzel — schön
• iyi — gut
• kötü — schlecht
• temiz — sauber
• kirli — schmutzig

FARBEN
• kırmızı — rot
• mavi — blau
• yeşil — grün
• sarı — gelb
• siyah — schwarz
• beyaz — weiß
• turuncu — orange
• mor — lila / violett
• pembe — rosa
• kahverengi — braun

NÜTZLICH
• Bunu istiyorum. — Das möchte ich.
• Sadece bakıyorum. — Ich schaue nur.
• Tamam, alıyorum. — Okay, ich nehme es.

━━━━━━━━━━━━━━━━━━

💡 Adjektive stehen im Türkischen VOR dem Nomen:
"güzel ev" = schönes Haus (wörtlich: "schön Haus")`,
            },
          },

          {
            order: 17,
            title: "Einkaufen & Farben üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 3 · Alltag",
              cards: [
                { front: "Ne kadar?", back: "Wie viel kostet das?" },
                { front: "ucuz", back: "billig / günstig" },
                { front: "pahalı", back: "teuer" },
                { front: "büyük", back: "groß" },
                { front: "küçük", back: "klein" },
                { front: "yeni", back: "neu" },
                { front: "güzel", back: "schön" },
                { front: "iyi", back: "gut" },
                { front: "kötü", back: "schlecht" },
                { front: "kırmızı", back: "rot" },
                { front: "mavi", back: "blau" },
                { front: "yeşil", back: "grün" },
                { front: "siyah", back: "schwarz" },
                { front: "beyaz", back: "weiß" },
                { front: "Sadece bakıyorum.", back: "Ich schaue nur." },
              ],
            },
          },

          {
            order: 18,
            title: "Wochentage, Monate & Zeit",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 3 · Alltag",
              text: `📅 Zeit, Wochentage & Monate

━━━━━━━━━━━━━━━━━━

WOCHENTAGE
Pazartesi — Montag
Salı — Dienstag
Çarşamba — Mittwoch
Perşembe — Donnerstag
Cuma — Freitag ⭐
Cumartesi — Samstag
Pazar — Sonntag

MONATE
Ocak – Jan.     Temmuz – Juli
Şubat – Feb.    Ağustos – Aug.
Mart – März     Eylül – Sep.
Nisan – April   Ekim – Okt.
Mayıs – Mai     Kasım – Nov.
Haziran – Juni  Aralık – Dez.

UHRZEIT
• Saat kaç? — Wie spät ist es?
• Saat üç. — Es ist 3 Uhr.
• Saat üç buçuk. — Es ist halb vier.
• sabah — morgens   öğlen — mittags
• akşam — abends    gece — nachts

ALLGEMEIN
• bugün — heute      dün — gestern
• yarın — morgen     şimdi — jetzt
• erken — früh       geç — spät
• her gün — jeden Tag

━━━━━━━━━━━━━━━━━━

💡 "Cuma" (Freitag) kommt von Arab. جمعة = Versammlung.
Freitag ist im Islam der wichtigste Wochentag.`,
            },
          },

          {
            order: 19,
            title: "Zeit & Tage üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 3 · Alltag",
              cards: [
                { front: "Pazartesi", back: "Montag" },
                { front: "Salı", back: "Dienstag" },
                { front: "Çarşamba", back: "Mittwoch" },
                { front: "Perşembe", back: "Donnerstag" },
                { front: "Cuma", back: "Freitag" },
                { front: "Cumartesi", back: "Samstag" },
                { front: "Pazar", back: "Sonntag" },
                { front: "Saat kaç?", back: "Wie spät ist es?" },
                { front: "bugün", back: "heute" },
                { front: "dün", back: "gestern" },
                { front: "yarın", back: "morgen" },
                { front: "şimdi", back: "jetzt" },
                { front: "sabah", back: "morgens" },
                { front: "akşam", back: "abends" },
                { front: "her gün", back: "jeden Tag" },
              ],
            },
          },

          {
            order: 20,
            title: "Unit 3 – Quiz",
            type: "QUIZ",
            xpReward: 30,
            content: {
              unit: "Unit 3 · Alltag",
              question: "Was bedeutet 'Hesap lütfen'?",
              options: [
                { text: "Guten Appetit!", correct: false },
                { text: "Was kostet das?", correct: false },
                { text: "Die Rechnung bitte.", correct: true },
                { text: "Sehr lecker!", correct: false },
              ],
              explanation: "'Hesap' = Rechnung, 'lütfen' = bitte. Ein unverzichtbarer Satz im Restaurant.",
            },
          },

          // ══════════════════════════════════════════════════
          // UNIT 4 — GRAMMATIK
          // ══════════════════════════════════════════════════

          {
            order: 21,
            title: "Präsens: Das -iyor Suffix",
            type: "TEXT",
            xpReward: 20,
            content: {
              unit: "Unit 4 · Grammatik",
              text: `⚙️ Präsens: -(i/ı/u/ü)yor

Türkisch hat nur EIN Präsens-Suffix. Vokalharmonie gilt!

━━━━━━━━━━━━━━━━━━

AUFBAU: Verbstamm + iyor + Personalsuffix

Beispiel: gelmek (kommen) → Stamm: gel-

geliyorum    — ich komme
geliyorsun   — du kommst
geliyor      — er/sie kommt
geliyoruz    — wir kommen
geliyorsunuz — ihr kommt / Sie kommen
geliyorlar   — sie kommen

━━━━━━━━━━━━━━━━━━

WICHTIGE VERBEN
• gelmek — kommen      • gitmek — gehen
• yemek — essen        • içmek — trinken
• konuşmak — sprechen  • anlamak — verstehen
• bilmek — wissen      • yapmak — machen
• görmek — sehen       • sevmek — lieben/mögen
• istemek — wollen     • beklemek — warten
• çalışmak — arbeiten  • uyumak — schlafen

━━━━━━━━━━━━━━━━━━

VERNEINUNG: -miyor
geliyorum → gelmiyorum (ich komme nicht)
biliyorum → bilmiyorum (ich weiß nicht)

FRAGE
Geliyor musun? — Kommst du?
Ne yapıyorsun? — Was machst du?

━━━━━━━━━━━━━━━━━━

💡 "Ne yapıyorsun?" — lern ihn auswendig.
Der meistgenutzte Satz im Türkischen!`,
            },
          },

          {
            order: 22,
            title: "Verben im Präsens üben",
            type: "FLASHCARDS",
            xpReward: 25,
            content: {
              unit: "Unit 4 · Grammatik",
              cards: [
                { front: "geliyorum", back: "ich komme" },
                { front: "gidiyorum", back: "ich gehe" },
                { front: "yiyorum", back: "ich esse" },
                { front: "içiyorum", back: "ich trinke" },
                { front: "konuşuyorum", back: "ich spreche" },
                { front: "anlıyorum", back: "ich verstehe" },
                { front: "biliyorum", back: "ich weiß" },
                { front: "yapıyorum", back: "ich mache" },
                { front: "seviyorum", back: "ich liebe/mag" },
                { front: "istiyorum", back: "ich will" },
                { front: "çalışıyorum", back: "ich arbeite" },
                { front: "uyuyorum", back: "ich schlafe" },
                { front: "gelmiyorum", back: "ich komme nicht" },
                { front: "bilmiyorum", back: "ich weiß nicht" },
                { front: "Ne yapıyorsun?", back: "Was machst du?" },
              ],
            },
          },

          {
            order: 23,
            title: "Vergangenheit: Das -di Suffix",
            type: "TEXT",
            xpReward: 20,
            content: {
              unit: "Unit 4 · Grammatik",
              text: `⏪ Vergangenheit: -di / -dı / -du / -dü

Für abgeschlossene Handlungen in der Vergangenheit.

━━━━━━━━━━━━━━━━━━

VOKALHARMONIE
a/ı → -dı    e/i → -di
o/u → -du    ö/ü → -dü

AUFBAU: Verbstamm + di + Personalsuffix

Beispiel: gelmek → gel-

geldim    — ich kam
geldin    — du kamst
geldi     — er/sie kam
geldik    — wir kamen
geldiniz  — ihr kamt
geldiler  — sie kamen

━━━━━━━━━━━━━━━━━━

MEHR BEISPIELE
gitmek → gittim  (ich ging)
yemek  → yedim   (ich aß)
içmek  → içtim   (ich trank)
yapmak → yaptım  (ich machte)
görmek → gördüm  (ich sah)

VERNEINUNG: -medi / -madı
gelmedim — ich kam nicht
gitmedim — ich ging nicht

TYPISCHE SÄTZE
• Dün İstanbul'a gittim. — Gestern fuhr ich nach Istanbul.
• Seni özledim. — Ich habe dich vermisst.
• Çok güzel bir film izledim. — Ich sah einen sehr schönen Film.

━━━━━━━━━━━━━━━━━━

💡 "Seni seviyorum" (Präsens: ich liebe dich) vs.
   "Seni sevdim" (Vergangenheit: ich habe dich geliebt)`,
            },
          },

          {
            order: 24,
            title: "Vergangenheit üben",
            type: "FLASHCARDS",
            xpReward: 25,
            content: {
              unit: "Unit 4 · Grammatik",
              cards: [
                { front: "geldim", back: "ich kam" },
                { front: "gittin", back: "du gingst" },
                { front: "yaptı", back: "er/sie machte" },
                { front: "gördük", back: "wir sahen" },
                { front: "yedim", back: "ich aß" },
                { front: "içtim", back: "ich trank" },
                { front: "uyudum", back: "ich schlief" },
                { front: "çalıştım", back: "ich arbeitete" },
                { front: "gelmedim", back: "ich kam nicht" },
                { front: "gitmedim", back: "ich ging nicht" },
                { front: "Seni özledim.", back: "Ich habe dich vermisst." },
                { front: "Dün ne yaptın?", back: "Was hast du gestern gemacht?" },
                { front: "İstanbul'a gittim.", back: "Ich fuhr nach Istanbul." },
                { front: "film izledim", back: "ich schaute einen Film" },
              ],
            },
          },

          {
            order: 25,
            title: "Fälle: Dativ, Lokativ, Ablativ",
            type: "TEXT",
            xpReward: 20,
            content: {
              unit: "Unit 4 · Grammatik",
              text: `📍 Fälle im Türkischen

Im Türkischen werden Präpositionen durch Suffixe ersetzt!

━━━━━━━━━━━━━━━━━━

LOKATIV — WO? (-de / -da)
ev → evde (zu Hause)
okul → okulda (in der Schule)
İstanbul → İstanbul'da (in Istanbul)

Nach stimmlosen Konsonanten (ç,f,h,k,p,s,ş,t): -te/-ta
Sonst: -de/-da

DATIV — WOHIN? (-e / -a)
eve (nach Hause)
okula (in die Schule)
İstanbul'a (nach Istanbul)

ABLATIV — WOHER? (-den / -dan)
evden (von zu Hause)
okuldan (von der Schule)
İstanbul'dan (aus Istanbul)

━━━━━━━━━━━━━━━━━━

ÜBERSICHT
-de/-da → wo?    (Lokativ)
-e/-a   → wohin? (Dativ)
-den/-dan → woher? (Ablativ)

SÄTZE
Evdeyim.             — Ich bin zu Hause.
Eve gidiyorum.       — Ich gehe nach Hause.
Evden geliyorum.     — Ich komme von zu Hause.
Türkiye'de yaşıyorum. — Ich lebe in der Türkei.

━━━━━━━━━━━━━━━━━━

💡 Fragen:
Nerede? — Wo? | Nereye? — Wohin? | Nereden? — Woher?`,
            },
          },

          {
            order: 26,
            title: "Fälle & Orte üben",
            type: "FLASHCARDS",
            xpReward: 25,
            content: {
              unit: "Unit 4 · Grammatik",
              cards: [
                { front: "evde", back: "zu Hause (wo?)" },
                { front: "eve", back: "nach Hause (wohin?)" },
                { front: "evden", back: "von zu Hause (woher?)" },
                { front: "okulda", back: "in der Schule (wo?)" },
                { front: "okula", back: "in die Schule (wohin?)" },
                { front: "İstanbul'da", back: "in Istanbul (wo?)" },
                { front: "İstanbul'a", back: "nach Istanbul (wohin?)" },
                { front: "İstanbul'dan", back: "aus Istanbul (woher?)" },
                { front: "Türkiye'de", back: "in der Türkei (wo?)" },
                { front: "Neredesin?", back: "Wo bist du?" },
                { front: "Nereye gidiyorsun?", back: "Wohin gehst du?" },
                { front: "Nereden geliyorsun?", back: "Woher kommst du?" },
                { front: "Evdeyim.", back: "Ich bin zu Hause." },
                { front: "Eve gidiyorum.", back: "Ich gehe nach Hause." },
              ],
            },
          },

          {
            order: 27,
            title: "Unit 4 – Quiz",
            type: "QUIZ",
            xpReward: 30,
            content: {
              unit: "Unit 4 · Grammatik",
              question: "Wie sagt man 'Ich gehe nach Istanbul'?",
              options: [
                { text: "İstanbul'da gidiyorum", correct: false },
                { text: "İstanbul'a gidiyorum", correct: true },
                { text: "İstanbul'dan gidiyorum", correct: false },
                { text: "İstanbul gidiyorum", correct: false },
              ],
              explanation: "Wohin? = Dativ-Suffix -a. İstanbul'a = nach Istanbul. Präsens: gidiyorum.",
            },
          },

          // ══════════════════════════════════════════════════
          // UNIT 5 — SURVIVAL TURKISH
          // ══════════════════════════════════════════════════

          {
            order: 28,
            title: "Wegbeschreibungen & Orte",
            type: "TEXT",
            xpReward: 15,
            content: {
              unit: "Unit 5 · Survival Turkish",
              text: `🗺️ Wegbeschreibungen & wichtige Orte

━━━━━━━━━━━━━━━━━━

FRAGEN
• ... nerede? — Wo ist ...?
• Yakın mı? — Ist es nah?
• Uzak mı? — Ist es weit?
• Kaç dakika? — Wie viele Minuten?
• Yardım edin lütfen! — Helfen Sie mir bitte!

RICHTUNGEN
• sağ — rechts         sol — links
• düz — geradeaus      geri — zurück
• yakın — nah          uzak — weit
• karşı — gegenüber
• yanında — neben
• arkasında — hinter
• önünde — vor

WICHTIGE ORTE
• hastane — Krankenhaus
• eczane — Apotheke
• tuvalet — Toilette
• banka — Bank
• otel — Hotel
• market — Supermarkt
• restoran — Restaurant
• havalimanı — Flughafen
• otogar — Busbahnhof
• metro — U-Bahn
• durak — Haltestelle
• cami — Moschee

DIALOGBEISPIEL
A: Tuvalet nerede?
B: Düz gidin, sağa dönün — orada.
   (Geradeaus, dann rechts abbiegen — da ist es.)

━━━━━━━━━━━━━━━━━━

💡 "...var mı?" = "Gibt es ...?"
"Yakında eczane var mı?" = "Gibt es hier eine Apotheke?"`,
            },
          },

          {
            order: 29,
            title: "Orte & Richtungen üben",
            type: "FLASHCARDS",
            xpReward: 20,
            content: {
              unit: "Unit 5 · Survival Turkish",
              cards: [
                { front: "... nerede?", back: "Wo ist ...?" },
                { front: "sağ", back: "rechts" },
                { front: "sol", back: "links" },
                { front: "düz", back: "geradeaus" },
                { front: "yakın", back: "nah" },
                { front: "uzak", back: "weit" },
                { front: "hastane", back: "Krankenhaus" },
                { front: "eczane", back: "Apotheke" },
                { front: "tuvalet", back: "Toilette" },
                { front: "havalimanı", back: "Flughafen" },
                { front: "otogar", back: "Busbahnhof" },
                { front: "cami", back: "Moschee" },
                { front: "durak", back: "Haltestelle" },
                { front: "Yakında eczane var mı?", back: "Gibt es hier eine Apotheke?" },
              ],
            },
          },

          {
            order: 30,
            title: "Top 60 Alltagswörter",
            type: "FLASHCARDS",
            xpReward: 30,
            content: {
              unit: "Unit 5 · Survival Turkish",
              cards: [
                { front: "evet", back: "ja" },
                { front: "hayır", back: "nein" },
                { front: "tamam", back: "okay / in Ordnung" },
                { front: "belki", back: "vielleicht" },
                { front: "tabii", back: "natürlich / klar" },
                { front: "çok", back: "sehr / viel" },
                { front: "az", back: "wenig / ein bisschen" },
                { front: "hep", back: "immer / alles" },
                { front: "hiç", back: "nie / gar nicht" },
                { front: "şimdi", back: "jetzt" },
                { front: "sonra", back: "danach / später" },
                { front: "önce", back: "vorher / zuerst" },
                { front: "hemen", back: "sofort" },
                { front: "neden / niçin", back: "warum" },
                { front: "nasıl", back: "wie" },
                { front: "ne zaman", back: "wann" },
                { front: "kim", back: "wer" },
                { front: "ne", back: "was" },
                { front: "kaç", back: "wie viele / wie viel" },
                { front: "hangisi", back: "welche/r/s" },
                { front: "yardım", back: "Hilfe" },
                { front: "dikkat", back: "Achtung / Vorsicht" },
                { front: "dur", back: "Halt! / Stop!" },
                { front: "gel", back: "Komm! (Imperativ)" },
                { front: "git", back: "Geh! (Imperativ)" },
                { front: "para", back: "Geld" },
                { front: "zaman", back: "Zeit" },
                { front: "yer", back: "Ort / Platz" },
                { front: "yol", back: "Weg / Straße" },
                { front: "iş", back: "Arbeit / Angelegenheit" },
                { front: "gün", back: "Tag" },
                { front: "hafta", back: "Woche" },
                { front: "ay", back: "Monat / Mond" },
                { front: "yıl", back: "Jahr" },
                { front: "insan", back: "Mensch / Person" },
                { front: "şey", back: "Sache / Ding" },
                { front: "problem / sorun", back: "Problem" },
                { front: "kelime", back: "Wort / Vokabel" },
                { front: "dil", back: "Sprache / Zunge" },
                { front: "dünya", back: "Welt" },
                { front: "inşallah", back: "So Gott will / hoffentlich" },
                { front: "maşallah", back: "Was Gott will (Bewunderung)" },
                { front: "elhamdülillah", back: "Lob sei Gott" },
                { front: "geçmiş olsun", back: "Gute Besserung" },
                { front: "kolay gelsin", back: "Möge es leicht werden" },
                { front: "hayırlı olsun", back: "Möge es gesegnet sein" },
                { front: "bir şey değil", back: "Keine Ursache / Nichts" },
                { front: "olur", back: "Geht klar / Okay" },
                { front: "olmaz", back: "Geht nicht / Nein (stark)" },
                { front: "yeter", back: "Es reicht / Genug" },
                { front: "anladım", back: "Ich habe verstanden" },
                { front: "anlamadım", back: "Ich habe nicht verstanden" },
                { front: "tekrar eder misiniz?", back: "Können Sie das wiederholen?" },
                { front: "Türkçe bilmiyorum.", back: "Ich spreche kein Türkisch." },
                { front: "Yavaş konuşur musunuz?", back: "Können Sie langsamer sprechen?" },
                { front: "Almanca biliyor musunuz?", back: "Sprechen Sie Deutsch?" },
                { front: "seni seviyorum", back: "Ich liebe dich" },
                { front: "özür dilerim", back: "Entschuldigung / Es tut mir leid" },
                { front: "rica ederim", back: "Bitte sehr / Gern geschehen" },
                { front: "memnun oldum", back: "Freut mich (beim Kennenlernen)" },
              ],
            },
          },

          {
            order: 31,
            title: "Abschluss-Quiz",
            type: "QUIZ",
            xpReward: 40,
            content: {
              unit: "Unit 5 · Survival Turkish",
              question: "Was bedeutet 'inşallah'?",
              options: [
                { text: "Danke sehr", correct: false },
                { text: "So Gott will / hoffentlich", correct: true },
                { text: "Guten Morgen", correct: false },
                { text: "Entschuldigung", correct: false },
              ],
              explanation: "'İnşallah' kommt aus dem Arabischen (إن شاء الله) — 'wenn Gott will'. Im Türkischen Ausdruck für Hoffnung und Gottvertrauen.",
            },
          },

        ],
      },
    },
  });

  console.log("✅ Türkisch A0→A2 Kurs erstellt (32 Lektionen, 5 Units, 720 XP)");
  console.log("✅ Seed abgeschlossen!");
  console.log("   Demo-Login: demo@lernapp.de / demo12345");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
