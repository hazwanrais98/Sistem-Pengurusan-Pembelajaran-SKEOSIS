# Al Amin LMS — Sistem Pengurusan Pembelajaran

> Learning Management System for **Al Amin Edu Oasis (Malaysia)** — a comprehensive platform for course management, teacher training (CPD) tracking, e-certificates, and AI-powered features.

Built with Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui, Prisma ORM, and z.ai (GLM) AI integration. Features a professional glassmorphism UI/UX.

---

## ✨ Features

### Pengurusan Pengguna & Pengesahan (User Management & Auth)
- JWT-based authentication with secure httpOnly cookies
- Role-Based Access Control (RBAC): **Admin**, **Guru (Teacher)**, **Pelajar (Student)**
- User registration with profile (name, position, institution, phone)
- Password hashing (scrypt) and account activation/deactivation

### Kursus & Modul Pembelajaran (Courses & Modules)
- Full CRUD for courses (Admin/Guru)
- Modules per course: video, PDF, slides, external links, text content, quizzes
- 4 categories: Pedagogi, ICT, Pengurusan Bilik Darjah, Kemahiran Insaniah
- Course catalog with search and category filtering
- Progress tracking per student

### Borang Pendaftaran Kursus (Course Registration Form)
- Mandatory fields: Full Name, IC Number (12-digit), School/Institution
- Malaysian IC validation (YYMMDD-PB-XXXX format)
- Duplicate registration detection (same IC + course)
- **PDPA Malaysia 2010 compliance**: IC numbers encrypted at rest (AES-256-GCM), masked display for non-admins

### Jam Latihan Guru (Teacher Training Hours / CPD)
- Training session records (date, hours, category, trainer, location)
- Cumulative CPD hours tracking with annual target
- Auto-generated e-certificates upon course/session completion
- PDF transcript download for teachers

### Papan Pemuka & Pelaporan (Dashboard & Reports)
- Role-based dashboards with analytics charts (line, pie, bar)
- Admin: total users, courses, training hours, enrollments trend, top courses
- Teacher: CPD progress, monthly hours, category breakdown
- Student: learning progress, completed courses, certificates
- Export reports as CSV / printable PDF

### Integrasi AI (z.ai — GLM)
- **Smart Course Recommendations** — AI suggests courses based on learning history
- **Auto Content Summary** — AI summarizes long module content into study notes
- **FAQ Chatbot Assistant** — GLM-powered chatbot to help users navigate the system

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4, shadcn/ui (New York), Framer Motion |
| Database | Prisma ORM + SQLite |
| Auth | JWT (jose), scrypt password hashing, AES-256-GCM IC encryption |
| AI | z.ai Web Dev SDK (GLM model) |
| Charts | Recharts |
| State | Zustand |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)
- A z.ai configuration (for AI features) — optional, system has fallbacks

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/hazwanrais98/Sistem-Pengurusan-Pembelajaran-SKEOSIS.git
cd Sistem-Pengurusan-Pembelajaran-SKEOSIS

# 2. Install dependencies
bun install
# or: npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your settings (JWT_SECRET, IC_ENCRYPTION_KEY should be changed for production)

# 4. Initialize the database
bun run db:push     # Create database schema
bun run db:seed     # Seed with demo data (users, courses, training sessions, etc.)

# 5. Start the development server
bun run dev
```

The application will be available at `http://localhost:3000`.

---

## 🔑 Demo Accounts

The seed script creates these test accounts:

| Role | Email | Password |
|------|-------|----------|
| Pentadbir (Admin) | admin@alamin.edu.my | Admin@2026 |
| Guru (Teacher) | siti.nur@alamin.edu.my | Guru@2026 |
| Guru (Teacher) | ahmad.fauzi@alamin.edu.my | Guru@2026 |
| Guru (Teacher) | fatimah.z@alamin.edu.my | Guru@2026 |
| Pelajar (Student) | nurul.huda@student.alamin.edu.my | Pelajar@2026 |
| Pelajar (Student) | muhd.ali@student.alamin.edu.my | Pelajar@2026 |

---

## 📁 Project Structure

```
├── prisma/
│   ├── schema.prisma          # Database schema (10 models)
│   └── seed.ts                # Database seeding script
├── src/
│   ├── app/
│   │   ├── api/               # REST API routes (auth, courses, enrollments, etc.)
│   │   ├── globals.css        # Glassmorphism styles & theme
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Main page (auth + app shell)
│   ├── components/
│   │   ├── lms/               # LMS components (auth, app-shell, ai-chatbot)
│   │   │   └── views/         # View components (dashboard, courses, etc.)
│   │   └── ui/                # shadcn/ui components
│   ├── lib/
│   │   ├── api.ts             # API client & types
│   │   ├── auth.ts            # JWT, password hashing, IC encryption
│   │   ├── db.ts              # Prisma client
│   │   └── utils.ts           # Utilities
│   ├── store/
│   │   └── useApp.ts          # Zustand store
│   └── hooks/
└── package.json
```

---

## 📊 Database Schema

10 models covering all PRD requirements:

- **User** — admin/teacher/student with roles, CPD targets
- **Course** — title, category, level, duration, status
- **Module** — course content (video/pdf/slides/quiz/text)
- **QuizQuestion** — questions with options and answers
- **Enrollment** — course registration with IC (encrypted) & school name
- **ModuleProgress** — per-module completion tracking
- **TrainingSession** — CPD training events
- **TrainingAttendance** — teacher attendance records
- **Certificate** — auto-generated e-certificates (course & training)
- **QuizResult** — quiz attempt scores
- **Notification** — user notifications

---

## 🔒 Security & PDPA Compliance

- **Password Hashing**: scrypt with random salt
- **Session Management**: JWT in httpOnly cookies (7-day expiry)
- **IC Encryption**: AES-256-GCM encryption at rest
- **IC Masking**: Non-admin users see masked IC (e.g., `990101-XX-XXXX`)
- **Access Control**: Role-based API authorization
- **PDPA Malaysia 2010**: IC data encrypted, access-controlled, with privacy notice on registration forms

---

## 🎨 UI/UX

- **Glassmorphism**: Frosted glass cards with backdrop blur
- **Gradient Background**: Animated mesh gradient (emerald/teal/amber palette)
- **Responsive**: Mobile-first design (mobile, tablet, desktop)
- **Animations**: Framer Motion transitions
- **Accessibility**: Semantic HTML, ARIA labels, keyboard navigation
- **Bahasa Malaysia**: Primary UI language (with English technical terms)

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start development server (port 3000) |
| `bun run build` | Build for production |
| `bun run start` | Start production server |
| `bun run lint` | Run ESLint |
| `bun run db:push` | Push Prisma schema to database |
| `bun run db:generate` | Generate Prisma client |
| `bun run db:seed` | Seed database with demo data |
| `bun run db:reset` | Reset database (migrations) |

---

## 🤖 AI Features Setup (Optional)

The AI features (chatbot, recommendations, summaries) use the `z-ai-web-dev-sdk`. To enable full AI functionality, create a `.z-ai-config` file in the project root:

```json
{
  "baseUrl": "YOUR_ZAI_API_BASE_URL/v1",
  "apiKey": "YOUR_ZAI_API_KEY"
}
```

If the config is missing, the system gracefully falls back to predefined responses.

---

## 📄 License

This project is developed for **Al Amin Edu Oasis**, Malaysia.

---

## 👥 Stakeholders

- **Al Amin Edu Oasis** — Organization
- **Pentadbir Sistem** — Full system access & management
- **Guru / Pendidik** — Course access & CPD tracking
- **Peserta / Pelajar** — Course enrollment & learning
- **Pengurusan** — Analytics & reporting dashboard
