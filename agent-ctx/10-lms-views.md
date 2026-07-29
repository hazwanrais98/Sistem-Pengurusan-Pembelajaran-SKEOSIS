# Task ID: 10 — LMS Views (courses, course-detail, my-learning)

**Agent**: Subagent 10 (LMS Views Builder)
**Task**: Build 3 view components — courses list, course detail (with registration form + quiz + module viewer), and my-learning.

## Work Log

### Files created (all under `/home/z/my-project/src/components/lms/views/`)

1. **`courses.tsx`** — `CoursesView` (default export)
   - Fetches published courses via `apiGet<{ courses: Course[] }>("/api/courses")`
   - Search input (filters by title/description) + category filter buttons (Pedagogi, ICT, Pengurusan Bilik Darjah, Kemahiran Insaniah, Semua)
   - Responsive grid: 1 col mobile, 2 col tablet, 3 col desktop of glass cards
   - Each course card shows: category badge (using `catClass()`), level/duration, description (line-clamped), module count, enrollment count, enrollment status badge (progress % or "Selesai" with checkmark)
   - Click card → `openCourse(course.id)` from store
   - Empty state with reset filter CTA
   - Loading skeleton state
   - Results count + reset penapis button
   - Motion animation on cards (stagger)

2. **`course-detail.tsx`** — `CourseDetailView` (default export)
   - Gets `selectedCourseId` from `useApp()`; fetches `/api/courses/${selectedCourseId}`
   - Layout: left col (2/3) = modules list + content viewer; right col (1/3) = sticky sidebar
   - **Course header card** (glass-strong): category badge, level, duration, creator name, progress % if enrolled
   - **Sidebar (glass)**: description, modules count, duration, enrollment count, instructor, tags; if enrolled → progress bar + status badge; if NOT enrolled → "Daftar Kursus" button
   - **Registration form dialog**: Nama Penuh (prefilled), No. Kad Pengenalan (12-digit, formatted YYMMDD-PB-XXXX, with validation message), Nama Sekolah (prefilled). PDPA notice (AES-256 encryption mentioned). Submit → POST `/api/enrollments` with `{courseId, fullName, icNumber, schoolName}`. Handles 409 duplicate IC error with custom toast. On success → toast + refetch.
   - **Modules list**: scrollable list (max-h-28rem), each item shows sequence number, title, content type icon (video=PlayCircle, pdf=FileText, slides=Presentation, link=ExternalLink, quiz=HelpCircle, text=FileText), duration, completed checkmark. Locked for non-enrolled users.
   - **Module content viewer**: text → render contentText in prose div; video → YouTube iframe embed (auto-detected) or external link button; pdf/slides/link → button to open contentUrl; quiz → render QuizModule component
   - **Quiz component**: fetches `/api/modules/${moduleId}` for questions, radio options, submit POST `/api/quiz/submit` with `{moduleId, answers}`, shows score result with pass/fail (60% pass), correct/wrong option highlighting, "Cuba Semula" button on fail
   - **Mark module complete**: for non-quiz modules, "Tandai Selesai" button PATCHes `/api/enrollments/${enrollment.id}` with `{moduleId, completed:true}`
   - **Admin access**: bypasses enrollment check; shows admin notice in sidebar; passes `readOnly` to quiz (no submit button)
   - "Kembali" button at top → `setView("courses")`
   - Refresh button to re-fetch

3. **`my-learning.tsx`** — `MyLearningView` (default export)
   - Fetches own enrollments via `apiGet<{ enrollments }>("/api/enrollments")`
   - Summary stats cards: Total, Active, Completed
   - Tabs: "Sedang Berjalan" (active) / "Selesai" (completed) with count badges
   - Course cards: category badge, status badge, title, duration/level, progress bar, enrollment/completion date
   - Click → `openCourse(course.id)`
   - Empty states: active tab → CTA to browse courses; completed tab → CTA to view active
   - AI recommendation CTA at bottom → navigates to "ai-recommend" view

### Shared conventions followed
- All `"use client"` components
- Bahasa Malaysia UI text throughout
- Glassmorphism: `className="glass"` / `glass-strong` on cards
- `catClass(category)` used for category colors (NO dynamic Tailwind classes)
- Long lists use `max-h-96 overflow-y-auto scroll-area-styled`
- Container `<div className="space-y-6 max-w-7xl mx-auto">`
- Framer Motion for subtle entrance animations
- Toast notifications (sonner) for all user feedback
- Loading skeletons + error states everywhere
- Mobile-first responsive (grid breakpoints: grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- `setView(... as never)` cast to satisfy ViewKey union type

### Lint cleanup notes
- Hit `react-hooks/set-state-in-effect` errors on all 3 files initially
- Fix: removed synchronous `setLoading(true)` / `setError(null)` from effect bodies (initial state values already correct)
- For course-detail: removed sync setState from `fetchDetail` useCallback body; moved `setLoading(true)` into the manual refresh click handler instead
- All 3 of my files now pass ESLint cleanly. Other lint errors (auth.ts require imports, admin-reports set-state) belong to other agents' files.

## Stage Summary

All 3 view components built, compiled successfully, and lint-clean. The views integrate with:
- Existing API routes (`/api/courses`, `/api/courses/:id`, `/api/modules/:id`, `/api/enrollments`, `/api/quiz/submit`)
- Shared `apiGet/apiPost/apiPatch` client from `@/lib/api`
- `useApp` Zustand store for navigation (`openCourse`, `setView`, `selectedCourseId`)
- shadcn/ui component library (Button, Card, Dialog, RadioGroup, Progress, Tabs, etc.)
- Glassmorphism + emerald/teal palette from globals.css
- Bahasa Malaysia UI text

Demo accounts to test:
- admin@alamin.edu.my / Admin@2026 (admin: see all courses, no enrollment needed)
- siti.nur@alamin.edu.my / Guru@2026 (teacher: enrolled courses appear in my-learning)
- nurul.huda@student.alamin.edu.my / Pelajar@2026 (student)

Key user flows now functional:
1. Browse → click course → view detail → register via dialog → start learning
2. Mark modules complete → progress updates → certificate auto-issued on 100%
3. Quiz flow: answer → submit → see score → retake if failed
4. My-learning tabs show active vs completed courses
