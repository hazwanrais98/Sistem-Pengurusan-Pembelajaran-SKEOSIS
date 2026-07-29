"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, BookOpen, Clock, Layers, Users, CheckCircle2, PlayCircle, FileText,
  Presentation, ExternalLink, HelpCircle, Lock, ShieldCheck, AlertCircle, Award,
  ChevronRight, User as UserIcon, Loader2, RefreshCw, XCircle, Trophy,
} from "lucide-react";
import {
  apiGet, apiPost, apiPatch, catClass, formatDate, type Course, type Module, type QuizQuestion,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface CourseDetailData {
  course: Course & {
    modules: (Module & { _count?: { quizQuestions: number } })[];
    creator?: { name: string; position?: string | null; institution?: string | null };
  };
  _count?: { modules: number; enrollments: number };
  enrollment: {
    id: string;
    progressPercent: number;
    status: string;
    enrolledAt: string;
    completedAt?: string | null;
  } | null;
  moduleProgress: Record<string, boolean>;
}

// Map contentType -> icon
function contentTypeIcon(ct: string) {
  switch (ct) {
    case "video": return PlayCircle;
    case "pdf": return FileText;
    case "slides": return Presentation;
    case "link": return ExternalLink;
    case "quiz": return HelpCircle;
    case "text":
    default: return FileText;
  }
}

function contentTypeLabel(ct: string): string {
  switch (ct) {
    case "video": return "Video";
    case "pdf": return "PDF";
    case "slides": return "Slaid";
    case "link": return "Pautan";
    case "quiz": return "Kuiz";
    case "text": return "Teks";
    default: return "Kandungan";
  }
}

function isYouTube(url: string): string | null {
  // Returns embed URL if YouTube, else null
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

// ============ Registration form dialog ============
function RegistrationFormDialog({
  open, onOpenChange, course, user, onEnrolled,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  course: CourseDetailData["course"];
  user: { name: string; institution?: string | null } | null;
  onEnrolled: () => void;
}) {
  const [fullName, setFullName] = useState(user?.name ?? "");
  const [icNumber, setIcNumber] = useState("");
  const [schoolName, setSchoolName] = useState(user?.institution ?? "");
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [icError, setIcError] = useState<string | null>(null);

  // Sync when opening
  useEffect(() => {
    if (open) {
      setFullName(user?.name ?? "");
      setIcNumber("");
      setSchoolName(user?.institution ?? "");
      setAgree(false);
      setIcError(null);
    }
  }, [open, user]);

  const validateIC = (val: string): string | null => {
    const digits = val.replace(/\D/g, "");
    if (digits.length === 0) return "No. Kad Pengenalan diperlukan";
    if (digits.length !== 12) return `Mesti 12 digit (kini ${digits.length})`;
    const mm = parseInt(digits.slice(2, 4), 10);
    const dd = parseInt(digits.slice(4, 6), 10);
    if (mm < 1 || mm > 12) return "Bulan tidak sah (01-12)";
    if (dd < 1 || dd > 31) return "Hari tidak sah (01-31)";
    return null;
  };

  const onICChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 12);
    // Format as YYMMDD-PB-XXXX
    let formatted = digits;
    if (digits.length > 6) formatted = `${digits.slice(0, 6)}-${digits.slice(6, 8)}-${digits.slice(8)}`;
    else if (digits.length > 8) formatted = `${digits.slice(0, 6)}-${digits.slice(6, 8)}-${digits.slice(8)}`;
    else if (digits.length > 6) formatted = `${digits.slice(0, 6)}-${digits.slice(6)}`;
    setIcNumber(formatted);
    setIcError(digits.length > 0 && digits.length !== 12 ? `Mesti 12 digit (kini ${digits.length})` : null);
  };

  const handleSubmit = async () => {
    const icErr = validateIC(icNumber);
    if (icErr) {
      setIcError(icErr);
      return;
    }
    if (!fullName.trim() || !schoolName.trim()) {
      toast.error("Sila lengkapkan nama penuh dan nama sekolah");
      return;
    }
    if (!agree) {
      toast.error("Sila setuju dengan notis PDPA");
      return;
    }
    setSubmitting(true);
    try {
      await apiPost("/api/enrollments", {
        courseId: course.id,
        fullName: fullName.trim(),
        icNumber: icNumber.replace(/\D/g, ""),
        schoolName: schoolName.trim(),
      });
      toast.success("Pendaftaran berjaya! Anda kini boleh mula belajar.");
      onOpenChange(false);
      onEnrolled();
    } catch (e) {
      const err = e as Error;
      if (err.message.toLowerCase().includes("telah didaftarkan") || err.message.includes("IC ini")) {
        toast.error("No. IC ini telah didaftarkan untuk kursus ini sebelum ini.");
      } else {
        toast.error(err.message || "Pendaftaran gagal");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-lg max-h-[90vh] overflow-y-auto scroll-area-styled">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            Borang Pendaftaran Kursus
          </DialogTitle>
          <DialogDescription>
            Lengkapkan maklumat untuk mendaftar: <span className="font-medium text-foreground">{course.title}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Nama Penuh <span className="text-rose-500">*</span></Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Cth: Nurul Huda binti Ahmad"
              className="glass-input"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="icNumber">No. Kad Pengenalan (12 digit) <span className="text-rose-500">*</span></Label>
            <Input
              id="icNumber"
              value={icNumber}
              onChange={(e) => onICChange(e.target.value)}
              placeholder="990101-14-1234"
              inputMode="numeric"
              className={cn("glass-input", icError && "border-rose-500 focus-visible:ring-rose-500/30")}
              aria-invalid={!!icError}
            />
            {icError ? (
              <p className="text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {icError}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Format: YYMMDD-PB-XXXX (sebagaimana dalam kad pengenalan)</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="schoolName">Nama Sekolah / Institusi <span className="text-rose-500">*</span></Label>
            <Input
              id="schoolName"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Cth: SMK Al Amin, Kuala Lumpur"
              className="glass-input"
            />
          </div>

          {/* PDPA Notice */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-foreground/80">
                <p className="font-semibold mb-1">Notis Perlindungan Data Peribadi (PDPA)</p>
                <p className="leading-relaxed">
                  Maklumat peribadi anda (nama, No. IC, sekolah) akan dikumpulkan dan disulitkan untuk tujuan
                  pendaftaran kursus, pengeluaran sijil dan laporan CPD sahaja. No. IC disulitkan dengan
                  AES-256 dan tidak didedahkan kepada umum.
                </p>
              </div>
            </div>
            <label className="flex items-start gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-primary"
              />
              <span className="text-xs">Saya bersetuju dengan notis PDPA di atas dan mengaku maklumat yang diberikan adalah benar.</span>
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Mendaftar...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Daftar Sekarang
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============ Quiz Component ============
interface QuizResultState {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
}

function QuizModule({
  moduleId, enrollmentId, isCompleted, onCompleted, readOnly,
}: {
  moduleId: string;
  enrollmentId: string | null;
  isCompleted: boolean;
  onCompleted: () => void;
  readOnly: boolean; // admin viewing
}) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResultState | null>(null);

  useEffect(() => {
    setLoading(true);
    apiGet<{ module: Module; questions: QuizQuestion[] }>(`/api/modules/${moduleId}`)
      .then((res) => setQuestions(res.questions ?? []))
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [moduleId]);

  const canSubmit = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined);

  const handleSubmit = async () => {
    if (!canSubmit) {
      toast.error("Sila jawab semua soalan sebelum dihantar");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<QuizResultState>("/api/quiz/submit", { moduleId, answers });
      setResult(res);
      if (res.passed) {
        toast.success(`Tahniah! Anda lulus dengan markah ${res.score}%`);
        onCompleted();
      } else {
        toast.error(`Anda belum lulus (${res.score}%). Markah lulus ialah 60%.`);
      }
    } catch (e) {
      toast.error((e as Error).message || "Gagal menghantar kuiz");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3 py-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-6 text-sm text-muted-foreground">
        <HelpCircle className="w-10 h-10 mx-auto mb-2 opacity-40" />
        Tiada soalan kuiz tersedia untuk modul ini.
      </div>
    );
  }

  return (
    <div className="space-y-4 py-2">
      {result && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={cn(
            "rounded-2xl p-4 border flex items-center gap-4",
            result.passed
              ? "bg-emerald-500/10 border-emerald-500/30"
              : "bg-rose-500/10 border-rose-500/30"
          )}
        >
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
            result.passed ? "bg-emerald-500/20" : "bg-rose-500/20"
          )}>
            {result.passed ? <Trophy className="w-6 h-6 text-emerald-500" /> : <XCircle className="w-6 h-6 text-rose-500" />}
          </div>
          <div className="flex-1">
            <p className="font-semibold">{result.passed ? "Lulus!" : "Belum Lulus"}</p>
            <p className="text-sm text-muted-foreground">
              Skor: {result.correct}/{result.total} ({result.score}%) · Markah lulus: 60%
            </p>
          </div>
          {!result.passed && !readOnly && (
            <Button size="sm" variant="outline" onClick={() => { setResult(null); setAnswers({}); }}>
              Cuba Semula
            </Button>
          )}
        </motion.div>
      )}

      {questions.map((q, i) => (
        <div key={q.id} className="rounded-xl border border-white/40 dark:border-white/10 bg-background/40 p-4">
          <p className="font-medium mb-3 flex items-start gap-2">
            <span className="shrink-0 w-6 h-6 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <span>{q.question}</span>
          </p>
          <RadioGroup
            value={answers[q.id] !== undefined ? String(answers[q.id]) : ""}
            onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: parseInt(v, 10) }))}
            disabled={!!result || readOnly}
            className="space-y-2"
          >
            {q.options.map((opt, idx) => {
              const isCorrect = result && q.answer === idx;
              const isWrong = result && answers[q.id] === idx && q.answer !== idx;
              return (
                <label
                  key={idx}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors",
                    isCorrect && "border-emerald-500/50 bg-emerald-500/10",
                    isWrong && "border-rose-500/50 bg-rose-500/10",
                    !result && !readOnly && "hover:bg-muted/50 border-white/40 dark:border-white/10",
                    (result || readOnly) && "cursor-default",
                    !isCorrect && !isWrong && "border-white/40 dark:border-white/10"
                  )}
                >
                  <RadioGroupItem value={String(idx)} id={`${q.id}-${idx}`} disabled={!!result || readOnly} />
                  <span className="text-sm flex-1">{opt}</span>
                  {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  {isWrong && <XCircle className="w-4 h-4 text-rose-500" />}
                </label>
              );
            })}
          </RadioGroup>
        </div>
      ))}

      {!readOnly && (
        <div className="flex justify-end gap-2 pt-2">
          {!result && (
            <Button onClick={handleSubmit} disabled={submitting || !canSubmit}>
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Menghantar...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Hantar Jawapan
                </>
              )}
            </Button>
          )}
        </div>
      )}

      {result?.passed && (
        <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> Modul telah ditandakan sebagai selesai.
        </div>
      )}
    </div>
  );
}

// ============ Module Content Viewer ============
function ModuleViewer({
  module: mod, enrollmentId, isCompleted, onCompleted, readOnly,
}: {
  module: Module;
  enrollmentId: string | null;
  isCompleted: boolean;
  onCompleted: () => void;
  readOnly: boolean;
}) {
  const [marking, setMarking] = useState(false);

  const handleMarkComplete = async () => {
    if (!enrollmentId || readOnly) return;
    setMarking(true);
    try {
      await apiPatch(`/api/enrollments/${enrollmentId}`, { moduleId: mod.id, completed: true });
      toast.success("Modul ditandakan sebagai selesai");
      onCompleted();
    } catch (e) {
      toast.error((e as Error).message || "Gagal menandakan modul");
    } finally {
      setMarking(false);
    }
  };

  const youtubeEmbed = mod.contentUrl ? isYouTube(mod.contentUrl) : null;

  return (
    <div className="space-y-4">
      {mod.description && (
        <p className="text-sm text-muted-foreground">{mod.description}</p>
      )}

      {/* Content rendering */}
      {mod.contentType === "text" && (
        <div className="rounded-xl border border-white/40 dark:border-white/10 bg-background/40 p-4">
          {mod.contentText ? (
            <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap text-sm leading-relaxed">
              {mod.contentText}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">Tiada kandungan teks untuk modul ini.</p>
          )}
        </div>
      )}

      {mod.contentType === "video" && mod.contentUrl && (
        youtubeEmbed ? (
          <div className="relative aspect-video rounded-xl overflow-hidden border border-white/40 dark:border-white/10 bg-black">
            <iframe
              src={youtubeEmbed}
              title={mod.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        ) : (
          <a
            href={mod.contentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl border border-white/40 dark:border-white/10 bg-background/40 p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <PlayCircle className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Buka Video</p>
                <p className="text-xs text-muted-foreground truncate">{mod.contentUrl}</p>
              </div>
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </div>
          </a>
        )
      )}

      {(mod.contentType === "pdf" || mod.contentType === "slides" || mod.contentType === "link") && mod.contentUrl && (
        <a
          href={mod.contentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-xl border border-white/40 dark:border-white/10 bg-background/40 p-4 hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              {mod.contentType === "pdf" ? <FileText className="w-6 h-6 text-primary" /> :
                mod.contentType === "slides" ? <Presentation className="w-6 h-6 text-primary" /> :
                <ExternalLink className="w-6 h-6 text-primary" />}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">
                {mod.contentType === "pdf" ? "Buka Dokumen PDF" :
                  mod.contentType === "slides" ? "Buka Slaid" : "Buka Pautan"}
              </p>
              <p className="text-xs text-muted-foreground truncate">{mod.contentUrl}</p>
            </div>
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
          </div>
        </a>
      )}

      {mod.contentType === "quiz" && (
        <QuizModule
          moduleId={mod.id}
          enrollmentId={enrollmentId}
          isCompleted={isCompleted}
          onCompleted={onCompleted}
          readOnly={readOnly}
        />
      )}

      {/* Mark complete button (non-quiz modules) */}
      {mod.contentType !== "quiz" && !readOnly && enrollmentId && (
        <div className="flex justify-end pt-2">
          {isCompleted ? (
            <Badge className="bg-emerald-500 text-white">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Selesai
            </Badge>
          ) : (
            <Button onClick={handleMarkComplete} disabled={marking} variant="outline" className="glass">
              {marking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Tandai Selesai
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ============ Main CourseDetailView ============
export function CourseDetailView() {
  const { user, setView, selectedCourseId } = useApp() as {
    user: { name: string; role: string; institution?: string | null } | null;
    setView: (v: never) => void;
    selectedCourseId: string | null;
  };

  const [data, setData] = useState<CourseDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [regOpen, setRegOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchDetail = useCallback(() => {
    if (!selectedCourseId) return;
    apiGet<CourseDetailData>(`/api/courses/${selectedCourseId}`)
      .then((res) => {
        setData(res);
        if (res.course.modules?.length > 0) {
          setActiveModuleId((prev) => prev ?? res.course.modules[0].id);
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [selectedCourseId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail, refreshKey]);

  const refresh = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const scrollToTop = () => {
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!selectedCourseId) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Card className="glass p-8 text-center border-white/40 dark:border-white/10">
          <p className="text-muted-foreground mb-3">Tiada kursus dipilih.</p>
          <Button onClick={() => setView("courses" as never)} className="glass">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
          </Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Skeleton className="h-10 w-48" />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <Button variant="outline" onClick={() => setView("courses" as never)} className="glass">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Button>
        <Card className="glass p-8 text-center border-rose-500/30">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <p className="font-medium mb-1">Gagal memuatkan kursus</p>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <Button onClick={fetchDetail} variant="outline" className="glass">
            <RefreshCw className="w-4 h-4" /> Cuba semula
          </Button>
        </Card>
      </div>
    );
  }

  const { course, enrollment, moduleProgress } = data;
  const cc = catClass(course.category);
  const isAdmin = user?.role === "admin";
  const isEnrolled = !!enrollment || isAdmin;
  const modules = course.modules ?? [];
  const activeModule = modules.find((m) => m.id === activeModuleId) ?? null;
  const completedCount = modules.filter((m) => moduleProgress[m.id]).length;
  const progressPercent = enrollment?.progressPercent ?? 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto" ref={containerRef}>
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => setView("courses" as never)} className="glass">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Button>
        <Button variant="ghost" size="sm" onClick={refresh} disabled={loading}>
          <RefreshCw className="w-4 h-4" /> Muat semula
        </Button>
      </div>

      {/* Course header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="glass-strong p-6 border-white/40 dark:border-white/10 overflow-hidden relative">
          <div className={cn("absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl opacity-30", cc.solid)} />
          <div className="relative flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border", cc.bg, cc.text, cc.border)}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", cc.solid)} />
                  {course.category}
                </span>
                <Badge variant="outline">{course.level}</Badge>
                <Badge variant="outline">
                  <Clock className="w-3 h-3 mr-1" /> {course.durationHours} jam
                </Badge>
                {course.status !== "published" && (
                  <Badge variant="secondary">{course.status}</Badge>
                )}
              </div>
              <h1 className="text-2xl font-bold leading-tight">{course.title}</h1>
              {course.creator?.name && (
                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5" /> Dicipta oleh {course.creator.name}
                  {course.creator.institution ? ` · ${course.creator.institution}` : ""}
                </p>
              )}
            </div>
            {isEnrolled && enrollment && (
              <div className="lg:text-right shrink-0">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Kemajuan Anda</p>
                <p className="text-3xl font-bold text-gradient">{progressPercent}%</p>
                <p className="text-xs text-muted-foreground">{completedCount}/{modules.length} modul selesai</p>
              </div>
            )}
          </div>
        </Card>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT — Modules + Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Modules list */}
          <Card className="glass p-5 border-white/40 dark:border-white/10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary" />
                Modul Kursus
                <span className="text-xs font-normal text-muted-foreground">({modules.length})</span>
              </h2>
              {isEnrolled && modules.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {completedCount}/{modules.length} selesai
                </span>
              )}
            </div>

            {modules.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Tiada modul dalam kursus ini lagi.
              </p>
            ) : (
              <div className="space-y-2 max-h-[28rem] overflow-y-auto scroll-area-styled pr-1">
                {modules.map((m, i) => {
                  const Icon = contentTypeIcon(m.contentType);
                  const done = !!moduleProgress[m.id];
                  const active = m.id === activeModuleId;
                  const locked = !isEnrolled && !isAdmin;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        if (locked) {
                          toast.info("Sila daftar kursus dahulu untuk mengakses modul.");
                          return;
                        }
                        setActiveModuleId(m.id);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                        active
                          ? "bg-primary/10 border-primary/30 shadow-sm"
                          : "bg-background/40 border-white/40 dark:border-white/10 hover:bg-muted/50",
                        locked && "opacity-60 cursor-not-allowed"
                      )}
                    >
                      <div className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold",
                        done ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : active ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}>
                        {done ? <CheckCircle2 className="w-5 h-5" /> : i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium truncate", active && "text-primary")}>{m.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2">
                          <Icon className="w-3 h-3" />
                          {contentTypeLabel(m.contentType)} · {m.durationMin} min
                          {m.contentType === "quiz" && m._count?.quizQuestions ? ` · ${m._count.quizQuestions} soalan` : ""}
                        </p>
                      </div>
                      {locked ? (
                        <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronRight className={cn("w-4 h-4 shrink-0 transition-transform", active && "rotate-90 text-primary")} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Active module content viewer */}
          {activeModule && (
            <motion.div
              key={activeModule.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="glass p-5 border-white/40 dark:border-white/10">
                <div className="flex items-start justify-between gap-3 mb-4 pb-4 border-b border-white/40 dark:border-white/10">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-muted-foreground">
                        Modul {modules.findIndex((m) => m.id === activeModule.id) + 1} dari {modules.length}
                      </span>
                      {moduleProgress[activeModule.id] && (
                        <Badge className="bg-emerald-500 text-white text-xs">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Selesai
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold">{activeModule.title}</h3>
                  </div>
                  <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", cc.bg)}>
                    {(() => {
                      const Icon = contentTypeIcon(activeModule.contentType);
                      return <Icon className={cn("w-5 h-5", cc.text)} />;
                    })()}
                  </div>
                </div>

                {isEnrolled ? (
                  <ModuleViewer
                    module={activeModule}
                    enrollmentId={enrollment?.id ?? null}
                    isCompleted={!!moduleProgress[activeModule.id]}
                    onCompleted={() => {
                      refresh();
                      scrollToTop();
                    }}
                    readOnly={isAdmin}
                  />
                ) : (
                  <div className="text-center py-8">
                    <Lock className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Daftar kursus ini untuk mengakses kandungan modul.
                    </p>
                    <Button onClick={() => setRegOpen(true)}>
                      <CheckCircle2 className="w-4 h-4" /> Daftar Sekarang
                    </Button>
                  </div>
                )}
              </Card>
            </motion.div>
          )}
        </div>

        {/* RIGHT — Sidebar */}
        <div className="space-y-4">
          <Card className="glass p-5 border-white/40 dark:border-white/10 lg:sticky lg:top-4">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" /> Maklumat Kursus
            </h2>

            <p className="text-sm text-muted-foreground mb-4 leading-relaxed line-clamp-6">
              {course.description}
            </p>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" /> Modul
                </span>
                <span className="font-medium">{modules.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Tempoh
                </span>
                <span className="font-medium">{course.durationHours} jam</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Pendaftar
                </span>
                <span className="font-medium">{course._count?.enrollments ?? 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <UserIcon className="w-3.5 h-3.5" /> Pengajar
                </span>
                <span className="font-medium text-right truncate max-w-[60%]">
                  {course.creator?.name ?? "—"}
                </span>
              </div>
            </div>

            {/* Tags */}
            {course.tags && course.tags.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/40 dark:border-white/10">
                <p className="text-xs text-muted-foreground mb-2">Tag:</p>
                <div className="flex flex-wrap gap-1.5">
                  {course.tags.map((t) => (
                    <Badge key={t} variant="outline" className="text-xs">#{t}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Enrollment status / CTA */}
            <div className="mt-5 pt-5 border-t border-white/40 dark:border-white/10">
              {isAdmin ? (
                <div className="rounded-xl bg-primary/5 border border-primary/20 p-3 text-center">
                  <p className="text-xs text-muted-foreground">Akses Pentadbir</p>
                  <p className="text-sm font-medium">Anda boleh melihat semua kandungan tanpa pendaftaran.</p>
                </div>
              ) : enrollment ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Kemajuan</span>
                      <span className="font-medium">{progressPercent}%</span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant={enrollment.status === "completed" ? "default" : "secondary"}
                      className={cn(enrollment.status === "completed" && "bg-emerald-500 text-white")}>
                      {enrollment.status === "completed" ? (
                        <>
                          <Award className="w-3 h-3 mr-1" /> Selesai
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3 h-3 mr-1" /> Aktif
                        </>
                      )}
                    </Badge>
                  </div>
                  {enrollment.completedAt && (
                    <p className="text-xs text-muted-foreground">
                      Diselesaikan pada {formatDate(enrollment.completedAt)}
                    </p>
                  )}
                  {enrollment.status === "completed" && (
                    <Button variant="outline" size="sm" className="w-full glass" onClick={() => setView("certificates" as never)}>
                      <Award className="w-4 h-4" /> Lihat Sijil
                    </Button>
                  )}
                </div>
              ) : (
                <Button className="w-full" onClick={() => setRegOpen(true)}>
                  <CheckCircle2 className="w-4 h-4" /> Daftar Kursus
                </Button>
              )}
            </div>
          </Card>

          {/* Quick stats card */}
          <Card className="glass p-4 border-white/40 dark:border-white/10">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> Pensijilan
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Selesaikan semua modul (termasuk kuiz dengan markah lulus 60%) untuk menerima sijil
              kursus automatik berserta jam CPD yang diiktiraf.
            </p>
          </Card>
        </div>
      </div>

      {/* Registration dialog */}
      <RegistrationFormDialog
        open={regOpen}
        onOpenChange={setRegOpen}
        course={course}
        user={user}
        onEnrolled={() => refresh()}
      />
    </div>
  );
}

export default CourseDetailView;
