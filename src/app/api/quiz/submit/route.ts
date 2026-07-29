import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Submit quiz answers and record results
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  try {
    const body = await req.json();
    const { moduleId, answers } = body as { moduleId: string; answers: Record<string, number> };
    if (!moduleId || !answers) {
      return NextResponse.json({ error: "moduleId dan answers diperlukan" }, { status: 400 });
    }

    const questions = await db.quizQuestion.findMany({ where: { moduleId } });
    if (questions.length === 0) {
      return NextResponse.json({ error: "Tiada soalan kuiz untuk modul ini" }, { status: 400 });
    }

    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.answer) correct++;
    }
    const score = Math.round((correct / questions.length) * 100);

    await db.quizResult.create({
      data: {
        userId: user.id,
        moduleId,
        score,
        totalQuestions: questions.length,
        correctAnswers: correct,
      },
    });

    // Mark module complete if passing (>= 60%)
    const passed = score >= 60;
    if (passed) {
      const enrollments = await db.enrollment.findMany({
        where: { userId: user.id, course: { modules: { some: { id: moduleId } } } },
      });
      for (const e of enrollments) {
        await db.moduleProgress.upsert({
          where: { enrollmentId_moduleId: { enrollmentId: e.id, moduleId } },
          update: { completed: true, completedAt: new Date() },
          create: { enrollmentId: e.id, moduleId, completed: true, completedAt: new Date() },
        });
        // recalc progress
        const allProgress = await db.moduleProgress.findMany({ where: { enrollmentId: e.id } });
        const mods = await db.module.findMany({ where: { courseId: e.courseId } });
        const completedCount = allProgress.filter((p) => p.completed).length;
        const progressPercent = mods.length > 0 ? Math.round((completedCount / mods.length) * 100) : 0;
        await db.enrollment.update({
          where: { id: e.id },
          data: {
            progressPercent,
            status: progressPercent === 100 ? "completed" : "active",
            completedAt: progressPercent === 100 ? new Date() : null,
          },
        });
      }
    }

    return NextResponse.json({ score, correct, total: questions.length, passed });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
