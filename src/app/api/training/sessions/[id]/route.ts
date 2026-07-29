import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Get session detail with attendance
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { id } = await params;
  const session = await db.trainingSession.findUnique({
    where: { id },
    include: {
      trainer: { select: { name: true, position: true, institution: true } },
      attendance: {
        include: { user: { select: { id: true, name: true, email: true, institution: true, position: true } } },
      },
    },
  });
  if (!session) return NextResponse.json({ error: "Sesi tidak dijumpai" }, { status: 404 });
  return NextResponse.json({ session });
}

// Record attendance (admin)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Hanya admin boleh merekod kehadiran" }, { status: 403 });
  }
  const { id } = await params;
  try {
    const body = await req.json();
    const { attendances } = body as Array<{ userId: string; attendanceStatus: string }>;
    const session = await db.trainingSession.findUnique({ where: { id } });
    if (!session) return NextResponse.json({ error: "Sesi tidak dijumpai" }, { status: 404 });

    await db.trainingAttendance.deleteMany({ where: { sessionId: id } });
    for (const a of attendances) {
      const present = a.attendanceStatus === "present" || a.attendanceStatus === "late";
      await db.trainingAttendance.create({
        data: {
          sessionId: id,
          userId: a.userId,
          hoursEarned: present ? session.hours : 0,
          attendanceStatus: a.attendanceStatus,
        },
      });
      // Issue training certificate if present and none exists
      if (present) {
        const u = await db.user.findUnique({ where: { id: a.userId } });
        if (u) {
          const existing = await db.certificate.findFirst({
            where: { userId: u.id, sessionId: id, type: "training" },
          });
          if (!existing) {
            const certNo = `ALAMIN-TR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
            await db.certificate.create({
              data: {
                userId: u.id,
                sessionId: id,
                type: "training",
                certificateNo: certNo,
                fullName: u.name,
                icMasked: u.icMasked || "XXXXXX-XX-XXXX",
                schoolName: u.institution || "-",
                hours: session.hours,
              },
            });
          }
        }
      }
    }
    return NextResponse.json({ success: true });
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
    return NextResponse.json({ error: "Hanya admin boleh memadam sesi" }, { status: 403 });
  }
  const { id } = await params;
  await db.trainingSession.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
