"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Users, GraduationCap, UserCog, Search, Pencil, UserX,
  ShieldCheck, Mail, Building2, Phone, CheckCircle2, XCircle,
} from "lucide-react";
import {
  apiGet, apiPatch, apiDelete, type User, roleLabel, formatDateTime,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { cn } from "@/lib/utils";

// Explicit role badge colors (no dynamic Tailwind class names)
const ROLE_BADGE: Record<string, string> = {
  admin: "bg-primary/10 text-primary border-primary/20",
  teacher: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  student: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
};

const ROLE_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "admin", label: "Pentadbir" },
  { value: "teacher", label: "Guru" },
  { value: "student", label: "Pelajar" },
] as const;

function StatCard({ icon: Icon, label, value, color, delay }: {
  icon: typeof Users; label: string; value: number; color: string; delay: number;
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

interface EditFormState {
  id: string;
  name: string;
  role: string;
  position: string;
  institution: string;
  phone: string;
  cpdTarget: number;
  status: string;
}

export function AdminUsersView() {
  const { user: currentUser } = useApp() as { user: User };
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  const load = () => {
    setLoading(true);
    apiGet<{ users: User[] }>("/api/users")
      .then((res) => setUsers(res.users))
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    total: users.length,
    teachers: users.filter((u) => u.role === "teacher").length,
    students: users.filter((u) => u.role === "student").length,
    admins: users.filter((u) => u.role === "admin").length,
  }), [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.institution || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const openEdit = (u: User) => {
    setEditForm({
      id: u.id,
      name: u.name,
      role: u.role,
      position: u.position || "",
      institution: u.institution || "",
      phone: u.phone || "",
      cpdTarget: u.cpdTarget ?? 0,
      status: u.status || "active",
    });
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editForm) return;
    if (!editForm.name.trim()) {
      toast.error("Nama tidak boleh kosong");
      return;
    }
    setSaving(true);
    try {
      const res = await apiPatch<{ user: User }>("/api/users", {
        id: editForm.id,
        name: editForm.name.trim(),
        role: editForm.role,
        position: editForm.position,
        institution: editForm.institution,
        phone: editForm.phone,
        cpdTarget: editForm.cpdTarget,
        status: editForm.status,
      });
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? { ...u, ...res.user } : u)));
      toast.success("Pengguna berjaya dikemas kini");
      setEditOpen(false);
      setEditForm(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await apiDelete(`/api/users?id=${deactivateTarget.id}`);
      setUsers((prev) =>
        prev.map((u) => (u.id === deactivateTarget.id ? { ...u, status: "inactive" } : u))
      );
      toast.success(`${deactivateTarget.name} telah dinyahaktifkan`);
      setDeactivateTarget(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <UserCog className="w-6 h-6 text-primary" /> Pengurusan Pengguna
        </h1>
        <p className="text-muted-foreground text-sm">
          Urus akaun pentadbir, guru dan pelajar Al Amin Edu Oasis
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Jumlah Pengguna" value={stats.total} color="bg-primary/10" delay={0} />
        <StatCard icon={ShieldCheck} label="Pentadbir" value={stats.admins} color="bg-primary/10" delay={0.05} />
        <StatCard icon={GraduationCap} label="Guru" value={stats.teachers} color="bg-emerald-500/10" delay={0.1} />
        <StatCard icon={Users} label="Pelajar" value={stats.students} color="bg-amber-500/10" delay={0.15} />
      </div>

      <Card className="glass p-4 border-white/40 dark:border-white/10">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama, e-mel atau institusi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 glass-input"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {ROLE_FILTERS.map((r) => (
              <Button
                key={r.value}
                size="sm"
                variant={roleFilter === r.value ? "default" : "outline"}
                onClick={() => setRoleFilter(r.value)}
                className={roleFilter === r.value ? "" : "glass-input"}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="glass border-white/40 dark:border-white/10">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">Tiada pengguna dijumpai</p>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto scroll-area-styled">
            <Table>
              <TableHeader className="sticky top-0 bg-background/80 backdrop-blur z-10">
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead className="hidden md:table-cell">E-mel</TableHead>
                  <TableHead>Peranan</TableHead>
                  <TableHead className="hidden lg:table-cell">Institusi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden xl:table-cell">Dicipta</TableHead>
                  <TableHead className="text-right">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((u, i) => (
                  <motion.tr
                    key={u.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.02, 0.4) }}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                          {u.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {u.name}
                            {u.id === currentUser.id && (
                              <span className="ml-2 text-[10px] text-muted-foreground">(Anda)</span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground truncate md:hidden">{u.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", ROLE_BADGE[u.role] || ROLE_BADGE.student)}>
                        {roleLabel(u.role)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{u.institution || "-"}</TableCell>
                    <TableCell>
                      {u.status === "active" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-0">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Aktif
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-muted text-muted-foreground hover:bg-muted">
                          <XCircle className="w-3 h-3 mr-1" /> Tidak Aktif
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell text-xs text-muted-foreground">
                      {u.createdAt ? formatDateTime(u.createdAt) : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(u)} title="Sunting">
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                          onClick={() => setDeactivateTarget(u)}
                          disabled={u.id === currentUser.id || u.status === "inactive"}
                          title="Nyahaktifkan"
                        >
                          <UserX className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Edit user dialog */}
      <Dialog open={editOpen} onOpenChange={(o) => { setEditOpen(o); if (!o) setEditForm(null); }}>
        <DialogContent className="glass-strong max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4 text-primary" /> Sunting Pengguna
            </DialogTitle>
            <DialogDescription>
              Kemas kini maklumat pengguna. Perubahan akan disimpan serta-merta.
            </DialogDescription>
          </DialogHeader>
          {editForm && (
            <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto scroll-area-styled pr-1">
              <div className="space-y-2">
                <Label>Nama Penuh</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="glass-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Peranan</Label>
                  <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v })}>
                    <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Pentadbir</SelectItem>
                      <SelectItem value="teacher">Guru</SelectItem>
                      <SelectItem value="student">Pelajar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                    <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Aktif</SelectItem>
                      <SelectItem value="inactive">Tidak Aktif</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><UserCog className="w-3.5 h-3.5" /> Jawatan</Label>
                <Input
                  value={editForm.position}
                  onChange={(e) => setEditForm({ ...editForm, position: e.target.value })}
                  placeholder="cth. Guru Besar"
                  className="glass-input"
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Institusi</Label>
                <Input
                  value={editForm.institution}
                  onChange={(e) => setEditForm({ ...editForm, institution: e.target.value })}
                  placeholder="cth. SK Al Amin"
                  className="glass-input"
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Telefon</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="012-3456789"
                  className="glass-input"
                />
              </div>
              {editForm.role === "teacher" && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Sasaran CPD (jam/tahun)
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={editForm.cpdTarget}
                    onChange={(e) => setEditForm({ ...editForm, cpdTarget: Number(e.target.value) })}
                    className="glass-input"
                  />
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditOpen(false); setEditForm(null); }} disabled={saving}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate confirm */}
      <AlertDialog open={!!deactivateTarget} onOpenChange={(o) => !o && setDeactivateTarget(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserX className="w-5 h-5 text-rose-500" /> Nyahaktifkan Pengguna
            </AlertDialogTitle>
            <AlertDialogDescription>
              Adakah anda pasti mahu menyahaktifkan{" "}
              <span className="font-semibold text-foreground">{deactivateTarget?.name}</span>?
              Pengguna ini tidak akan dapat log masuk lagi, tetapi rekodnya kekal dalam sistem.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Ya, Nyahaktifkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default AdminUsersView;
