"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  User as UserIcon, Mail, Phone, Building2, Calendar, Target,
  Edit, LogOut, Award, GraduationCap, ShieldCheck, BadgeCheck,
  Clock, FileText, IdCard, Briefcase, Save, X, Info,
} from "lucide-react";
import {
  apiGet, apiPatch, formatDate, roleLabel, type User,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface TeacherDashboardStats {
  stats: {
    enrolledCourses: number; completedCourses: number;
    totalTrainingHours: number; cpdTarget: number; cpdProgress: number;
    certificates: number; conductedSessions: number;
  };
}

interface StudentDashboardStats {
  stats: {
    enrolledCourses: number; completedCourses: number; inProgress: number;
    certificates: number; avgProgress: number; totalLearningHours: number;
  };
}

const ROLE_BADGE_CLASS: Record<string, string> = {
  admin: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  teacher: "bg-primary/15 text-primary border-primary/30",
  student: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
};

function InfoRow({
  icon: Icon, label, value, mono,
}: {
  icon: typeof Mail; label: string; value?: string | null; mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="w-9 h-9 rounded-lg bg-muted/60 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">{label}</p>
        <p className={cn("text-sm font-medium truncate", mono && "font-mono")}>
          {value || <span className="text-muted-foreground/70 italic">—</span>}
        </p>
      </div>
    </div>
  );
}

function StatBox({
  icon: Icon, label, value, sublabel, color = "primary", delay = 0,
}: {
  icon: typeof Award; label: string; value: number | string;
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
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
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

interface EditForm {
  name: string;
  position: string;
  institution: string;
  phone: string;
  bio: string;
}

export function ProfileView() {
  const { user, setUser, logout } = useApp() as {
    user: User; setUser: (u: User) => void; logout: () => void;
  };
  const [dash, setDash] = useState<TeacherDashboardStats | StudentDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<EditForm>({
    name: "", position: "", institution: "", phone: "", bio: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user.role === "admin") {
      setLoading(false);
      return;
    }
    apiGet<TeacherDashboardStats | StudentDashboardStats>("/api/dashboard")
      .then(setDash)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user.role]);

  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const openEdit = () => {
    setForm({
      name: user.name || "",
      position: user.position || "",
      institution: user.institution || "",
      phone: user.phone || "",
      bio: user.bio || "",
    });
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (user.role !== "admin") {
      toast.info("Sila hubungi pentadbir untuk mengemaskini profil");
      setEditOpen(false);
      return;
    }
    setSaving(true);
    try {
      const r = await apiPatch<{ user: User }>("/api/users", {
        id: user.id,
        name: form.name,
        position: form.position,
        institution: form.institution,
        phone: form.phone,
      });
      setUser(r.user);
      toast.success("Profil berjaya dikemaskini");
      setEditOpen(false);
    } catch (e) {
      toast.error((e as Error).message || "Gagal mengemaskini profil");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Anda telah log keluar");
  };

  // CPD progress (teacher only)
  const teacherStats = user.role === "teacher" && dash
    ? (dash as TeacherDashboardStats).stats
    : null;
  const studentStats = user.role === "student" && dash
    ? (dash as StudentDashboardStats).stats
    : null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Profil Pengguna</h1>
          <p className="text-muted-foreground text-sm">Maklumat peribadi dan akaun anda</p>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" && (
            <Button onClick={openEdit} variant="outline" className="glass">
              <Edit className="w-4 h-4" /> Edit Profil
            </Button>
          )}
          <Button onClick={handleLogout} variant="outline" className="glass text-rose-600 hover:text-rose-700 hover:bg-rose-500/10">
            <LogOut className="w-4 h-4" /> Log Keluar
          </Button>
        </div>
      </div>

      {/* Profile Card */}
      <Card className="glass-strong p-6 border-white/40 dark:border-white/10 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <Avatar className="w-24 h-24 rounded-2xl border-4 border-white dark:border-white/10 shadow-lg">
            <AvatarFallback className="rounded-2xl bg-gradient-to-br from-primary to-teal-500 text-white text-2xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <Badge variant="outline" className={cn("border", ROLE_BADGE_CLASS[user.role])}>
                {roleLabel(user.role)}
              </Badge>
              {user.status === "active" && (
                <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck className="w-3 h-3 mr-1" /> Aktif
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
            {user.position && (
              <p className="text-sm font-medium mt-2 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-primary" /> {user.position}
              </p>
            )}
            {user.bio && (
              <p className="text-sm text-muted-foreground mt-3 italic leading-relaxed">
                &ldquo;{user.bio}&rdquo;
              </p>
            )}
          </div>

          {user.role !== "admin" && (
            <Button onClick={openEdit} variant="outline" size="sm" className="glass shrink-0">
              <Edit className="w-4 h-4" /> Edit
            </Button>
          )}
        </div>
      </Card>

      {/* Quick Stats */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 glass rounded-2xl" />)}
        </div>
      ) : teacherStats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatBox icon={Clock} label="Jam Latihan" value={teacherStats.totalTrainingHours} sublabel="jam terkumpul" />
          <StatBox icon={Target} label="Sasaran CPD" value={teacherStats.cpdTarget} sublabel="jam setahun" color="amber" delay={0.05} />
          <StatBox icon={Award} label="Sijil" value={teacherStats.certificates} sublabel="diperoleh" color="rose" delay={0.1} />
          <StatBox icon={GraduationCap} label="Kursus" value={teacherStats.enrolledCourses} sublabel={`${teacherStats.completedCourses} selesai`} color="teal" delay={0.15} />
        </div>
      ) : studentStats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatBox icon={GraduationCap} label="Kursus Aktif" value={studentStats.inProgress} sublabel={`${studentStats.enrolledCourses} jumlah`} />
          <StatBox icon={Award} label="Kursus Selesai" value={studentStats.completedCourses} sublabel="selesai" color="teal" delay={0.05} />
          <StatBox icon={FileText} label="Sijil" value={studentStats.certificates} sublabel="diperoleh" color="rose" delay={0.1} />
          <StatBox icon={Clock} label="Jam Belajar" value={studentStats.totalLearningHours} sublabel="jam terkumpul" color="amber" delay={0.15} />
        </div>
      ) : null}

      {/* CPD Progress (teacher only) */}
      {teacherStats && (
        <Card className="glass p-6 border-primary/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Pencapaian CPD Tahunan</h3>
                <p className="text-xs text-muted-foreground">
                  {teacherStats.cpdProgress >= 100
                    ? "🎉 Sasaran tercapai"
                    : `${Math.max(0, teacherStats.cpdTarget - teacherStats.totalTrainingHours)} jam lagi`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-gradient">{teacherStats.cpdProgress}%</p>
              <p className="text-xs text-muted-foreground">
                {teacherStats.totalTrainingHours} / {teacherStats.cpdTarget} jam
              </p>
            </div>
          </div>
          <Progress value={Math.min(100, teacherStats.cpdProgress)} className="h-3" />
        </Card>
      )}

      {/* Info Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-primary" /> Maklumat Peribadi
          </h3>
          <Separator className="mb-1" />
          <InfoRow icon={Mail} label="E-mel" value={user.email} mono />
          <InfoRow icon={Phone} label="Telefon" value={user.phone} mono />
          {user.icMasked && (
            <InfoRow icon={IdCard} label="No. KP (Disahkan)" value={user.icMasked} mono />
          )}
          {user.createdAt && (
            <InfoRow icon={Calendar} label="Ahli Sejak" value={formatDate(user.createdAt)} />
          )}
        </Card>

        <Card className="glass p-5 border-white/40 dark:border-white/10">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" /> Maklumat Institusi
          </h3>
          <Separator className="mb-1" />
          <InfoRow icon={Briefcase} label="Jawatan" value={user.position} />
          <InfoRow icon={Building2} label="Institusi / Sekolah" value={user.institution} />
          <InfoRow icon={ShieldCheck} label="Peranan" value={roleLabel(user.role)} />
          <InfoRow icon={BadgeCheck} label="Status Akaun" value={user.status === "active" ? "Aktif" : user.status} />
        </Card>
      </div>

      {/* Note for non-admin */}
      {user.role !== "admin" && (
        <Card className="glass p-4 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 flex items-center justify-center shrink-0">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-medium">Perlu kemaskini profil?</p>
              <p className="text-xs text-muted-foreground mt-1">
                Hubungi pentadbir sistem di <span className="font-mono">admin@alamin.edu.my</span> untuk mengemaskini
                maklumat peribadi seperti nama, jawatan, institusi, dan nombor telefon.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="glass-strong max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-primary" /> Edit Profil
            </DialogTitle>
            <DialogDescription>
              {user.role === "admin"
                ? "Kemaskini maklumat profil pengguna ini."
                : "Untuk pengguna bukan pentadbir, sila hubungi pentadbir sistem."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 max-h-[60vh] overflow-y-auto scroll-area-styled pr-1">
            <div className="space-y-1.5">
              <Label htmlFor="pf-name">Nama Penuh</Label>
              <Input
                id="pf-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={user.role !== "admin"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-position">Jawatan</Label>
              <Input
                id="pf-position"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                placeholder="Cth: Guru Mata Pelajaran"
                disabled={user.role !== "admin"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-institution">Institusi / Sekolah</Label>
              <Input
                id="pf-institution"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="Cth: SK Al Amin"
                disabled={user.role !== "admin"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-phone">Nombor Telefon</Label>
              <Input
                id="pf-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Cth: 012-3456789"
                disabled={user.role !== "admin"}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-bio">Bio (Pengenalan Diri)</Label>
              <Textarea
                id="pf-bio"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Ceritakan sedikit tentang diri anda…"
                rows={3}
                disabled
              />
              <p className="text-[11px] text-muted-foreground">Bio dikemas kini oleh pentadbir.</p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>
              <X className="w-4 h-4" /> Batal
            </Button>
            <Button onClick={handleSave} disabled={saving || user.role !== "admin"}>
              <Save className="w-4 h-4" />
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProfileView;
