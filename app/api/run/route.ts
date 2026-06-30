import { NextRequest, NextResponse } from "next/server";

// Wandbox compiler map — add more as needed
const COMPILER: Record<string, string> = {
  javascript:  "nodejs-head",
  js:          "nodejs-head",
  typescript:  "nodejs-head",
  java:        "openjdk-head",
  c:           "gcc-head",
  cpp:         "gcc-head",
  "c++":       "gcc-head",
  go:          "go-head",
  rust:        "rust-head",
  ruby:        "ruby-head",
  php:         "php-head",
  bash:        "bash",
  r:           "r-head",
};

export async function POST(req: NextRequest) {
  const { language, code } = await req.json();
  if (!language || !code) {
    return NextResponse.json({ error: "language und code erforderlich" }, { status: 400 });
  }

  const compiler = COMPILER[language.toLowerCase()];
  if (!compiler) {
    return NextResponse.json({
      stdout: "",
      stderr: `Sprache "${language}" wird nicht unterstützt.`,
      code: 1,
    });
  }

  const res = await fetch("https://wandbox.org/api/compile.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ compiler, code }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: `Wandbox ${res.status}` }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json({
    stdout: data.program_output ?? "",
    stderr: data.program_error ?? data.compiler_error ?? "",
    code:   data.status === "0" ? 0 : 1,
  });
}
