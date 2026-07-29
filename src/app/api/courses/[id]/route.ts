import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { id } = await params;
  const course = await db.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { sequenceOrder: "asc" },
        include: { _count: { select: { quizQuestions: true } } },
      },
      creator: { select: { name: true, position: true, institution: true } },
      _count: { select: { enrollments: true } },
    },
  });
  if (!course) return NextResponse.json({ error: "Kursus tidak dijumpai" }, { status: 404 });

  let enrollment = null;
  let moduleProgress: Record<string, boolean> = {};
  if (user.role === "student" || user.role === "teacher") {
    enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: id } },
      include: { moduleProgress: true },
    });
    if (enrollment) {
      moduleProgress = Object.fromEntries(
        enrollment.moduleProgress.map((mp) => [mp.moduleId, mp.completed])
      );
    }
  }

  return NextResponse.json({
    course: {
      ...course,
      tags: course.tags ? JSON.parse(course.tags) : [],
    },
    enrollment: enrollment
      ? {
          id: enrollment.id,
          progressPercent: enrollment.progressPercent,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt,
          completedAt: enrollment.completedAt,
        }
      : null,
    moduleProgress,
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
    const { title, description, category, level, durationHours, tags, status, thumbnailUrl } = body;
    const course = await db.course.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(category !== undefined && { category }),
        ...(level !== undefined && { level }),
        ...(durationHours !== undefined && { durationHours }),
        ...(tags !== undefined && { tags: JSON.stringify(tags) }),
        ...(status !== undefined && { status }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      },
    });
    return NextResponse.json({ course: { ...course, tags: course.tags ? JSON.parse(course.tags) : [] } });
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
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Hanya admin boleh memadam kursus" }, { status: 403 });
  }
  const { id } = await params;
  await db.course.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
