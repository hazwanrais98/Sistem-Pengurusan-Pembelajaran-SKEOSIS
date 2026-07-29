"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Award, Download, Clock, GraduationCap, FileText, Calendar,
  Building2, User as UserIcon, BadgeCheck, Sparkles, ScrollText,
} from "lucide-react";
import {
  apiGet, catClass, formatDate, type Certificate, type User,
} from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface CertificatesResponse {
  certificates: Certificate[];
}

function escapeHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function printCertificate(cert: Certificate) {
  const w = window.open("", "_blank", "width=1000,height=720");
  if (!w) {
    toast.error("Sila benarkan popup untuk muat turun sijil");
    return;
  }

  const isCourse = cert.type === "course";
  const title = isCourse ? "SIJIL PENYIATAN KURSUS" : "SIJIL PENYERTAAN LATIHAN";
  const courseName = cert.course?.title || cert.session?.title || "—";
  const category = cert.course?.category || cert.session?.category || "";

  const html = `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8">
<title>Sijil ${escapeHtml(cert.certificateNo)} — Al Amin LMS</title>
<style>
  @page { size: A4 landscape; margin: 8mm; }
  body { font-family: 'Georgia', 'Times New Roman', serif; margin: 0; padding: 24px; color: #1a3a32; background: #fff; }
  .cert {
    position: relative;
    border: 12px solid transparent;
    border-image: linear-gradient(135deg, #0d6e5a, #14b8a6 50%, #d4a73a) 1;
    background: linear-gradient(135deg, #fefdf8 0%, #f7fdfb 100%);
    padding: 50px 60px;
    min-height: 540px;
    box-shadow: 0 0 0 2px #c9a84a inset, 0 12px 40px rgba(13,110,90,0.18);
  }
  .cert::before {
    content: "";
    position: absolute; inset: 14px;
    border: 1.5px solid #d4a73a;
    pointer-events: none;
  }
  .corner { position: absolute; font-size: 36px; opacity: 0.4; }
  .corner.tl { top: 18px; left: 24px; }
  .corner.tr { top: 18px; right: 24px; }
  .corner.bl { bottom: 18px; left: 24px; }
  .corner.br { bottom: 18px; right: 24px; }
  .header { display: flex; align-items: center; justify-content: center; gap: 18px; margin-bottom: 10px; }
  .logo { width: 70px; height: 70px; border-radius: 50%; background: linear-gradient(135deg,#0d6e5a,#14b8a6); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 30px; box-shadow: 0 4px 14px rgba(13,110,90,0.3); }
  .org { text-align: center; }
  .org h1 { margin: 0; font-size: 26px; color: #0d6e5a; letter-spacing: 2px; }
  .org p { margin: 4px 0 0; font-size: 12px; color: #555; letter-spacing: 1.5px; text-transform: uppercase; }
  .divider { height: 2px; background: linear-gradient(90deg, transparent, #d4a73a, transparent); margin: 14px 0 22px; }
  .title { text-align: center; font-size: 28px; font-weight: bold; color: #0d6e5a; letter-spacing: 4px; margin: 0 0 6px; }
  .subtitle { text-align: center; font-size: 13px; color: #555; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 24px; }
  .body-text { text-align: center; font-size: 15px; color: #444; margin: 8px 0; }
  .recipient { text-align: center; font-size: 32px; font-weight: bold; color: #1a3a32; margin: 14px 0 4px; font-family: 'Brush Script MT', cursive; }
  .meta-row { display: flex; justify-content: center; gap: 40px; margin: 18px 0 8px; flex-wrap: wrap; }
  .meta { text-align: center; }
  .meta .label { font-size: 10px; color: #777; text-transform: uppercase; letter-spacing: 1px; }
  .meta .value { font-size: 14px; font-weight: 600; color: #0d6e5a; margin-top: 2px; }
  .course-box { background: rgba(13,110,90,0.06); border: 1px solid rgba(13,110,90,0.18); border-radius: 10px; padding: 14px 22px; margin: 14px auto; max-width: 540px; text-align: center; }
  .course-box .label { font-size: 10px; color: #777; text-transform: uppercase; letter-spacing: 1.5px; }
  .course-box .value { font-size: 18px; font-weight: 600; color: #1a3a32; margin-top: 4px; }
  .seal { position: absolute; left: 50%; transform: translateX(-50%); bottom: 70px; font-size: 56px; filter: drop-shadow(0 4px 8px rgba(13,110,90,0.2)); }
  .signatures { display: flex; justify-content: space-between; gap: 60px; margin-top: 70px; padding: 0 40px; }
  .sig { text-align: center; min-width: 200px; }
  .sig .name { font-weight: 600; color: #1a3a32; font-size: 13px; }
  .sig .role { font-size: 11px; color: #666; }
  .sig .line { border-top: 1px solid #555; margin-top: 32px; padding-top: 4px; }
  .cert-no { position: absolute; top: 30px; right: 60px; font-size: 10px; color: #777; letter-spacing: 1px; }
  .issued-date { position: absolute; top: 30px; left: 60px; font-size: 10px; color: #777; letter-spacing: 1px; }
  .print-bar { position: sticky; top: 0; background: #fff; padding: 8px 0 12px; border-bottom: 1px solid #eee; margin-bottom: 12px; display: flex; gap: 8px; }
  .print-bar button { background: #0d6e5a; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; }
  @media print { .print-bar { display: none; } }
</style></head><body>
  <div class="print-bar">
    <button onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
    <button onclick="window.close()" style="background:#666">Tutup</button>
  </div>
  <div class="cert">
    <span class="corner tl">✦</span>
    <span class="corner tr">✦</span>
    <span class="corner bl">✦</span>
    <span class="corner br">✦</span>

    <div class="issued-date">Tarikh: ${formatDate(cert.issuedDate)}</div>
    <div class="cert-no">No. Sijil: ${escapeHtml(cert.certificateNo)}</div>

    <div class="header">
      <div class="logo">🕌</div>
      <div class="org">
        <h1>AL AMIN EDU OASIS</h1>
        <p>Sistem Pengurusan Pembelajaran</p>
      </div>
    </div>
    <div class="divider"></div>

    <p class="title">${title}</p>
    <p class="subtitle">Diberikan kepada</p>
    <p class="recipient">${escapeHtml(cert.fullName)}</p>
    <p class="body-text">IC: ${escapeHtml(cert.icMasked)} · ${escapeHtml(cert.schoolName)}</p>

    <div class="course-box">
      <div class="label">${isCourse ? "Kursus" : "Sesi Latihan"}</div>
      <div class="value">${escapeHtml(courseName)}</div>
      ${category ? `<div style="font-size:11px;color:#777;margin-top:4px">${escapeHtml(category)}</div>` : ""}
    </div>

    <div class="meta-row">
      <div class="meta">
        <div class="label">Jam Latihan</div>
        <div class="value">${cert.hours} jam</div>
      </div>
      <div class="meta">
        <div class="label">Tarikh Dikeluarkan</div>
        <div class="value">${formatDate(cert.issuedDate)}</div>
      </div>
      <div class="meta">
        <div class="label">Jenis</div>
        <div class="value">${isCourse ? "Kursus" : "Latihan"}</div>
      </div>
    </div>

    <div class="seal">🏅</div>

    <div class="signatures">
      <div class="sig">
        <div class="line"></div>
        <div class="name">___________________</div>
        <div class="role">Penerima Sijil</div>
      </div>
      <div class="sig">
        <div class="line"></div>
        <div class="name">Pentadbir LMS</div>
        <div class="role">Al Amin Edu Oasis</div>
      </div>
    </div>
  </div>
  <p style="text-align:center;font-size:10px;color:#999;margin-top:8px">
    Sijil dijana oleh Al Amin LMS · No. Rujukan: ${escapeHtml(cert.certificateNo)}
  </p>
</body></html>`;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try { w.print(); } catch { /* noop */ }
  }, 600);
}

// ============ Certificate Card ============
function CertificateCard({ cert, index }: { cert: Certificate; index: number }) {
  const isCourse = cert.type === "course";
  const cc = catClass(cert.course?.category || cert.session?.category || "");
  const courseName = cert.course?.title || cert.session?.title || "—";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="h-full"
    >
      <Card className="glass-strong p-0 overflow-hidden border-primary/15 hover:shadow-xl transition-all duration-300 group h-full flex flex-col">
        {/* Decorative top */}
        <div className="relative h-28 bg-gradient-to-br from-primary/15 via-teal-500/10 to-amber-500/15 overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute -top-6 -left-6 w-24 h-24 bg-primary/30 rounded-full blur-2xl" />
            <div className="absolute -bottom-8 -right-4 w-28 h-28 bg-amber-500/20 rounded-full blur-2xl" />
          </div>
          <div className="relative h-full flex items-center justify-between px-5">
            <div className="w-14 h-14 rounded-2xl bg-white/70 dark:bg-white/10 backdrop-blur flex items-center justify-center shadow-sm">
              <Award className="w-7 h-7 text-primary" />
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                {isCourse ? "Sijil Kursus" : "Sijil Latihan"}
              </p>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">{cert.certificateNo}</p>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-teal-500 to-amber-500" />
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-3 flex-1">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Dianugerahkan kepada</p>
            <h3 className="font-bold text-lg leading-tight text-gradient">{cert.fullName}</h3>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{cert.schoolName}</span>
            </p>
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">IC: {cert.icMasked}</span>
            </p>
          </div>

          <div className={cn("rounded-lg p-2.5 border", cc.bg, cc.border)}>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-0.5">
              {isCourse ? "Kursus" : "Sesi Latihan"}
            </p>
            <p className="text-sm font-semibold leading-snug line-clamp-2">{courseName}</p>
          </div>

          <div className="flex items-center justify-between text-xs mt-1">
            <span className="flex items-center gap-1 font-semibold text-primary">
              <Clock className="w-3.5 h-3.5" />
              {cert.hours} jam
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(cert.issuedDate)}
            </span>
          </div>

          <Button
            onClick={() => printCertificate(cert)}
            size="sm"
            className="mt-2 w-full group-hover:shadow-md transition-shadow"
          >
            <Download className="w-4 h-4" /> Muat Turun Sijil
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}

// ============ Empty State ============
function EmptyState({ filterLabel }: { filterLabel: string }) {
  return (
    <div className="text-center py-16">
      <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
        <ScrollText className="w-10 h-10 text-muted-foreground/60" />
      </div>
      <h3 className="font-semibold text-muted-foreground">Tiada sijil {filterLabel.toLowerCase()}</h3>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
        Selesaikan kursus atau hadiri sesi latihan untuk menerima sijil.
      </p>
    </div>
  );
}

// ============ Stat Card ============
function StatBox({
  icon: Icon, label, value, sublabel, color = "primary", delay = 0,
}: {
  icon: typeof Award; label: string; value: number | string;
  sublabel?: string; color?: "primary" | "amber" | "teal" | "rose"; delay?: number;
}) {
  const map: Record<string, { bg: string; text: string }> = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    amber: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" },
    teal: { bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" },
    rose: { bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" },
  };
  const c = map[color];
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="glass p-5 hover:shadow-lg transition-shadow border-white/40 dark:border-white/10">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground">{sublabel}</p>}
          </div>
          <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", c.bg)}>
            <Icon className={cn("w-5 h-5", c.text)} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

// ============ Main View ============
export function CertificatesView() {
  const { user } = useApp() as { user: User };
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "course" | "training">("all");

  useEffect(() => {
    apiGet<CertificatesResponse>("/api/certificates")
      .then((r) => setCerts(r.certificates || []))
      .catch(() => toast.error("Gagal memuatkan sijil"))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = certs.length;
    const totalHours = certs.reduce((s, c) => s + c.hours, 0);
    const courseCount = certs.filter((c) => c.type === "course").length;
    const trainingCount = certs.filter((c) => c.type === "training").length;
    return { total, totalHours, courseCount, trainingCount };
  }, [certs]);

  const filtered = useMemo(() => {
    if (filter === "all") return certs;
    return certs.filter((c) => c.type === filter);
  }, [certs, filter]);

  if (loading) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto">
        <Skeleton className="h-28 glass rounded-2xl" />
        <Skeleton className="h-10 w-72 glass rounded-xl" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 glass rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Sijil Saya</h1>
        <p className="text-muted-foreground text-sm">
          {user.role === "admin"
            ? "Semua sijil dalam sistem Al Amin LMS"
            : "Koleksi sijil yang telah anda peroleh"}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox icon={Award} label="Jumlah Sijil" value={stats.total} delay={0} />
        <StatBox icon={Clock} label="Jumlah Jam" value={stats.totalHours} sublabel="jam terkumpul" color="amber" delay={0.05} />
        <StatBox icon={GraduationCap} label="Sijil Kursus" value={stats.courseCount} sublabel="kursus selesai" color="teal" delay={0.1} />
        <StatBox icon={FileText} label="Sijil Latihan" value={stats.trainingCount} sublabel="sesi latihan" color="rose" delay={0.15} />
      </div>

      {/* Filter tabs */}
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
        <TabsList className="glass">
          <TabsTrigger value="all">
            Semua ({stats.total})
          </TabsTrigger>
          <TabsTrigger value="course">
            Kursus ({stats.courseCount})
          </TabsTrigger>
          <TabsTrigger value="training">
            Latihan ({stats.trainingCount})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Certificates grid */}
      {filtered.length === 0 ? (
        <Card className="glass p-6 border-white/40 dark:border-white/10">
          <EmptyState filterLabel={filter === "all" ? "" : filter === "course" ? "Kursus" : "Latihan"} />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((cert, i) => (
            <CertificateCard key={cert.id} cert={cert} index={i} />
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <Card className="glass p-4 border-primary/15">
          <div className="flex items-center gap-3 text-sm">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <p className="text-muted-foreground">
              Klik <strong>Muat Turun Sijil</strong> untuk mencetak sijil rasmi dalam format PDF.
              Setiap sijil mempunyai nombor rujukan unik untuk pengesahan.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}

export default CertificatesView;
