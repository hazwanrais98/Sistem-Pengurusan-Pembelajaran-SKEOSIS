import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Al Amin LMS — Sistem Pengurusan Pembelajaran | Al Amin Edu Oasis",
  description:
    "Platform pembelajaran bersepadu untuk pengurusan kursus, latihan guru, jam CPD, dan pensijilan. Al Amin Edu Oasis Malaysia.",
  keywords: [
    "Al Amin LMS",
    "Learning Management System",
    "CPD",
    "Latihan Guru",
    "Pendidikan Malaysia",
    "Al Amin Edu Oasis",
  ],
  authors: [{ name: "Al Amin Edu Oasis" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Toaster />
        <SonnerToaster position="top-right" richColors />
      </body>
    </html>
  );
}
