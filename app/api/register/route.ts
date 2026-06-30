import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { slugify } from "@/lib/utils";

const registerSchema = z.object({
  email: z.string().email("Ungültige E-Mail"),
  username: z
    .string()
    .min(3, "Mindestens 3 Zeichen")
    .max(20, "Maximal 20 Zeichen")
    .regex(/^[a-zA-Z0-9_]+$/, "Nur Buchstaben, Zahlen und _"),
  password: z.string().min(8, "Mindestens 8 Zeichen"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password } = registerSchema.parse(body);

    // Prüfen ob E-Mail oder Username schon existiert
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });

    if (existing) {
      const field = existing.email === email ? "E-Mail" : "Benutzername";
      return NextResponse.json(
        { error: `${field} ist bereits vergeben` },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
      },
    });

    return NextResponse.json({
      success: true,
      userId: user.id,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: "Interner Serverfehler" },
      { status: 500 }
    );
  }
}
