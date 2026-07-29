import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// List certificates (own or all for admin)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");
  const type = searchParams.get("type");

  let where: Record<string, unknown> = {};
  if (user.role !== "admin") {
    where.userId = user.id;
  } else if (userId) {
    where.userId = userId;
  }
  if (type) where.type = type;

  const certificates = await db.certificate.findMany({
    where,
    include: {
      course: { select: { id: true, title: true, category: true } },
      session: { select: { id: true, title: true, category: true, location: true, date: true } },
      user: { select: { id: true, name: true, email: true, institution: true } },
    },
    orderBy: { issuedDate: "desc" },
  });

  return NextResponse.json({ certificates });
}
