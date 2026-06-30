import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await params;
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      course: {
        select: {
          slug: true,
          language: true,
          category: true,
          lessons: { select: { id: true, order: true }, orderBy: { order: "asc" } },
        },
      },
    },
  });
  if (!lesson) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  const { course, ...lessonData } = lesson;
  const lessons = course?.lessons ?? [];
  const currentIdx = lessons.findIndex(l => l.id === lessonId);
  const nextLessonId = lessons[currentIdx + 1]?.id ?? null;

  return NextResponse.json({
    ...lessonData,
    courseSlug: course?.slug ?? null,
    courseLanguage: course?.language ?? null,
    courseCategory: course?.category ?? null,
    nextLessonId,
  });
}
