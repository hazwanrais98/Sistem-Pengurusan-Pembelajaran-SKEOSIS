import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Mark a module as complete and update overall progress
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { id } = await params; // enrollment id
  const body = await req.json();
  const { moduleId, completed = true } = body;

  const enrollment = await db.enrollment.findUnique({
    where: { id },
    include: { course: { include: { modules: true } } },
  });
  if (!enrollment) return NextResponse.json({ error: "Pendaftaran tidak dijumpai" }, { status: 404 });
  if (enrollment.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }

  await db.moduleProgress.upsert({
    where: { enrollmentId_moduleId: { enrollmentId: id, moduleId } },
    update: { completed, completedAt: completed ? new Date() : null },
    create: { enrollmentId: id, moduleId, completed, completedAt: completed ? new Date() : null },
  });

  // Recalculate progress
  const allProgress = await db.moduleProgress.findMany({ where: { enrollmentId: id } });
  const totalModules = enrollment.course.modules.length;
  const completedCount = allProgress.filter((p) => p.completed).length;
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  const updated = await db.enrollment.update({
    where: { id },
    data: {
      progressPercent,
      status: progressPercent === 100 ? "completed" : "active",
      completedAt: progressPercent === 100 ? new Date() : null,
    },
  });

  // Auto-issue certificate on completion (FR-15)
  if (progressPercent === 100 && updated.status === "completed") {
    const existing = await db.certificate.findFirst({
      where: { userId: user.id, courseId: enrollment.courseId, type: "course" },
    });
    if (!existing) {
      const certNo = `ALAMIN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      await db.certificate.create({
        data: {
          userId: user.id,
          courseId: enrollment.courseId,
          type: "course",
          certificateNo: certNo,
          fullName: enrollment.fullName,
          icMasked: enrollment.icMasked,
          schoolName: enrollment.schoolName,
          hours: enrollment.course.durationHours,
        },
      });
      await db.notification.create({
        data: {
          userId: user.id,
          message: `Tahniah! Anda telah menamatkan kursus "${enrollment.course.title}". Sijil telah diterbitkan.`,
          type: "success",
        },
      });
    }
  }

  return NextResponse.json({ enrollment: updated });
}
