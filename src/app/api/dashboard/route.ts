import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  if (user.role === "admin") {
    const [totalUsers, totalTeachers, totalStudents, totalCourses, activeCourses, totalEnrollments, totalSessions, totalCertificates] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { role: "teacher" } }),
      db.user.count({ where: { role: "student" } }),
      db.course.count(),
      db.course.count({ where: { status: "published" } }),
      db.enrollment.count(),
      db.trainingSession.count(),
      db.certificate.count(),
    ]);

    // Total training hours (from attendance)
    const attendanceAgg = await db.trainingAttendance.aggregate({ _sum: { hoursEarned: true } });
    const totalTrainingHours = attendanceAgg._sum.hoursEarned || 0;

    // Courses per category
    const coursesByCategory = await db.course.groupBy({
      by: ["category"],
      _count: true,
    });

    // Enrollments over last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    const enrollments = await db.enrollment.findMany({
      where: { enrolledAt: { gte: sixMonthsAgo } },
      select: { enrolledAt: true },
    });
    const monthlyEnrollments = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const key = d.toLocaleString("ms-MY", { month: "short" });
      const count = enrollments.filter((e) =>
        e.enrolledAt.getMonth() === d.getMonth() && e.enrolledAt.getFullYear() === d.getFullYear()
      ).length;
      return { month: key, count };
    });

    // Top courses by enrollment
    const topCourses = await db.course.findMany({
      include: { _count: { select: { enrollments: true } } },
      orderBy: { enrollments: { _count: "desc" } },
      take: 5,
    });

    // Training hours by category
    const sessions = await db.trainingSession.findMany({
      include: { attendance: { where: { attendanceStatus: { in: ["present", "late"] } } } },
    });
    const hoursByCategory: Record<string, number> = {};
    for (const s of sessions) {
      hoursByCategory[s.category] = (hoursByCategory[s.category] || 0) + s.hours * s.attendance.length;
    }

    // Recent users
    const recentUsers = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, role: true, institution: true, createdAt: true },
    });

    return NextResponse.json({
      stats: {
        totalUsers, totalTeachers, totalStudents, totalCourses, activeCourses,
        totalEnrollments, totalSessions, totalCertificates, totalTrainingHours,
      },
      coursesByCategory,
      monthlyEnrollments,
      topCourses: topCourses.map((c) => ({ id: c.id, title: c.title, enrollments: c._count.enrollments })),
      hoursByCategory: Object.entries(hoursByCategory).map(([category, hours]) => ({ category, hours })),
      recentUsers,
    });
  }

  if (user.role === "teacher") {
    const [myEnrollments, myAttendance, myCertificates, mySessions] = await Promise.all([
      db.enrollment.findMany({
        where: { userId: user.id },
        include: { course: { select: { id: true, title: true, category: true, durationHours: true } } },
        orderBy: { enrolledAt: "desc" },
      }),
      db.trainingAttendance.findMany({
        where: { userId: user.id, attendanceStatus: { in: ["present", "late"] } },
        include: { session: { select: { id: true, title: true, date: true, hours: true, category: true, location: true } } },
        orderBy: { session: { date: "desc" } },
      }),
      db.certificate.findMany({
        where: { userId: user.id },
        include: {
          course: { select: { title: true, category: true } },
          session: { select: { title: true, category: true, date: true } },
        },
        orderBy: { issuedDate: "desc" },
      }),
      db.trainingSession.findMany({
        where: { trainerId: user.id },
        include: { _count: { select: { attendance: true } } },
        orderBy: { date: "desc" },
      }),
    ]);

    const totalTrainingHours = myAttendance.reduce((sum, a) => sum + a.hoursEarned, 0);
    const cpdTarget = user.cpdTarget || 40;
    const cpdProgress = cpdTarget > 0 ? Math.round((totalTrainingHours / cpdTarget) * 100) : 0;
    const completedCourses = myEnrollments.filter((e) => e.status === "completed").length;

    // Hours by category
    const hoursByCategory: Record<string, number> = {};
    for (const a of myAttendance) {
      hoursByCategory[a.session.category] = (hoursByCategory[a.session.category] || 0) + a.hoursEarned;
    }

    // Monthly hours (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    const recentAttendance = myAttendance.filter((a) => new Date(a.session.date) >= sixMonthsAgo);
    const monthlyHours = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const key = d.toLocaleString("ms-MY", { month: "short" });
      const hours = recentAttendance
        .filter((a) => {
          const sd = new Date(a.session.date);
          return sd.getMonth() === d.getMonth() && sd.getFullYear() === d.getFullYear();
        })
        .reduce((s, a) => s + a.hoursEarned, 0);
      return { month: key, hours };
    });

    return NextResponse.json({
      stats: {
        enrolledCourses: myEnrollments.length,
        completedCourses,
        totalTrainingHours,
        cpdTarget,
        cpdProgress,
        certificates: myCertificates.length,
        conductedSessions: mySessions.length,
      },
      enrollments: myEnrollments,
      attendance: myAttendance,
      certificates: myCertificates,
      conductedSessions: mySessions,
      hoursByCategory: Object.entries(hoursByCategory).map(([category, hours]) => ({ category, hours })),
      monthlyHours,
    });
  }

  // Student dashboard
  const [myEnrollments, myCertificates] = await Promise.all([
    db.enrollment.findMany({
      where: { userId: user.id },
      include: { course: { select: { id: true, title: true, category: true, durationHours: true, level: true } } },
      orderBy: { enrolledAt: "desc" },
    }),
    db.certificate.findMany({
      where: { userId: user.id, type: "course" },
      include: { course: { select: { title: true, category: true } } },
      orderBy: { issuedDate: "desc" },
    }),
  ]);

  const completedCourses = myEnrollments.filter((e) => e.status === "completed").length;
  const inProgress = myEnrollments.filter((e) => e.status === "active").length;
  const avgProgress = myEnrollments.length > 0
    ? Math.round(myEnrollments.reduce((s, e) => s + e.progressPercent, 0) / myEnrollments.length)
    : 0;

  return NextResponse.json({
    stats: {
      enrolledCourses: myEnrollments.length,
      completedCourses,
      inProgress,
      certificates: myCertificates.length,
      avgProgress,
      totalLearningHours: myCertificates.reduce((s, c) => s + c.hours, 0),
    },
    enrollments: myEnrollments,
    certificates: myCertificates,
  });
}
