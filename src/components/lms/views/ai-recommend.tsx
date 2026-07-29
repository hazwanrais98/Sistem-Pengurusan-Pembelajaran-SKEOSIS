"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Sparkles, RefreshCw, BookOpen, Clock, ArrowRight, Award, Lightbulb,
} from "lucide-react";
import {
  apiGet, catClass, type Course,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface RecommendResponse {
  recommendations: Course[];
  summary: string;
  note?: string;
}

const LEVEL_LABEL: Record<string, string> = {
  Beginner: "Asas",
  Intermediate: "Pertengahan",
  Advanced: "Lanjutan",
  Asas: "Asas",
  Pertengahan: "Pertengahan",
  Lanjutan: "Lanjutan",
};

function levelLabel(level: string) {
  return LEVEL_LABEL[level] || level;
}

export function AIRecommendView() {
  const { openCourse } = useApp();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<RecommendResponse | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      const res = await apiGet<RecommendResponse>("/api/ai/recommend");
      setData(res);
      if (isRefresh) toast.success("Cadangan AI telah dikemas kini");
    } catch (e) {
      toast.error("Gagal memuatkan cadangan AI", { description: (e as Error).message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="glass-strong relative overflow-hidden border-primary/20 p-6 sm:p-8">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-10 w-40 h-40 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative flex flex-col sm:flex-row sm:items-start gap-5">
            <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center shrink-0">
              <Sparkles className="w-7 h-7 text-primary" />
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-gradient">Cadangan Kursus Pintar</h1>
                <Badge className="bg-primary/15 text-primary border-primary/20 hover:bg-primary/20">
                  <Sparkles className="w-3 h-3 mr-1" /> Dikuasakan GLM AI
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
                Sistem AI menganalisis sejarah pendaftaran, kategori dan tag kursus anda untuk
                mencadangkan kursus yang paling relevan dengan minat dan keperluan pembangunan
                profesional anda. Cadangan diperibadikan melalui z.ai GLM.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => load(true)}
                  disabled={refreshing || loading}
                  className="glass"
                >
                  <RefreshCw className={cn("w-4 h-4 mr-1.5", (refreshing || loading) && "animate-spin")} />
                  Muat Semula Cadangan
                </Button>
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                  <Lightbulb className="w-3 h-3" />
                  Cadangan dikemas kini berdasarkan aktiviti pembelajaran terkini
                </span>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-28 glass rounded-2xl" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-64 glass rounded-2xl" />
            ))}
          </div>
        </div>
      )}

      {/* Loaded content */}
      {!loading && data && (
        <>
          {/* AI summary */}
          {data.summary && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
            >
              <Card className="glass p-5 sm:p-6 border-primary/20 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary via-amber-400 to-emerald-400" />
                <div className="flex items-start gap-3 pl-2">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-amber-400/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">Analisis AI</h3>
                      <span className="text-[10px] text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded">GLM</span>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground/90">{data.summary}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          {/* Recommendations */}
          {data.recommendations.length === 0 ? (
            <EmptyState onRefresh={() => load(true)} refreshing={refreshing} note={data.note} />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.recommendations.map((course, i) => (
                <RecommendCard
                  key={course.id}
                  course={course}
                  index={i}
                  onEnroll={() => openCourse(course.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function RecommendCard({
  course, index, onEnroll,
}: {
  course: Course; index: number; onEnroll: () => void;
}) {
  const cc = catClass(course.category);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.08 * index }}
      whileHover={{ y: -4 }}
    >
      <Card className="glass h-full flex flex-col p-5 border-white/40 dark:border-white/10 hover:shadow-xl hover:border-primary/30 transition-all">
        {/* Top: category + level */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <Badge variant="outline" className={cn("border", cc.bg, cc.text, cc.border)}>
            {course.category}
          </Badge>
          <Badge variant="secondary" className="text-[10px]">{levelLabel(course.level)}</Badge>
        </div>

        {/* Title */}
        <h3 className="font-semibold text-base leading-snug mb-2 line-clamp-2">
          {course.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-3 mb-4 flex-1">
          {course.description}
        </p>

        {/* Meta */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {course.durationHours} jam
          </span>
          {course._count?.modules !== undefined && (
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              {course._count.modules} modul
            </span>
          )}
          {course._count?.enrollments !== undefined && course._count.enrollments > 0 && (
            <span className="inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              {course._count.enrollments} pelajar
            </span>
          )}
        </div>

        {/* Tags */}
        {course.tags && course.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-4">
            {course.tags.slice(0, 3).map((t) => (
              <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground">
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* CTA */}
        <Button onClick={onEnroll} className="w-full group" size="sm">
          Daftar Sekarang
          <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </Card>
    </motion.div>
  );
}

function EmptyState({
  onRefresh, refreshing, note,
}: {
  onRefresh: () => void; refreshing: boolean; note?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="glass p-10 text-center border-white/40 dark:border-white/10">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
          <Award className="w-8 h-8 text-emerald-500" />
        </div>
        <h3 className="font-semibold text-lg mb-2">Anda telah mendaftar semua kursus!</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto mb-5">
          {note || "Tahniah! Anda telah mendaftar semua kursus yang tersedia dalam sistem. Teruskan pembelajaran dan capai sasaran CPD anda."}
        </p>
        <Button onClick={onRefresh} disabled={refreshing} variant="outline" className="glass">
          <RefreshCw className={cn("w-4 h-4 mr-1.5", refreshing && "animate-spin")} />
          Muat Semula
        </Button>
      </Card>
    </motion.div>
  );
}

export default AIRecommendView;
