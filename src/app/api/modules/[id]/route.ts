import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Get a single module with quiz questions (without revealing answers to students)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { id } = await params;
  const module_ = await db.module.findUnique({
    where: { id },
    include: { course: true },
  });
  if (!module_) return NextResponse.json({ error: "Modul tidak dijumpai" }, { status: 404 });

  const questions = await db.quizQuestion.findMany({ where: { moduleId: id } });
  // Hide correct answers from students
  const safeQuestions = user.role === "student"
    ? questions.map((q) => ({ id: q.id, question: q.question, options: JSON.parse(q.options) }))
    : questions.map((q) => ({ id: q.id, question: q.question, options: JSON.parse(q.options), answer: q.answer, points: q.points }));

  return NextResponse.json({
    module: { ...module_, course: { ...module_.course, tags: module_.course.tags ? JSON.parse(module_.course.tags) : [] } },
    questions: safeQuestions,
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "teacher") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  const { id } = await params;
  try {
    const body = await req.json();
    const { title, description, contentType, contentUrl, contentText, durationMin, sequenceOrder } = body;
    const module_ = await db.module.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(contentType !== undefined && { contentType }),
        ...(contentUrl !== undefined && { contentUrl }),
        ...(contentText !== undefined && { contentText }),
        ...(durationMin !== undefined && { durationMin }),
        ...(sequenceOrder !== undefined && { sequenceOrder }),
      },
    });
    return NextResponse.json({ module: module_ });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "teacher") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  const { id } = await params;
  await db.module.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
