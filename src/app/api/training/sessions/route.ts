import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// List training sessions
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");

  const where: Record<string, unknown> = {};
  if (category && category !== "all") where.category = category;

  const sessions = await db.trainingSession.findMany({
    where,
    include: {
      trainer: { select: { id: true, name: true, position: true, institution: true } },
      _count: { select: { attendance: true } },
    },
    orderBy: { date: "desc" },
  });

  // For teachers, include their attendance status
  let myAttendance: Record<string, { hoursEarned: number; attendanceStatus: string }> = {};
  if (user.role === "teacher") {
    const att = await db.trainingAttendance.findMany({
      where: { userId: user.id },
      select: { sessionId: true, hoursEarned: true, attendanceStatus: true },
    });
    myAttendance = Object.fromEntries(att.map((a) => [a.sessionId, { hoursEarned: a.hoursEarned, attendanceStatus: a.attendanceStatus }]));
  }

  return NextResponse.json({ sessions, myAttendance });
}

// Create training session (admin/teacher)
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "teacher") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { title, date, hours, trainerId, location, category, description } = body;
    if (!title || !date || !hours || !location || !category) {
      return NextResponse.json({ error: "Medan wajib: tajuk, tarikh, jam, lokasi, kategori" }, { status: 400 });
    }
    const session = await db.trainingSession.create({
      data: {
        title,
        date: new Date(date),
        hours: parseInt(hours, 10),
        trainerId: trainerId || (user.role === "teacher" ? user.id : null),
        location,
        category,
        description: description || null,
      },
    });
    return NextResponse.json({ session });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
