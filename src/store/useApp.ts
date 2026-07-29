"use client";

import { create } from "zustand";
import type { User, Notification } from "@/lib/api";

export type ViewKey =
  | "dashboard"
  | "courses"
  | "course-detail"
  | "my-learning"
  | "training"
  | "certificates"
  | "profile"
  | "admin-users"
  | "admin-courses"
  | "admin-training"
  | "admin-reports"
  | "ai-recommend";

interface AppState {
  user: User | null;
  loading: boolean;
  view: ViewKey;
  selectedCourseId: string | null;
  notifications: Notification[];
  chatbotOpen: boolean;

  setUser: (user: User | null) => void;
  setLoading: (v: boolean) => void;
  setView: (view: ViewKey) => void;
  openCourse: (courseId: string) => void;
  setNotifications: (n: Notification[]) => void;
  setChatbotOpen: (open: boolean) => void;
  logout: () => void;
}

export const useApp = create<AppState>((set) => ({
  user: null,
  loading: true,
  view: "dashboard",
  selectedCourseId: null,
  notifications: [],
  chatbotOpen: false,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setView: (view) => set({ view }),
  openCourse: (courseId) => set({ selectedCourseId: courseId, view: "course-detail" }),
  setNotifications: (notifications) => set({ notifications }),
  setChatbotOpen: (chatbotOpen) => set({ chatbotOpen }),
  logout: () => set({ user: null, view: "dashboard", selectedCourseId: null, notifications: [] }),
}));
