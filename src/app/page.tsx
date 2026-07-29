"use client";

import { useEffect } from "react";
import { useApp } from "@/store/useApp";
import { apiGet } from "@/lib/api";
import { AuthView } from "@/components/lms/auth-view";
import { AppShell } from "@/components/lms/app-shell";
import { DashboardView } from "@/components/lms/views/dashboard";
import { CoursesView } from "@/components/lms/views/courses";
import { CourseDetailView } from "@/components/lms/views/course-detail";
import { MyLearningView } from "@/components/lms/views/my-learning";
import { TrainingView } from "@/components/lms/views/training";
import { CertificatesView } from "@/components/lms/views/certificates";
import { ProfileView } from "@/components/lms/views/profile";
import { AdminUsersView } from "@/components/lms/views/admin-users";
import { AdminCoursesView } from "@/components/lms/views/admin-courses";
import { AdminTrainingView } from "@/components/lms/views/admin-training";
import { AdminReportsView } from "@/components/lms/views/admin-reports";
import { AIRecommendView } from "@/components/lms/views/ai-recommend";
import { AIChatbot } from "@/components/lms/ai-chatbot";
import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";

export default function Home() {
  const { user, loading, view, setUser, setLoading } = useApp();

  useEffect(() => {
    apiGet<{ user: unknown }>("/api/auth/me")
      .then((res) => setUser((res.user as never) || null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [setUser]);

  if (loading) {
    return (
      <div className="lms-gradient-bg min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 rounded-2xl glass-strong flex items-center justify-center"
          >
            <GraduationCap className="w-9 h-9 text-primary" />
          </motion.div>
          <p className="text-muted-foreground text-sm">Memuatkan Al Amin LMS...</p>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <>
      <AppShell>
        {view === "dashboard" && <DashboardView />}
        {view === "courses" && <CoursesView />}
        {view === "course-detail" && <CourseDetailView />}
        {view === "my-learning" && <MyLearningView />}
        {view === "training" && <TrainingView />}
        {view === "certificates" && <CertificatesView />}
        {view === "profile" && <ProfileView />}
        {view === "admin-users" && <AdminUsersView />}
        {view === "admin-courses" && <AdminCoursesView />}
        {view === "admin-training" && <AdminTrainingView />}
        {view === "admin-reports" && <AdminReportsView />}
        {view === "ai-recommend" && <AIRecommendView />}
      </AppShell>
      <AIChatbot />
    </>
  );
}
