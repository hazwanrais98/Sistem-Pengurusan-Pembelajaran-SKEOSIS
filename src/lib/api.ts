// API client helper for Al Amin LMS
export async function api<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Ralat ${res.status}`);
  }
  return data as T;
}

export const apiGet = <T = unknown>(path: string) => api<T>(path);
export const apiPost = <T = unknown>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
export const apiPatch = <T = unknown>(path: string, body?: unknown) =>
  api<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
export const apiPut = <T = unknown>(path: string, body?: unknown) =>
  api<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined });
export const apiDelete = <T = unknown>(path: string) =>
  api<T>(path, { method: "DELETE" });

export type UserRole = "admin" | "teacher" | "student";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  position?: string | null;
  institution?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  icMasked?: string | null;
  cpdTarget: number;
  status: string;
  bio?: string | null;
  createdAt?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  durationHours: number;
  status: string;
  thumbnailUrl?: string | null;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  _count?: { modules: number; enrollments: number };
  creator?: { name: string };
  enrollment?: { progressPercent: number; status: string } | null;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  contentType: string;
  contentUrl?: string | null;
  contentText?: string | null;
  durationMin: number;
  sequenceOrder: number;
  _count?: { quizQuestions: number };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer?: number;
  points?: number;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  fullName: string;
  icMasked: string;
  icDisplay?: string;
  schoolName: string;
  progressPercent: number;
  status: string;
  enrolledAt: string;
  completedAt?: string | null;
  user?: { id: string; name: string; email: string; institution: string | null; role: string };
  course?: { id: string; title: string; category: string; durationHours: number };
}

export interface TrainingSession {
  id: string;
  title: string;
  date: string;
  hours: number;
  trainerId?: string | null;
  location: string;
  category: string;
  description?: string | null;
  trainer?: { name: string; position?: string | null; institution?: string | null };
  _count?: { attendance: number };
}

export interface Certificate {
  id: string;
  userId: string;
  courseId?: string | null;
  sessionId?: string | null;
  type: string;
  certificateNo: string;
  issuedDate: string;
  fullName: string;
  icMasked: string;
  schoolName: string;
  hours: number;
  course?: { title: string; category: string } | null;
  session?: { title: string; category: string; date: string; location: string } | null;
  user?: { id: string; name: string; email: string; institution: string | null };
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export const CATEGORIES = [
  "Pedagogi",
  "ICT",
  "Pengurusan Bilik Darjah",
  "Kemahiran Insaniah",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Pedagogi: "emerald",
  ICT: "amber",
  "Pengurusan Bilik Darjah": "rose",
  "Kemahiran Insaniah": "teal",
};

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] || "slate";
}

// Explicit Tailwind class maps (do NOT use dynamic class names like `bg-${color}`)
export const CAT_CLASS: Record<string, { bg: string; text: string; border: string; solid: string }> = {
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-500/30", solid: "bg-emerald-500 text-white" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", border: "border-amber-500/30", solid: "bg-amber-500 text-white" },
  rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", border: "border-rose-500/30", solid: "bg-rose-500 text-white" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400", border: "border-teal-500/30", solid: "bg-teal-500 text-white" },
  slate: { bg: "bg-slate-500/10", text: "text-slate-600 dark:text-slate-400", border: "border-slate-500/30", solid: "bg-slate-500 text-white" },
};

export function catClass(category: string) {
  return CAT_CLASS[categoryColor(category)] || CAT_CLASS.slate;
}

export const STAT_CLASS: Record<string, { bg: string; text: string }> = {
  primary: { bg: "bg-primary/10", text: "text-primary" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" },
  rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
};

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ms-MY", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} minit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return formatDate(d);
}

// Role labels in Bahasa Malaysia
export const roleLabel = (role: string): string => {
  switch (role) {
    case "admin": return "Pentadbir";
    case "teacher": return "Guru";
    case "student": return "Pelajar";
    default: return role;
  }
};
