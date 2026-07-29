"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, Plus, Pencil, Trash2, Layers, Users, Search,
  Tag, Clock, ArrowRight, X, GripVertical, FileText, Video,
  Presentation, Link as LinkIcon, ListChecks, Type, Save, PlusCircle,
} from "lucide-react";
import {
  apiGet, apiPost, apiPut, apiDelete, catClass, formatDate,
  CATEGORIES, type Course, type Module, type User,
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

const LEVELS = ["Asas", "Pertengahan", "Lanjutan"] as const;
const CONTENT_TYPES = [
  { value: "video", label: "Video", icon: Video },
  { value: "pdf", label: "PDF / Dokumen", icon: FileText },
  { value: "slides", label: "Slaid", icon: Presentation },
  { value: "link", label: "Pautan Luar", icon: LinkIcon },
  { value: "quiz", label: "Kuiz", icon: ListChecks },
  { value: "text", label: "Teks / Nota", icon: Type },
] as const;

interface CourseFormState {
  title: string;
  description: string;
  category: string;
  level: string;
  durationHours: string;
  tags: string;
  status: string;
}

const EMPTY_FORM: CourseFormState = {
  title: "",
  description: "",
  category: CATEGORIES[0],
  level: "Pertengahan",
  durationHours: "1",
  tags: "",
  status: "published",
};

function StatCard({ icon: Icon, label, value, color, delay }: {
  icon: typeof BookOpen; label: string; value: number | string; color: string; delay: number;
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

function ContentIcon({ type, className }: { type: string; className?: string }) {
  const found = CONTENT_TYPES.find((c) => c.value === type);
  const Icon = found?.icon || FileText;
  return <Icon className={className} />;
}

interface ModuleFormState {
  title: string;
  description: string;
  contentType: string;
  contentUrl: string;
  contentText: string;
  durationMin: string;
  quiz: { question: string; options: string[]; answer: number }[];
}

const EMPTY_MODULE_FORM: ModuleFormState = {
  title: "",
  description: "",
  contentType: "video",
  contentUrl: "",
  contentText: "",
  durationMin: "30",
  quiz: [],
};

export function AdminCoursesView() {
  const { openCourse } = useApp();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CourseFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [editForm, setEditForm] = useState<CourseFormState>(EMPTY_FORM);
  const [deleteCourse, setDeleteCourse] = useState<Course | null>(null);
  const [manageCourse, setManageCourse] = useState<Course | null>(null);

  const load = () => {
    setLoading(true);
    apiGet<{ courses: Course[] }>("/api/courses")
      .then((res) => setCourses(res.courses))
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const published = courses.filter((c) => c.status === "published").length;
    const byCat = CATEGORIES.map((cat) => ({
      cat,
      count: courses.filter((c) => c.category === cat).length,
    }));
    return { total: courses.length, published, byCat };
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    });
  }, [courses, search, categoryFilter]);

  const handleCreate = async () => {
    if (!createForm.title.trim() || !createForm.description.trim() || !createForm.category) {
      toast.error("Tajuk, deskripsi dan kategori diperlukan");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        category: createForm.category,
        level: createForm.level,
        durationHours: Number(createForm.durationHours) || 0,
        tags: createForm.tags
          ? createForm.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        status: createForm.status,
      };
      const res = await apiPost<{ course: Course }>("/api/courses", payload);
      setCourses((prev) => [res.course, ...prev]);
      toast.success("Kursus baharu berjaya dicipta");
      setCreateOpen(false);
      setCreateForm(EMPTY_FORM);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (c: Course) => {
    setEditCourse(c);
    setEditForm({
      title: c.title,
      description: c.description,
      category: c.category,
      level: c.level,
      durationHours: String(c.durationHours),
      tags: (c.tags || []).join(", "),
      status: c.status,
    });
  };

  const handleEdit = async () => {
    if (!editCourse) return;
    if (!editForm.title.trim() || !editForm.description.trim()) {
      toast.error("Tajuk dan deskripsi diperlukan");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        level: editForm.level,
        durationHours: Number(editForm.durationHours) || 0,
        tags: editForm.tags
          ? editForm.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        status: editForm.status,
      };
      const res = await apiPut<{ course: Course }>(`/api/courses/${editCourse.id}`, payload);
      setCourses((prev) => prev.map((c) => (c.id === res.course.id ? res.course : c)));
      toast.success("Kursus berjaya dikemas kini");
      setEditCourse(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCourse) return;
    try {
      await apiDelete(`/api/courses/${deleteCourse.id}`);
      setCourses((prev) => prev.filter((c) => c.id !== deleteCourse.id));
      toast.success("Kursus berjaya dipadam");
      setDeleteCourse(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" /> Pengurusan Kursus
          </h1>
          <p className="text-muted-foreground text-sm">
            Cipta, sunting dan urus modul kursus e-pembelajaran
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="glass">
          <Plus className="w-4 h-4" /> Cipta Kursus Baharu
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Jumlah Kursus" value={stats.total} color="bg-primary/10" delay={0} />
        <StatCard icon={Layers} label="Diterbitkan" value={stats.published} color="bg-emerald-500/10" delay={0.05} />
        <StatCard icon={Tag} label="Kategori Aktif" value={stats.byCat.filter((b) => b.count > 0).length} color="bg-amber-500/10" delay={0.1} />
        <StatCard icon={Users} label="Jumlah Pendaftaran" value={courses.reduce((s, c) => s + (c._count?.enrollments || 0), 0)} color="bg-teal-500/10" delay={0.15} />
      </div>

      <Card className="glass p-4 border-white/40 dark:border-white/10">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cari kursus..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 glass-input"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <Button
              size="sm"
              variant={categoryFilter === "all" ? "default" : "outline"}
              onClick={() => setCategoryFilter("all")}
              className={categoryFilter === "all" ? "" : "glass-input"}
            >
              Semua
            </Button>
            {CATEGORIES.map((cat) => {
              const cc = catClass(cat);
              const active = categoryFilter === cat;
              return (
                <Button
                  key={cat}
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    active ? "" : "glass-input",
                    !active && cc.text
                  )}
                >
                  {cat}
                </Button>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="glass border-white/40 dark:border-white/10">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground mb-3">Tiada kursus dijumpai</p>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Cipta Kursus Pertama
            </Button>
          </div>
        ) : (
          <div className="max-h-[600px] overflow-y-auto scroll-area-styled">
            <Table>
              <TableHeader className="sticky top-0 bg-background/80 backdrop-blur z-10">
                <TableRow>
                  <TableHead>Kursus</TableHead>
                  <TableHead className="hidden md:table-cell">Kategori</TableHead>
                  <TableHead className="hidden lg:table-cell">Tahap</TableHead>
                  <TableHead className="hidden md:table-cell text-center">Modul</TableHead>
                  <TableHead className="hidden lg:table-cell text-center">Pelajar</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c, i) => {
                  const cc = catClass(c.category);
                  return (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.02, 0.4) }}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <TableCell>
                        <button
                          onClick={() => openCourse(c.id)}
                          className="text-left group"
                        >
                          <p className="text-sm font-medium group-hover:text-primary transition-colors flex items-center gap-1">
                            {c.title}
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-1 max-w-md">
                            {c.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            <Clock className="w-3 h-3 inline mr-1" />
                            {c.durationHours} jam · {formatDate(c.createdAt)}
                          </p>
                        </button>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", cc.bg, cc.text)}>
                          {c.category}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm">{c.level}</TableCell>
                      <TableCell className="hidden md:table-cell text-center text-sm">
                        <Badge variant="secondary">{c._count?.modules || 0}</Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-center text-sm">
                        <Badge variant="secondary">{c._count?.enrollments || 0}</Badge>
                      </TableCell>
                      <TableCell>
                        {c.status === "published" ? (
                          <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-0">
                            Diterbitkan
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Draf</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setManageCourse(c)} title="Urus Modul">
                            <Layers className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(c)} title="Sunting">
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                            onClick={() => setDeleteCourse(c)}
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

      {/* Create / Edit course dialog — shared form */}
      <CourseFormDialog
        open={createOpen}
        onOpenChange={(o) => { setCreateOpen(o); if (!o) setCreateForm(EMPTY_FORM); }}
        title="Cipta Kursus Baharu"
        description="Isi butiran kursus. Anda boleh menambah modul selepas kursus dicipta."
        form={createForm}
        setForm={setCreateForm}
        onSave={handleCreate}
        saving={saving}
      />
      <CourseFormDialog
        open={!!editCourse}
        onOpenChange={(o) => { if (!o) setEditCourse(null); }}
        title="Sunting Kursus"
        description="Kemas kini maklumat kursus."
        form={editForm}
        setForm={setEditForm}
        onSave={handleEdit}
        saving={saving}
      />

      {/* Delete confirm */}
      <AlertDialog open={!!deleteCourse} onOpenChange={(o) => !o && setDeleteCourse(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" /> Padam Kursus
            </AlertDialogTitle>
            <AlertDialogDescription>
              Adakah anda pasti mahu memadam kursus{" "}
              <span className="font-semibold text-foreground">{deleteCourse?.title}</span>?
              Tindakan ini akan memadam semua modul, kuiz dan rekod pendaftaran berkaitan.
              <strong className="text-rose-500"> Tindakan ini tidak boleh dikembalikan.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Ya, Padam Kursus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Manage modules dialog */}
      {manageCourse && (
        <ModulesDialog
          course={manageCourse}
          onClose={() => setManageCourse(null)}
        />
      )}
    </div>
  );
}

// ===== Course Form Dialog =====
function CourseFormDialog({ open, onOpenChange, title, description, form, setForm, onSave, saving }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  form: CourseFormState;
  setForm: (f: CourseFormState) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-lg max-h-[90vh] overflow-y-auto scroll-area-styled">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" /> {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Tajuk Kursus *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="cth. Pedagogi Pemikiran Reka"
              className="glass-input"
            />
          </div>
          <div className="space-y-2">
            <Label>Deskripsi *</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Huraian ringkas tentang kursus..."
              rows={4}
              className="glass-input resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Kategori *</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tahap</Label>
              <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
                <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Durasi (jam)</Label>
              <Input
                type="number"
                min={0}
                value={form.durationHours}
                onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
                className="glass-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Diterbitkan</SelectItem>
                  <SelectItem value="draft">Draf</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> Tag (pisahkan dengan koma)</Label>
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="cth. AI, Pemikiran Kritis, STEM"
              className="glass-input"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Batal</Button>
          <Button onClick={onSave} disabled={saving}>
            <Save className="w-4 h-4 mr-1" />
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Modules Management Dialog =====
function ModulesDialog({ course, onClose }: { course: Course; onClose: () => void }) {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<ModuleFormState>(EMPTY_MODULE_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Module | null>(null);

  const loadModules = () => {
    setLoading(true);
    apiGet<{ course: Course & { modules: Module[] } }>(`/api/courses/${course.id}`)
      .then((res) => setModules(res.course.modules || []))
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadModules(); }, [course.id]);

  const handleAddModule = async () => {
    if (!form.title.trim() || !form.contentType) {
      toast.error("Tajuk dan jenis kandungan diperlukan");
      return;
    }
    setSaving(true);
    try {
      const quiz = form.contentType === "quiz"
        ? form.quiz
            .filter((q) => q.question.trim() && q.options.filter((o) => o.trim()).length === 4)
            .map((q) => ({
              question: q.question.trim(),
              options: q.options.map((o) => o.trim()),
              answer: q.answer,
            }))
        : [];
      if (form.contentType === "quiz" && quiz.length === 0) {
        toast.error("Sekurang-kurangnya satu soalan kuiz dengan 4 pilihan diperlukan");
        setSaving(false);
        return;
      }
      const payload = {
        courseId: course.id,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        contentType: form.contentType,
        contentUrl: form.contentUrl.trim() || undefined,
        contentText: form.contentText.trim() || undefined,
        durationMin: Number(form.durationMin) || 0,
        quiz,
      };
      const res = await apiPost<{ module: Module }>("/api/modules", payload);
      setModules((prev) => [...prev, res.module]);
      toast.success("Modul berjaya ditambah");
      setForm(EMPTY_MODULE_FORM);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = async () => {
    if (!deleteTarget) return;
    try {
      await apiDelete(`/api/modules/${deleteTarget.id}`);
      setModules((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast.success("Modul dipadam");
      setDeleteTarget(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const addQuiz = () => {
    setForm({
      ...form,
      quiz: [...form.quiz, { question: "", options: ["", "", "", ""], answer: 0 }],
    });
  };
  const updateQuiz = (idx: number, field: "question" | "answer", value: string | number) => {
    const next = [...form.quiz];
    if (field === "question") next[idx].question = value as string;
    else next[idx].answer = value as number;
    setForm({ ...form, quiz: next });
  };
  const updateQuizOption = (qi: number, oi: number, value: string) => {
    const next = [...form.quiz];
    next[qi].options[oi] = value;
    setForm({ ...form, quiz: next });
  };
  const removeQuiz = (idx: number) => {
    setForm({ ...form, quiz: form.quiz.filter((_, i) => i !== idx) });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="glass-strong max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" /> Modul Kursus
          </DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{course.title}</span> — tambah, urus dan padam modul pembelajaran.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto scroll-area-styled space-y-4 pr-1">
          {/* Existing modules */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-muted-foreground" />
              Modul Sedia Ada ({modules.length})
            </h4>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
              </div>
            ) : modules.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground border border-dashed rounded-xl">
                Belum ada modul. Tambah modul baharu di bawah.
              </div>
            ) : (
              <div className="space-y-1.5">
                {modules.map((m, i) => (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-2 shrink-0">
                      <GripVertical className="w-4 h-4 text-muted-foreground/50" />
                      <span className="w-6 h-6 rounded-md bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">{i + 1}</span>
                    </div>
                    <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", "bg-primary/10")}>
                      <ContentIcon type={m.contentType} className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {CONTENT_TYPES.find((c) => c.value === m.contentType)?.label || m.contentType} · {m.durationMin} min
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                      onClick={() => setDeleteTarget(m)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Add new module form */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-primary" /> Tambah Modul Baharu
            </h4>
            <div className="space-y-2">
              <Label>Tajuk Modul *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="cth. Pengenalan kepada Pedagogi"
                className="glass-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Deskripsi</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                className="glass-input resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Jenis Kandungan *</Label>
                <Select value={form.contentType} onValueChange={(v) => setForm({ ...form, contentType: v, quiz: v === "quiz" ? form.quiz : [] })}>
                  <SelectTrigger className="glass-input"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONTENT_TYPES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        <span className="flex items-center gap-2"><c.icon className="w-3.5 h-3.5" /> {c.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Durasi (minit)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.durationMin}
                  onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                  className="glass-input"
                />
              </div>
            </div>
            {(form.contentType === "video" || form.contentType === "pdf" || form.contentType === "slides" || form.contentType === "link") && (
              <div className="space-y-2">
                <Label>URL Kandungan</Label>
                <Input
                  value={form.contentUrl}
                  onChange={(e) => setForm({ ...form, contentUrl: e.target.value })}
                  placeholder="https://..."
                  className="glass-input"
                />
              </div>
            )}
            {(form.contentType === "text" || form.contentType === "slides") && (
              <div className="space-y-2">
                <Label>Teks / Nota Kandungan</Label>
                <Textarea
                  value={form.contentText}
                  onChange={(e) => setForm({ ...form, contentText: e.target.value })}
                  rows={5}
                  placeholder="Tulis nota atau transkripsi slaid di sini..."
                  className="glass-input resize-none"
                />
              </div>
            )}
            {form.contentType === "quiz" && (
              <div className="space-y-3 p-3 rounded-xl bg-muted/30 border border-dashed">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5"><ListChecks className="w-3.5 h-3.5" /> Soalan Kuiz</Label>
                  <Button size="sm" variant="outline" onClick={addQuiz}>
                    <Plus className="w-3 h-3 mr-1" /> Soalan
                  </Button>
                </div>
                {form.quiz.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">Belum ada soalan. Klik &ldquo;Soalan&rdquo; untuk menambah.</p>
                )}
                {form.quiz.map((q, qi) => (
                  <div key={qi} className="space-y-2 p-3 rounded-lg bg-background/60 border">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground">S{qi + 1}</span>
                      <Input
                        value={q.question}
                        onChange={(e) => updateQuiz(qi, "question", e.target.value)}
                        placeholder="Soalan..."
                        className="glass-input flex-1 h-8 text-sm"
                      />
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500" onClick={() => removeQuiz(qi)}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name={`quiz-${qi}`}
                          checked={q.answer === oi}
                          onChange={() => updateQuiz(qi, "answer", oi)}
                          className="accent-primary"
                        />
                        <span className="text-xs font-medium text-muted-foreground w-4">{String.fromCharCode(65 + oi)}.</span>
                        <Input
                          value={opt}
                          onChange={(e) => updateQuizOption(qi, oi, e.target.value)}
                          placeholder={`Pilihan ${String.fromCharCode(65 + oi)}`}
                          className="glass-input flex-1 h-8 text-sm"
                        />
                      </label>
                    ))}
                    <p className="text-[10px] text-muted-foreground">Pilih jawapan yang betul.</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
          <Button onClick={handleAddModule} disabled={saving}>
            <Plus className="w-4 h-4 mr-1" />
            {saving ? "Menambah..." : "Tambah Modul"}
          </Button>
        </DialogFooter>
      </DialogContent>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="glass-strong">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" /> Padam Modul
            </AlertDialogTitle>
            <AlertDialogDescription>
              Padam modul <span className="font-semibold text-foreground">{deleteTarget?.title}</span>?
              Soalan kuiz dalam modul ini juga akan terpadam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteModule}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Ya, Padam
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

export default AdminCoursesView;
