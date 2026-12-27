import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  Check,
  CheckCheck,
  Copy,
  Crown,
  ExternalLink,
  HelpCircle,
  MailOpen,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { MemberInboxCategory, MemberInboxMessage } from '../types/jitdermtae';

function isSafeHttpUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatThaiTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('th-TH', {
      timeZone: 'Asia/Bangkok',
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '';
  }
}

const CATEGORY_META: Record<
  MemberInboxCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
    borderClass: string;
  }
> = {
  booking: {
    label: 'ดูดวงส่วนตัว',
    icon: CalendarCheck2,
    accentBg: 'bg-[#ECFDF5]',
    accentText: 'text-[#047857]',
    borderClass: 'border-[#A7F3D0]',
  },
  order: {
    label: 'คำสั่งซื้อสินค้า',
    icon: ShoppingBag,
    accentBg: 'bg-[#EEF2FF]',
    accentText: 'text-[#3730A3]',
    borderClass: 'border-[#C7D2FE]',
  },
  membership: {
    label: 'สิทธิ์สมาชิก',
    icon: Crown,
    accentBg: 'bg-[#FFFBEB]',
    accentText: 'text-[#B45309]',
    borderClass: 'border-[#FDE68A]',
  },
  usage: {
    label: 'แนะนำการใช้งาน',
    icon: HelpCircle,
    accentBg: 'bg-[#F0F9FF]',
    accentText: 'text-[#0369A1]',
    borderClass: 'border-[#BAE6FD]',
  },
  general: {
    label: 'ข้อความจากอาจารย์',
    icon: Sparkles,
    accentBg: 'bg-[#FDF2F8]',
    accentText: 'text-[#BE185D]',
    borderClass: 'border-[#FBCFE8]',
  },
};

/* ============================================================================
 * 1. Live Floating Auto-Popup Alert Banner (e.g. Booking Confirmed / Admin Msg)
 * ============================================================================ */
interface MemberInboxPopupBannerProps {
  message: MemberInboxMessage | null;
  onDismiss: (messageId: string) => void;
  onOpenInbox: () => void;
  onMarkRead: (messageId: string) => void;
  onNavigate?: (sectionId: string) => void;
}

export const MemberInboxPopupBanner: React.FC<MemberInboxPopupBannerProps> = ({
  message,
  onDismiss,
  onOpenInbox,
  onMarkRead,
  onNavigate,
}) => {
  const [copied, setCopied] = useState(false);
  if (!message) return null;

  const meta = CATEGORY_META[message.category] ?? CATEGORY_META.general;
  const Icon = meta.icon;
  const safeExternalUrl = isSafeHttpUrl(message.actionUrl) ? message.actionUrl : null;
  const isLineLink = Boolean(
    safeExternalUrl && (safeExternalUrl.includes('line.me') || safeExternalUrl.includes('lin.ee')),
  );

  const handleCopy = async () => {
    if (!message.copyText) return;
    try {
      await navigator.clipboard.writeText(message.copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label={`แจ้งเตือนใหม่: ${message.title}`}
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#120926]/70 p-3.5 sm:p-6 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border-2 border-[#059669] bg-white shadow-2xl animate-welcome-expand">
        {/* High-Contrast Emerald-Indigo Header */}
        <div className="flex items-center justify-between gap-2.5 bg-gradient-to-r from-[#065F46] via-[#0F766E] to-[#4C1D95] px-4 py-3.5 sm:px-5 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDE047] text-[#1F1947] shadow-xs">
              <Bell className="h-5 w-5 animate-bounce" />
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444]" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-[#DC2626] border border-white" />
              </span>
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#FEF08A]">
                ข้อความแจ้งเตือนสำคัญถึงคุณ
              </p>
              <p className="truncate text-sm sm:text-base font-extrabold text-white">
                {meta.label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(message.id)}
            aria-label="ปิดหน้าต่างแจ้งเตือน"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/18 hover:bg-white/28 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Crystal-Clear Readable Message Content */}
        <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${meta.accentBg} ${meta.accentText}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-[#645382]">
                จาก: {message.senderName}
              </p>
              <h4 className="text-base sm:text-lg font-extrabold text-[#1F1947] leading-snug">
                {message.title}
              </h4>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#D1FAE5] bg-[#F4FDF8] p-4 text-sm sm:text-base text-[#1F1947] whitespace-pre-line leading-relaxed">
            {message.body}
          </div>

          {/* High-Contrast Full-Width Mobile-First Actions */}
          <div className="flex flex-col gap-2.5 pt-1">
            {safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onMarkRead(message.id)}
                className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm sm:text-base font-extrabold text-white shadow-md transition-transform active:scale-[0.99] ${
                  isLineLink
                    ? 'bg-[#06C755] hover:bg-[#05B14B]'
                    : 'bg-[#4C1D95] hover:bg-[#3B1578]'
                }`}
              >
                <MessageCircle className="h-5 w-5 shrink-0" />
                <span>{message.actionLabel || 'ทักไลน์ติดต่ออาจารย์ทันที'}</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {message.copyText && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#D8D3F0] bg-[#F7F5FD] hover:bg-[#ECE7FA] px-4 text-xs sm:text-sm font-bold text-[#3B2A5A] cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#059669]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copied ? 'คัดลอกข้อความแล้วค่ะ' : 'คัดลอกรายละเอียดจอง'}</span>
                </button>
              )}

              {!safeExternalUrl && message.navTarget && onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    onMarkRead(message.id);
                    onDismiss(message.id);
                    onNavigate(message.navTarget!);
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#4C1D95] hover:bg-[#3B1578] px-4 text-xs sm:text-sm font-bold text-white cursor-pointer"
                >
                  <span>{message.navLabel || 'เปิดดูรายละเอียด'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onMarkRead(message.id);
                  onDismiss(message.id);
                  onOpenInbox();
                }}
                className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#DDD6F3] bg-white hover:bg-[#F5F2FD] px-4 text-xs sm:text-sm font-bold text-[#4C1D95] cursor-pointer ${
                  !message.copyText && (safeExternalUrl || !message.navTarget) ? 'sm:col-span-2' : ''
                }`}
              >
                <MailOpen className="h-4 w-4" />
                <span>เปิดกล่องข้อความทั้งหมด</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onMarkRead(message.id);
                onDismiss(message.id);
              }}
              className="w-full py-2 text-center text-xs sm:text-sm font-semibold text-[#645382] hover:text-[#1F1947] cursor-pointer"
            >
              รับทราบแล้ว · ปิดหน้าต่างนี้
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Full Member Inbox Modal (All Bookings, Orders, Membership & Admin Messages)
 * ============================================================================ */
interface MemberInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoggedIn: boolean;
  memberName: string | null;
  messages: MemberInboxMessage[];
  unreadCount: number;
  loading: boolean;
  onRefresh: () => void;
  onMarkRead: (messageId: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (sectionId: string) => void;
  onOpenAuth: () => void;
}

type InboxFilterTab = 'all' | 'booking' | 'order-membership' | 'admin';

export const MemberInboxModal: React.FC<MemberInboxModalProps> = ({
  isOpen,
  onClose,
  isLoggedIn,
  memberName,
  messages,
  unreadCount,
  loading,
  onRefresh,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  onOpenAuth,
}) => {
  const [filterTab, setFilterTab] = useState<InboxFilterTab>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredMessages = useMemo(() => {
    if (filterTab === 'all') return messages;
    if (filterTab === 'booking') return messages.filter((m) => m.category === 'booking');
    if (filterTab === 'order-membership') {
      return messages.filter((m) => m.category === 'order' || m.category === 'membership');
    }
    return messages.filter((m) => m.category === 'usage' || m.category === 'general');
  }, [messages, filterTab]);

  if (!isOpen) return null;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="กล่องข้อความและแจ้งเตือนสมาชิก"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#180E30]/65 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#DFD6F5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#2D1B5E] via-[#4C1D95] to-[#0F766E] px-5 py-4 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Bell className="h-5 w-5 text-[#FDE68A]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold truncate">
                กล่องข้อความ &amp; แจ้งเตือนสมาชิก
              </h3>
              <p className="text-xs text-white/85 truncate">
                {isLoggedIn
                  ? `${memberName || 'สมาชิกจิตเดิมแท้'} · ยังไม่อ่าน ${unreadCount} ข้อความ`
                  : 'เข้าสู่ระบบเพื่อดูสถานะจองคิวดูดวงและข้อความจากอาจารย์'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isLoggedIn && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="รีเฟรชกล่องข้อความ"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดกล่องข้อความ"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!isLoggedIn ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EEFD] text-[#5B21B6]">
              <Bell className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-lg font-bold text-[#1F1947]">
                เข้าสู่ระบบเพื่อรับแจ้งเตือนส่วนตัวค่ะ
              </h4>
              <p className="text-sm text-[#5B4F7A] max-w-md mx-auto leading-relaxed">
                เมื่ออาจารย์ยืนยันคิวดูดวง อนุมัติคำสั่งซื้อ Ebook หรือส่งข้อความถึงคุณ
                ระบบจะเด้งแจ้งเตือนพร้อมลิงก์ติดต่อส่วนตัวอาจารย์ที่นี่ทันทีค่ะ
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="prism-gradient-btn inline-flex min-h-[44px] items-center justify-center rounded-xl px-6 text-sm font-bold text-white cursor-pointer"
            >
              เข้าสู่ระบบด้วยเบอร์โทร
            </button>
          </div>
        ) : (
          <>
            {/* Filter Tabs + Mark All Read */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE8F8] bg-[#FAF8FF] px-4 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `ทั้งหมด (${messages.length})` },
                    {
                      id: 'booking',
                      label: `คิวดูดวง (${messages.filter((m) => m.category === 'booking').length})`,
                    },
                    {
                      id: 'order-membership',
                      label: `คำสั่งซื้อ/สมาชิก (${messages.filter((m) => m.category === 'order' || m.category === 'membership').length})`,
                    },
                    {
                      id: 'admin',
                      label: `จากอาจารย์ (${messages.filter((m) => m.category === 'usage' || m.category === 'general').length})`,
                    },
                  ] as Array<{ id: InboxFilterTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer ${
                      filterTab === tab.id
                        ? 'bg-[#4C1D95] text-white'
                        : 'bg-white text-[#4B3F72] border border-[#E0D8F3] hover:bg-[#F3EEFD]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:underline cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>อ่านทั้งหมดแล้ว</span>
                </button>
              )}
            </div>

            {/* Message List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#FCFBFF]">
              {filteredMessages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D8CFF0] bg-white p-8 text-center space-y-2">
                  <MailOpen className="mx-auto h-9 w-9 text-[#9A8EC4]" />
                  <p className="text-sm font-bold text-[#2D2154]">
                    ยังไม่มีข้อความแจ้งเตือนในหมวดนี้ค่ะ
                  </p>
                  <p className="text-xs text-[#6A5E8E]">
                    เมื่อคุณจองคิวดูดวง สั่งซื้อสินค้า หรืออาจารย์ส่งข้อความหาคุณ ข้อความจะเด้งแจ้งเตือนที่นี่ทันทีค่ะ
                  </p>
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  const meta = CATEGORY_META[msg.category] ?? CATEGORY_META.general;
                  const Icon = meta.icon;
                  const safeExternalUrl = isSafeHttpUrl(msg.actionUrl) ? msg.actionUrl : null;
                  const isLineLink = Boolean(
                    safeExternalUrl &&
                      (safeExternalUrl.includes('line.me') || safeExternalUrl.includes('lin.ee')),
                  );

                  return (
                    <article
                      key={msg.id}
                      onClick={() => {
                        if (!msg.isRead) onMarkRead(msg.id);
                      }}
                      className={`rounded-2xl border p-4 sm:p-5 transition-all space-y-3 ${
                        !msg.isRead
                          ? 'border-[#059669] bg-gradient-to-br from-[#F2FDF7] via-white to-[#FAF8FF] shadow-sm'
                          : 'border-[#E6E0F5] bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.accentBg} ${meta.accentText}`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-[11px] font-semibold text-[#6E6094] flex flex-wrap items-center gap-x-1.5">
                              <span className={meta.accentText}>{meta.label}</span>
                              <span>·</span>
                              <span>{msg.senderName}</span>
                              {formatThaiTimestamp(msg.createdAt) && (
                                <>
                                  <span>·</span>
                                  <span>{formatThaiTimestamp(msg.createdAt)}</span>
                                </>
                              )}
                            </p>
                            <h4 className="text-sm sm:text-base font-extrabold text-[#1F1947] leading-snug">
                              {msg.title}
                            </h4>
                          </div>
                        </div>

                        {!msg.isRead && (
                          <span className="shrink-0 rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            ใหม่
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#FAF8FF] border border-[#ECE7F8] p-3.5 text-xs sm:text-sm text-[#322854] whitespace-pre-line leading-relaxed">
                        {msg.body}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {safeExternalUrl && (
                          <a
                            href={safeExternalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!msg.isRead) onMarkRead(msg.id);
                            }}
                            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-xs transition-transform hover:scale-[1.01] ${
                              isLineLink
                                ? 'bg-[#06C755] hover:bg-[#05B14B]'
                                : 'bg-[#4C1D95] hover:bg-[#3B1578]'
                            }`}
                          >
                            <MessageCircle className="h-4 w-4 shrink-0" />
                            <span>{msg.actionLabel || 'เปิดลิงก์ติดต่ออาจารย์'}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        )}

                        {msg.copyText && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopy(msg.id, msg.copyText!);
                            }}
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#D8D2EE] bg-white hover:bg-[#F5F2FD] px-3.5 text-xs font-bold text-[#3D2F6B] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-4 w-4 text-[#059669]" />
                                <span>คัดลอกข้อความแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                <span>คัดลอกข้อความ</span>
                              </>
                            )}
                          </button>
                        )}

                        {msg.navTarget && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!msg.isRead) onMarkRead(msg.id);
                              onClose();
                              onNavigate(msg.navTarget!);
                            }}
                            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#CFC7EC] bg-[#F5F2FD] hover:bg-[#EAE3FB] px-3.5 text-xs font-bold text-[#4C1D95] cursor-pointer"
                          >
                            <span>{msg.navLabel || 'เปิดดูหน้ารายการ'}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
