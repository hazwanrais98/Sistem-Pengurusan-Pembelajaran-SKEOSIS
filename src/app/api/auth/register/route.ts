import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, hashPassword, validateIC, encryptIC, maskIC } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name, role, position, institution, phone, icNumber } = body;

    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: "Medan wajib: e-mel, kata laluan, nama, peranan" },
        { status: 400 }
      );
    }
    if (!["admin", "teacher", "student"].includes(role)) {
      return NextResponse.json({ error: "Peranan tidak sah" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata laluan mesti sekurang-kurangnya 6 aksara" },
        { status: 400 }
      );
    }

    const existing = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return NextResponse.json({ error: "E-mel telah didaftarkan" }, { status: 409 });
    }

    let icEncrypted: string | undefined;
    let icMasked: string | undefined;
    if (role === "student") {
      if (!icNumber) {
        return NextResponse.json(
          { error: "No. Kad Pengenalan diperlukan untuk pendaftaran pelajar" },
          { status: 400 }
        );
      }
      const icCheck = validateIC(icNumber);
      if (!icCheck.valid) {
        return NextResponse.json({ error: icCheck.error }, { status: 400 });
      }
      icEncrypted = encryptIC(icNumber.replace(/\D/g, ""));
      icMasked = maskIC(icNumber);
    }

    const user = await db.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash: hashPassword(password),
        name,
        role,
        position: position || null,
        institution: institution || null,
        phone: phone || null,
        icEncrypted: icEncrypted || null,
        icMasked: icMasked || null,
        cpdTarget: role === "teacher" ? 40 : 0,
      },
    });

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
        icMasked: user.icMasked,
        cpdTarget: user.cpdTarget,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "Ralat pelayan: " + (e as Error).message }, { status: 500 });
  }
}
