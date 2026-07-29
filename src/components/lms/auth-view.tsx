"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, Mail, Lock, User as UserIcon, Building2, Phone, CreditCard, BookOpen, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { CATEGORIES } from "@/lib/api";

export function AuthView() {
  const { setUser } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"teacher" | "student">("student");
  const [loading, setLoading] = useState(false);

  // login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // register fields
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [institution, setInstitution] = useState("");
  const [phone, setPhone] = useState("");
  const [icNumber, setIcNumber] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiPost<{ user: unknown }>("/api/auth/login", { email, password });
      setUser(res.user as never);
      toast.success("Selamat datang kembali!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Kata laluan tidak sepadan");
      return;
    }
    setLoading(true);
    try {
      const res = await apiPost<{ user: unknown }>("/api/auth/register", {
        email, password, name, role, position, institution, phone,
        ...(role === "student" ? { icNumber } : {}),
      });
      setUser(res.user as never);
      toast.success("Pendaftaran berjaya! Selamat datang ke Al Amin LMS.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoRole: "admin" | "teacher" | "student") => {
    const creds = {
      admin: { email: "admin@alamin.edu.my", password: "Admin@2026" },
      teacher: { email: "siti.nur@alamin.edu.my", password: "Guru@2026" },
      student: { email: "nurul.huda@student.alamin.edu.my", password: "Pelajar@2026" },
    }[demoRole];
    setEmail(creds.email);
    setPassword(creds.password);
    setMode("login");
  };

  return (
    <div className="lms-gradient-bg min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4">
      {/* Floating decorative blobs */}
      <div className="blob float-slow" style={{ width: 380, height: 380, background: "oklch(0.7 0.15 162)", top: "-5%", left: "-8%" }} />
      <div className="blob float-slower" style={{ width: 320, height: 320, background: "oklch(0.75 0.15 75)", bottom: "-8%", right: "-6%" }} />
      <div className="blob float-slow" style={{ width: 260, height: 260, background: "oklch(0.72 0.12 200)", top: "40%", right: "15%", animationDelay: "2s" }} />

      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-2 gap-6 items-center">
        {/* Left: branding */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="hidden lg:flex flex-col gap-6 p-8"
        >
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl glass-strong flex items-center justify-center shadow-lg">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gradient">Al Amin LMS</h1>
              <p className="text-sm text-muted-foreground">Al Amin Edu Oasis · Malaysia</p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl font-bold leading-tight">
              Platform Pembelajaran <span className="text-gradient">Bersepadu</span> untuk Pendidik &amp; Pelajar
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Urus kursus, jejak jam latihan CPD, janakan sijil elektronik, dan manfaatkan bantuan AI pintar — semuanya dalam satu sistem.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: BookOpen, title: "Pengurusan Kursus", desc: "Modul, video & kuiz" },
              { icon: ShieldCheck, title: "Jam CPD Guru", desc: "Penjejakan automatik" },
              { icon: GraduationCap, title: "E-Sijil", desc: "Pensijilan automatik" },
              { icon: Sparkles, title: "AI Pintar", desc: "Cadangan & ringkasan" },
            ].map((f) => (
              <div key={f.title} className="glass rounded-xl p-4 flex items-start gap-3">
                <f.icon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">{f.title}</p>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right: auth form */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="glass-strong rounded-3xl p-6 sm:p-8 shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-6 lg:hidden">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <GraduationCap className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gradient">Al Amin LMS</h1>
              <p className="text-xs text-muted-foreground">Al Amin Edu Oasis</p>
            </div>
          </div>

          {/* Tab switch */}
          <div className="flex gap-2 p-1 rounded-xl bg-muted/50 mb-6">
            <button
              onClick={() => setMode("login")}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === "login" ? "bg-background shadow text-primary" : "text-muted-foreground"
              }`}
            >
              Log Masuk
            </button>
            <button
              onClick={() => setMode("register")}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                mode === "register" ? "bg-background shadow text-primary" : "text-muted-foreground"
              }`}
            >
              Daftar Akaun
            </button>
          </div>

          <AnimatePresence mode="wait">
            {mode === "login" ? (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-2xl font-bold">Selamat Kembali</h3>
                  <p className="text-sm text-muted-foreground mt-1">Log masuk untuk meneruskan pembelajaran</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-mel</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@alamin.edu.my" className="pl-9 glass-input" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Kata Laluan</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-9 glass-input" required />
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-11 text-base">
                  {loading ? "Memproses..." : "Log Masuk"} {!loading && <ArrowRight className="ml-2 w-4 h-4" />}
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="register"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleRegister}
                className="space-y-4 max-h-[60vh] overflow-y-auto scroll-area-styled pr-1"
              >
                <div>
                  <h3 className="text-2xl font-bold">Cipta Akaun Baharu</h3>
                  <p className="text-sm text-muted-foreground mt-1">Sertai komuniti pembelajaran Al Amin</p>
                </div>

                {/* Role selector */}
                <div className="space-y-2">
                  <Label>Peranan Pengguna</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["student", "teacher"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`p-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                          role === r ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        {r === "student" ? "Pelajar" : "Guru / Pendidik"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Nama Penuh</Label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama penuh anda" className="pl-9 glass-input" required />
                  </div>
                </div>

                {role === "student" && (
                  <div className="space-y-2">
                    <Label htmlFor="ic">No. Kad Pengenalan (12 digit)</Label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="ic" value={icNumber} onChange={(e) => setIcNumber(e.target.value)} placeholder="990101145678" className="pl-9 glass-input" maxLength={12} required />
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Disulitkan selaras PDPA Malaysia 2010
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="institution">Sekolah / Institusi</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="institution" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Sekolah Al Amin..." className="pl-9 glass-input" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="position">Jawatan</Label>
                    <Input id="position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Guru / Pelajar" className="glass-input" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefon</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+6012-345 6789" className="pl-9 glass-input" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-email">E-mel</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@alamin.edu.my" className="pl-9 glass-input" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Kata Laluan</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="min 6 aksara" className="pl-9 glass-input" required />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm">Sahkan Kata Laluan</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className="pl-9 glass-input" required />
                    </div>
                  </div>
                </div>

                <Button type="submit" disabled={loading} className="w-full h-11">
                  {loading ? "Memproses..." : "Daftar Sekarang"} {!loading && <ArrowRight className="ml-2 w-4 h-4" />}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Demo accounts */}
          <div className="mt-6 pt-6 border-t border-border/60">
            <p className="text-xs text-center text-muted-foreground mb-3">Akaun demo untuk cubaan pantas:</p>
            <div className="grid grid-cols-3 gap-2">
              {([["admin", "Pentadbir"], ["teacher", "Guru"], ["student", "Pelajar"]] as const).map(([r, label]) => (
                <button
                  key={r}
                  onClick={() => fillDemo(r)}
                  className="py-2 px-3 rounded-lg glass text-xs font-semibold hover:bg-primary/10 hover:text-primary transition-all"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
