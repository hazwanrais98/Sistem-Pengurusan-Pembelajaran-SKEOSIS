"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, BookOpen, GraduationCap, Award, Clock, TrendingUp,
  Calendar, CheckCircle2, PlayCircle, Sparkles, ArrowRight, Target, BarChart3
} from "lucide-react";
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line } from "recharts";
import { apiGet, formatDate, roleLabel, type User, type Enrollment, type Certificate, type TrainingSession } from "@/lib/api";
import { useApp } from "@/store/useApp";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CHART_COLORS = ["oklch(0.52 0.13 162)", "oklch(0.72 0.15 75)", "oklch(0.6 0.13 200)", "oklch(0.65 0.18 145)", "oklch(0.55 0.2 30)"];

// Explicit color class maps (Tailwind needs literal class names)
const STAT_COLORS: Record<string, { bg: string; text: string }> = {
  primary: { bg: "bg-primary/10", text: "text-primary" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" },
  rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
};

const CAT_COLORS: Record<string, { bg: string; text: string }> = {
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
  rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
  teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" },
  slate: { bg: "bg-slate-500/10", text: "text-slate-600 dark:text-slate-400" },
};

import { categoryColor } from "@/lib/api";

function catClass(category: string) {
  return CAT_COLORS[categoryColor(category)] || CAT_COLORS.slate;
}

interface AdminData {
  stats: {
    totalUsers: number; totalTeachers: number; totalStudents: number;
    totalCourses: number; activeCourses: number; totalEnrollments: number;
    totalSessions: number; totalCertificates: number; totalTrainingHours: number;
  };
  coursesByCategory: { category: string; _count: number }[];
  monthlyEnrollments: { month: string; count: number }[];
  topCourses: { id: string; title: string; enrollments: number }[];
  hoursByCategory: { category: string; hours: number }[];
  recentUsers: { id: string; name: string; email: string; role: string; institution: string | null; createdAt: string }[];
}

interface TeacherData {
  stats: {
    enrolledCourses: number; completedCourses: number; totalTrainingHours: number;
    cpdTarget: number; cpdProgress: number; certificates: number; conductedSessions: number;
  };
  enrollments: (Enrollment & { course: { id: string; title: string; category: string; durationHours: number } })[];
  attendance: { hoursEarned: number; session: { id: string; title: string; date: string; hours: number; category: string; location: string } }[];
  certificates: Certificate[];
  conductedSessions: TrainingSession[];
  hoursByCategory: { category: string; hours: number }[];
  monthlyHours: { month: string; hours: number }[];
}

interface StudentData {
  stats: {
    enrolledCourses: number; completedCourses: number; inProgress: number;
    certificates: number; avgProgress: number; totalLearningHours: number;
  };
  enrollments: (Enrollment & { course: { id: string; title: string; category: string; durationHours: number; level: string } })[];
  certificates: Certificate[];
}

function StatCard({ icon: Icon, label, value, sublabel, color = "primary", delay = 0 }: {
  icon: typeof Users; label: string; value: string | number; sublabel?: string; color?: string; delay?: number;
}) {
  const c = STAT_COLORS[color] || STAT_COLORS.primary;
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="glass p-5 hover:shadow-lg transition-shadow border-white/40 dark:border-white/10">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
          </div>
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", c.bg)}>
            <Icon className={cn("w-5 h-5", c.text)} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

const tooltipStyle = { background: "rgba(255,255,255,0.92)", border: "1px solid rgba(0,0,0,0.1)", borderRadius: 12, fontSize: 12 };

export function DashboardView() {
  const { user, setView, openCourse } = useApp() as { user: User; setView: (v: never) => void; openCourse: (id: string) => void };
  const [data, setData] = useState<AdminData | TeacherData | StudentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<AdminData | TeacherData | StudentData>("/api/dashboard")
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (<div key={i} className="h-28 glass rounded-2xl shimmer" />))}
      </div>
    );
  }

  // ===== ADMIN DASHBOARD =====
  if (user.role === "admin") {
    const d = data as AdminData;
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Selamat datang, {user.name.split(" ")[0]}! 👋</h1>
            <p className="text-muted-foreground text-sm">Ringkasan keseluruhan sistem Al Amin LMS</p>
          </div>
          <Button onClick={() => setView("admin-reports" as never)} variant="outline" className="glass">
            <BarChart3 className="w-4 h-4" /> Lihat Laporan
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Jumlah Pengguna" value={d.stats.totalUsers} sublabel={`${d.stats.totalTeachers} guru · ${d.stats.totalStudents} pelajar`} delay={0} />
          <StatCard icon={BookOpen} label="Kursus Aktif" value={d.stats.activeCourses} sublabel={`${d.stats.totalCourses} jumlah kursus`} color="amber" delay={0.05} />
          <StatCard icon={Clock} label="Jam Latihan" value={d.stats.totalTrainingHours} sublabel="jam terkumpul" color="teal" delay={0.1} />
          <StatCard icon={Award} label="Sijil Diterbitkan" value={d.stats.totalCertificates} sublabel={`${d.stats.totalSessions} sesi latihan`} color="rose" delay={0.15} />
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" /> Pendaftaran Kursus (6 Bulan)</h3>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={d.monthlyEnrollments}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0 0 / 0.1)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="count" stroke="oklch(0.52 0.13 162)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><BookOpen className="w-4 h-4 text-primary" /> Kursus mengikut Kategori</h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={d.coursesByCategory.map((c) => ({ name: c.category, value: c._count }))} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={45}>
                  {d.coursesByCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {d.coursesByCategory.map((c, i) => (
                <span key={c.category} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  {c.category} ({c._count})
                </span>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4">Kursus Teratas (Pendaftaran)</h3>
            <div className="space-y-3">
              {d.topCourses.map((c, i) => (
                <div key={c.id} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</div>
                  <p className="flex-1 text-sm font-medium truncate">{c.title}</p>
                  <Badge variant="secondary">{c.enrollments} pelajar</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Users className="w-4 h-4 text-primary" /> Pengguna Baharu</h3>
            <div className="space-y-3">
              {d.recentUsers.map((u) => (
                <div key={u.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {u.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{u.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.institution || "-"}</p>
                  </div>
                  <Badge variant="outline">{roleLabel(u.role)}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-4">Jam Latihan mengikut Kategori</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={d.hoursByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0 0 / 0.1)" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="hours" fill="oklch(0.52 0.13 162)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    );
  }

  // ===== TEACHER DASHBOARD =====
  if (user.role === "teacher") {
    const d = data as TeacherData;
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold">Selamat datang, {user.name.split(" ")[0]}! 👋</h1>
          <p className="text-muted-foreground text-sm">Pembangunan profesional berterusan (CPD) anda</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Target} label="Jam CPD" value={d.stats.totalTrainingHours} sublabel={`Sasaran: ${d.stats.cpdTarget} jam`} delay={0} />
          <StatCard icon={BookOpen} label="Kursus Didendaftar" value={d.stats.enrolledCourses} sublabel={`${d.stats.completedCourses} selesai`} color="amber" delay={0.05} />
          <StatCard icon={Award} label="Sijil Diperoleh" value={d.stats.certificates} color="rose" delay={0.1} />
          <StatCard icon={Calendar} label="Sesi Dijalankan" value={d.stats.conductedSessions} sublabel="sebagai pelatih" color="teal" delay={0.15} />
        </div>

        <Card className="glass p-6 border-white/40 dark:border-white/10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="font-semibold text-lg">Pencapaian CPD Tahunan</h3>
              <p className="text-sm text-muted-foreground">Sasaran jam latihan tahunan anda</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-gradient">{d.stats.cpdProgress}%</p>
              <p className="text-xs text-muted-foreground">{d.stats.totalTrainingHours} / {d.stats.cpdTarget} jam</p>
            </div>
          </div>
          <Progress value={d.stats.cpdProgress} className="h-3" />
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>0 jam</span>
            <span>{d.stats.cpdProgress >= 100 ? "🎉 Sasaran tercapai!" : `${Math.max(0, d.stats.cpdTarget - d.stats.totalTrainingHours)} jam lagi`}</span>
            <span>{d.stats.cpdTarget} jam</span>
          </div>
        </Card>

        <div className="grid lg:grid-cols-2 gap-4">
          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Jam Latihan Bulanan</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.monthlyHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0 0 / 0.1)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="hours" fill="oklch(0.52 0.13 162)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <h3 className="font-semibold mb-4">Jam mengikut Kategori</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={d.hoursByCategory} dataKey="hours" nameKey="category" cx="50%" cy="50%" outerRadius={90} innerRadius={45}>
                  {d.hoursByCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Kursus Saya</h3>
            <Button variant="ghost" size="sm" onClick={() => setView("courses" as never)}>Terokai Kursus <ArrowRight className="w-4 h-4 ml-1" /></Button>
          </div>
          <div className="space-y-3">
            {d.enrollments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Belum mendaftar kursus. <button onClick={() => setView("courses" as never)} className="text-primary underline">Terokai sekarang</button></p>
            ) : d.enrollments.slice(0, 5).map((e) => {
              const cc = catClass(e.course.category);
              return (
                <button key={e.id} onClick={() => openCourse(e.course.id)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors text-left">
                  <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", cc.bg)}>
                    {e.status === "completed" ? <CheckCircle2 className={cn("w-5 h-5", cc.text)} /> : <PlayCircle className={cn("w-5 h-5", cc.text)} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{e.course.title}</p>
                    <p className="text-xs text-muted-foreground">{e.course.category} · {e.course.durationHours} jam</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Progress value={e.progressPercent} className="w-20 h-2" />
                    <p className="text-[10px] text-muted-foreground mt-1">{e.progressPercent}%</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  // ===== STUDENT DASHBOARD =====
  const d = data as StudentData;
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Selamat datang, {user.name.split(" ")[0]}! 🎓</h1>
          <p className="text-muted-foreground text-sm">Teruskan pembelajaran anda hari ini</p>
        </div>
        <Button onClick={() => setView("courses" as never)} className="glass"><BookOpen className="w-4 h-4" /> Terokai Kursus</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={GraduationCap} label="Kursus Aktif" value={d.stats.inProgress} sublabel={`${d.stats.enrolledCourses} jumlah`} delay={0} />
        <StatCard icon={CheckCircle2} label="Kursus Selesai" value={d.stats.completedCourses} color="teal" delay={0.05} />
        <StatCard icon={Award} label="Sijil Diperoleh" value={d.stats.certificates} color="amber" delay={0.1} />
        <StatCard icon={Clock} label="Jam Pembelajaran" value={d.stats.totalLearningHours} sublabel="jam terkumpul" color="rose" delay={0.15} />
      </div>

      <Card className="glass p-5 border-white/40 dark:border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><PlayCircle className="w-4 h-4 text-primary" /> Teruskan Pembelajaran</h3>
          <Button variant="ghost" size="sm" onClick={() => setView("my-learning" as never)}>Semua <ArrowRight className="w-4 h-4 ml-1" /></Button>
        </div>
        <div className="space-y-3">
          {d.enrollments.filter((e) => e.status === "active").length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground mb-3">Anda tiada kursus sedang berjalan.</p>
              <Button size="sm" onClick={() => setView("courses" as never)}><Sparkles className="w-4 h-4" /> Mula Belajar</Button>
            </div>
          ) : d.enrollments.filter((e) => e.status === "active").slice(0, 4).map((e) => {
            const cc = catClass(e.course.category);
            return (
              <button key={e.id} onClick={() => openCourse(e.course.id)} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors text-left">
                <div className={cn("w-11 h-11 rounded-lg flex items-center justify-center shrink-0", cc.bg)}>
                  <BookOpen className={cn("w-5 h-5", cc.text)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{e.course.title}</p>
                  <p className="text-xs text-muted-foreground">{e.course.category} · {e.course.level}</p>
                  <Progress value={e.progressPercent} className="w-full h-1.5 mt-1.5" />
                </div>
                <span className="text-sm font-bold text-primary shrink-0">{e.progressPercent}%</span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Kursus Selesai</h3>
          <div className="space-y-3">
            {d.enrollments.filter((e) => e.status === "completed").length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Belum ada kursus selesai</p>
            ) : d.enrollments.filter((e) => e.status === "completed").map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{e.course.title}</p>
                  <p className="text-xs text-muted-foreground">{e.course.durationHours} jam · {formatDate(e.completedAt || e.enrolledAt)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setView("certificates" as never)}>Sijil</Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="glass-strong p-5 border-primary/20 relative overflow-hidden">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold">Cadangan Kursus AI</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Biarkan AI GLM mencadangkan kursus yang sesuai untuk anda berdasarkan sejarah pembelajaran.</p>
            <Button onClick={() => setView("ai-recommend" as never)} className="w-full"><Sparkles className="w-4 h-4" /> Dapatkan Cadangan</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
