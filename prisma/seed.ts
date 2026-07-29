// Al Amin LMS — Database seed script
// Run: bun run db:seed
import { PrismaClient } from "@prisma/client";
import { scryptSync, randomBytes, createCipheriv } from "crypto";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function encryptIC(ic: string): string {
  const key = Buffer.from("al-amin-ic-encryption-key-32bytes!".padEnd(32, "0").slice(0, 32));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  let enc = cipher.update(ic, "utf8", "hex");
  enc += cipher.final("hex");
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${enc}`;
}

function maskIC(ic: string): string {
  const d = ic.replace(/\D/g, "");
  if (d.length !== 12) return ic;
  return `${d.slice(0, 6)}-XX-XXXX`;
}

async function main() {
  console.log("🌱 Seeding Al Amin LMS database...");

  // Clean existing
  await db.notification.deleteMany();
  await db.quizResult.deleteMany();
  await db.moduleProgress.deleteMany();
  await db.enrollment.deleteMany();
  await db.certificate.deleteMany();
  await db.trainingAttendance.deleteMany();
  await db.trainingSession.deleteMany();
  await db.quizQuestion.deleteMany();
  await db.module.deleteMany();
  await db.course.deleteMany();
  await db.user.deleteMany();

  // ===== USERS =====
  const admin = await db.user.create({
    data: {
      email: "admin@alamin.edu.my",
      passwordHash: hashPassword("Admin@2026"),
      name: "Dr. Aisyah binti Rahman",
      role: "admin",
      position: "Pentadbir Sistem",
      institution: "Al Amin Edu Oasis HQ",
      phone: "+603-8888 1001",
      cpdTarget: 0,
      bio: "Pentadbir utama sistem Al Amin LMS. Bertanggungjawab ke atas pengurusan pengguna, kursus, dan laporan.",
    },
  });

  const teachers = await Promise.all([
    db.user.create({
      data: {
        email: "siti.nur@alamin.edu.my",
        passwordHash: hashPassword("Guru@2026"),
        name: "Siti Nurhaliza binti Ismail",
        role: "teacher",
        position: "Guru Kanan Pedagogi",
        institution: "Sekolah Al Amin Gombak",
        phone: "+6012-345 6781",
        cpdTarget: 40,
        bio: "Guru kanan dengan 12 tahun pengalaman dalam pedagogi dan pengajaran pembelajaran abad ke-21.",
      },
    }),
    db.user.create({
      data: {
        email: "ahmad.fauzi@alamin.edu.my",
        passwordHash: hashPassword("Guru@2026"),
        name: "Ahmad Fauzi bin Hassan",
        role: "teacher",
        position: "Guru Teknologi Pendidikan",
        institution: "Sekolah Al Amin Shah Alam",
        phone: "+6012-345 6782",
        cpdTarget: 40,
        bio: "Pakar integrasi teknologi dalam pendidikan. Menjadi pelatih utama untuk kursus ICT.",
      },
    }),
    db.user.create({
      data: {
        email: "fatimah.z@alamin.edu.my",
        passwordHash: hashPassword("Guru@2026"),
        name: "Fatimah binti Zahari",
        role: "teacher",
        position: "Guru Kaunselor",
        institution: "Sekolah Al Amin Cheras",
        phone: "+6012-345 6783",
        cpdTarget: 40,
        bio: "Guru kaunseling dengan kepakaran dalam kemahiran insaniah dan kebajikan pelajar.",
      },
    }),
  ]);

  const students = await Promise.all([
    db.user.create({
      data: {
        email: "nurul.huda@student.alamin.edu.my",
        passwordHash: hashPassword("Pelajar@2026"),
        name: "Nurul Huda binti Abdullah",
        role: "student",
        position: "Pelajar Tahun 4",
        institution: "Sekolah Al Amin Gombak",
        phone: "+6017-222 3331",
        icEncrypted: encryptIC("050807145678"),
        icMasked: maskIC("050807145678"),
      },
    }),
    db.user.create({
      data: {
        email: "muhd.ali@student.alamin.edu.my",
        passwordHash: hashPassword("Pelajar@2026"),
        name: "Muhammad Ali bin Yusof",
        role: "student",
        position: "Pelajar Tahun 5",
        institution: "Sekolah Al Amin Shah Alam",
        phone: "+6017-222 3332",
        icEncrypted: encryptIC("090215078910"),
        icMasked: maskIC("090215078910"),
      },
    }),
    db.user.create({
      data: {
        email: "aisyah.putri@student.alamin.edu.my",
        passwordHash: hashPassword("Pelajar@2026"),
        name: "Aisyah Putri binti Roslan",
        role: "student",
        position: "Pelajar Tingkatan 3",
        institution: "Sekolah Al Amin Cheras",
        phone: "+6017-222 3333",
        icEncrypted: encryptIC("110303045612"),
        icMasked: maskIC("110303045612"),
      },
    }),
    db.user.create({
      data: {
        email: "hakim.iqbal@student.alamin.edu.my",
        passwordHash: hashPassword("Pelajar@2026"),
        name: "Hakim Iqbal bin Kamal",
        role: "student",
        position: "Pelajar Tingkatan 4",
        institution: "Sekolah Al Amin Gombak",
        phone: "+6017-222 3334",
        icEncrypted: encryptIC("080614071234"),
        icMasked: maskIC("080614071234"),
      },
    }),
    db.user.create({
      data: {
        email: "zara.mahira@student.alamin.edu.my",
        passwordHash: hashPassword("Pelajar@2026"),
        name: "Zara Mahira binti Fauzi",
        role: "student",
        position: "Pelajar Tingkatan 2",
        institution: "Sekolah Al Amin Shah Alam",
        phone: "+6017-222 3335",
        icEncrypted: encryptIC("120815056789"),
        icMasked: maskIC("120815056789"),
      },
    }),
  ]);

  console.log(`✅ Created ${1 + teachers.length + students.length} users`);

  // ===== COURSES =====
  const courseData = [
    {
      title: "Pedagogi Pembelajaran Abad Ke-21",
      description:
        "Kursus komprehensif tentang pendekatan pedagogi moden untuk pembelajaran abad ke-21. Merangkumi pembelajaran berasaskan projek, flipped classroom, dan integrasi teknologi dalam pengajaran.",
      category: "Pedagogi",
      level: "Pertengahan",
      durationHours: 16,
      tags: ["PBL", "Flipped Classroom", "HOTS", "4C"],
      creatorId: admin.id,
    },
    {
      title: "Integrasi ICT dalam Pendidikan",
      description:
        "Menguasai kemahiran integrasi teknologi maklumat dalam pengajaran dan pembelajaran. Termasuk penggunaan Google Classroom, Canva for Education, dan alat berasaskan AI.",
      category: "ICT",
      level: "Asas",
      durationHours: 12,
      tags: ["Google Classroom", "Canva", "AI Tools", "Digital"],
      creatorId: teachers[1].id,
    },
    {
      title: "Pengurusan Bilik Darjah Positif",
      description:
        "Strategi pengurusan bilik darjah yang berkesan untuk mewujudkan persekitaran pembelajaran yang positif dan kondusif. Disiplin positif, pengurusan tingkah laku, dan motivasi pelajar.",
      category: "Pengurusan Bilik Darjah",
      level: "Pertengahan",
      durationHours: 10,
      tags: ["Disiplin Positif", "PBPh", "Motivasi"],
      creatorId: teachers[0].id,
    },
    {
      title: "Kemahiran Insaniah & Kepimpinan Guru",
      description:
        "Membangunkan kemahiran insaniah (soft skills) dan kepimpinan dalam kalangan guru. Komunikasi berkesan, kecerdasan emosi, dan pengurusan konflik.",
      category: "Kemahiran Insaniah",
      level: "Lanjutan",
      durationHours: 14,
      tags: ["Kepimpinan", "EQ", "Komunikasi", "Konflik"],
      creatorId: teachers[2].id,
    },
    {
      title: "Pentaksiran Autentik & Rubrik",
      description:
        "Kursus tentang pentaksiran autentik, pembinaan rubrik penilaian, dan analisis data pentaksiran untuk penambahbaikan pengajaran.",
      category: "Pedagogi",
      level: "Lanjutan",
      durationHours: 8,
      tags: ["Pentaksiran", "Rubrik", "Data"],
      creatorId: admin.id,
    },
    {
      title: "Aplikasi AI dalam P&P",
      description:
        "Memanfaatkan kecerdasan buatan (AI) dalam proses pengajaran dan pembelajaran. Pengenalan kepada ChatGPT, penjanaan bahan P&P, dan etika AI.",
      category: "ICT",
      level: "Lanjutan",
      durationHours: 10,
      tags: ["AI", "ChatGPT", "Etika AI", "Automasi"],
      creatorId: teachers[1].id,
    },
  ];

  const modulesPerCourse: Record<number, Array<{
    title: string;
    description: string;
    contentType: string;
    contentText?: string;
    contentUrl?: string;
    durationMin: number;
    quiz?: Array<{ q: string; opts: string[]; ans: number }>;
  }>> = {
    0: [
      {
        title: "Pengenalan Pembelajaran Abad Ke-21",
        description: "Memahami ciri-ciri dan keperluan pembelajaran abad ke-21.",
        contentType: "text",
        contentText:
          "Pembelajaran abad ke-21 menekankan empat kemahiran utama dikenali sebagai 4C: Critical Thinking, Communication, Collaboration, dan Creativity. Dalam modul ini, kita akan meneroka bagaimana pendekatan pedagogi tradisional berubah untuk memenuhi keperluan pelajar generasi baharu. Aspek utama termasuk pembelajaran berasaskan projek (PBL), flipped classroom, serta integrasi teknologi digital. Guru bukan lagi satu-satunya sumber maklumat, tetapi berperanan sebagai fasilitator yang membimbing pelajar untuk menyoal, menyiasat, dan membina pengetahuan secara kolaboratif.",
        durationMin: 35,
        quiz: [
          { q: "Apakah empat kemahiran utama (4C) dalam pembelajaran abad ke-21?", opts: ["Critical, Creative, Careful, Cautious", "Critical Thinking, Communication, Collaboration, Creativity", "Compute, Code, Create, Communicate", "Confidence, Competence, Character, Compassion"], ans: 1 },
          { q: "Apakah peranan utama guru dalam pembelajaran abad ke-21?", opts: ["Sumber tunggal maklumat", "Pemberi nota sahaja", "Fasilitator pembelajaran", "Penguji semata-mata"], ans: 2 },
        ],
      },
      {
        title: "Pembelajaran Berasaskan Projek (PBL)",
        description: "Konsep dan pelaksanaan PBL dalam bilik darjah.",
        contentType: "video",
        contentUrl: "https://www.youtube.com/watch?v=LMCZvGesR8E",
        contentText: "Video ini menerangkan langkah-langkah melaksanakan PBL dengan berkesan.",
        durationMin: 45,
      },
      {
        title: "Flipped Classroom Strategy",
        description: "Teknik menyongsangkan bilik darjah untuk pembelajaran aktif.",
        contentType: "slides",
        contentText:
          "Flipped Classroom ialah model di mana pelajar mempelajari kandungan baharu di rumah melalui video/bahan bacaan, manakala waktu kelas digunakan untuk aktiviti aplikasi, perbincangan, dan penyelesaian masalah. Langkah pelaksanaan: 1) Sediakan video/bahan pra-pembelajaran (5-15 minit). 2) Beri kuiz ringkas untuk semakan pemahaman. 3) Gunakan kelas untuk aktiviti kolaboratif. 4) Beri maklum balas segera. 5) Refleksi dan penambahbaikan.",
        durationMin: 40,
        quiz: [
          { q: "Bilakah pelajar mempelajari kandungan baharu dalam model Flipped Classroom?", opts: ["Semasa kelas", "Selepas kelas dengan guru", "Di rumah sebelum kelas", "Tidak perlu belajar"], ans: 2 },
          { q: "Apakah tujuan utama waktu kelas dalam Flipped Classroom?", opts: ["Pensyarah memberi kuliah", "Aktiviti aplikasi & perbincangan", "Ujian bertulis", "Menonton video"], ans: 1 },
        ],
      },
      {
        title: "Penilaian Akhir Modul",
        description: "Kuiz penilaian kefahaman keseluruhan modul.",
        contentType: "quiz",
        durationMin: 25,
        quiz: [
          { q: "PBL kepanjangan bagi?", opts: ["Project Based Learning", "Positive Behavior Learning", "Practical Based Lesson", "Problem Based Learning"], ans: 3 },
          { q: "Salah satu ciri pembelajaran abad ke-21 ialah...", opts: ["Hafalan fakta", "Pembelajaran pasif", "Kolaborasi antara pelajar", "Pengasingan pelajar"], ans: 2 },
          { q: "Manakah alat digital yang sesuai untuk kolaborasi pelajar?", opts: ["Mesin taip", "Papan kapur", "Google Docs", "Kertas dinding"], ans: 2 },
        ],
      },
    ],
    1: [
      {
        title: "Pengenalan kepada Google Classroom",
        description: "Asas penggunaan Google Classroom untuk P&P.",
        contentType: "text",
        contentText:
          "Google Classroom ialah platform pengurusan pembelajaran (LMS) percuma daripada Google. Ia membolehkan guru mencipta kelas, mengedarkan tugasan, memberi maklum balas, dan berkomunikasi dengan pelajar. Antara ciri utama: 1) Penciptaan kelas dengan kod jemputan. 2) Pengedaran tugasan dengan tarikh akhir. 3) Penyerahan tugasan dalam talian. 4) Markah dan maklum balas. 5) Kalender kelas. 6) Integrasi dengan Google Drive, Docs, Sheets, dan Slides.",
        durationMin: 30,
        quiz: [
          { q: "Google Classroom dikenali sebagai platform...", opts: ["Media sosial", "Pengurusan Pembelajaran (LMS)", "E-dagang", "Permainan"], ans: 1 },
          { q: "Bagaimana pelajar menyertai kelas Google Classroom?", opts: ["Membayar yuran", "Menggunakan kod jemputan", "Daftar di pejabat", "Hantar e-mel ke Google"], ans: 1 },
        ],
      },
      {
        title: "Canva for Education",
        description: "Mereka bahan P&P menarik dengan Canva.",
        contentType: "video",
        contentUrl: "https://www.youtube.com/watch?v=Q2QzbR3M3u8",
        contentText: "Tutorial penggunaan Canva untuk pendidikan.",
        durationMin: 35,
      },
      {
        title: "Etika & Keselamatan Digital",
        description: "Tanggungjawab etika dalam penggunaan teknologi pendidikan.",
        contentType: "text",
        contentText:
          "Etika digital merangkumi: 1) Hormat hak cipta — guna sumber dengan kebenaran dan rujukan. 2) Privasi data — lindungi maklumat peribadi pelajar. 3) Netiquette — berkomunikasi dengan sopan dalam talian. 4) Sibbullying — cegah dan tangani. 5) Kecanduan digital — keseimbangan masa skrin. Guru menjadi role model dan pendidik kesedaran digital.",
        durationMin: 28,
        quiz: [
          { q: "Antara berikut, yang manakahtermasuk etika digital?", opts: ["Menyebarkan khabar angin", "Hormat hak cipta", "Mengintip akaun orang", "Menyalin tanpa kredit"], ans: 1 },
        ],
      },
    ],
    2: [
      {
        title: "Konsep Pengurusan Bilik Darjah Positif",
        description: "Asas PBPh dan disiplin positif.",
        contentType: "text",
        contentText:
          "Pengurusan Bilik Darjah (PBPh) positif berfokus kepada mewujudkan persekitaran pembelajaran yang selamat, mesra, dan menyokong. Pendekatan ini mengutamakan pencegahan tingkah laku negatif melalui: 1) Penubuhan rutin dan prosedur yang jelas. 2) Hubungan guru-pelajar yang positif. 3) Pengiktirafan tingkah laku baik. 4) Intervensi awal untuk tingkah laku mencabar. 5) Refleksi dan pemulihan.",
        durationMin: 32,
        quiz: [
          { q: "Fokus utama PBPh positif ialah...", opts: ["Hukuman berat", "Pencegahan & sokongan", "Pengasingan pelajar", "Kompetisi antara pelajar"], ans: 1 },
        ],
      },
      {
        title: "Strategi Motivasi Pelajar",
        description: "Teknik memotivasikan pelajar secara intrinsik dan ekstrinsik.",
        contentType: "slides",
        contentText: "Strategi motivasi: 1) Beri pilihan autonomi. 2) Hubungkan dengan minat pelajar. 3) Tugasan yang mencabar tetapi capai. 4) Maklum balas spesifik. 5) Sambutan pencapaian.",
        durationMin: 30,
      },
      {
        title: "Pengurusan Tingkah Laku Mencabar",
        description: "Cara menangani tingkah laku pelajar yang mencabar.",
        contentType: "text",
        contentText:
          "Tingkah laku mencabar boleh berpunca daripada faktor emosi, sosial, atau akademik. Pendekatan: 1) Kekal tenang dan profesional. 2) Kenali punca. 3) Gunakan intervensi berperingkat (isyarat bukan lisan → peringatan lisan → perbualan peribadi). 4) Libatkan kaunselor jika perlu. 5) Dokumentasi konsisten. 6) Kerjasama dengan ibu bapa.",
        durationMin: 35,
        quiz: [
          { q: "Langkah pertama menangani tingkah laku mencabar ialah...", opts: ["Menghukum serta-merta", "Kekal tenang dan kenali punca", "Membuang pelajar", "Mengabaikan"], ans: 1 },
          { q: "Bilakah guru perlu melibatkan kaunselor?", opts: ["Tidak pernah", "Apabila isu serius atau berulang", "Setiap hari", "Hanya untuk pelajar lemah"], ans: 1 },
        ],
      },
    ],
    3: [
      {
        title: "Kecerdasan Emosi (EQ) untuk Guru",
        description: "Membangun EQ sebagai asas kepimpinan.",
        contentType: "text",
        contentText:
          "Kecerdasan emosi (EQ) merujuk keupayaan mengenali, memahami, dan mengurus emosi diri serta orang lain. Komponen EQ (Goleman): 1) Kesedaran diri. 2) Pengurusan diri. 3) Kesedaran sosial. 4) Pengurusan hubungan. Guru dengan EQ tinggi dapat mewujudkan iklim bilik darjah positif, menangani tekanan, dan membina hubungan dengan pelajar serta rakan sekerja.",
        durationMin: 38,
        quiz: [
          { q: "Manakah komponen EQ menurut Goleman?", opts: ["Kesedaran diri", "Kekuatan fizikal", "Kelajuan menaip", "Ketinggian IQ"], ans: 0 },
        ],
      },
      {
        title: "Komunikasi Berkesan",
        description: "Teknik komunikasi lisan dan bukan lisan yang berkesan.",
        contentType: "video",
        contentUrl: "https://www.youtube.com/watch?v=HcQqXf3JZPE",
        contentText: "Video komunikasi berkesan dalam pendidikan.",
        durationMin: 42,
      },
      {
        title: "Pengurusan Konflik",
        description: "Menyelesaikan konflik secara membina.",
        contentType: "text",
        contentText:
          "Pengurusan konflik: 1) Kenal pasti punca konflik. 2) Dengar semua pihak. 3) Fokus kepada isu, bukan orang. 4) Cari penyelesaian menang-menang (win-win). 5) Ikuti persetujuan. Gaya pengurusan konflik: penghindaran, akomodasi, persaingan, kompromi, kolaborasi. Kolaborasi paling berkesan untuk hubungan jangka panjang.",
        durationMin: 30,
      },
    ],
    4: [
      {
        title: "Konsep Pentaksiran Autentik",
        description: "Pentaksiran yang mengukur pembelajaran sebenar.",
        contentType: "text",
        contentText:
          "Pentaksiran autentik menilai pelajar dalam konteks dunia sebenar. Ciri-ciri: 1) Tugasan realistik. 2) Pelbagai bentuk (portfolio, projek, persembahan). 3) Penilaian proses dan hasil. 4) Kriteria jelas (rubrik). 5) Maklum balas untuk penambahbaikan. Berbeza dengan ujian tradisional yang berfokus penghafalan.",
        durationMin: 30,
      },
      {
        title: "Pembinaan Rubrik Penilaian",
        description: "Langkah membina rubrik yang berkesan.",
        contentType: "slides",
        contentText: "Langkah: 1) Tentukan hasil pembelajaran. 2) Pilih kriteria. 3) Tentukan tahap (1-4). 4) Tulis deskriptor. 5) Uji dan baiki. Rubrik analitik vs holistik.",
        durationMin: 28,
        quiz: [
          { q: "Manakah ciri pentaksiran autentik?", opts: ["Hanya ujian pensel dan kertas", "Tugasan realistik & kontekstual", "Soalan pilihan berganda sahaja", "Tanpa kriteria"], ans: 1 },
        ],
      },
    ],
    5: [
      {
        title: "Pengenalan kepada AI dalam Pendidikan",
        description: "Memahami asas AI dan potensinya dalam P&P.",
        contentType: "text",
        contentText:
          "Kecerdasan buatan (AI) merujuk sistem komputer yang meniru kecerdasan manusia. Dalam pendidikan, AI boleh: 1) Menjana bahan P&P. 2) Personalisasi pembelajaran. 3) Memberi maklum balas automatik. 4) Menganalisis data pelajar. 5) Menjadi tutor maya. Alat popular: ChatGPT, Gemini, Claude. Namun, guna dengan etika: jangan plagiat, sahkan fakta, lindungi data pelajar.",
        durationMin: 35,
        quiz: [
          { q: "Salah satu manfaat AI dalam pendidikan ialah...", opts: ["Menggantikan guru sepenuhnya", "Personalisasi pembelajaran", "Memadam data pelajar", "Mewujudkan plagiarisme"], ans: 1 },
          { q: "Pertimbangan etika utama apabila guna AI ialah...", opts: ["Guna tanpa had", "Sahkan fakta & lindungi data", "Percaya semua output", "Kongsi kunci API"], ans: 1 },
        ],
      },
      {
        title: "Menggunakan ChatGPT untuk Bahan P&P",
        description: "Praktikal penggunaan ChatGPT untuk guru.",
        contentType: "video",
        contentUrl: "https://www.youtube.com/watch?v=JTxsNm9IdYU",
        contentText: "Demonstrasi praktikal penggunaan ChatGPT.",
        durationMin: 40,
      },
      {
        title: "Etika & Had AI",
        description: "Tanggungjawab etika dalam penggunaan AI.",
        contentType: "text",
        contentText:
          "Etika AI: 1) Ketelusan — maklum pelajar tentang penggunaan AI. 2) Keadilan — elak bias. 3) Privasi — jangan masukkan data sensitif. 4) Akauntabiliti — guru tetap bertanggungjawab. 5) Kreativiti — guna sebagai alat, bukan pengganti pemikiran. Had AI: halusinasi (info palsu), bias data, ketidaktelitian, kebergantungan berlebihan.",
        durationMin: 32,
        quiz: [
          { q: "Halusinasi AI bermaksud...", opts: ["AI menghasilkan maklumat palsu", "AI terlalu tepat", "AI cepat", "AI murah"], ans: 0 },
        ],
      },
    ],
  };

  const courses = [];
  for (let i = 0; i < courseData.length; i++) {
    const c = courseData[i];
    const course = await db.course.create({
      data: {
        title: c.title,
        description: c.description,
        category: c.category,
        level: c.level,
        durationHours: c.durationHours,
        tags: JSON.stringify(c.tags),
        createdBy: c.creatorId,
        status: "published",
      },
    });
    courses.push(course);

    const mods = modulesPerCourse[i] || [];
    for (let j = 0; j < mods.length; j++) {
      const m = mods[j];
      const module_ = await db.module.create({
        data: {
          courseId: course.id,
          title: m.title,
          description: m.description,
          contentType: m.contentType,
          contentUrl: m.contentUrl || null,
          contentText: m.contentText || null,
          durationMin: m.durationMin,
          sequenceOrder: j + 1,
        },
      });
      if (m.quiz) {
        for (const q of m.quiz) {
          await db.quizQuestion.create({
            data: {
              moduleId: module_.id,
              question: q.q,
              options: JSON.stringify(q.opts),
              answer: q.ans,
              points: 1,
            },
          });
        }
      }
    }
  }
  console.log(`✅ Created ${courses.length} courses with modules & quizzes`);

  // ===== ENROLLMENTS =====
  const enrollData = [
    { studentIdx: 0, courseIdx: 0, progress: 100, status: "completed" },
    { studentIdx: 0, courseIdx: 1, progress: 65, status: "active" },
    { studentIdx: 1, courseIdx: 0, progress: 45, status: "active" },
    { studentIdx: 1, courseIdx: 2, progress: 100, status: "completed" },
    { studentIdx: 2, courseIdx: 1, progress: 80, status: "active" },
    { studentIdx: 2, courseIdx: 5, progress: 30, status: "active" },
    { studentIdx: 3, courseIdx: 2, progress: 100, status: "completed" },
    { studentIdx: 3, courseIdx: 3, progress: 50, status: "active" },
    { studentIdx: 4, courseIdx: 0, progress: 100, status: "completed" },
    { studentIdx: 4, courseIdx: 5, progress: 100, status: "completed" },
  ];

  for (const e of enrollData) {
    const student = students[e.studentIdx];
    const course = courses[e.courseIdx];
    const completedModules = Math.round(
      (e.progress / 100) * (modulesPerCourse[e.courseIdx]?.length || 0)
    );
    const enrollment = await db.enrollment.create({
      data: {
        userId: student.id,
        courseId: course.id,
        fullName: student.name,
        icEncrypted: student.icEncrypted!,
        icMasked: student.icMasked!,
        schoolName: student.institution!,
        progressPercent: e.progress,
        status: e.status,
        completedAt: e.status === "completed" ? new Date() : null,
      },
    });
    const mods = modulesPerCourse[e.courseIdx] || [];
    for (let k = 0; k < mods.length; k++) {
      await db.moduleProgress.create({
        data: {
          enrollmentId: enrollment.id,
          moduleId: (await db.module.findFirst({
            where: { courseId: course.id, sequenceOrder: k + 1 },
          }))!.id,
          completed: k < completedModules,
          completedAt: k < completedModules ? new Date() : null,
        },
      });
    }
    if (e.status === "completed") {
      const certNo = `ALAMIN-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;
      await db.certificate.create({
        data: {
          userId: student.id,
          courseId: course.id,
          type: "course",
          certificateNo: certNo,
          fullName: student.name,
          icMasked: student.icMasked!,
          schoolName: student.institution!,
          hours: course.durationHours,
        },
      });
    }
  }
  console.log(`✅ Created enrollments & certificates`);

  // ===== TRAINING SESSIONS =====
  const sessionData = [
    { title: "Bengkel Pedagogi Konstruktivisme", dateOffset: -90, hours: 8, trainerIdx: 0, location: "Al Amin Gombak", category: "Pedagogi", desc: "Bengkel intensif pendekatan konstruktivisme dalam P&P." },
    { title: "Latihan Asas Google Workspace", dateOffset: -75, hours: 6, trainerIdx: 1, location: "Al Amin Shah Alam", category: "ICT", desc: "Latihan praktikal Google Workspace untuk pendidik." },
    { title: "Forum Kepimpinan Guru", dateOffset: -60, hours: 4, trainerIdx: 2, location: "Al Amin HQ", category: "Kemahiran Insaniah", desc: "Perbincangan kepimpinan dan pengurusan guru." },
    { title: "Bengkel Pengurusan Bilik Darjah", dateOffset: -45, hours: 5, trainerIdx: 0, location: "Al Amin Cheras", category: "Pengurusan Bilik Darjah", desc: "Strategi PBPh positif dan pengurusan tingkah laku." },
    { title: "Simposium Teknologi Pendidikan", dateOffset: -30, hours: 8, trainerIdx: 1, location: "Al Amin HQ", category: "ICT", desc: "Simposium terkini teknologi pendidikan & AI." },
    { title: "Bengkel Pentaksiran Autentik", dateOffset: -20, hours: 6, trainerIdx: 0, location: "Al Amin Gombak", category: "Pedagogi", desc: "Pembinaan rubrik dan pentaksiran autentik." },
    { title: "Latihan Kecerdasan Emosi", dateOffset: -10, hours: 4, trainerIdx: 2, location: "Al Amin Cheras", category: "Kemahiran Insaniah", desc: "Membangun EQ guru untuk iklim positif." },
    { title: "Bengkel AI dalam P&P", dateOffset: -5, hours: 6, trainerIdx: 1, location: "Al Amin HQ", category: "ICT", desc: "Aplikasi AI dalam pengajaran dan pembelajaran." },
  ];

  const sessions = [];
  for (const s of sessionData) {
    const trainer = teachers[s.trainerIdx];
    const session = await db.trainingSession.create({
      data: {
        title: s.title,
        date: new Date(Date.now() + s.dateOffset * 86400000),
        hours: s.hours,
        trainerId: trainer.id,
        location: s.location,
        category: s.category,
        description: s.desc,
      },
    });
    sessions.push(session);

    // Attendance: random teachers attend various sessions
    for (const t of teachers) {
      const present = Math.random() > 0.25;
      await db.trainingAttendance.create({
        data: {
          sessionId: session.id,
          userId: t.id,
          hoursEarned: present ? s.hours : 0,
          attendanceStatus: present ? (Math.random() > 0.85 ? "late" : "present") : "absent",
        },
      });
      // Issue training certificate if present
      if (present) {
        const certNo = `ALAMIN-TR-${Date.now().toString(36).toUpperCase()}-${Math.random()
          .toString(36).slice(2, 8).toUpperCase()}`;
        await db.certificate.create({
          data: {
            userId: t.id,
            sessionId: session.id,
            type: "training",
            certificateNo: certNo,
            fullName: t.name,
            icMasked: t.icMasked || "XXXXXX-XX-XXXX",
            schoolName: t.institution!,
            hours: s.hours,
          },
        });
      }
    }
  }
  console.log(`✅ Created ${sessions.length} training sessions with attendance & certificates`);

  // ===== NOTIFICATIONS =====
  for (const t of teachers) {
    await db.notification.create({
      data: {
        userId: t.id,
        message: "Sijil latihan baharu telah diterbitkan. Sila semak bahagian Sijil.",
        type: "success",
      },
    });
    await db.notification.create({
      data: {
        userId: t.id,
        message: `Sasaran CPD tahunan: ${t.cpdTarget} jam. Teruskan usaha mencapai sasaran!`,
        type: "info",
      },
    });
  }
  for (const s of students) {
    await db.notification.create({
      data: {
        userId: s.id,
        message: "Selamat datang ke Al Amin LMS! Teroka kursus yang tersedia untuk anda.",
        type: "info",
      },
    });
  }
  console.log(`✅ Created notifications`);

  console.log("\n🎉 Seeding selesai!");
  console.log("\n📋 Akaun log masuk demo:");
  console.log("   Admin:   admin@alamin.edu.my / Admin@2026");
  console.log("   Guru:    siti.nur@alamin.edu.my / Guru@2026");
  console.log("   Pelajar: nurul.huda@student.alamin.edu.my / Pelajar@2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
