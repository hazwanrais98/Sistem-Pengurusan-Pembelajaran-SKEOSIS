import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const status = searchParams.get("status") || "published";

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (category && category !== "all") where.category = category;
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
    ];
  }

  const courses = await db.course.findMany({
    where,
    include: {
      _count: { select: { modules: true, enrollments: true } },
      creator: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Attach enrollment status for current user
  if (user.role === "student" || user.role === "teacher") {
    const enrollments = await db.enrollment.findMany({
      where: { userId: user.id },
      select: { courseId: true, progressPercent: true, status: true },
    });
    const enrollMap = new Map(enrollments.map((e) => [e.courseId, e]));
    return NextResponse.json({
      courses: courses.map((c) => ({
        ...c,
        tags: c.tags ? JSON.parse(c.tags) : [],
        enrollment: enrollMap.get(c.id) || null,
      })),
    });
  }

  return NextResponse.json({
    courses: courses.map((c) => ({ ...c, tags: c.tags ? JSON.parse(c.tags) : [] })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "teacher") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { title, description, category, level, durationHours, tags, status } = body;
    if (!title || !description || !category) {
      return NextResponse.json({ error: "Tajuk, deskripsi, dan kategori diperlukan" }, { status: 400 });
    }
    const course = await db.course.create({
      data: {
        title,
        description,
        category,
        level: level || "Pertengahan",
        durationHours: durationHours || 0,
        tags: tags ? JSON.stringify(tags) : null,
        status: status || "published",
        createdBy: user.id,
      },
    });
    return NextResponse.json({ course: { ...course, tags: course.tags ? JSON.parse(course.tags) : [] } });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
