import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// AI Chatbot (FAQ Assistant) — FR-25, powered by z.ai GLM
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  try {
    const { message, history = [] } = await req.json();
    if (!message) return NextResponse.json({ error: "Mesej diperlukan" }, { status: 400 });

    const systemPrompt = `Anda ialah Al Amin Assistant, chatbot bantuan untuk Sistem Pengurusan Pembelajaran (LMS) Al Amin Edu Oasis Malaysia.

Peranan anda:
- Membantu pengguna menavigasi sistem LMS (log masuk, mendaftar kursus, melihat jam latihan, memuat turun sijil)
- Menjawab soalan lazim (FAQ) tentang fungsi sistem
- Memberi panduan tentang CPD (Continuing Professional Development) dan latihan guru
- Menerangkan modul-modul yang tersedia: Pengurusan Pengguna, Kursus & Modul, Borang Pendaftaran Kursus, Jam Latihan Guru, Sijil, Papan Pemuka

Pengguna semasa: ${user.name} (${user.role === "admin" ? "Pentadbir" : user.role === "teacher" ? "Guru" : "Pelajar"}).

Garis panduan jawapan:
- Jawab dalam Bahasa Malaysia (boleh campur English untuk istilah teknikal)
- Ringkas, mesra, dan berguna
- Jika soalan di luar skop sistem, arahkan pengguna menghubungi pentadbir di admin@alamin.edu.my
- Maksimum 4-5 ayat bagi setiap jawapan`;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ZAI = require("z-ai-web-dev-sdk").default;
    const zai = await ZAI.create();

    const messages = [
      { role: "assistant", content: systemPrompt },
      ...history.slice(-6).map((h: { role: string; content: string }) => ({
        role: h.role === "user" ? "user" : "assistant",
        content: h.content,
      })),
      { role: "user", content: message },
    ];

    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: "disabled" },
    });

    const reply = completion.choices[0]?.message?.content || "Maaf, saya tidak dapat menjawab sekarang. Sila cuba lagi.";
    return NextResponse.json({ reply });
  } catch (e) {
    // Fallback response if AI fails
    const fallback = "Maaf, perkhidmatan AI tidak tersedia buat masa ini. Untuk bantuan segera, sila e-mel admin@alamin.edu.my atau rujuk panduan pengguna dalam sistem.";
    return NextResponse.json({ reply: fallback, error: (e as Error).message });
  }
}
