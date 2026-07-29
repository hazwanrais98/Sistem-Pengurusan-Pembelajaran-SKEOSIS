"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3, Users, BookOpen, Calendar, Award, Download,
  FileText, TrendingUp, Clock, Target, ChevronRight, School,
} from "lucide-react";
import {
  BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import {
  apiGet, catClass, formatDate, CATEGORIES, type Course,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const CHART_COLORS = [
  "oklch(0.52 0.13 162)", "oklch(0.72 0.15 75)", "oklch(0.6 0.13 200)",
  "oklch(0.65 0.18 145)", "oklch(0.55 0.2 30)",
];
const tooltipStyle = {
  background: "rgba(255,255,255,0.92)",
  border: "1px solid rgba(0,0,0,0.1)",
  borderRadius: 12,
  fontSize: 12,
};

// ===== CSV helper =====
function exportCSV(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) {
    toast.error("Tiada data untuk dieksport");
    return;
  }
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");
  // Prepend BOM for Excel UTF-8 compatibility
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`CSV dieksport: ${filename}`);
}

// ===== PDF / Print helper =====
function exportPDF(title: string, headers: string[], rows: (string | number)[][]) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    toast.error("Sila benarkan popup untuk eksport PDF");
    return;
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
  <style>
    body { font-family: -apple-system, system-ui, sans-serif; padding: 32px; color: #1a2e2a; }
    h1 { color: #2c7a6e; margin-bottom: 4px; }
    .meta { color: #666; font-size: 12px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #f0f9f6; padding: 8px 10px; text-align: left; border-bottom: 2px solid #2c7a6e; font-weight: 600; }
    td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; }
    tr:nth-child(even) td { background: #fafafa; }
    .footer { margin-top: 24px; font-size: 11px; color: #888; text-align: center; }
  </style></head><body>
  <h1>Al Amin LMS — ${title}</h1>
  <div class="meta">Dijana pada ${new Date().toLocaleString("ms-MY")} · Al Amin Edu Oasis</div>
  <table>
    <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
    <tbody>
      ${rows.map((r) => `<tr>${r.map((c) => `<td>${String(c ?? "")}</td>`).join("")}</tr>`).join("")}
    </tbody>
  </table>
  <div class="footer">© ${new Date().getFullYear()} Al Amin Edu Oasis — Laporan rasmi sistem</div>
  </body></html>`;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

// ===== Stat card =====
function StatCard({ icon: Icon, label, value, sublabel, color, delay }: {
  icon: typeof Users; label: string; value: number | string; sublabel?: string; color: string; delay: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="glass p-5 border-white/40 dark:border-white/10">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
          </div>
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", color)}>
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

// ===== Overview tab =====
interface OverviewData {
  overview: {
    users: number;
    courses: number;
    sessions: number;
    enrollments: number;
  };
}

function OverviewTab() {
  const [data, setData] = useState<OverviewData["overview"] | null>(null);
  const [coursesByCat, setCoursesByCat] = useState<{ category: string; _count: number }[]>([]);
  const [enrollmentTrend, setEnrollmentTrend] = useState<{ month: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiGet<OverviewData>("/api/reports?type=overview"),
      apiGet<{ courses: Course[] }>("/api/courses"),
    ])
      .then(([rep, cRes]) => {
        setData(rep.overview);
        // Build courses by category from list
        const catCounts = CATEGORIES.map((cat) => ({
          category: cat,
          _count: cRes.courses.filter((c) => c.category === cat).length,
        })).filter((c) => c._count > 0);
        setCoursesByCat(catCounts);
        // Build enrollment trend (last 6 months from course createdAt + enrollments count)
        const months: { month: string; count: number }[] = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const label = d.toLocaleString("ms-MY", { month: "short" });
          const count = cRes.courses
            .filter((c) => {
              const cd = new Date(c.createdAt);
              return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear();
            })
            .reduce((s, c) => s + (c._count?.enrollments || 0), 0);
          months.push({ month: label, count });
        }
        setEnrollmentTrend(months);
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <div className="grid lg:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Jumlah Pengguna" value={data.users} color="bg-primary/10" delay={0} />
        <StatCard icon={BookOpen} label="Kursus Diterbitkan" value={data.courses} color="bg-amber-500/10" delay={0.05} />
        <StatCard icon={Calendar} label="Sesi Latihan" value={data.sessions} color="bg-teal-500/10" delay={0.1} />
        <StatCard icon={Award} label="Pendaftaran Kursus" value={data.enrollments} color="bg-rose-500/10" delay={0.15} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Trend Pendaftaran (6 Bulan)
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={enrollmentTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0 0 / 0.1)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Pendaftaran" fill="oklch(0.52 0.13 162)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" /> Kursus mengikut Kategori
          </h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={coursesByCat}
                dataKey="_count"
                nameKey="category"
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={45}
                label={(e: { category: string; _count: number }) => `${e._count}`}
              >
                {coursesByCat.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 justify-center mt-2">
            {coursesByCat.map((c, i) => (
              <span key={c.category} className="flex items-center gap-1.5 text-xs">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                {c.category} ({c._count})
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ===== Training Hours tab =====
interface TeacherHours {
  id: string;
  name: string;
  email: string;
  institution: string | null;
  position: string | null;
  cpdTarget: number;
  totalHours: number;
  sessionsAttended: number;
  cpdProgress: number;
  sessions: { title: string; date: string; hours: number; category: string }[];
}

function TrainingHoursTab() {
  const [teachers, setTeachers] = useState<TeacherHours[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiGet<{ teachers: TeacherHours[] }>("/api/reports?type=training-hours")
      .then((res) => { if (!cancelled) setTeachers(res.teachers); })
      .catch((e: Error) => { if (!cancelled) toast.error(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleExportCSV = () => {
    const rows = teachers.map((t) => ({
      "Nama": t.name,
      "Institusi": t.institution || "-",
      "Jawatan": t.position || "-",
      "Sesi Dihadiri": t.sessionsAttended,
      "Jam Latihan": t.totalHours,
      "Sasaran CPD": t.cpdTarget,
      "Pencapaian (%)": t.cpdProgress,
    }));
    exportCSV(`jam-latihan-guru-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
      </div>
    );
  }

  if (teachers.length === 0) {
    return (
      <Card className="glass p-12 text-center border-white/40 dark:border-white/10">
        <Users className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
        <p className="text-sm text-muted-foreground">Tiada data guru dijumpai</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleExportCSV} variant="outline" className="glass">
          <Download className="w-4 h-4" /> Eksport CSV
        </Button>
      </div>

      <Card className="glass border-white/40 dark:border-white/10">
        <div className="max-h-[600px] overflow-y-auto scroll-area-styled">
          <Table>
            <TableHeader className="sticky top-0 bg-background/80 backdrop-blur z-10">
              <TableRow>
                <TableHead>Guru</TableHead>
                <TableHead className="hidden md:table-cell">Institusi</TableHead>
                <TableHead className="text-center">Sesi</TableHead>
                <TableHead className="text-center">Jam</TableHead>
                <TableHead className="hidden lg:table-cell">Sasaran CPD</TableHead>
                <TableHead className="min-w-[160px]">Pencapaian CPD</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.map((t, i) => {
                const progress = Math.min(100, t.cpdProgress);
                const isComplete = progress >= 100;
                return (
                  <motion.tr
                    key={t.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                          {t.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{t.name}</p>
                          <p className="text-xs text-muted-foreground truncate md:hidden">{t.institution || "-"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm">
                      <span className="flex items-center gap-1">
                        <School className="w-3.5 h-3.5 text-muted-foreground" />
                        {t.institution || "-"}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{t.sessionsAttended}</Badge>
                    </TableCell>
                    <TableCell className="text-center font-semibold">{t.totalHours}j</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{t.cpdTarget}j</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Progress value={progress} className="h-2 flex-1" />
                          <span className={cn(
                            "text-xs font-semibold w-10 text-right",
                            isComplete ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                          )}>{progress}%</span>
                        </div>
                        {isComplete ? (
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Award className="w-3 h-3" /> Sasaran tercapai
                          </p>
                        ) : (
                          <p className="text-[10px] text-muted-foreground">
                            {Math.max(0, t.cpdTarget - t.totalHours)} jam lagi
                          </p>
                        )}
                      </div>
                    </TableCell>
                  </motion.tr>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}

// ===== Course Participants tab =====
interface Participant {
  fullName: string;
  icNumber: string;
  schoolName: string;
  email: string;
  phone: string | null;
  progressPercent: number;
  status: string;
  enrolledAt: string;
}

function CourseParticipantsTab() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [participants, setParticipants] = useState<Participant[] | null>(null);
  const [courseInfo, setCourseInfo] = useState<{ title: string; category: string; durationHours: number } | null>(null);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [lastLoadedId, setLastLoadedId] = useState<string>("");
  // Derived loading state — true when an id is selected but data not yet loaded for it
  const loadingParticipants = !!selectedId && lastLoadedId !== selectedId;

  useEffect(() => {
    apiGet<{ courses: Course[] }>("/api/courses")
      .then((res) => {
        setCourses(res.courses);
        if (res.courses.length > 0) setSelectedId(res.courses[0].id);
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoadingCourses(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    apiGet<{ course: { title: string; category: string; durationHours: number } | null; participants: Participant[] }>(
      `/api/reports?type=course-participants&courseId=${selectedId}`
    )
      .then((res) => {
        if (cancelled) return;
        setParticipants(res.participants);
        setCourseInfo(res.course);
        setLastLoadedId(selectedId);
      })
      .catch((e: Error) => { if (!cancelled) toast.error(e.message); });
    return () => { cancelled = true; };
  }, [selectedId]);

  const handleExportCSV = () => {
    if (!participants || participants.length === 0) {
      toast.error("Tiada peserta untuk dieksport");
      return;
    }
    const rows = participants.map((p) => ({
      "Nama Penuh": p.fullName,
      "No. KP": p.icNumber,
      "Sekolah / Institusi": p.schoolName,
      "E-mel": p.email,
      "Telefon": p.phone || "-",
      "Kemajuan (%)": p.progressPercent,
      "Status": p.status,
      "Tarikh Daftar": formatDate(p.enrolledAt),
    }));
    const slug = (courseInfo?.title || "kursus").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    exportCSV(`peserta-${slug}.csv`, rows);
  };

  const handleExportPDF = () => {
    if (!participants || participants.length === 0) {
      toast.error("Tiada peserta untuk dieksport");
      return;
    }
    const headers = ["Bil", "Nama Penuh", "No. KP", "Sekolah / Institusi", "E-mel", "Telefon", "Kemajuan", "Status", "Tarikh Daftar"];
    const rows = participants.map((p, i) => [
      i + 1,
      p.fullName,
      p.icNumber,
      p.schoolName,
      p.email,
      p.phone || "-",
      `${p.progressPercent}%`,
      p.status,
      formatDate(p.enrolledAt),
    ]);
    exportPDF(`Peserta Kursus — ${courseInfo?.title || ""}`, headers, rows);
  };

  return (
    <div className="space-y-4">
      <Card className="glass p-4 border-white/40 dark:border-white/10">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          <div className="flex-1 space-y-2">
            <Label className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Pilih Kursus
            </Label>
            {loadingCourses ? (
              <Skeleton className="h-10 w-full rounded-md" />
            ) : (
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger className="glass-input"><SelectValue placeholder="Pilih kursus..." /></SelectTrigger>
                <SelectContent>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExportCSV} variant="outline" className="glass" disabled={!participants || participants.length === 0}>
              <Download className="w-4 h-4" /> CSV
            </Button>
            <Button onClick={handleExportPDF} variant="outline" className="glass" disabled={!participants || participants.length === 0}>
              <FileText className="w-4 h-4" /> PDF
            </Button>
          </div>
        </div>
      </Card>

      {courseInfo && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Kursus:</span>
          <span className="font-semibold">{courseInfo.title}</span>
          {(() => {
            const cc = catClass(courseInfo.category);
            return (
              <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", cc.bg, cc.text)}>
                {courseInfo.category}
              </span>
            );
          })()}
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{courseInfo.durationHours} jam</span>
          {participants && (
            <>
              <span className="text-muted-foreground">·</span>
              <Badge variant="secondary">{participants.length} peserta</Badge>
            </>
          )}
        </div>
      )}

      <Card className="glass border-white/40 dark:border-white/10">
        {loadingParticipants ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
          </div>
        ) : !participants || participants.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">Tiada peserta berdaftar untuk kursus ini</p>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto scroll-area-styled">
            <Table>
              <TableHeader className="sticky top-0 bg-background/80 backdrop-blur z-10">
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Nama Penuh</TableHead>
                  <TableHead className="hidden md:table-cell">No. KP</TableHead>
                  <TableHead className="hidden lg:table-cell">Sekolah / Institusi</TableHead>
                  <TableHead className="hidden xl:table-cell">E-mel</TableHead>
                  <TableHead className="text-center">Kemajuan</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((p, i) => {
                  const isComplete = p.status === "completed";
                  return (
                    <motion.tr
                      key={`${p.icNumber}-${i}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.02, 0.3) }}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{p.fullName}</p>
                        <p className="text-xs text-muted-foreground truncate md:hidden">{p.schoolName}</p>
                        <p className="text-xs text-muted-foreground truncate xl:hidden">{p.email}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm font-mono">{p.icNumber}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">
                        <span className="flex items-center gap-1">
                          <School className="w-3.5 h-3.5 text-muted-foreground" />
                          {p.schoolName || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-sm text-muted-foreground">{p.email}</TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center gap-2 justify-center">
                          <Progress value={p.progressPercent} className="h-2 w-14" />
                          <span className="text-xs font-medium w-8 text-right">{p.progressPercent}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {isComplete ? (
                          <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-0">
                            <Award className="w-3 h-3 mr-1" /> Selesai
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Aktif</Badge>
                        )}
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ===== Main view =====
export function AdminReportsView() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" /> Laporan &amp; Analitik
        </h1>
        <p className="text-muted-foreground text-sm">
          Gambaran keseluruhan sistem, jam latihan guru dan peserta kursus
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="glass">
          <TabsTrigger value="overview" className="gap-1.5">
            <BarChart3 className="w-4 h-4" /> Gambaran Keseluruhan
          </TabsTrigger>
          <TabsTrigger value="training-hours" className="gap-1.5">
            <Clock className="w-4 h-4" /> Jam Latihan Guru
          </TabsTrigger>
          <TabsTrigger value="participants" className="gap-1.5">
            <Users className="w-4 h-4" /> Peserta Kursus
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-0">
          <OverviewTab />
        </TabsContent>
        <TabsContent value="training-hours" className="mt-0">
          <TrainingHoursTab />
        </TabsContent>
        <TabsContent value="participants" className="mt-0">
          <CourseParticipantsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AdminReportsView;
