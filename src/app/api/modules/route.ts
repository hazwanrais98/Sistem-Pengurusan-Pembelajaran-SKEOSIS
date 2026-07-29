import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Create a module in a course
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "teacher") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { courseId, title, description, contentType, contentUrl, contentText, durationMin, sequenceOrder, quiz } = body;
    if (!courseId || !title || !contentType) {
      return NextResponse.json({ error: "courseId, title, contentType diperlukan" }, { status: 400 });
    }
    const lastModule = await db.module.findFirst({
      where: { courseId },
      orderBy: { sequenceOrder: "desc" },
    });
    const module_ = await db.module.create({
      data: {
        courseId,
        title,
        description: description || null,
        contentType,
        contentUrl: contentUrl || null,
        contentText: contentText || null,
        durationMin: durationMin || 0,
        sequenceOrder: sequenceOrder ?? (lastModule ? lastModule.sequenceOrder + 1 : 1),
      },
    });
    if (quiz && Array.isArray(quiz) && quiz.length > 0) {
      for (const q of quiz) {
        await db.quizQuestion.create({
          data: {
            moduleId: module_.id,
            question: q.question,
            options: JSON.stringify(q.options),
            answer: q.answer,
            points: q.points || 1,
          },
        });
      }
    }
    return NextResponse.json({ module: module_ });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
