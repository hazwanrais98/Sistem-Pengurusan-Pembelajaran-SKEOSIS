import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, decryptIC } from "@/lib/auth";

// Reports & export — FR-17, FR-20
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "overview";
  const courseId = searchParams.get("courseId");
  const format = searchParams.get("format"); // not used for JSON, but available for CSV

  if (user.role !== "admin" && type !== "my-transcript") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }

  // My transcript (teacher/personal) — FR-16
  if (type === "my-transcript") {
    const attendance = await db.trainingAttendance.findMany({
      where: { userId: user.id, attendanceStatus: { in: ["present", "late"] } },
      include: { session: { select: { title: true, date: true, hours: true, category: true, location: true, trainer: { select: { name: true } } } } },
      orderBy: { session: { date: "desc" } },
    });
    const certificates = await db.certificate.findMany({
      where: { userId: user.id },
      include: {
        course: { select: { title: true, category: true } },
        session: { select: { title: true, category: true } },
      },
      orderBy: { issuedDate: "desc" },
    });
    const totalHours = attendance.reduce((s, a) => s + a.hoursEarned, 0);
    return NextResponse.json({
      user: { name: user.name, email: user.email, position: user.position, institution: user.institution },
      cpdTarget: user.cpdTarget,
      totalHours,
      attendance,
      certificates,
    });
  }

  // Admin: course participants report — FR-11f
  if (type === "course-participants" && courseId) {
    const enrollments = await db.enrollment.findMany({
      where: { courseId },
      include: {
        user: { select: { name: true, email: true, institution: true, phone: true } },
        course: { select: { title: true, category: true, durationHours: true } },
      },
      orderBy: { enrolledAt: "desc" },
    });
    return NextResponse.json({
      course: enrollments[0]?.course || null,
      participants: enrollments.map((e) => ({
        fullName: e.fullName,
        icNumber: decryptIC(e.icEncrypted), // admin can see full IC
        schoolName: e.schoolName,
        email: e.user.email,
        phone: e.user.phone,
        progressPercent: e.progressPercent,
        status: e.status,
        enrolledAt: e.enrolledAt,
      })),
    });
  }

  // Admin: training hours report — FR-17
  if (type === "training-hours") {
    const teachers = await db.user.findMany({
      where: { role: "teacher" },
      select: {
        id: true, name: true, email: true, institution: true, position: true, cpdTarget: true,
      },
    });
    const result = [];
    for (const t of teachers) {
      const attendance = await db.trainingAttendance.findMany({
        where: { userId: t.id, attendanceStatus: { in: ["present", "late"] } },
        include: { session: { select: { title: true, date: true, hours: true, category: true } } },
      });
      const totalHours = attendance.reduce((s, a) => s + a.hoursEarned, 0);
      result.push({
        ...t,
        totalHours,
        sessionsAttended: attendance.length,
        cpdProgress: t.cpdTarget > 0 ? Math.round((totalHours / t.cpdTarget) * 100) : 0,
        sessions: attendance.map((a) => ({ title: a.session.title, date: a.session.date, hours: a.hoursEarned, category: a.session.category })),
      });
    }
    return NextResponse.json({ teachers: result });
  }

  // Overview report
  const [users, courses, sessions, enrollments] = await Promise.all([
    db.user.count(),
    db.course.count({ where: { status: "published" } }),
    db.trainingSession.count(),
    db.enrollment.count(),
  ]);
  return NextResponse.json({ overview: { users, courses, sessions, enrollments } });
}
