import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "al-amin-lms-secret-key-2026-very-secure-change-in-prod"
);
const COOKIE_NAME = "al_amin_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  email: string;
  role: string;
  name: string;
}

// ===== Password hashing (bcrypt-style using Node crypto) =====
import { scryptSync, randomBytes, timingSafeEqual, createCipheriv, createDecipheriv } from "crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && timingSafeEqual(derived, keyBuf);
}

// ===== IC number encryption (PDPA compliance) =====
const IC_KEY = process.env.IC_ENCRYPTION_KEY || "al-amin-ic-encryption-key-32bytes!";

function getIvKey() {
  const key = Buffer.from(IC_KEY.padEnd(32, "0").slice(0, 32));
  return key;
}

export function encryptIC(ic: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getIvKey(), iv);
  let enc = cipher.update(ic, "utf8", "hex");
  enc += cipher.final("hex");
 const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${enc}`;
}

export function decryptIC(encIc: string): string {
  try {
    const [ivHex, authHex, enc] = encIc.split(":");
    if (!ivHex || !authHex || !enc) return "";
    const decipher = createDecipheriv("aes-256-gcm", getIvKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(authHex, "hex"));
    let dec = decipher.update(enc, "hex", "utf8");
    dec += decipher.final("utf8");
    return dec;
  } catch {
    return "";
  }
}

// Mask IC: 990101148822 -> 990101-XX-XXXX (format YYMMDD-PB-XXXX)
export function maskIC(ic: string): string {
  const digits = ic.replace(/\D/g, "");
  if (digits.length !== 12) return ic.replace(/.(?=.{4})/g, "•");
  return `${digits.slice(0, 6)}-XX-XXXX`;
}

// Validate Malaysian IC format (12 digits, YYMMDD-PB-XXXX)
export function validateIC(ic: string): { valid: boolean; error?: string } {
  const digits = ic.replace(/\D/g, "");
  if (digits.length !== 12) {
    return { valid: false, error: "No. Kad Pengenalan mesti 12 digit" };
  }
  const yy = parseInt(digits.slice(0, 2), 10);
  const mm = parseInt(digits.slice(2, 4), 10);
  const dd = parseInt(digits.slice(4, 6), 10);
  if (mm < 1 || mm > 12) {
    return { valid: false, error: "Bulan dalam No. IC tidak sah (01-12)" };
  }
  if (dd < 1 || dd > 31) {
    return { valid: false, error: "Hari dalam No. IC tidak sah (01-31)" };
  }
  // PB (place of birth) 7th-8th digit common ranges
  const pb = parseInt(digits.slice(6, 8), 10);
  if (pb < 1 || pb > 95) {
    return { valid: false, error: "Kod tempat lahir tidak sah" };
  }
  return { valid: true };
}

// ===== JWT session =====
export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      position: true,
      institution: true,
      phone: true,
      avatarUrl: true,
      icMasked: true,
      cpdTarget: true,
      status: true,
      bio: true,
      createdAt: true,
    },
  });
  if (!user || user.status !== "active") return null;
  return user;
}

export function requireRole(user: { role: string } | null, ...roles: string[]) {
  if (!user || !roles.includes(user.role)) {
    throw new Error("Akses dinaafi: anda tidak mempunyai kebenaran untuk tindakan ini");
  }
}
