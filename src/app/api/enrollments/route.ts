import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, validateIC, encryptIC, maskIC, decryptIC } from "@/lib/auth";

// List enrollments (admin: all; others: own)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");

  let where: Record<string, unknown> = {};
  if (user.role !== "admin") {
    where.userId = user.id;
  }
  if (courseId) where.courseId = courseId;

  const enrollments = await db.enrollment.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, institution: true, role: true } },
      course: { select: { id: true, title: true, category: true, durationHours: true } },
    },
    orderBy: { enrolledAt: "desc" },
  });

  // Admin can see decrypted IC; others see masked only
  const result = enrollments.map((e) => ({
    ...e,
    icDisplay: user.role === "admin" ? decryptIC(e.icEncrypted) : e.icMasked,
  }));

  return NextResponse.json({ enrollments: result });
}

// Enroll (with course registration form data) — FR-11a to FR-11g
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  try {
    const body = await req.json();
    const { courseId, fullName, icNumber, schoolName } = body;

    if (!courseId || !fullName || !icNumber || !schoolName) {
      return NextResponse.json(
        { error: "Medan wajib: courseId, nama penuh, no. IC, nama sekolah" },
        { status: 400 }
      );
    }

    // FR-11c: validate IC format
    const icCheck = validateIC(icNumber);
    if (!icCheck.valid) {
      return NextResponse.json({ error: icCheck.error }, { status: 400 });
    }
    const icDigits = icNumber.replace(/\D/g, "");

    // FR-11d: check duplicate (same IC + course)
    const allEnrollments = await db.enrollment.findMany({
      where: { courseId },
      select: { icEncrypted: true, userId: true },
    });
    for (const e of allEnrollments) {
      if (decryptIC(e.icEncrypted) === icDigits) {
        return NextResponse.json(
          { error: "Amaran: No. IC ini telah didaftarkan untuk kursus ini sebelum ini." },
          { status: 409 }
        );
      }
    }

    const course = await db.course.findUnique({ where: { id: courseId } });
    if (!course) return NextResponse.json({ error: "Kursus tidak dijumpai" }, { status: 404 });
    if (course.status !== "published") {
      return NextResponse.json({ error: "Kursus tidak tersedia untuk pendaftaran" }, { status: 400 });
    }

    const icEncrypted = encryptIC(icDigits);
    const icMasked = maskIC(icDigits);

    const enrollment = await db.enrollment.create({
      data: {
        userId: user.id,
        courseId,
        fullName,
        icEncrypted,
        icMasked,
        schoolName,
        progressPercent: 0,
        status: "active",
      },
    });

    // Create initial module progress
    const modules = await db.module.findMany({
      where: { courseId },
      orderBy: { sequenceOrder: "asc" },
    });
    for (const m of modules) {
      await db.moduleProgress.create({
        data: { enrollmentId: enrollment.id, moduleId: m.id, completed: false },
      });
    }

    await db.notification.create({
      data: {
        userId: user.id,
        message: `Anda telah berjaya mendaftar untuk kursus "${course.title}".`,
        type: "success",
      },
    });

    return NextResponse.json({ enrollment });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
