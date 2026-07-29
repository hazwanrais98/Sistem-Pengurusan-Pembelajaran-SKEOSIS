"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, BookOpen, GraduationCap, Award, User as UserIcon,
  Users, FolderKanban, CalendarClock, BarChart3, LogOut, Menu, X,
  Bell, Sparkles, ChevronRight, Clock, ShieldCheck
} from "lucide-react";
import { useApp, type ViewKey } from "@/store/useApp";
import { apiGet, apiPost, apiPatch, apiDelete, roleLabel, timeAgo } from "@/lib/api";
import { toast } from "sonner";
import { useState } from "react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface NavItem {
  key: ViewKey;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: string[];
}

const NAV_SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { key: "dashboard", label: "Papan Pemuka", icon: LayoutDashboard },
      { key: "courses", label: "Senarai Kursus", icon: BookOpen },
      { key: "my-learning", label: "Pembelajaran Saya", icon: GraduationCap, roles: ["student", "teacher"] },
    ],
  },
  {
    title: "Latihan & Sijil",
    items: [
      { key: "training", label: "Jam Latihan", icon: Clock, roles: ["teacher", "admin"] },
      { key: "certificates", label: "Sijil Saya", icon: Award },
    ],
  },
  {
    title: "Pentadbiran",
    items: [
      { key: "admin-users", label: "Pengguna", icon: Users, roles: ["admin"] },
      { key: "admin-courses", label: "Kursus", icon: FolderKanban, roles: ["admin", "teacher"] },
      { key: "admin-training", label: "Sesi Latihan", icon: CalendarClock, roles: ["admin", "teacher"] },
      { key: "admin-reports", label: "Laporan", icon: BarChart3, roles: ["admin"] },
    ],
  },
  {
    title: "AI Pintar",
    items: [
      { key: "ai-recommend", label: "Cadangan Kursus AI", icon: Sparkles },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, view, setView, logout, notifications, setNotifications, setChatbotOpen } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiGet<{ notifications: typeof notifications }>("/api/notifications").then((r) => setNotifications(r.notifications)).catch(() => {});
  }, [user, view, setNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    try {
      await apiPatch("/api/notifications");
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch { /* ignore */ }
  };

  const handleLogout = async () => {
    try { await apiDelete("/api/auth/me"); } catch { /* ignore */ }
    logout();
    toast.success("Anda telah log keluar");
  };

  if (!user) return null;

  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border/40">
        <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <GraduationCap className="w-6 h-6 text-primary" />
        </div>
        <div className="min-w-0">
          <h1 className="font-bold text-gradient text-lg leading-tight">Al Amin LMS</h1>
          <p className="text-[11px] text-muted-foreground truncate">Al Amin Edu Oasis</p>
        </div>
      </div>

      {/* Nav */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-5">
          {NAV_SECTIONS.map((section, si) => {
            const items = section.items.filter((i) => !i.roles || i.roles.includes(user.role));
            if (items.length === 0) return null;
            return (
              <div key={si}>
                {section.title && (
                  <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">{section.title}</p>
                )}
                <div className="space-y-1">
                  {items.map((item) => {
                    const active = view === item.key;
                    return (
                      <button
                        key={item.key}
                        onClick={() => { setView(item.key); setSidebarOpen(false); }}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative",
                          active ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                        )}
                      >
                        <item.icon className={cn("w-[18px] h-[18px] shrink-0", active ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
                        <span className="flex-1 text-left">{item.label}</span>
                        {active && <ChevronRight className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </ScrollArea>

      {/* User card */}
      <div className="p-3 border-t border-border/40">
        <div className="glass rounded-xl p-3 flex items-center gap-3">
          <Avatar className="w-9 h-9 border-2 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{roleLabel(user.role)}</p>
          </div>
          <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors" title="Log Keluar">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lms-gradient-bg min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 glass-nav border-r border-border/40 flex-col h-screen sticky top-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed left-0 top-0 bottom-0 w-72 glass-strong z-50 lg:hidden"
            >
              <button onClick={() => setSidebarOpen(false)} className="absolute right-3 top-4 p-1.5 rounded-lg hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="glass-nav border-b border-border/40 sticky top-0 z-20 px-4 sm:px-6 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-muted">
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-base sm:text-lg truncate">
              {NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.key === view)?.label || "Papan Pemuka"}
            </h2>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              {new Date().toLocaleDateString("ms-MY", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative p-2 rounded-xl hover:bg-muted transition-colors">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 glass-strong border-border/60">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifikasi</span>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="text-xs text-primary font-medium hover:underline">Tanda semua dibaca</button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <ScrollArea className="max-h-80">
                {notifications.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">Tiada notifikasi</p>
                ) : (
                  notifications.map((n) => (
                    <DropdownMenuItem key={n.id} className="flex-col items-start gap-1 p-3 cursor-default">
                      <div className="flex items-center gap-2 w-full">
                        <span className={cn("w-2 h-2 rounded-full shrink-0", n.isRead ? "bg-muted-foreground/30" : n.type === "success" ? "bg-emerald-500" : n.type === "warning" ? "bg-amber-500" : "bg-primary")} />
                        <span className="text-[10px] text-muted-foreground ml-auto">{timeAgo(n.createdAt)}</span>
                      </div>
                      <p className="text-sm leading-snug">{n.message}</p>
                    </DropdownMenuItem>
                  ))
                )}
              </ScrollArea>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* AI Chatbot toggle */}
          <button
            onClick={() => setChatbotOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-sm font-semibold transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden md:inline">Bantuan AI</span>
          </button>

          {/* Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 p-1 pr-2 rounded-xl hover:bg-muted transition-colors">
                <Avatar className="w-8 h-8 border border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-bold">{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden sm:block text-sm font-medium max-w-[120px] truncate">{user.name.split(" ")[0]}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="glass-strong border-border/60 w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col">
                  <span className="font-semibold">{user.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setView("profile")}>
                <UserIcon className="w-4 h-4 mr-2" /> Profil Saya
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setView("certificates")}>
                <Award className="w-4 h-4 mr-2" /> Sijil Saya
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setView("ai-recommend")}>
                <Sparkles className="w-4 h-4 mr-2" /> Cadangan AI
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                <LogOut className="w-4 h-4 mr-2" /> Log Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
