import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// Auto Summary — FR-24: summarize long module content
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  try {
    const { content, title } = await req.json();
    if (!content) return NextResponse.json({ error: "Kandungan diperlukan" }, { status: 400 });

    let summary = "";
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ZAI = require("z-ai-web-dev-sdk").default;
      const zai = await ZAI.create();
      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: "assistant",
            content:
              "Anda ialah pembantu pembelajaran Al Amin LMS. Ringkaskan kandungan modul pembelajaran kepada nota ringkas dalam Bahasa Malaysia. Struktur: 3-5 poin utama dengan penjelasan ringkas. Gunakan format bullet point.",
          },
          {
            role: "user",
            content: `Tajuk modul: ${title || "Modul Pembelajaran"}\n\nKandungan:\n${content}\n\nRingkaskan kandungan ini kepada nota pembelajaran ringkas (3-5 poin utama).`,
          },
        ],
        thinking: { type: "disabled" },
      });
      summary = completion.choices[0]?.message?.content || "";
    } catch {
      // Fallback: simple extractive summary
      const sentences = content.split(/[.!?]\s+/).filter((s: string) => s.length > 30);
      summary = sentences.slice(0, 4).map((s: string, i: number) => `${i + 1}. ${s.trim()}.`).join("\n");
    }

    return NextResponse.json({ summary });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
