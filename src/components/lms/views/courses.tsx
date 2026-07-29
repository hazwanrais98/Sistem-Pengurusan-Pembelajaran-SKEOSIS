"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search, BookOpen, Clock, BarChart3, Layers, Users, CheckCircle2, PlayCircle, Sparkles,
} from "lucide-react";
import {
  apiGet, catClass, CATEGORIES, type Course,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type CourseWithMeta = Course & {
  _count?: { modules: number; enrollments: number };
  creator?: { name: string };
  enrollment?: { progressPercent: number; status: string } | null;
};

const LEVELS = ["Pemula", "Pertengahan", "Lanjutan"];

function CourseCard({ course, onOpen, delay }: { course: CourseWithMeta; onOpen: () => void; delay: number }) {
  const cc = catClass(course.category);
  const enrolled = course.enrollment;
  const completed = enrolled?.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35 }}
    >
      <Card
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}
        className="glass p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer border-white/40 dark:border-white/10 h-full flex flex-col"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border", cc.bg, cc.text, cc.border)}>
            <span className={cn("w-1.5 h-1.5 rounded-full", cc.solid)} />
            {course.category}
          </span>
          {enrolled ? (
            <Badge variant={completed ? "default" : "secondary"} className={cn("shrink-0", completed && "bg-emerald-500 text-white")}>
              {completed ? (
                <>
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Selesai
                </>
              ) : (
                <>
                  <PlayCircle className="w-3 h-3 mr-1" /> {enrolled.progressPercent}%
                </>
              )}
            </Badge>
          ) : (
            <Badge variant="outline" className="shrink-0">{course.level}</Badge>
          )}
        </div>

        <h3 className="font-semibold text-base leading-snug mb-2 line-clamp-2">{course.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{course.description}</p>

        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/40 dark:border-white/10">
          <div className="flex flex-col items-center gap-0.5 text-center">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium">{course.durationHours}j</span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center">
            <Layers className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium">{course._count?.modules ?? 0} modul</span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium">{course._count?.enrollments ?? 0}</span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function CourseSkeleton() {
  return (
    <Card className="glass p-5 border-white/40 dark:border-white/10">
      <div className="flex justify-between mb-3">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-5 w-3/4 mb-2" />
      <Skeleton className="h-4 w-full mb-1.5" />
      <Skeleton className="h-4 w-5/6 mb-1.5" />
      <Skeleton className="h-4 w-2/3" />
      <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/30">
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
      </div>
    </Card>
  );
}

export function CoursesView() {
  const { user, setView, openCourse } = useApp() as {
    user: { name: string; role: string } | null;
    setView: (v: never) => void;
    openCourse: (id: string) => void;
  };

  const [courses, setCourses] = useState<CourseWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("Semua");

  useEffect(() => {
    let cancelled = false;
    apiGet<{ courses: CourseWithMeta[] }>("/api/courses")
      .then((res) => {
        if (!cancelled) setCourses(res.courses ?? []);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== "Semua" && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [courses, search, category]);

  const cats = ["Semua", ...CATEGORIES];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-primary" />
              Katalog Kursus
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Terokai kursus pembangunan profesional guru Al Amin Edu Oasis
            </p>
          </div>
          {user && user.role !== "student" && (
            <Button variant="outline" className="glass shrink-0" onClick={() => setView("my-learning" as never)}>
              Pembelajaran Saya
            </Button>
          )}
        </div>
      </div>

      {/* Search + Filter */}
      <Card className="glass p-4 border-white/40 dark:border-white/10">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="search"
              placeholder="Cari kursus mengikut tajuk atau deskripsi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 glass-input"
              aria-label="Cari kursus"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {cats.map((c) => {
            const active = category === c;
            return (
              <Button
                key={c}
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setCategory(c)}
                className={cn(
                  "rounded-full transition-all",
                  active ? "shadow-md" : "glass"
                )}
              >
                {c}
              </Button>
            );
          })}
        </div>
      </Card>

      {/* Results meta */}
      {!loading && !error && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {filtered.length} kursus{search || category !== "Semua" ? " dijumpai" : " tersedia"}
          </span>
          {(search || category !== "Semua") && (
            <button
              onClick={() => {
                setSearch("");
                setCategory("Semua");
              }}
              className="text-primary hover:underline"
            >
              Reset penapis
            </button>
          )}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <CourseSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <Card className="glass p-8 text-center border-rose-500/30">
          <p className="text-rose-500 font-medium mb-2">Gagal memuatkan kursus</p>
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="outline" className="glass">
            Cuba semula
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="glass p-12 text-center border-white/40 dark:border-white/10">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Tiada kursus dijumpai</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {search || category !== "Semua"
                ? "Cuba kata kunci atau penapis kategori yang lain."
                : "Kursus baharu akan dipaparkan di sini."}
            </p>
            <Button onClick={() => { setSearch(""); setCategory("Semua"); }} variant="outline" className="glass">
              <Sparkles className="w-4 h-4" /> Terokai semua kursus
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <CourseCard key={c.id} course={c} onOpen={() => openCourse(c.id)} delay={i * 0.04} />
          ))}
        </div>
      )}

      {/* Hint footer */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-center text-muted-foreground pt-2">
          <BarChart3 className="w-3 h-3 inline mr-1" />
          Tahap: {LEVELS.join(" · ")}
        </p>
      )}
    </div>
  );
}

export default CoursesView;
