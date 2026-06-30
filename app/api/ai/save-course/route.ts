import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

const XP_MAP: Record<string, number> = { TEXT: 15, FLASHCARDS: 20, QUIZ: 25, CODING: 30 };

const VALID_CATEGORIES = ["LANGUAGE", "DAWAH", "SOCIAL", "TECH", "OTHER"] as const;
const VALID_TYPES = ["TEXT", "FLASHCARDS", "QUIZ", "IMAGE", "AUDIO", "CODING"] as const;

function normalizeCategory(raw: unknown): string {
  if (typeof raw !== "string") return "OTHER";
  const upper = raw.toUpperCase().trim();
  return VALID_CATEGORIES.includes(upper as any) ? upper : "OTHER";
}

function normalizeLessonType(raw: unknown): string {
  if (typeof raw !== "string") return "TEXT";
  const upper = raw.toUpperCase().trim();
  return VALID_TYPES.includes(upper as any) ? upper : "TEXT";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonValue = any;

interface AiLesson {
  title: string;
  type: string;
  content: JsonValue;
}

interface AiCourse {
  title: string;
  description: string;
  coverEmoji?: string;
  coverColor?: string;
  category?: string;
  language?: string;
  difficulty?: number;
  lessons: AiLesson[];
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  let courseData: AiCourse;
  try {
    courseData = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON" }, { status: 400 });
  }

  if (!courseData.title || !Array.isArray(courseData.lessons) || courseData.lessons.length === 0) {
    return NextResponse.json(
      { error: `Kurs unvollständig: title="${courseData?.title}", lessons=${courseData?.lessons?.length ?? 0}` },
      { status: 400 }
    );
  }

  try {
    // Generate unique slug
    let slug = slugify(courseData.title);
    const existing = await prisma.course.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    const normalizedLessons = courseData.lessons.map((lesson, order) => {
      const type = normalizeLessonType(lesson.type);
      return {
        order,
        title: lesson.title ?? `Lektion ${order + 1}`,
        type: type as any,
        xpReward: XP_MAP[type] ?? 15,
        content: lesson.content ?? {},
      };
    });

    const totalXp = normalizedLessons.reduce((sum, l) => sum + l.xpReward, 0);

    const course = await prisma.course.create({
      data: {
        slug,
        title: courseData.title,
        description: courseData.description ?? "",
        category: normalizeCategory(courseData.category) as any,
        // Only set language if non-empty
        language: courseData.language?.trim() || undefined,
        difficulty: typeof courseData.difficulty === "number" ? courseData.difficulty : 1,
        coverEmoji: courseData.coverEmoji ?? "📚",
        coverColor: courseData.coverColor ?? "#d4956a",
        isPublished: true,
        totalXp,
        creatorId: session.user.id,
        lessons: {
          create: normalizedLessons,
        },
      },
    });

    return NextResponse.json({ slug: course.slug });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("save-course error:", msg);
    return NextResponse.json({ error: `Datenbankfehler: ${msg}` }, { status: 500 });
  }
}
