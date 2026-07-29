import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Smart Course Recommendation — FR-23
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak log masuk" }, { status: 401 });

  try {
    // Gather user history
    const enrollments = await db.enrollment.findMany({
      where: { userId: user.id },
      include: { course: { select: { id: true, title: true, category: true, tags: true } } },
    });

    const allCourses = await db.course.findMany({
      where: { status: "published" },
      select: { id: true, title: true, description: true, category: true, level: true, durationHours: true, tags: true },
    });

    const enrolledIds = new Set(enrollments.map((e) => e.courseId));
    const available = allCourses.filter((c) => !enrolledIds.has(c.id));
    if (available.length === 0) {
      return NextResponse.json({ recommendations: [], note: "Anda telah mendaftar semua kursus yang tersedia." });
    }

    // Build user profile
    const userCategories: Record<string, number> = {};
    const userTags: Record<string, number> = {};
    for (const e of enrollments) {
      userCategories[e.course.category] = (userCategories[e.course.category] || 0) + 1;
      if (e.course.tags) {
        for (const t of JSON.parse(e.course.tags)) {
          userTags[t] = (userTags[t] || 0) + 1;
        }
      }
    }

    // Score available courses
    const scored = available.map((c) => {
      let score = 0;
      score += (userCategories[c.category] || 0) * 3;
      if (c.tags) {
        for (const t of JSON.parse(c.tags)) {
          score += userTags[t] || 0;
        }
      }
      return { ...c, tags: c.tags ? JSON.parse(c.tags) : [], score };
    });

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 4);

    // Use AI to generate a personalized recommendation summary
    let aiSummary = "";
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ZAI = require("z-ai-web-dev-sdk").default;
      const zai = await ZAI.create();
      const profile = enrollments.length > 0
        ? `Pengguna telah mendaftar kursus dalam kategori: ${Object.keys(userCategories).join(", ")}.`
        : "Pengguna baru tanpa sejarah pendaftaran kursus.";

      const courseList = top.map((c, i) => `${i + 1}. ${c.title} (${c.category}, ${c.level})`).join("\n");

      const completion = await zai.chat.completions.create({
        messages: [
          { role: "assistant", content: "Anda ialah penasihat akademik untuk Al Amin LMS. Berikan cadangan kursus yang ringkas dan bermakna dalam Bahasa Malaysia (2-3 ayat)." },
          { role: "user", content: `${profile}\n\nCadangan kursus untuk pengguna:\n${courseList}\n\nTulis satu perenggan ringkas (2-3 ayat) menerangkan mengapa kursus-kursus ini dicadangkan.` },
        ],
        thinking: { type: "disabled" },
      });
      aiSummary = completion.choices[0]?.message?.content || "";
    } catch {
      aiSummary = "Berdasarkan sejarah pembelajaran anda, kami mencadangkan kursus-kursus di bawah untuk memperkaya lagi pengetahuan dan kemahiran anda.";
    }

    return NextResponse.json({ recommendations: top, summary: aiSummary });
  } catch (e) {
    return NextResponse.json({ error: "Ralat: " + (e as Error).message }, { status: 500 });
  }
}
