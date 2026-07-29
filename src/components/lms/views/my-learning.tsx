"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, PlayCircle, CheckCircle2, Award, Clock, Layers, ArrowRight,
  Sparkles, GraduationCap,
} from "lucide-react";
import {
  apiGet, catClass, formatDate, type Enrollment,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type EnrollmentWithCourse = Enrollment & {
  course: { id: string; title: string; category: string; durationHours: number; level?: string };
};

function EnrollmentCard({
  enrollment, onOpen, delay,
}: {
  enrollment: EnrollmentWithCourse;
  onOpen: () => void;
  delay: number;
}) {
  const cc = catClass(enrollment.course.category);
  const completed = enrollment.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <Card
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}
        className="glass p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer border-white/40 dark:border-white/10 h-full"
      >
        <div className="flex items-start gap-4">
          <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", cc.bg)}>
            {completed ? (
              <CheckCircle2 className={cn("w-6 h-6", cc.text)} />
            ) : (
              <PlayCircle className={cn("w-6 h-6", cc.text)} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", cc.bg, cc.text, cc.border)}>
                {enrollment.course.category}
              </span>
              {completed ? (
                <Badge className="bg-emerald-500 text-white text-xs">
                  <Award className="w-3 h-3 mr-1" /> Selesai
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">Aktif</Badge>
              )}
            </div>
            <h3 className="font-semibold leading-snug mb-1 line-clamp-2">{enrollment.course.title}</h3>
            <p className="text-xs text-muted-foreground flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> {enrollment.course.durationHours}j
              </span>
              {enrollment.course.level && (
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3" /> {enrollment.course.level}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/40 dark:border-white/10">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Kemajuan</span>
            <span className="font-medium">{enrollment.progressPercent}%</span>
          </div>
          <Progress
            value={enrollment.progressPercent}
            className={cn("h-2", completed && "[&>div]:bg-emerald-500")}
          />
          <p className="text-xs text-muted-foreground mt-2">
            {completed && enrollment.completedAt
              ? `Diselesaikan ${formatDate(enrollment.completedAt)}`
              : `Didaftarkan ${formatDate(enrollment.enrolledAt)}`}
          </p>
        </div>
      </Card>
    </motion.div>
  );
}

function EmptyState({ onBrowse }: { onBrowse: () => void }) {
  return (
    <Card className="glass p-12 text-center border-white/40 dark:border-white/10">
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <GraduationCap className="w-8 h-8 text-primary" />
        </div>
        <h3 className="font-semibold text-lg mb-1">Belum ada kursus</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Terokai katalog kursus kami dan mula pembelajaran CPD anda hari ini.
        </p>
        <Button onClick={onBrowse}>
          <Sparkles className="w-4 h-4" /> Terokai Kursus
        </Button>
      </div>
    </Card>
  );
}

function CardSkeleton() {
  return (
    <Card className="glass p-5 border-white/40 dark:border-white/10">
      <div className="flex items-start gap-4">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-white/30">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-2 w-full mt-2" />
      </div>
    </Card>
  );
}

export function MyLearningView() {
  const { setView, openCourse } = useApp() as {
    setView: (v: never) => void;
    openCourse: (id: string) => void;
  };

  const [enrollments, setEnrollments] = useState<EnrollmentWithCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"active" | "completed">("active");

  useEffect(() => {
    let cancelled = false;
    apiGet<{ enrollments: EnrollmentWithCourse[] }>("/api/enrollments")
      .then((res) => {
        if (!cancelled) setEnrollments(res.enrollments ?? []);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const active = useMemo(
    () => enrollments.filter((e) => e.status !== "completed"),
    [enrollments]
  );
  const completed = useMemo(
    () => enrollments.filter((e) => e.status === "completed"),
    [enrollments]
  );

  const list = tab === "active" ? active : completed;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-primary" />
            Pembelajaran Saya
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Teruskan kursus anda dan jejak kemajuan pembelajaran
          </p>
        </div>
        <Button onClick={() => setView("courses" as never)} variant="outline" className="glass shrink-0">
          <Sparkles className="w-4 h-4" /> Terokai Kursus
        </Button>
      </div>

      {/* Summary */}
      {!loading && !error && enrollments.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="glass p-4 border-white/40 dark:border-white/10">
            <p className="text-xs text-muted-foreground">Jumlah Kursus</p>
            <p className="text-2xl font-bold mt-1">{enrollments.length}</p>
          </Card>
          <Card className="glass p-4 border-white/40 dark:border-white/10">
            <p className="text-xs text-muted-foreground">Sedang Berjalan</p>
            <p className="text-2xl font-bold mt-1 text-primary">{active.length}</p>
          </Card>
          <Card className="glass p-4 border-white/40 dark:border-white/10">
            <p className="text-xs text-muted-foreground">Selesai</p>
            <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{completed.length}</p>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as "active" | "completed")}>
        <TabsList className="glass">
          <TabsTrigger value="active">
            <PlayCircle className="w-4 h-4 mr-1.5" />
            Sedang Berjalan
            {!loading && active.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">{active.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="completed">
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Selesai
            {!loading && completed.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">{completed.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <Card className="glass p-8 text-center border-rose-500/30">
              <p className="text-rose-500 font-medium mb-2">Gagal memuatkan pembelajaran</p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => window.location.reload()} variant="outline" className="glass">
                Cuba semula
              </Button>
            </Card>
          ) : list.length === 0 ? (
            tab === "active" ? (
              <EmptyState onBrowse={() => setView("courses" as never)} />
            ) : (
              <Card className="glass p-12 text-center border-white/40 dark:border-white/10">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                    <Award className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="font-semibold text-lg mb-1">Belum ada kursus selesai</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Selesaikan kursus yang sedang berjalan untuk menerima sijil automatik.
                  </p>
                  <Button variant="outline" className="glass" onClick={() => setTab("active")}>
                    Lihat kursus aktif <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </Card>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {list.map((e, i) => (
                <EnrollmentCard
                  key={e.id}
                  enrollment={e}
                  onOpen={() => openCourse(e.course.id)}
                  delay={i * 0.04}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* CTA */}
      {!loading && enrollments.length > 0 && (
        <Card className="glass-strong p-5 border-primary/20 relative overflow-hidden">
          <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" /> Mahu cadangan AI?
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">
                Biarkan AI mencadangkan kursus seterusnya berdasarkan sejarah pembelajaran anda.
              </p>
            </div>
            <Button onClick={() => setView("ai-recommend" as never)} className="shrink-0">
              Dapatkan Cadangan <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

export default MyLearningView;
