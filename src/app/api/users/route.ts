import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  const users = await db.user.findMany({
    select: {
      id: true, email: true, name: true, role: true, position: true,
      institution: true, phone: true, icMasked: true, cpdTarget: true,
      status: true, createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ users });
}

// Update user (admin)
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  try {
    const body = await req.json();
    const { id, name, role, position, institution, phone, cpdTarget, status } = body;
    if (!id) return NextResponse.json({ error: "ID pengguna diperlukan" }, { status: 400 });
    const updated = await db.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(role !== undefined && { role }),
        ...(position !== undefined && { position }),
        ...(institution !== undefined && { institution }),
        ...(phone !== undefined && { phone }),
        ...(cpdTarget !== undefined && { cpdTarget: parseInt(cpdTarget, 10) }),
        ...(status !== undefined && { status }),
      },
      select: { id: true, name: true, email: true, role: true, position: true, institution: true, phone: true, cpdTarget: true, status: true },
    });
    return NextResponse.json({ user: updated });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Akses dinafikkan" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID diperlukan" }, { status: 400 });
  // Deactivate instead of delete
  await db.user.update({ where: { id }, data: { status: "inactive" } });
  return NextResponse.json({ success: true });
}
