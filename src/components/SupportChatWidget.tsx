import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Loader2,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';

export interface SupportChatAction {
  label: string;
  sectionId: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedActions?: SupportChatAction[];
  isError?: boolean;
  retryPrompt?: string;
}

interface SupportChatWidgetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  brandThai: string;
  logoUrl?: string;
  contactLineUrl: string;
  contactLineLabel: string;
  memberTierLabel: string;
  isHiddenByOtherModal?: boolean;
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: () => void;
}

const CHAT_STORAGE_KEY = 'jitdermtae_support_chat_v1';

const QUICK_QUESTIONS: Array<{ id: string; label: string; prompt: string }> = [
  {
    id: 'login-free',
    label: 'ล็อกอินสมาชิกฟรี & สิทธิ์ 7 วัน',
    prompt: 'สมาชิกฟรีล็อกอินยังไง และได้สิทธิ์ใช้งานอะไรบ้างใน 7 วันคะ?',
  },
  {
    id: 'tiers',
    label: 'เปรียบเทียบสมาชิก 4 ระดับ',
    prompt: 'แพ็กเกจสมาชิกทั้ง 4 ระดับ ราคาเท่าไหร่ และต่างกันยังไงบ้างคะ?',
  },
  {
    id: 'how-to-play',
    label: 'วิธีเขย่าเซียมซี / เปิดไพ่ / วงแสง',
    prompt: 'เขย่าเซียมซี เปิดไพ่ 1-3 ใบ และวงแสงลมหายใจ ใช้งานยังไงคะ?',
  },
  {
    id: 'points',
    label: 'การสะสมแต้ม & ใช้แต้มส่วนลด',
    prompt: 'สะสมแต้มยังไง และเอาแต้มมาใช้ทำอะไรได้บ้างคะ?',
  },
  {
    id: 'private-courses',
    label: 'ดูดวงส่วนตัว & คอร์สโค้ชชิ่ง',
    prompt: 'ดูดวงส่วนตัวกับอาจารย์ และคอร์สโค้ชชิ่งมีแบบไหน ราคาเท่าไหร่บ้างคะ?',
  },
  {
    id: 'install-app',
    label: 'วิธีติดตั้งแอปลงหน้าจอมือถือ',
    prompt: 'อยากติดตั้งแอปนี้ไว้บนหน้าจอมือถือ ทำยังไงคะ?',
  },
];

function createWelcomeMessage(brandThai: string): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    text: `สวัสดีค่ะ ยินดีต้อนรับสู่แอป ${brandThai}\nหากมีคำถามเรื่องวิธีใช้งาน การล็อกอิน สิทธิ์สมาชิก ราคาคอร์ส Ebook การสะสมแต้ม หรือติดตั้งแอปลงมือถือ สามารถพิมพ์ถามในกระดานแชทนี้ได้ทันทีเลยนะคะ ไม่ต้องสลับไปไลน์แอดก็ได้ค่ะ`,
  };
}

function loadStoredMessages(brandThai: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [createWelcomeMessage(brandThai)];
    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createWelcomeMessage(brandThai)];
    }
    return parsed.slice(-24);
  } catch {
    return [createWelcomeMessage(brandThai)];
  }
}

export const SupportChatWidget: React.FC<SupportChatWidgetProps> = ({
  isOpen,
  onOpenChange,
  brandThai,
  logoUrl,
  contactLineUrl,
  contactLineLabel,
  memberTierLabel,
  isHiddenByOtherModal = false,
  onNavigateSection,
  onOpenAuth,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadStoredMessages(brandThai));
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const resolvedLogo = logoUrl || BRAND_ASSETS.logoEmblem;
  const safeLineUrl =
    contactLineUrl && /^https?:\/\//i.test(contactLineUrl)
      ? contactLineUrl
      : 'https://lin.ee/5DMZK1r';

  useEffect(() => {
    try {
      const toStore = messages.filter((m) => !m.isError).slice(-24);
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, messages, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpenChange]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyForApi,
          memberTierLabel,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        suggestedActions?: SupportChatAction[];
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'ขออภัยค่ะ ระบบตอบคำถามขัดข้องชั่วคราว กรุณากดลองส่งอีกครั้ง หรือสอบถามผ่านไลน์แอดได้เลยนะคะ',
            isError: true,
            retryPrompt: trimmed,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: data.reply!,
          suggestedActions: Array.isArray(data.suggestedActions)
            ? data.suggestedActions.slice(0, 2)
            : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'ไม่สามารถเชื่อมต่ออินเทอร์เน็ตหรือเซิร์ฟเวอร์ได้ในขณะนี้ กรุณาลองส่งใหม่อีกครั้งนะคะ',
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleResetChat = () => {
    const fresh = [createWelcomeMessage(brandThai)];
    setMessages(fresh);
    setInputValue('');
    try {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleActionClick = (action: SupportChatAction) => {
    onOpenChange(false);
    if (action.sectionId === 'auth') {
      onOpenAuth();
      return;
    }
    onNavigateSection(action.sectionId);
  };

  const showQuickStarters = messages.length <= 2 && !isSending;

  return (
    <>
      {/* Floating Chat Trigger Button (Bottom-Right, clear of PWA install bottom-left & right-middle side rail) */}
      {!isOpen && !isHiddenByOtherModal && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="เปิดกระดานแชทสอบถามการใช้งานแอปจิตเดิมแท้"
          className="fixed right-3 bottom-4 z-40 inline-flex h-12 items-center gap-2 rounded-2xl border border-[#F3D78B]/80 bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-4 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(31,20,78,0.28)] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#592A96] sm:right-5 sm:bottom-5 whitespace-nowrap shrink-0"
        >
          <MessageCircleQuestion className="h-5 w-5 shrink-0 text-[#FFE89E]" />
          <span>สอบถามการใช้งาน</span>
        </button>
      )}

      {/* Chat Board Drawer / Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:pointer-events-none sm:p-5">
          {/* Mobile backdrop scrim */}
          <div
            aria-hidden="true"
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-[#18103D]/45 backdrop-blur-[2px] sm:hidden"
          />

          <section
            role="dialog"
            aria-modal="true"
            aria-label="กระดานแชทสอบถามการใช้งานแอปจิตเดิมแท้"
            className="pointer-events-auto relative flex h-[86vh] w-full flex-col overflow-hidden rounded-t-3xl border-2 border-[#D4C7F4] bg-white shadow-2xl sm:h-[600px] sm:max-h-[calc(100vh-2.5rem)] sm:w-[410px] sm:rounded-3xl"
          >
            {/* Header */}
            <header className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7D] px-4 py-3.5 text-white sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={resolvedLogo}
                  alt={brandThai}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded-full border border-[#FFE89E]/80 object-cover"
                />
                <div className="min-w-0">
                  <h2 className="truncate font-display text-base font-extrabold leading-tight text-white">
                    กระดานแชทสอบถามการใช้งาน
                  </h2>
                  <p className="truncate text-xs text-[#E5DCFA]">
                    ผู้ช่วยตอบคำถามแอป{brandThai} · ถามได้ทันที
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="เริ่มสนทนาใหม่"
                  title="เริ่มถามใหม่"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="ปิดกระดานแชท"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            {/* Messages Thread */}
            <div className="flex-1 space-y-3.5 overflow-y-auto bg-[#FAF9FE] px-4 py-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'rounded-br-md bg-[#3B2686] text-white shadow-xs'
                          : msg.isError
                            ? 'rounded-bl-md border border-[#F5C2C7] bg-[#FFF5F5] text-[#7F1D1D]'
                            : 'rounded-bl-md border border-[#E2DAF7] bg-white text-[#1F1947] shadow-xs'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* Retry button on error */}
                    {msg.isError && msg.retryPrompt && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void sendMessage(msg.retryPrompt!)}
                          disabled={isSending}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D4C7F4] bg-white px-3 text-xs font-bold text-[#3B2686] transition-colors hover:bg-[#F3EEFF] whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>ลองส่งอีกครั้ง</span>
                        </button>
                      </div>
                    )}

                    {/* Optional 1-tap navigation actions returned for the answer */}
                    {!isUser && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.suggestedActions.map((action) => (
                          <button
                            key={`${msg.id}-${action.sectionId}`}
                            type="button"
                            onClick={() => handleActionClick(action)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C7B7F2] bg-white px-3 text-xs font-bold text-[#3B2686] shadow-2xs transition-colors hover:bg-[#F2ECFF] whitespace-nowrap"
                          >
                            <span>{action.label}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Quick Starter Questions */}
              {showQuickStarters && (
                <div className="pt-1">
                  <p className="mb-2 text-xs font-bold text-[#5F5489]">
                    คำถามยอดนิยม (แตะเพื่อถามทันที):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUESTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void sendMessage(item.prompt)}
                        className="inline-flex min-h-[38px] items-center rounded-xl border border-[#D4C7F4] bg-white px-3 py-1.5 text-left text-xs font-semibold text-[#2E1E6B] transition-colors hover:border-[#7C5CE0] hover:bg-[#F4EEFF]"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Loading indicator */}
              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#E2DAF7] bg-white px-4 py-3 text-xs font-medium text-[#5A4E82] shadow-xs">
                    <Loader2 className="h-4 w-4 animate-spin text-[#592A96]" />
                    <span>กำลังค้นหาคำตอบให้สักครู่นะคะ...</span>
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer & Optional LINE fallback footer */}
            <div className="shrink-0 border-t border-[#E6E0F5] bg-white px-3.5 pt-3 pb-3.5 sm:px-4">
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  maxLength={500}
                  placeholder="พิมพ์คำถามการใช้งานหรือรายละเอียดแอป..."
                  disabled={isSending}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[#D4C7F4] bg-[#FAF9FE] px-3.5 text-sm text-[#1F1947] placeholder:text-[#7E73A3] focus:border-[#592A96] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isSending || !inputValue.trim()}
                  aria-label="ส่งคำถาม"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#3B2686] to-[#0F6E7D] text-white shadow-xs transition-opacity hover:opacity-95 disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#6B6194]">
                <span>ถามได้ทุกเรื่องในแอปนี้ตลอด 24 ชม.</span>
                <a
                  href={safeLineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0F6E7D] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>ติดต่อ LINE {contactLineLabel}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
