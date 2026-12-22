import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { AnnouncementCategory, TeacherAnnouncement } from '../types/jitdermtae';
import { AdminMemberMessagesPanel } from './AdminMemberMessagesPanel';

interface AdminAnnouncementsTabProps {
  adminToken: string;
  onSessionExpired: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: AnnouncementCategory; label: string }> = [
  { value: 'highlight', label: 'เรื่องเด่นจากอาจารย์' },
  { value: 'auspicious', label: 'ฤกษ์ & วันสำคัญ' },
  { value: 'mindset', label: 'แง่คิดจิตเดิมแท้' },
  { value: 'news', label: 'ข่าวสาร & อัปเดตแอป' },
  { value: 'event', label: 'กิจกรรม & คอร์ส' },
];

const CTA_TARGET_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'ไม่ใส่ปุ่มทางลัด' },
  { value: 'daily-auspicious', label: 'พลังมงคลประจำวัน & ปฏิทิน 100 ปี' },
  { value: 'destiny-encyclopedia', label: 'คลังดวงเจาะลึก 7 วันเกิด & 12 ราศี' },
  { value: 'wheel', label: 'เขย่าเซียมซีเลขศาสตร์' },
  { value: 'single-card', label: 'ไพ่จิตเดิมแท้ 1 ใบ' },
  { value: 'three-cards', label: 'ไพ่จิตเดิมแท้ 3 ใบ' },
  { value: 'private-reading', label: 'จองดูดวงส่วนตัว' },
  { value: 'mind-programming', label: 'วงแสงลมหายใจ 99 ชุด' },
  { value: 'coaching-courses', label: 'คอร์สรักตัวเอง & โค้ชชิ่ง' },
  { value: 'membership', label: 'สมัคร / อัปเกรดสมาชิก' },
  { value: 'missions', label: 'กติกา & ภารกิจสะสมแต้ม' },
  { value: 'knowledge-guide', label: 'คลังความรู้ 2027' },
  { value: 'ebooks', label: 'Ebook 24 วิธีแก้ปมในใจ' },
  { value: 'card-shop', label: 'ร้านค้าชุดไพ่' },
];

interface FormDraft {
  title: string;
  summary: string;
  content: string;
  category: AnnouncementCategory;
  authorName: string;
  pinned: boolean;
  published: boolean;
  eventDate: string;
  ctaTarget: string;
  ctaLabel: string;
}

const EMPTY_DRAFT: FormDraft = {
  title: '',
  summary: '',
  content: '',
  category: 'highlight',
  authorName: 'อาจารย์วนีย์ณัท เจริญพันธ์',
  pinned: false,
  published: true,
  eventDate: '',
  ctaTarget: '',
  ctaLabel: '',
};

export const AdminAnnouncementsTab: React.FC<AdminAnnouncementsTabProps> = ({
  adminToken,
  onSessionExpired,
}) => {
  const [items, setItems] = useState<TeacherAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [draft, setDraft] = useState<FormDraft>(EMPTY_DRAFT);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/announcements', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json()) as { announcements?: TeacherAnnouncement[]; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถโหลดรายการประกาศได้');
        return;
      }
      setItems(data.announcements ?? []);
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [adminToken, onSessionExpired]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const openCreateForm = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setShowComposer(true);
    setStatusMsg('');
    setErrorMsg('');
  };

  const openEditForm = (item: TeacherAnnouncement) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
      authorName: item.authorName,
      pinned: item.pinned,
      published: item.published,
      eventDate: item.eventDate ?? '',
      ctaTarget: item.ctaTarget ?? '',
      ctaLabel: item.ctaLabel ?? '',
    });
    setShowComposer(true);
    setStatusMsg('');
    setErrorMsg('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.summary.trim()) {
      setErrorMsg('กรุณากรอกหัวข้อเรื่องเด่น และสรุปสั้นก่อนบันทึกค่ะ');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const endpoint = editingId
        ? `/api/admin/announcements/${encodeURIComponent(editingId)}`
        : '/api/admin/announcements';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: draft.title.trim(),
          summary: draft.summary.trim(),
          content: draft.content.trim() || draft.summary.trim(),
          category: draft.category,
          authorName: draft.authorName.trim() || 'อาจารย์วนีย์ณัท เจริญพันธ์',
          pinned: draft.pinned,
          published: draft.published,
          eventDate: draft.eventDate.trim(),
          ctaTarget: draft.ctaTarget,
          ctaLabel: draft.ctaLabel.trim(),
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'บันทึกประกาศไม่สำเร็จ');
        return;
      }
      setStatusMsg(editingId ? 'อัปเดตเรื่องเด่นเรียบร้อยแล้วค่ะ' : 'เผยแพร่เรื่องเด่นใหม่เรียบร้อยแล้วค่ะ');
      setShowComposer(false);
      setEditingId(null);
      setDraft(EMPTY_DRAFT);
      await loadItems();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggle = async (
    item: TeacherAnnouncement,
    field: 'pinned' | 'published',
  ) => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/announcements/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ [field]: !item[field] }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        setErrorMsg('ไม่สามารถอัปเดตสถานะประกาศได้');
        return;
      }
      setStatusMsg(
        field === 'pinned'
          ? !item.pinned
            ? 'ปักหมุดเรื่องเด่นขึ้นบนสุดแล้วค่ะ'
            : 'ยกเลิกปักหมุดแล้วค่ะ'
          : !item.published
            ? 'เปิดแสดงผลหน้าแอปแล้วค่ะ'
            : 'ซ่อนประกาศชั่วคราวแล้วค่ะ',
      );
      await loadItems();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: TeacherAnnouncement) => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch(`/api/admin/announcements/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (!res.ok) {
        setErrorMsg('ลบประกาศไม่สำเร็จ');
        return;
      }
      setStatusMsg(`ลบประกาศ “${item.title}” เรียบร้อยแล้วค่ะ`);
      await loadItems();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const getCategoryLabel = (cat: AnnouncementCategory) =>
    CATEGORY_OPTIONS.find((o) => o.value === cat)?.label ?? cat;

  return (
    <div className="space-y-6">
      {/* Direct & Broadcast Member Inbox Notifications */}
      <AdminMemberMessagesPanel adminToken={adminToken} onSessionExpired={onSessionExpired} />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DDF7]">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[#241442]">
            <Megaphone className="h-4 w-4 text-[#5B21B6]" />
            <span>จัดการกระดานเรื่องเด่น & ประกาศจากอาจารย์</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#645382]">
            ประกาศที่เปิดเผยแพร่จะแสดงบนหน้าพลังมงคลประจำวัน และเรื่องที่ปักหมุดจะขึ้นโชว์ในหน้าหลัก + ป๊อปอัปทักทายตอนเช้าโดยอัตโนมัติค่ะ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadItems()}
            disabled={loading || busy}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs font-bold text-[#473866] hover:bg-[#F3EEFC]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-bold text-white hover:bg-[#3B1578]"
          >
            <Plus className="h-4 w-4" />
            <span>เขียนเรื่องเด่น / ประกาศใหม่</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#CBE7D5] bg-[#F1FBF4] px-4 py-2.5 text-xs font-semibold text-[#1E6B3C]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-[#F3C6C6] bg-[#FFF5F5] px-4 py-2.5 text-xs font-semibold text-[#991B1B]">
          {errorMsg}
        </div>
      )}

      {/* Composer / Editor Form */}
      {showComposer && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border-2 border-[#C8B6EF] bg-[#FAF8FF] p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-extrabold text-[#2B1557]">
              {editingId ? 'แก้ไขเรื่องเด่น / ประกาศ' : 'เพิ่มเรื่องเด่น / ประกาศใหม่'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowComposer(false);
                setEditingId(null);
              }}
              className="rounded-lg p-1.5 text-[#5E5286] hover:bg-[#EDE7FA]"
              aria-label="ปิดฟอร์ม"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                หัวข้อเรื่องเด่น *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="เช่น ฤกษ์ดีเด่นประจำเดือนนี้ หรือ ข่าวสำคัญจากอาจารย์..."
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3.5 py-2.5 text-sm text-[#241442]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                สรุปสั้น (แสดงบนการ์ด & หน้าหลัก) *
              </label>
              <textarea
                rows={2}
                required
                maxLength={400}
                value={draft.summary}
                onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
                placeholder="สรุปใจความสำคัญ 1–2 บรรทัดให้อ่านเข้าใจทันที"
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3.5 py-2 text-sm text-[#241442]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                เนื้อหาฉบับเต็ม (แสดงเมื่อกดอ่านรายละเอียด)
              </label>
              <textarea
                rows={5}
                maxLength={4000}
                value={draft.content}
                onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                placeholder="เขียนรายละเอียด คำแนะนำ หรือแนวทางปฏิบัติเพิ่มเติม (เว้นบรรทัดได้ตามปกติ)"
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3.5 py-2.5 text-sm text-[#241442]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">หมวดหมู่</label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, category: e.target.value as AnnouncementCategory }))
                }
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3 py-2.5 text-sm text-[#241442]"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                วันที่กิจกรรม / วันสำคัญ (ถ้ามี)
              </label>
              <input
                type="date"
                value={draft.eventDate}
                onChange={(e) => setDraft((d) => ({ ...d, eventDate: e.target.value }))}
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3 py-2.5 text-sm text-[#241442]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                ปุ่มทางลัดพาไปหน้าในแอป (ไม่บังคับ)
              </label>
              <select
                value={draft.ctaTarget}
                onChange={(e) => setDraft((d) => ({ ...d, ctaTarget: e.target.value }))}
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3 py-2.5 text-sm text-[#241442]"
              >
                {CTA_TARGET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#2B1557]">
                ข้อความบนปุ่มทางลัด (ไม่บังคับ)
              </label>
              <input
                type="text"
                maxLength={60}
                value={draft.ctaLabel}
                onChange={(e) => setDraft((d) => ({ ...d, ctaLabel: e.target.value }))}
                placeholder="เช่น ดูตารางคิวว่าง"
                className="w-full rounded-xl border border-[#D4C7F2] bg-white px-3.5 py-2.5 text-sm text-[#241442]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#2B1557]">
                <input
                  type="checkbox"
                  checked={draft.pinned}
                  onChange={(e) => setDraft((d) => ({ ...d, pinned: e.target.checked }))}
                  className="h-4 w-4 accent-[#4C1D95]"
                />
                <span>ปักหมุดขึ้นบนสุด (แสดงในหน้าหลัก & ป๊อปอัปตอนเช้า)</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#2B1557]">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft((d) => ({ ...d, published: e.target.checked }))}
                  className="h-4 w-4 accent-[#15803D]"
                />
                <span>เปิดเผยแพร่ทันที</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E6DDF7] pt-3">
            <button
              type="button"
              onClick={() => {
                setShowComposer(false);
                setEditingId(null);
              }}
              className="rounded-xl border border-[#D4C7F2] bg-white px-4 py-2 text-xs font-bold text-[#473866] hover:bg-[#F3EEFC]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#4C1D95] px-5 py-2 text-xs font-bold text-white hover:bg-[#3B1578] disabled:opacity-50"
            >
              {busy ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เผยแพร่ประกาศ'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Announcements List */}
      {loading ? (
        <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-8 text-center text-xs text-[#645382]">
          กำลังโหลดรายการเรื่องเด่น...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-8 text-center text-xs text-[#645382]">
          ยังไม่มีประกาศในระบบ กดปุ่ม “เขียนเรื่องเด่น / ประกาศใหม่” ด้านบนเพื่อเริ่มต้นได้เลยค่ะ
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 ${
                item.pinned
                  ? 'border-[#E6C770] bg-[#FFFDF4]'
                  : item.published
                    ? 'border-[#E2D8F7] bg-white'
                    : 'border-[#E5E7EB] bg-[#F8F7FA] opacity-80'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold">
                    {item.pinned && <span className="text-[#92400E]">ปักหมุด</span>}
                    <span className="text-[#5B21B6]">{getCategoryLabel(item.category)}</span>
                    <span className="text-[#B5A8D6]">·</span>
                    <span className={item.published ? 'text-[#15803D]' : 'text-[#6B7280]'}>
                      {item.published ? 'กำลังเผยแพร่' : 'ซ่อนไว้ (ฉบับร่าง)'}
                    </span>
                    {item.eventDate && (
                      <>
                        <span className="text-[#B5A8D6]">·</span>
                        <span className="text-[#92400E] tabular-nums">วันสำคัญ: {item.eventDate}</span>
                      </>
                    )}
                  </div>
                  <h4 className="font-display text-sm font-extrabold text-[#241442]">
                    {item.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#574A7A]">{item.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickToggle(item, 'pinned')}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      item.pinned
                        ? 'border-[#E6C770] bg-[#FEF3C7] text-[#92400E]'
                        : 'border-[#DDD2F4] bg-white text-[#473866] hover:bg-[#F3EEFC]'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>{item.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickToggle(item, 'published')}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-2.5 py-1.5 text-xs font-bold text-[#473866] hover:bg-[#F3EEFC]"
                  >
                    {item.published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>ซ่อน</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>เผยแพร่</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEditForm(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-2.5 py-1.5 text-xs font-bold text-[#4C1D95] hover:bg-[#F3EEFC]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>แก้ไข</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F3C6C6] bg-[#FFF5F5] px-2.5 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบ</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
