import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "E-mel dan kata laluan diperlukan" },
        { status: 400 }
      );
    }
    const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "E-mel atau kata laluan tidak sah" },
        { status: 401 }
      );
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Akaun anda telah dinyahaktifkan. Sila hubungi pentadbir." },
        { status: 403 }
      );
    }
    await createSession({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        position: user.position,
        institution: user.institution,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        icMasked: user.icMasked,
        cpdTarget: user.cpdTarget,
        bio: user.bio,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "Ralat pelayan: " + (e as Error).message }, { status: 500 });
  }
}
