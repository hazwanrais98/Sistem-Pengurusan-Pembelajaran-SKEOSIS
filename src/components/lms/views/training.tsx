"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Target, Clock, Award, Download, Calendar, MapPin, User as UserIcon,
  CheckCircle2, CalendarClock, FileText, Sparkles, ArrowRight,
  GraduationCap, BarChart3, Hourglass,
} from "lucide-react";
import {
  apiGet, catClass, formatDate, formatDateTime, type Certificate,
  type TrainingSession, type User,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface TeacherDashboard {
  stats: {
    enrolledCourses: number; completedCourses: number;
    totalTrainingHours: number; cpdTarget: number; cpdProgress: number;
    certificates: number; conductedSessions: number;
  };
  attendance: {
    hoursEarned: number;
    session: {
      id: string; title: string; date: string; hours: number;
      category: string; location: string;
    };
  }[];
  certificates: Certificate[];
  conductedSessions: TrainingSession[];
}

interface AdminDashboardStats {
  stats: {
    totalUsers: number; totalTeachers: number; totalStudents: number;
    totalCourses: number; activeCourses: number; totalEnrollments: number;
    totalSessions: number; totalCertificates: number; totalTrainingHours: number;
  };
}

interface SessionsResponse {
  sessions: TrainingSession[];
  myAttendance: Record<string, { hoursEarned: number; attendanceStatus: string }>;
}

interface TranscriptResponse {
  user: { name: string; email: string; position?: string | null; institution?: string | null };
  cpdTarget: number;
  totalHours: number;
  attendance: {
    hoursEarned: number;
    session: {
      title: string; date: string; hours: number; category: string;
      location: string; trainer?: { name: string } | null;
    };
  }[];
  certificates: {
    id: string; certificateNo: string; type: string; issuedDate: string;
    fullName: string; hours: number;
    course?: { title: string; category: string } | null;
    session?: { title: string; category: string } | null;
  }[];
}

function StatCard({
  icon: Icon, label, value, sublabel, color = "primary", delay = 0,
}: {
  icon: typeof Target; label: string; value: string | number;
  sublabel?: string; color?: "primary" | "amber" | "teal" | "rose"; delay?: number;
}) {
  const map: Record<string, { bg: string; text: string }> = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
    teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" },
    rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
  };
  const c = map[color];
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="glass p-5 hover:shadow-lg transition-shadow border-white/40 dark:border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold truncate">{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
          </div>
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", c.bg)}>
            <Icon className={cn("w-5 h-5", c.text)} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function printTranscriptHtml(data: TranscriptResponse) {
  const w = window.open("", "_blank", "width=900,height=900");
  if (!w) {
    toast.error("Sila benarkan popup untuk muat turun transkrip");
    return;
  }
  const rows = data.attendance.map((a) => `
    <tr>
      <td>${formatDate(a.session.date)}</td>
      <td>${escapeHtml(a.session.title)}</td>
      <td>${escapeHtml(a.session.category)}</td>
      <td style="text-align:center">${a.hoursEarned}</td>
      <td>${escapeHtml(a.session.location)}</td>
      <td>${escapeHtml(a.session.trainer?.name || "-")}</td>
    </tr>`).join("");
  const certRows = data.certificates.map((c) => `
    <tr>
      <td>${escapeHtml(c.certificateNo)}</td>
      <td>${c.type === "course" ? "Kursus" : "Latihan"}</td>
      <td>${escapeHtml(c.course?.title || c.session?.title || "-")}</td>
      <td style="text-align:center">${c.hours}</td>
      <td>${formatDate(c.issuedDate)}</td>
    </tr>`).join("");

  const html = `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8">
<title>Transkrip Latihan Guru — Al Amin LMS</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: 'Segoe UI', Tahoma, sans-serif; color: #1a3a32; margin: 0; padding: 24px; }
  .header { display: flex; align-items: center; gap: 16px; border-bottom: 3px solid #0d6e5a; padding-bottom: 16px; }
  .logo { width: 64px; height: 64px; border-radius: 12px; background: linear-gradient(135deg,#0d6e5a,#14b8a6); color: white; font-size: 28px; display: flex; align-items: center; justify-content: center; }
  h1 { font-size: 22px; margin: 0; color: #0d6e5a; }
  .subtitle { color: #555; font-size: 13px; margin: 2px 0 0 0; }
  h2 { font-size: 18px; color: #0d6e5a; margin: 24px 0 8px; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; background: #f0fdf9; border: 1px solid #cdebe3; border-radius: 10px; padding: 14px 18px; margin-top: 16px; font-size: 13px; }
  .info-grid div { display: flex; gap: 8px; }
  .info-grid strong { min-width: 130px; color: #555; font-weight: 600; }
  .summary { display: flex; gap: 12px; margin: 16px 0; }
  .summary-card { flex: 1; border: 1px solid #cdebe3; border-radius: 10px; padding: 12px 16px; background: #f7fdfb; }
  .summary-card .label { font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.05em; }
  .summary-card .value { font-size: 22px; font-weight: 700; color: #0d6e5a; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
  th { background: #0d6e5a; color: white; padding: 8px 10px; text-align: left; font-weight: 600; font-size: 11px; text-transform: uppercase; }
  td { padding: 7px 10px; border-bottom: 1px solid #e6f0ed; }
  tr:nth-child(even) td { background: #f7fdfb; }
  .footer { margin-top: 28px; display: flex; justify-content: space-between; gap: 40px; font-size: 12px; }
  .sig { text-align: center; }
  .sig .line { border-top: 1px solid #333; margin-top: 36px; padding-top: 6px; }
  .badge { display:inline-block; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:600; }
  .badge-ok { background:#dcfce7; color:#15803d; }
  .stamp { display:inline-block; padding:6px 14px; border:2px solid #0d6e5a; color:#0d6e5a; border-radius:999px; font-size:12px; font-weight:700; transform:rotate(-4deg); }
  .print-bar { position: sticky; top: 0; background: white; padding: 8px 0 12px; border-bottom: 1px solid #eee; margin-bottom: 12px; display:flex; gap:8px; }
  .print-bar button { background:#0d6e5a; color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-size:13px; }
  @media print { .print-bar { display:none; } }
</style></head><body>
  <div class="print-bar">
    <button onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button onclick="window.close()" style="background:#666">Tutup</button>
  </div>
  <div class="header">
    <div class="logo">🕌</div>
    <div>
      <h1>Al Amin Edu Oasis</h1>
      <p class="subtitle">Sistem Pengurusan Pembelajaran (LMS) — Transkrip Latihan Guru</p>
    </div>
  </div>

  <div class="info-grid">
    <div><strong>Nama:</strong> ${escapeHtml(data.user.name)}</div>
    <div><strong>E-mel:</strong> ${escapeHtml(data.user.email)}</div>
    <div><strong>Jawatan:</strong> ${escapeHtml(data.user.position || "-")}</div>
    <div><strong>Institusi:</strong> ${escapeHtml(data.user.institution || "-")}</div>
    <div><strong>Sasaran CPD:</strong> ${data.cpdTarget} jam</div>
    <div><strong>Jam Terkumpul:</strong> ${data.totalHours} jam</div>
  </div>

  <div class="summary">
    <div class="summary-card">
      <div class="label">Jam Latihan</div>
      <div class="value">${data.totalHours} jam</div>
    </div>
    <div class="summary-card">
      <div class="label">Sasaran CPD</div>
      <div class="value">${data.cpdTarget} jam</div>
    </div>
    <div class="summary-card">
      <div class="label">Pencapaian</div>
      <div class="value">${data.cpdTarget > 0 ? Math.min(100, Math.round((data.totalHours / data.cpdTarget) * 100)) : 0}%</div>
    </div>
    <div class="summary-card">
      <div class="label">Sijil</div>
      <div class="value">${data.certificates.length}</div>
    </div>
  </div>

  <h2>Sesi Latihan Dihadiri</h2>
  <table>
    <thead><tr><th>Tarikh</th><th>Tajuk</th><th>Kategori</th><th>Jam</th><th>Lokasi</th><th>Pelatih</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="6" style="text-align:center;color:#999">Tiada rekod</td></tr>`}</tbody>
  </table>

  <h2>Senarai Sijil</h2>
  <table>
    <thead><tr><th>No. Sijil</th><th>Jenis</th><th>Tajuk</th><th>Jam</th><th>Tarikh</th></tr></thead>
    <tbody>${certRows || `<tr><td colspan="5" style="text-align:center;color:#999">Tiada sijil</td></tr>`}</tbody>
  </table>

  <div class="footer">
    <div class="sig">
      <div class="line">Pengesahan Pelatih</div>
      <div style="font-size:11px;color:#666;margin-top:2px">${escapeHtml(data.user.name)}</div>
    </div>
    <div class="sig">
      <div style="margin-bottom:6px"><span class="stamp">PENTADBIR LMS</span></div>
      <div class="line">Pengesahan Pentadbir</div>
      <div style="font-size:11px;color:#666;margin-top:2px">Al Amin Edu Oasis</div>
    </div>
  </div>
  <p style="text-align:center;font-size:10px;color:#999;margin-top:24px">
    Transkrip dijana pada ${formatDateTime(new Date())} · Al Amin LMS
  </p>
</body></html>`;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try { w.print(); } catch { /* noop */ }
  }, 600);
}

function escapeHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ============ TEACHER TRAINING VIEW ============
function TeacherTraining({ user }: { user: User }) {
  const [dash, setDash] = useState<TeacherDashboard | null>(null);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [myAttendance, setMyAttendance] = useState<Record<string, { hoursEarned: number; attendanceStatus: string }>>({});
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    Promise.all([
      apiGet<TeacherDashboard>("/api/dashboard"),
      apiGet<SessionsResponse>("/api/training/sessions"),
    ])
      .then(([d, s]) => {
        setDash(d);
        setSessions(s.sessions || []);
        setMyAttendance(s.myAttendance || {});
      })
      .catch(() => toast.error("Gagal memuatkan data latihan"))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadTranscript = async () => {
    setDownloading(true);
    try {
      const data = await apiGet<TranscriptResponse>("/api/reports?type=my-transcript");
      printTranscriptHtml(data);
      toast.success("Transkrip disediakan untuk dicetak");
    } catch (e) {
      toast.error((e as Error).message || "Gagal menjana transkrip");
    } finally {
      setDownloading(false);
    }
  };

  if (loading || !dash) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto">
        <Skeleton className="h-32 glass rounded-2xl" />
        <Skeleton className="h-10 w-72 glass rounded-xl" />
        <Skeleton className="h-64 glass rounded-2xl" />
      </div>
    );
  }

  const totalHours = dash.stats.totalTrainingHours;
  const target = dash.stats.cpdTarget;
  const progress = dash.stats.cpdProgress;
  const remaining = Math.max(0, target - totalHours);
  const achieved = totalHours >= target;

  const attendedSessions = dash.attendance;
  const attendedIds = new Set(attendedSessions.map((a) => a.session.id));
  const availableSessions = sessions.filter((s) => !attendedIds.has(s.id));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Jam Latihan & CPD</h1>
          <p className="text-muted-foreground text-sm">
            Rekod pembangunan profesional berterusan anda
          </p>
        </div>
        <Button onClick={handleDownloadTranscript} disabled={downloading} className="glass">
          {downloading ? (
            <><span className="animate-pulse">Menyediakan…</span></>
          ) : (
            <><Download className="w-4 h-4" /> Muat Turun Transkrip</>
          )}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock} label="Jam Latihan" value={totalHours} sublabel="jam terkumpul" />
        <StatCard icon={Target} label="Sasaran CPD" value={target} sublabel="jam setahun" color="amber" delay={0.05} />
        <StatCard icon={Award} label="Sijil" value={dash.stats.certificates} sublabel="diperoleh" color="rose" delay={0.1} />
        <StatCard icon={CalendarClock} label="Sesi Dijalankan" value={dash.stats.conductedSessions} sublabel="sebagai pelatih" color="teal" delay={0.15} />
      </div>

      {/* CPD Progress Card */}
      <Card className="glass-strong p-6 border-primary/20 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl" />
        <div className="relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Pencapaian CPD Tahunan</h3>
                <p className="text-sm text-muted-foreground">
                  {achieved
                    ? "🎉 Tahniah! Sasaran CPD anda telah tercapai"
                    : `${remaining} jam lagi untuk mencapai sasaran`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={cn("text-4xl font-bold", achieved ? "text-emerald-600 dark:text-emerald-400" : "text-gradient")}>
                {progress}%
              </p>
              <p className="text-xs text-muted-foreground">{totalHours} / {target} jam</p>
            </div>
          </div>
          <Progress value={Math.min(100, progress)} className="h-3" />
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>0 jam</span>
            <Badge variant={achieved ? "default" : "secondary"} className={achieved ? "bg-emerald-500 hover:bg-emerald-500" : ""}>
              {achieved ? "Tercapai" : `Baki ${remaining} jam`}
            </Badge>
            <span>{target} jam</span>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="attended" className="w-full">
        <TabsList className="glass">
          <TabsTrigger value="attended">
            Sesi Latihan Dihadiri ({attendedSessions.length})
          </TabsTrigger>
          <TabsTrigger value="available">
            Sesi Tersedia ({availableSessions.length})
          </TabsTrigger>
        </TabsList>

        {/* Attended Sessions */}
        <TabsContent value="attended">
          <Card className="glass p-4 sm:p-6 border-white/40 dark:border-white/10">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h3 className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Sesi Latihan Dihadiri
              </h3>
              <Badge variant="secondary" className="bg-primary/10 text-primary">
                Jumlah: {totalHours} jam
              </Badge>
            </div>

            {attendedSessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                  <Hourglass className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Anda belum menghadiri sebarang sesi latihan.
                </p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto scroll-area-styled -mx-2 px-2">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-[110px]">Tarikh</TableHead>
                      <TableHead>Tajuk</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead className="text-center">Jam</TableHead>
                      <TableHead className="hidden md:table-cell">Lokasi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendedSessions.map((a) => {
                      const cc = catClass(a.session.category);
                      return (
                        <TableRow key={a.session.id}>
                          <TableCell className="text-sm whitespace-nowrap">{formatDate(a.session.date)}</TableCell>
                          <TableCell>
                            <p className="font-medium text-sm">{a.session.title}</p>
                            <p className="text-xs text-muted-foreground md:hidden mt-0.5">
                              <MapPin className="w-3 h-3 inline mr-1" />{a.session.location}
                            </p>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn(cc.bg, cc.text, cc.border)}>
                              {a.session.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-semibold text-primary">
                            {a.hoursEarned}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {a.session.location}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Available Sessions */}
        <TabsContent value="available">
          <Card className="glass p-4 sm:p-6 border-white/40 dark:border-white/10">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Sesi Latihan Tersedia
              </h3>
              <p className="text-xs text-muted-foreground">
                Sesi yang belum anda hadiri
              </p>
            </div>

            {availableSessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Anda telah menghadiri semua sesi yang tersedia.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto scroll-area-styled pr-1">
                {availableSessions.map((s, i) => {
                  const cc = catClass(s.category);
                  const isPast = new Date(s.date) < new Date();
                  return (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Card className={cn(
                        "glass p-4 hover:shadow-md transition-shadow h-full flex flex-col gap-3",
                        isPast && "opacity-70",
                      )}>
                        <div className="flex items-start justify-between gap-2">
                          <Badge variant="outline" className={cn(cc.bg, cc.text, cc.border)}>
                            {s.category}
                          </Badge>
                          {isPast && (
                            <Badge variant="secondary" className="text-xs">Terdahulu</Badge>
                          )}
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm leading-snug">{s.title}</h4>
                          {s.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{s.description}</p>
                          )}
                        </div>
                        <div className="space-y-1.5 text-xs text-muted-foreground">
                          <p className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" /> {formatDate(s.date)}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" /> {s.location}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <UserIcon className="w-3.5 h-3.5" /> {s.trainer?.name || "Pelatih luaran"}
                          </p>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-1">
                          <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                            <Clock className="w-3.5 h-3.5" /> {s.hours} jam
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {s._count?.attendance || 0} peserta
                          </Badge>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ============ ADMIN TRAINING VIEW (overview) ============
function AdminTraining() {
  const { setView } = useApp() as { setView: (v: never) => void };
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<SessionsResponse>("/api/training/sessions")
      .then((r) => setSessions(r.sessions || []))
      .catch(() => toast.error("Gagal memuatkan sesi latihan"))
      .finally(() => setLoading(false));
  }, []);

  const totalHours = useMemo(() => sessions.reduce((s, x) => s + x.hours, 0), [sessions]);
  const totalAttendance = useMemo(
    () => sessions.reduce((s, x) => s + (x._count?.attendance || 0), 0),
    [sessions],
  );

  if (loading) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto">
        <Skeleton className="h-32 glass rounded-2xl" />
        <Skeleton className="h-64 glass rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Jam Latihan & Sesi</h1>
          <p className="text-muted-foreground text-sm">
            Gambaran keseluruhan sesi latihan guru
          </p>
        </div>
        <Button onClick={() => setView("admin-training" as never)} className="glass">
          <CalendarClock className="w-4 h-4" /> Urus Sesi Latihan
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CalendarClock} label="Jumlah Sesi" value={sessions.length} />
        <StatCard icon={Hourglass} label="Jumlah Jam" value={totalHours} sublabel="jam disediakan" color="amber" delay={0.05} />
        <StatCard icon={UserIcon} label="Jumlah Kehadiran" value={totalAttendance} sublabel="rekod kehadiran" color="teal" delay={0.1} />
        <StatCard
          icon={BarChart3}
          label="Purata Peserta"
          value={sessions.length ? Math.round(totalAttendance / sessions.length) : 0}
          sublabel="setiap sesi"
          color="rose"
          delay={0.15}
        />
      </div>

      <Card className="glass p-4 sm:p-6 border-white/40 dark:border-white/10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-primary" />
            Semua Sesi Latihan
          </h3>
          <Button variant="outline" size="sm" onClick={() => setView("admin-training" as never)}>
            <FileText className="w-4 h-4" /> Pengurusan Penuh
          </Button>
        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
              <CalendarClock className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Tiada sesi latihan setakat ini.</p>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto scroll-area-styled -mx-2 px-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[110px]">Tarikh</TableHead>
                  <TableHead>Tajuk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-center">Jam</TableHead>
                  <TableHead className="text-center">Kehadiran</TableHead>
                  <TableHead className="hidden lg:table-cell">Pelatih</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((s) => {
                  const cc = catClass(s.category);
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="text-sm whitespace-nowrap">{formatDate(s.date)}</TableCell>
                      <TableCell>
                        <p className="font-medium text-sm">{s.title}</p>
                        <p className="text-xs text-muted-foreground lg:hidden mt-0.5">
                          {s.trainer?.name || "Pelatih luaran"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(cc.bg, cc.text, cc.border)}>
                          {s.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center font-semibold">{s.hours}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{s._count?.attendance || 0}</Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {s.trainer?.name || "-"}
                      </TableCell>
                    </TableRow>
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

// ============ MAIN EXPORT ============
export function TrainingView() {
  const { user } = useApp() as { user: User };
  if (user.role === "admin") return <AdminTraining />;
  return <TeacherTraining user={user} />;
}

export default TrainingView;
