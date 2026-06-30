import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { z } from "zod";

const lessonSchema = z.object({
  title: z.string().min(1),
  type: z.enum(["TEXT", "FLASHCARDS", "QUIZ"]),
  content: z.string().optional(),
  cards: z.array(z.object({ front: z.string(), back: z.string() })).optional(),
  question: z.string().optional(),
  options: z.array(z.object({ text: z.string(), correct: z.boolean() })).optional(),
});

const courseSchema = z.object({
  meta: z.object({
    title: z.string().min(2),
    description: z.string().min(10),
    category: z.enum(["LANGUAGE", "DAWAH", "SOCIAL", "TECH", "OTHER"]),
    language: z.string().optional(),
    coverEmoji: z.string().default("📚"),
  }),
  lessons: z.array(lessonSchema).min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { meta, lessons } = courseSchema.parse(body);

    // Eindeutigen Slug generieren
    let slug = slugify(meta.title);
    const existing = await prisma.course.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    // XP pro Lektion: TEXT=15, FLASHCARDS=20, QUIZ=25
    const xpMap = { TEXT: 15, FLASHCARDS: 20, QUIZ: 25 };
    const totalXp = lessons.reduce((sum, l) => sum + xpMap[l.type], 0);

    const course = await prisma.course.create({
      data: {
        slug,
        title: meta.title,
        description: meta.description,
        category: meta.category as any,
        language: meta.language,
        coverEmoji: meta.coverEmoji,
        isPublished: true,
        totalXp,
        creatorId: session.user.id,
        lessons: {
          create: lessons.map((lesson, order) => ({
            order,
            title: lesson.title,
            type: lesson.type as any,
            xpReward: xpMap[lesson.type],
            content: {
              ...(lesson.type === "TEXT" && { text: lesson.content }),
              ...(lesson.type === "FLASHCARDS" && { cards: lesson.cards }),
              ...(lesson.type === "QUIZ" && {
                question: lesson.question,
                options: lesson.options,
              }),
            },
          })),
        },
      },
    });

    return NextResponse.json({ success: true, slug: course.slug });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Interner Fehler" }, { status: 500 });
  }
}

export async function GET() {
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    include: {
      creator: { select: { username: true } },
      _count: { select: { lessons: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(courses);
}
