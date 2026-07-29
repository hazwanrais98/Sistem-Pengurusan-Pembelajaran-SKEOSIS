"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar, Clock, MapPin, Plus, Pencil, Trash2, Users,
  Eye, Search, Tag, GraduationCap, CheckCircle2, XCircle,
  AlertCircle, Save,
} from "lucide-react";
import {
  apiGet, apiPost, apiDelete, catClass, formatDate, CATEGORIES,
  type TrainingSession, type User,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type AttendanceStatus = "present" | "absent" | "late" | "unmarked";

const ATT_OPTIONS: { value: AttendanceStatus; label: string; color: string; icon: typeof CheckCircle2 }[] = [
  { value: "present", label: "Hadir", color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30", icon: CheckCircle2 },
  { value: "late", label: "Lewat", color: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30", icon: AlertCircle },
  { value: "absent", label: "Tidak Hadir", color: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30", icon: XCircle },
  { value: "unmarked", label: "Belum Disahkan", color: "bg-muted text-muted-foreground border-border", icon: Users },
];

interface SessionFormState {
  title: string;
  date: string;
  hours: string;
  location: string;
  category: string;
  description: string;
  trainerId: string;
}

const EMPTY_FORM: SessionFormState = {
  title: "",
  date: new Date().toISOString().slice(0, 10),
  hours: "2",
  location: "",
  category: CATEGORIES[0],
  description: "",
  trainerId: "",
};

function StatCard({ icon: Icon, label, value, color, delay }: {
  icon: typeof Calendar; label: string; value: number | string; color: string; delay: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="glass p-5 border-white/40 dark:border-white/10">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
          </div>
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", color)}>
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export function AdminTrainingView() {
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<SessionFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [attendanceSession, setAttendanceSession] = useState<TrainingSession | null>(null);
  const [deleteSession, setDeleteSession] = useState<TrainingSession | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiGet<{ sessions: TrainingSession[] }>("/api/training/sessions"),
      apiGet<{ users: User[] }>("/api/users").catch(() => ({ users: [] as User[] })),
    ])
      .then(([sRes, uRes]) => {
        setSessions(sRes.sessions);
        setTeachers(uRes.users.filter((u) => u.role === "teacher" && u.status === "active"));
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const totalHours = sessions.reduce((s, x) => s + x.hours, 0);
    const upcoming = sessions.filter((s) => new Date(s.date) >= new Date(new Date().toDateString())).length;
    const byCat = CATEGORIES.map((cat) => ({
      cat,
      count: sessions.filter((s) => s.category === cat).length,
    })).filter((x) => x.count > 0).length;
    return { total: sessions.length, totalHours, upcoming, byCat };
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) =>
      s.title.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q) ||
      (s.trainer?.name || "").toLowerCase().includes(q)
    );
  }, [sessions, search]);

  const handleCreate = async () => {
    if (!createForm.title.trim() || !createForm.date || !createForm.hours || !createForm.location.trim() || !createForm.category) {
      toast.error("Medan wajib: tajuk, tarikh, jam, lokasi, kategori");
      return;
    }
    setSaving(true);
    try {
      const res = await apiPost<{ session: TrainingSession }>("/api/training/sessions", {
        title: createForm.title.trim(),
        date: createForm.date,
        hours: Number(createForm.hours),
        trainerId: createForm.trainerId || undefined,
        location: createForm.location.trim(),
        category: createForm.category,
        description: createForm.description.trim() || undefined,
      });
      setSessions((prev) => [res.session, ...prev]);
      toast.success("Sesi latihan berjaya dicipta");
      setCreateOpen(false);
      setCreateForm(EMPTY_FORM);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteSession) return;
    try {
      await apiDelete(`/api/training/sessions/${deleteSession.id}`);
      setSessions((prev) => prev.filter((s) => s.id !== deleteSession.id));
      toast.success("Sesi latihan dipadam");
      setDeleteSession(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary" /> Pengurusan Sesi Latihan
          </h1>
          <p className="text-muted-foreground text-sm">
            Cipta sesi latihan dan rekod kehadiran guru (CPD)
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="glass">
          <Plus className="w-4 h-4" /> Cipta Sesi Latihan
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Calendar} label="Jumlah Sesi" value={stats.total} color="bg-primary/10" delay={0} />
        <StatCard icon={Clock} label="Jam Latihan" value={stats.totalHours} color="bg-emerald-500/10" delay={0.05} />
        <StatCard icon={Tag} label="Kategori Aktif" value={stats.byCat} color="bg-amber-500/10" delay={0.1} />
        <StatCard icon={GraduationCap} label="Sesi Akan Datang" value={stats.upcoming} color="bg-teal-500/10" delay={0.15} />
      </div>

      <Card className="glass p-4 border-white/40 dark:border-white/10">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari tajuk, lokasi atau pelatih..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 glass-input"
          />
        </div>
      </Card>

      <Card className="glass border-white/40 dark:border-white/10">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground mb-3">Tiada sesi latihan dijumpai</p>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Cipta Sesi Pertama
            </Button>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto scroll-area-styled">
            <Table>
              <TableHeader className="sticky top-0 bg-background/80 backdrop-blur z-10">
                <TableRow>
                  <TableHead>Sesi</TableHead>
                  <TableHead className="hidden md:table-cell">Tarikh</TableHead>
                  <TableHead className="hidden lg:table-cell">Jam</TableHead>
                  <TableHead className="hidden md:table-cell">Kategori</TableHead>
                  <TableHead className="hidden xl:table-cell">Pelatih</TableHead>
                  <TableHead className="hidden lg:table-cell text-center">Kehadiran</TableHead>
                  <TableHead className="text-right">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s, i) => {
                  const cc = catClass(s.category);
                  const isUpcoming = new Date(s.date) >= new Date(new Date().toDateString());
                  return (
                    <motion.tr
                      key={s.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.02, 0.4) }}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell>
                        <p className="text-sm font-medium">{s.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" /> {s.location}
                        </p>
                        <p className="text-xs text-muted-foreground md:hidden mt-0.5">
                          {formatDate(s.date)} · {s.hours}j
                        </p>
                        {isUpcoming && (
                          <Badge className="mt-1 bg-teal-500/10 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 border-0 text-[10px]">
                            Akan Datang
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{formatDate(s.date)}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{s.hours} jam</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", cc.bg, cc.text)}>
                          {s.category}
                        </span>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-sm">
                        {s.trainer?.name || <span className="text-muted-foreground">-</span>}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-center">
                        <Badge variant="secondary">{s._count?.attendance || 0}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={() => setAttendanceSession(s)}
                            title="Lihat / Rekod Kehadiran"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                            onClick={() => setDeleteSession(s)}
                            title="Padam"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Create session dialog */}
      <Dialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (!o) setCreateForm(EMPTY_FORM); }}>
        <DialogContent className="glass-strong max-w-lg max-h-[90vh] overflow-y-auto scroll-area-styled">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Cipta Sesi Latihan Baharu
            </DialogTitle>
            <DialogDescription>
              Isi butiran sesi latihan. Anda boleh merekod kehadiran selepas sesi dicipta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Tajuk Sesi *</Label>
              <Input
                value={createForm.title}
                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                placeholder="cth. Bengkel Pedagogi Pemikiran Reka"
                className="glass-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tarikh *</Label>
                <Input
                  type="date"
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  className="glass-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Jam *</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.5"
                  value={createForm.hours}
                  onChange={(e) => setCreateForm({ ...createForm, hours: e.target.value })}
                  className="glass-input"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Lokasi *</Label>
              <Input
                value={createForm.location}
                onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                placeholder="cth. Dewan Al Amin, Tingkat 2"
                className="glass-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Kategori *</Label>
                <Select value={createForm.category} onValueChange={(v) => setCreateForm({ ...createForm, category: v })}>
                  <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pelatih</Label>
                <Select value={createForm.trainerId} onValueChange={(v) => setCreateForm({ ...createForm, trainerId: v === "none" ? "" : v })}>
                  <SelectTrigger className="glass-input"><SelectValue placeholder="Pilih pelatih..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Tiada —</SelectItem>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}{t.institution ? ` · ${t.institution}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Deskripsi</Label>
              <Textarea
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                rows={3}
                placeholder="Butiran tambahan tentang sesi..."
                className="glass-input resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setCreateForm(EMPTY_FORM); }} disabled={saving}>
              Batal
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              <Save className="w-4 h-4 mr-1" />
              {saving ? "Menyimpan..." : "Cipta Sesi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Attendance dialog */}
      {attendanceSession && (
        <AttendanceDialog
          session={attendanceSession}
          teachers={teachers}
          onClose={() => setAttendanceSession(null)}
        />
      )}

      {/* Delete confirm */}
      <AlertDialog open={!!deleteSession} onOpenChange={(o) => !o && setDeleteSession(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" /> Padam Sesi Latihan
            </AlertDialogTitle>
            <AlertDialogDescription>
              Adakah anda pasti mahu memadam sesi{" "}
              <span className="font-semibold text-foreground">{deleteSession?.title}</span>?
              Semua rekod kehadiran dan sijil yang berkaitan juga akan terjejas.
              <strong className="text-rose-500"> Tindakan ini tidak boleh dikembalikan.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Ya, Padam Sesi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ===== Attendance Dialog =====
interface AttendanceRow {
  userId: string;
  userName: string;
  email: string;
  institution: string | null;
  position: string | null;
  status: AttendanceStatus;
}

function AttendanceDialog({ session, teachers, onClose }: {
  session: TrainingSession;
  teachers: User[];
  onClose: () => void;
}) {
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiGet<{
      session: TrainingSession & {
        attendance: { userId: string; attendanceStatus: string; user: { name: string; email: string; institution: string | null; position: string | null } }[];
      };
    }>(`/api/training/sessions/${session.id}`)
      .then((res) => {
        if (cancelled) return;
        const presentMap = new Map(res.session.attendance.map((a) => [a.userId, a.attendanceStatus as AttendanceStatus]));
        // Build list: all teachers + any user already marked present (even if no longer teacher list)
        const seen = new Set<string>();
        const allRows: AttendanceRow[] = [];
        for (const t of teachers) {
          if (seen.has(t.id)) continue;
          seen.add(t.id);
          allRows.push({
            userId: t.id,
            userName: t.name,
            email: t.email,
            institution: t.institution,
            position: t.position,
            status: presentMap.get(t.id) || "unmarked",
          });
        }
        // Add anyone already marked but no longer in teachers list (e.g. student/old)
        for (const a of res.session.attendance) {
          if (seen.has(a.userId)) continue;
          seen.add(a.userId);
          allRows.push({
            userId: a.userId,
            userName: a.user.name,
            email: a.user.email,
            institution: a.user.institution,
            position: a.user.position,
            status: (a.attendanceStatus as AttendanceStatus) || "unmarked",
          });
        }
        setRows(allRows);
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [session.id, teachers]);

  const setStatus = (userId: string, status: AttendanceStatus) => {
    setRows((prev) => prev.map((r) => (r.userId === userId ? { ...r, status } : r)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const attendances = rows
        .filter((r) => r.status !== "unmarked")
        .map((r) => ({ userId: r.userId, attendanceStatus: r.status }));
      await apiPost(`/api/training/sessions/${session.id}`, { attendances });
      toast.success(`Kehadiran ${attendances.length} peserta berjaya direkod`);
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const summary = useMemo(() => {
    const present = rows.filter((r) => r.status === "present").length;
    const late = rows.filter((r) => r.status === "late").length;
    const absent = rows.filter((r) => r.status === "absent").length;
    const unmarked = rows.filter((r) => r.status === "unmarked").length;
    return { present, late, absent, unmarked };
  }, [rows]);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="glass-strong max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Kehadiran Sesi Latihan
          </DialogTitle>
          <DialogDescription className="space-y-0.5">
            <span className="font-medium text-foreground">{session.title}</span>
            <span className="block text-xs">
              {formatDate(session.date)} · {session.hours} jam · {session.location}
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Summary */}
        <div className="grid grid-cols-4 gap-2">
          <div className="rounded-xl bg-emerald-500/10 p-2 text-center">
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{summary.present}</p>
            <p className="text-[10px] text-muted-foreground">Hadir</p>
          </div>
          <div className="rounded-xl bg-amber-500/10 p-2 text-center">
            <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{summary.late}</p>
            <p className="text-[10px] text-muted-foreground">Lewat</p>
          </div>
          <div className="rounded-xl bg-rose-500/10 p-2 text-center">
            <p className="text-xl font-bold text-rose-600 dark:text-rose-400">{summary.absent}</p>
            <p className="text-[10px] text-muted-foreground">Tidak Hadir</p>
          </div>
          <div className="rounded-xl bg-muted/40 p-2 text-center">
            <p className="text-xl font-bold text-muted-foreground">{summary.unmarked}</p>
            <p className="text-[10px] text-muted-foreground">Belum Disahkan</p>
          </div>
        </div>

        <Separator />

        <div className="flex-1 overflow-y-auto scroll-area-styled pr-1">
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
            </div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              Tiada peserta. Tambah guru sebagai pelatih sesi terlebih dahulu.
            </div>
          ) : (
            <div className="space-y-2">
              {rows.map((r) => (
                <div key={r.userId} className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 hover:bg-muted/30 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                    {r.userName.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{r.userName}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.position || "Guru"}{r.institution ? ` · ${r.institution}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {ATT_OPTIONS.map((opt) => {
                      const active = r.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setStatus(r.userId, opt.value)}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[11px] font-medium border transition-all flex items-center gap-1",
                            active
                              ? opt.color + " scale-105 shadow-sm"
                              : "border-transparent text-muted-foreground hover:bg-muted/60"
                          )}
                        >
                          <opt.icon className="w-3 h-3" />
                          <span className="hidden sm:inline">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Tutup</Button>
          <Button onClick={handleSave} disabled={saving || loading}>
            <Save className="w-4 h-4 mr-1" />
            {saving ? "Menyimpan..." : "Simpan Kehadiran"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AdminTrainingView;
