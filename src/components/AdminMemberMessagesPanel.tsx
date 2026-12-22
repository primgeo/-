import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Check,
  RefreshCw,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { MemberInboxCategory } from '../types/jitdermtae';

interface AdminMemberMessagesPanelProps {
  adminToken: string;
  onSessionExpired: () => void;
}

interface AdminMemberTarget {
  memberId: string;
  name: string;
  contactChannel: string;
  email: string;
  tierId: string;
}

interface AdminSentMessageRow {
  id: string;
  targetMemberId: string;
  targetMemberName: string;
  targetContact: string;
  category: MemberInboxCategory;
  title: string;
  body: string;
  refCode?: string;
  senderName: string;
  isAdminCustom: boolean;
  readCount: number;
  createdAt: string;
}

const MESSAGE_CATEGORIES: Array<{ value: MemberInboxCategory; label: string }> = [
  { value: 'booking', label: 'เรื่องการดูดวงส่วนตัว / นัดคิว' },
  { value: 'order', label: 'เรื่องการสั่งซื้อสินค้า / Ebook' },
  { value: 'usage', label: 'แนะนำการใช้งานแอป' },
  { value: 'membership', label: 'เรื่องสิทธิ์สมาชิก' },
  { value: 'general', label: 'ข้อความทั่วไปจากอาจารย์' },
];

export const AdminMemberMessagesPanel: React.FC<AdminMemberMessagesPanelProps> = ({
  adminToken,
  onSessionExpired,
}) => {
  const [members, setMembers] = useState<AdminMemberTarget[]>([]);
  const [messages, setMessages] = useState<AdminSentMessageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [targetMemberId, setTargetMemberId] = useState<string>('ALL');
  const [category, setCategory] = useState<MemberInboxCategory>('booking');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [actionLabel, setActionLabel] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/member-messages', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json()) as {
        messages?: AdminSentMessageRow[];
        members?: AdminMemberTarget[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถโหลดรายการข้อความสมาชิกได้');
        return;
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setMembers(Array.isArray(data.members) ? data.members : []);
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onSessionExpired]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setErrorMsg('กรุณากรอกหัวข้อและข้อความก่อนกดส่งค่ะ');
      return;
    }
    setSending(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/member-messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          targetMemberId,
          category,
          title: title.trim(),
          body: body.trim(),
          actionUrl: actionUrl.trim() || undefined,
          actionLabel: actionLabel.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถส่งข้อความได้');
        return;
      }
      setTitle('');
      setBody('');
      setActionUrl('');
      setActionLabel('');
      setStatusMsg('ส่งข้อความเด้งแจ้งเตือนไปที่กล่องข้อความของสมาชิกเรียบร้อยแล้วค่ะ');
      await loadData();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    try {
      const res = await fetch(`/api/admin/member-messages/${encodeURIComponent(messageId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="rounded-2xl border-2 border-[#A7F3D0] bg-gradient-to-br from-[#F0FDF7] via-white to-[#F7F4FF] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-extrabold text-[#065F46]">
            <Bell className="h-4 w-4 text-[#059669]" />
            <span>ส่งข้อความเด้งแจ้งเตือนถึงสมาชิก (กล่องข้อความส่วนตัว)</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#3F5F53]">
            ข้อความจะเด้งแจ้งเตือนขึ้นหน้าจอและเก็บไว้ในปุ่ม “ข้อความ” ของสมาชิกทันที (เวลาอาจารย์กดยืนยันคิวดูดวง/อนุมัติคำสั่งซื้อ ระบบจะส่งแจ้งเตือนให้อัตโนมัติด้วยค่ะ)
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#B7E4CF] bg-white px-3 text-xs font-bold text-[#065F46] hover:bg-[#ECFDF5] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>รีเฟรช</span>
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#065F46]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSend} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#241442] mb-1">
              ผู้รับข้อความ
            </label>
            <select
              value={targetMemberId}
              onChange={(e) => setTargetMemberId(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#D4CCE8] bg-white px-3 text-xs sm:text-sm text-[#1F1947]"
            >
              <option value="ALL">📢 สมาชิกทุกคน ({members.length} คน)</option>
              {members.map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  👤 {m.name} ({m.contactChannel || m.email || m.memberId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#241442] mb-1">
              หมวดหมู่แจ้งเตือน
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemberInboxCategory)}
              className="w-full h-10 rounded-xl border border-[#D4CCE8] bg-white px-3 text-xs sm:text-sm text-[#1F1947]"
            >
              {MESSAGE_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#241442] mb-1">หัวข้อแจ้งเตือน</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="เช่น เตือนนัดดูดวงวันนี้เวลา 19:00 น. / จัดส่งชุดไพ่ให้แล้วค่ะ"
            maxLength={140}
            className="w-full h-10 rounded-xl border border-[#D4CCE8] bg-white px-3 text-xs sm:text-sm text-[#1F1947]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#241442] mb-1">รายละเอียดข้อความ</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="พิมพ์รายละเอียดที่ต้องการแจ้งลูกค้าหรือสมาชิก..."
            className="w-full rounded-xl border border-[#D4CCE8] bg-white p-3 text-xs sm:text-sm text-[#1F1947]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#5E527D] mb-1">
              ลิงก์แนบ (ไม่บังคับ · https://...)
            </label>
            <input
              type="url"
              value={actionUrl}
              onChange={(e) => setActionUrl(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 rounded-xl border border-[#D4CCE8] bg-white px-3 text-xs sm:text-sm text-[#1F1947]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5E527D] mb-1">
              ชื่อปุ่มลิงก์ (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={actionLabel}
              onChange={(e) => setActionLabel(e.target.value)}
              placeholder="เช่น กดเปิดลิงก์ / ทักไลน์อาจารย์"
              maxLength={80}
              className="w-full h-10 rounded-xl border border-[#D4CCE8] bg-white px-3 text-xs sm:text-sm text-[#1F1947]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 text-xs sm:text-sm font-extrabold text-white shadow-xs cursor-pointer disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span>{sending ? 'กำลังส่งข้อความ...' : 'ส่งข้อความเด้งแจ้งเตือนสมาชิกทันที'}</span>
        </button>
      </form>

      {/* Recent Sent / Auto Notifications Log */}
      {messages.length > 0 && (
        <div className="border-t border-[#D4EFE2] pt-3 space-y-2">
          <p className="text-xs font-bold text-[#065F46] flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span>ประวัติแจ้งเตือนล่าสุดที่ส่งถึงสมาชิก ({messages.length} รายการ)</span>
          </p>
          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {messages.slice(0, 15).map((msg) => (
              <div
                key={msg.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#E2ECE8] bg-white p-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-[#1F1947] truncate">{msg.title}</p>
                  <p className="text-[11px] text-[#5B507A]">
                    ถึง: <strong>{msg.targetMemberName}</strong>
                    {msg.targetContact ? ` (${msg.targetContact})` : ''} · อ่านแล้ว {msg.readCount} คน
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(msg.id)}
                  title="ลบข้อความนี้"
                  className="shrink-0 rounded-lg p-1.5 text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
