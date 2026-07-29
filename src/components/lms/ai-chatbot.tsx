"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Send, X, GraduationCap, Bot, User as UserIcon,
} from "lucide-react";
import { apiPost } from "@/lib/api";
import { useApp } from "@/store/useApp";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
}

const INITIAL_GREETING: ChatMessage = {
  id: "greeting",
  role: "assistant",
  content: "Salam! Saya Al Amin Assistant. Bagaimana saya boleh membantu anda hari ini? 🌟",
  ts: Date.now(),
};

const QUICK_SUGGESTIONS = [
  "Bagaimana mendaftar kursus?",
  "Bagaimana jejak jam CPD?",
  "Bagaimana muat turun sijil?",
  "Apakah kategori kursus tersedia?",
];

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ms-MY", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AIChatbot() {
  const { chatbotOpen, setChatbotOpen } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const firstUserSentRef = useRef(false);

  // Auto-scroll on new message / typing indicator
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, sending, chatbotOpen]);

  // Focus input when opened
  useEffect(() => {
    if (chatbotOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(t);
    }
  }, [chatbotOpen]);

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    firstUserSentRef.current = true;
    const userMsg: ChatMessage = {
      id: newId(),
      role: "user",
      content: trimmed,
      ts: Date.now(),
    };
    const history = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await apiPost<{ reply: string }>("/api/ai/chat", {
        message: trimmed,
        history: history.slice(-7),
      });
      const replyMsg: ChatMessage = {
        id: newId(),
        role: "assistant",
        content: res.reply || "Maaf, saya tidak dapat menjawab sekarang. Sila cuba lagi.",
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    } catch (e) {
      const errMsg: ChatMessage = {
        id: newId(),
        role: "assistant",
        content:
          "Maaf, perkhidmatan AI tidak tersedia buat masa ini. Untuk bantuan segera, sila e-mel admin@alamin.edu.my atau rujuk panduan pengguna dalam sistem.",
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, errMsg]);
      toast.error("Ralat chatbot", { description: (e as Error).message });
    } finally {
      setSending(false);
    }
  }, [messages, sending]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  };

  const showQuickSuggestions = !firstUserSentRef.current && messages.length <= 1;

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!chatbotOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setChatbotOpen(true)}
            className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-primary/30 flex items-center justify-center group"
            aria-label="Buka Al Amin Assistant"
          >
            <Sparkles className="w-6 h-6" />
            <span className="absolute inset-0 rounded-2xl bg-primary/40 animate-ping opacity-20 pointer-events-none" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 border-2 border-background rounded-full" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chatbot panel */}
      <AnimatePresence>
        {chatbotOpen && (
          <>
            {/* Mobile backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setChatbotOpen(false)}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 sm:hidden"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              className={cn(
                "glass-strong fixed z-50 flex flex-col overflow-hidden rounded-3xl border border-white/40 dark:border-white/10 shadow-2xl",
                // Desktop sizing
                "sm:bottom-6 sm:right-6 sm:w-[380px] sm:h-[520px] sm:max-h-[calc(100vh-3rem)]",
                // Mobile near full screen
                "inset-3 sm:inset-auto bottom-3 right-3 left-3 max-h-[92vh] h-[92vh]",
              )}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40 bg-primary/5 shrink-0">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5 text-primary" />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-background rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm leading-tight">Al Amin Assistant</h3>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Dikuasakan oleh GLM AI
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg hover:bg-muted"
                  onClick={() => setChatbotOpen(false)}
                  aria-label="Tutup chatbot"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Messages */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-3 py-4 space-y-3 scroll-smooth"
                style={{ scrollbarWidth: "thin" }}
              >
                {messages.map((m) => (
                  <MessageBubble key={m.id} message={m} />
                ))}

                {/* Typing indicator */}
                <AnimatePresence>
                  {sending && <TypingIndicator />}
                </AnimatePresence>

                {/* Quick suggestions */}
                {showQuickSuggestions && !sending && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="pt-1"
                  >
                    <p className="text-[11px] text-muted-foreground mb-2 px-1">Cadangan soalan:</p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_SUGGESTIONS.map((q) => (
                        <button
                          key={q}
                          onClick={() => void send(q)}
                          className="text-xs px-3 py-1.5 rounded-full glass border border-border/50 hover:border-primary/40 hover:bg-primary/5 text-foreground/80 transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Input */}
              <div className="p-3 border-t border-border/40 bg-background/40 shrink-0">
                <div className="flex items-center gap-2">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Tulis soalan anda..."
                    disabled={sending}
                    className="glass-input h-10 rounded-xl border-border/50 focus-visible:ring-primary/40"
                    aria-label="Mesej chatbot"
                  />
                  <Button
                    size="icon"
                    onClick={() => void send(input)}
                    disabled={!input.trim() || sending}
                    className="h-10 w-10 rounded-xl shrink-0"
                    aria-label="Hantar mesej"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground/70 mt-1.5 text-center">
                  Tekan Enter untuk menghantar · AI boleh membuat kesilapan
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={cn("flex items-end gap-2", isUser ? "flex-row-reverse" : "flex-row")}
    >
      <div
        className={cn(
          "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
          isUser ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
        )}
      >
        {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
      </div>
      <div className={cn("flex flex-col gap-0.5 max-w-[78%]", isUser ? "items-end" : "items-start")}>
        <div
          className={cn(
            "px-3.5 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words",
            isUser
              ? "bg-primary text-primary-foreground rounded-br-md"
              : "glass border border-white/40 dark:border-white/10 rounded-bl-md",
          )}
        >
          {message.content}
        </div>
        <span className="text-[10px] text-muted-foreground/70 px-1">{formatTime(message.ts)}</span>
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      className="flex items-end gap-2"
    >
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary">
        <Bot className="w-3.5 h-3.5" />
      </div>
      <div className="glass border border-white/40 dark:border-white/10 px-4 py-3 rounded-2xl rounded-bl-md flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60"
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: i * 0.18,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

export default AIChatbot;
