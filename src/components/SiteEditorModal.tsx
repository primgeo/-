import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FileText,
  Hash,
  ImagePlus,
  Layers,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import { triggerJsonDownload } from '../services/dataConnector';
import { readFileAsDataUrl } from '../services/imageStore';
import {
  CustomIconKey,
  CustomLinkItem,
  DataSourceConfig,
  DataSourceMode,
  NumerologyEntry,
  OracleCard,
  SiteCustomization,
  SiteImageSlot,
} from '../types/jitdermtae';
import { CUSTOM_ICON_OPTIONS, DynamicIcon } from './DynamicIcon';

interface SiteEditorModalProps {
  isOpen: boolean;
  dataConfig: DataSourceConfig;
  siteConfig: SiteCustomization;
  siteImages: Partial<Record<SiteImageSlot, string>>;
  numerologyEntries: NumerologyEntry[];
  oracleCards: OracleCard[];
  customCardImages: Record<number, string>;
  onClose: () => void;
  onUpdateOracleCard: (cardId: number, updated: Partial<OracleCard>) => void;
  onUpdateNumerologyEntry: (code: string, updated: Partial<NumerologyEntry>) => void;
  onUpdateSiteConfig: (next: SiteCustomization) => void;
  onUploadSiteImage: (slot: SiteImageSlot, dataUrl: string) => Promise<void>;
  onDeleteSiteImage: (slot: SiteImageSlot) => Promise<void>;
  onUploadSingleCardImage: (cardId: number, dataUrl: string) => Promise<void>;
  onUploadBatchCardImages: (entries: Array<{ cardId: number; dataUrl: string }>) => Promise<void>;
  onDeleteCardImage: (cardId: number) => Promise<void>;
  onClearAllCardImages: () => Promise<void>;
  onSaveAndSyncExternalDb: (nextConfig: DataSourceConfig) => Promise<void>;
  onImportFullBackup: (backup: {
    siteConfig?: SiteCustomization;
    oracleOverrides?: Record<number, Partial<OracleCard>>;
    numerologyOverrides?: Record<string, Partial<NumerologyEntry>>;
  }) => void;
  onResetAllCustomizations: () => void;
  oracleOverrides: Record<number, Partial<OracleCard>>;
  numerologyOverrides: Record<string, Partial<NumerologyEntry>>;
}

type EditorTab = 'cards' | 'numerology' | 'content' | 'icons' | 'database';

const SITE_IMAGE_SLOTS: Array<{
  slot: SiteImageSlot;
  label: string;
  hint: string;
  fallback: string;
}> = [
  {
    slot: 'logo',
    label: 'โลโก้วงกลม (ด้านบนซ้ายและฟุตเตอร์)',
    hint: 'แนะนำสัดส่วน 1:1 (สี่เหลี่ยมจัตุรัส)',
    fallback: BRAND_ASSETS.logoEmblem,
  },
  {
    slot: 'hero',
    label: 'ภาพหลักหน้าแรก (Hero)',
    hint: 'แนะนำภาพแนวนอน 16:9',
    fallback: BRAND_ASSETS.heroInnerPeace,
  },
  {
    slot: 'cardBack',
    label: 'ภาพด้านหลังไพ่จิตเดิมแท้',
    hint: 'แนะนำแนวตั้ง 3:4',
    fallback: BRAND_ASSETS.cardBack,
  },
  {
    slot: 'ebookCover',
    label: 'ภาพปกชุด Ebook 24 วิธี',
    hint: 'แนะนำแนวตั้ง 3:4 หรือ 4:3',
    fallback: BRAND_ASSETS.ebookCoverArt,
  },
  {
    slot: 'shopDeck',
    label: 'ภาพร้านค้าชุดไพ่',
    hint: 'แนะนำแนวนอน 4:3 หรือ 16:10',
    fallback: BRAND_ASSETS.shopDeckSet,
  },
];

const SECTION_TOGGLES: Array<{
  key: keyof SiteCustomization['visibleSections'];
  label: string;
}> = [
  { key: 'wheel', label: 'วงล้อดวงรายวัน (เลขศาสตร์ 0–99,00)' },
  { key: 'singleCard', label: 'ดวงไพ่จิตเดิมแท้ 99 ใบ — แบบ 1 ใบ' },
  { key: 'threeCards', label: 'สุ่มไพ่ 3 ใบ — เลือกหมวดก่อน' },
  { key: 'missions', label: 'แต้มสะสม & ภารกิจ' },
  { key: 'ebooks', label: 'Ebook 24 วิธีแก้ปมในใจ' },
  { key: 'cardShop', label: 'ร้านค้าไพ่' },
  { key: 'privateReading', label: 'ดูดวงส่วนตัว กับอาจารย์' },
  { key: 'membership', label: 'เลือกสมาชิกที่เหมาะกับคุณ' },
  { key: 'reviews', label: 'รีวิวจากชุมชนจิตเดิมแท้' },
];

export const SiteEditorModal: React.FC<SiteEditorModalProps> = ({
  isOpen,
  dataConfig,
  siteConfig,
  siteImages,
  numerologyEntries,
  oracleCards,
  customCardImages,
  onClose,
  onUpdateOracleCard,
  onUpdateNumerologyEntry,
  onUpdateSiteConfig,
  onUploadSiteImage,
  onDeleteSiteImage,
  onUploadSingleCardImage,
  onUploadBatchCardImages,
  onDeleteCardImage,
  onClearAllCardImages,
  onSaveAndSyncExternalDb,
  onImportFullBackup,
  onResetAllCustomizations,
  oracleOverrides,
  numerologyOverrides,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('cards');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Tab 1: Oracle Card Editor State (1–99)
  const [selectedCardId, setSelectedCardId] = useState<number>(1);
  const [cardDraft, setCardDraft] = useState<OracleCard>(oracleCards[0]);

  // Tab 2: Numerology Editor State (00, 0–99)
  const [selectedNumCode, setSelectedNumCode] = useState<string>('00');
  const [numDraft, setNumDraft] = useState<NumerologyEntry>(numerologyEntries[0]);

  // Tab 3 & 4: Site Config Draft
  const [siteDraft, setSiteDraft] = useState<SiteCustomization>(siteConfig);

  // Tab 5: External Database Draft
  const [dbDraft, setDbDraft] = useState<DataSourceConfig>(dataConfig);
  const [syncing, setSyncing] = useState(false);

  // Keep drafts synced when selection changes
  useEffect(() => {
    const found = oracleCards.find((c) => c.id === selectedCardId);
    if (found) setCardDraft(found);
  }, [selectedCardId, oracleCards]);

  useEffect(() => {
    const found = numerologyEntries.find((n) => n.code === selectedNumCode);
    if (found) setNumDraft(found);
  }, [selectedNumCode, numerologyEntries]);

  useEffect(() => {
    setSiteDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    setDbDraft(dataConfig);
  }, [dataConfig]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
  };

  const notifyError = (msg: string) => {
    setStatusMessage('');
    setErrorMessage(msg);
  };

  // --- Card Handlers ---
  const handleSaveCard = () => {
    onUpdateOracleCard(cardDraft.id, {
      thaiName: cardDraft.thaiName,
      englishName: cardDraft.englishName,
      mood: cardDraft.mood,
      cardMeaning: cardDraft.cardMeaning,
      visualDescription: cardDraft.visualDescription,
      imageUrl: cardDraft.imageUrl,
      linkLabel: cardDraft.linkLabel,
      linkUrl: cardDraft.linkUrl,
      readings: { ...cardDraft.readings },
    });
    notify(`บันทึกการแก้ไขไพ่ใบที่ ${cardDraft.id} (${cardDraft.thaiName}) เรียบร้อยแล้ว`);
  };

  const handleSingleCardUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await onUploadSingleCardImage(selectedCardId, dataUrl);
      notify(`อัปโหลดรูปหน้าไพ่ใบที่ ${selectedCardId} สำเร็จ`);
    } catch {
      notifyError('ไม่สามารถอ่านไฟล์รูปภาพได้');
    } finally {
      e.target.value = '';
    }
  };

  const handleBatchCardUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const parsed: Array<{ cardId: number; dataUrl: string }> = [];
    for (const file of files) {
      const match = file.name.match(/(\d{1,2})/);
      if (!match) continue;
      const num = Number(match[1]);
      if (num >= 1 && num <= 99) {
        const dataUrl = await readFileAsDataUrl(file);
        parsed.push({ cardId: num, dataUrl });
      }
    }

    if (parsed.length === 0) {
      notifyError('ไม่พบเลข 1–99 ในชื่อไฟล์ (เช่น 01.jpg, 25.png, card-99.webp)');
      e.target.value = '';
      return;
    }
    await onUploadBatchCardImages(parsed);
    notify(`อัปโหลดรูปหน้าไพ่พร้อมกันสำเร็จ ${parsed.length} ใบ`);
    e.target.value = '';
  };

  // --- Numerology Handlers ---
  const handleSaveNumerology = () => {
    onUpdateNumerologyEntry(numDraft.code, {
      title: numDraft.title,
      keyword: numDraft.keyword,
      energyTone: numDraft.energyTone,
      overviewAndWork: numDraft.overviewAndWork,
      finance: numDraft.finance,
      love: numDraft.love,
      health: numDraft.health,
      linkLabel: numDraft.linkLabel,
      linkUrl: numDraft.linkUrl,
    });
    notify(`บันทึกคำทำนายเลขศาสตร์หมายเลข ${numDraft.code} เรียบร้อยแล้ว`);
  };

  // --- Site Content, Images, Icons & Links Handlers ---
  const handleSaveSiteConfig = () => {
    onUpdateSiteConfig(siteDraft);
    notify('บันทึกข้อความ ลิงก์ และตั้งค่าไอคอน/เมนูบนหน้าเว็บเรียบร้อยแล้ว');
  };

  const handleSiteImageFile = async (
    slot: SiteImageSlot,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await onUploadSiteImage(slot, dataUrl);
      notify('อัปเดตรูปภาพบนหน้าเว็บเรียบร้อยแล้ว');
    } catch {
      notifyError('ไม่สามารถอัปโหลดรูปภาพนี้ได้');
    } finally {
      e.target.value = '';
    }
  };

  const updateLinkList = (
    listKey: 'shortcutLinks' | 'socialLinks',
    id: string,
    patch: Partial<CustomLinkItem>,
  ) => {
    setSiteDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addLinkItem = (listKey: 'shortcutLinks' | 'socialLinks') => {
    const newItem: CustomLinkItem = {
      id: `${listKey}-${Date.now()}`,
      label: listKey === 'shortcutLinks' ? 'ทางลัดใหม่' : 'ช่องทางติดต่อใหม่',
      subtitle: listKey === 'shortcutLinks' ? 'คำอธิบายสั้น ๆ สำหรับปุ่มทางลัดนี้' : 'รายละเอียดหรือชื่อช่องทาง',
      url: listKey === 'shortcutLinks' ? '#wheel' : 'https://',
      icon: listKey === 'shortcutLinks' ? 'sparkles' : 'globe',
    };
    setSiteDraft((prev) => ({
      ...prev,
      [listKey]: [...prev[listKey], newItem],
    }));
  };

  const removeLinkItem = (listKey: 'shortcutLinks' | 'socialLinks', id: string) => {
    setSiteDraft((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((item) => item.id !== id),
    }));
  };

  // --- Database & Backup Handlers ---
  const handleSyncDb = async () => {
    setSyncing(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await onSaveAndSyncExternalDb(dbDraft);
      notify('ซิงค์ฐานข้อมูลเรียบร้อยแล้ว (แยกตารางเลขศาสตร์และไพ่ 99 ใบสมบูรณ์)');
    } catch (err) {
      notifyError(
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อแหล่งข้อมูลได้ กรุณาตรวจสอบ URL',
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onImportFullBackup(parsed);
      notify('นำเข้าไฟล์สำรองข้อมูลการแก้ไขทั้งหมดเรียบร้อยแล้ว');
    } catch {
      notifyError('ไฟล์ JSON สำรองไม่ถูกต้อง');
    } finally {
      e.target.value = '';
    }
  };

  const uploadedCardImagesCount = Object.keys(customCardImages).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ศูนย์แก้ไขเนื้อหา รูปภาพ ลิงก์ และไอคอนบนเว็บ"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A0D30]/65 p-3 sm:p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DFD2F7] bg-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EAE2F8] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#241442]">
              แก้ไขเนื้อหาเว็บ · ไพ่ 99 ใบ · เลขศาสตร์ · ลิงก์ &amp; ไอคอน
            </h2>
            <p className="text-xs text-[#645382]">
              แก้ไขและบันทึกใช้งานได้ทันทีในหน้าเว็บ (ระบบยังคงแยกตารางเลขศาสตร์ 0–99,00 ออกจากไพ่ 99 ใบอย่างเด็ดขาด)
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#59487A] hover:bg-[#F3EEFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 5 Studio Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#EAE2F8] bg-[#FAF8FF] px-5 py-2.5 sm:px-6">
          {(
            [
              { id: 'cards', label: `ไพ่ 99 ใบ (${uploadedCardImagesCount}/99 รูป)`, icon: Layers },
              { id: 'numerology', label: 'เลขศาสตร์ 0–99,00', icon: Hash },
              { id: 'content', label: 'ข้อความ & รูปหลัก', icon: FileText },
              { id: 'icons', label: 'เพิ่ม/ลดไอคอน & ลิงก์', icon: SlidersHorizontal },
              { id: 'database', label: 'เชื่อมฐานข้อมูล & สำรอง', icon: Database },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setStatusMessage('');
                  setErrorMessage('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#4C1D95] text-white'
                    : 'border border-[#E5DDF5] bg-white text-[#473866] hover:bg-[#F3EEFC]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {statusMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#CBE7D5] bg-[#F1FBF4] px-4 py-3 text-xs font-medium text-[#1E6B3C]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[#F3C4C4] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C]"
            >
              {errorMessage}
            </div>
          )}

          {/* ================= TAB 1: EDIT 99 ORACLE CARDS ================= */}
          {activeTab === 'cards' && (
            <div className="space-y-6">
              {/* Batch Upload Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFD2F7] bg-[#FAF8FF] p-4">
                <div>
                  <p className="text-xs font-bold text-[#241442]">
                    อัปโหลดรูปหน้าไพ่พร้อมกันทั้งชุด (1–99 ใบ)
                  </p>
                  <p className="mt-0.5 text-xs text-[#59487A]">
                    ตั้งชื่อไฟล์มีเลข 01–99 เช่น <code>01.jpg</code> ถึง <code>99.png</code> ระบบจับคู่ให้อัตโนมัติ
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#F5C542] px-3.5 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>อัปโหลดหลายใบพร้อมกัน</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleBatchCardUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadedCardImagesCount > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onClearAllCardImages();
                        notify('ล้างรูปไพ่ที่อัปโหลดทั้งหมดเรียบร้อยแล้ว');
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E5DDF5] bg-white px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>ล้างรูปทั้งหมด</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Card Selector + Full Editable Fields */}
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Left Column: Picker & Image Preview */}
                <div className="space-y-4 lg:col-span-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      เลือกไพ่ที่ต้องการแก้ไข (ใบที่ 1–99)
                    </label>
                    <select
                      value={selectedCardId}
                      onChange={(e) => setSelectedCardId(Number(e.target.value))}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                    >
                      {oracleCards.map((c) => (
                        <option key={c.id} value={c.id}>
                          ใบที่ {String(c.id).padStart(2, '0')} — {c.thaiName}
                          {customCardImages[c.id] ? ' [มีรูปแล้ว]' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Card Face Preview + Upload */}
                  <div className="flex flex-col items-center rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                    <div className="aspect-[3/4] w-40 overflow-hidden rounded-xl border border-[#D4AF37]/70 bg-[#241442]">
                      {customCardImages[selectedCardId] || cardDraft.imageUrl ? (
                        <img
                          src={customCardImages[selectedCardId] || cardDraft.imageUrl}
                          alt={`ตัวอย่างไพ่ใบที่ ${selectedCardId}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center text-white/80">
                          <span className="font-display text-2xl font-bold text-[#F8DC88] tabular-nums">
                            {String(selectedCardId).padStart(2, '0')}
                          </span>
                          <span className="mt-1.5 text-[11px]">ภาพเริ่มต้น</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#4C1D95] px-3 text-xs font-semibold text-white hover:bg-[#3B1578]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>เปลี่ยนรูปใบนี้</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleSingleCardUpload}
                          className="hidden"
                        />
                      </label>
                      {customCardImages[selectedCardId] && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteCardImage(selectedCardId);
                            notify(`ลบรูปที่อัปโหลดของใบที่ ${selectedCardId} แล้ว`);
                          }}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs text-[#59487A] hover:bg-[#FAF8FF]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>ลบรูป</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-3 w-full">
                      <label className="block text-[11px] font-medium text-[#59487A]">
                        หรือวาง URL รูปภาพภายนอก (ถ้ามี)
                      </label>
                      <input
                        type="url"
                        value={cardDraft.imageUrl ?? ''}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, imageUrl: e.target.value }))
                        }
                        placeholder="https://.../card-01.jpg"
                        className="mt-1 h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs text-[#241442]"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Name, Description, 6 Readings, Custom Link */}
                <div className="space-y-4 lg:col-span-8">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#3B1F6B]">
                        ชื่อไพ่ (ภาษาไทย)
                      </label>
                      <input
                        type="text"
                        value={cardDraft.thaiName}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, thaiName: e.target.value }))
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#3B1F6B]">
                        ชื่อไพ่ (ภาษาอังกฤษ)
                      </label>
                      <input
                        type="text"
                        value={cardDraft.englishName}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, englishName: e.target.value }))
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#3B1F6B]">
                        อารมณ์ของภาพ
                      </label>
                      <input
                        type="text"
                        value={cardDraft.mood}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, mood: e.target.value }))
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#3B1F6B]">
                        ความหมายการ์ด
                      </label>
                      <input
                        type="text"
                        value={cardDraft.cardMeaning}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, cardMeaning: e.target.value }))
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      รายละเอียดภาพ
                    </label>
                    <textarea
                      rows={2}
                      value={cardDraft.visualDescription}
                      onChange={(e) =>
                        setCardDraft((prev) => ({ ...prev, visualDescription: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* 6 Readings Grid */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ['work', 'คำทำนาย: การงาน'],
                        ['finance', 'คำทำนาย: การเงิน'],
                        ['love', 'คำทำนาย: ความรัก'],
                        ['health', 'คำทำนาย: สุขภาพ'],
                        ['unseen', 'คำทำนาย: สิ่งที่มองไม่เห็น'],
                        ['advice', 'คำแนะนำเฉพาะไพ่ใบนี้'],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="block text-xs font-semibold text-[#3B1F6B]">{label}</label>
                        <textarea
                          rows={2}
                          value={cardDraft.readings[field]}
                          onChange={(e) =>
                            setCardDraft((prev) => ({
                              ...prev,
                              readings: { ...prev.readings, [field]: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-2.5 text-xs leading-relaxed text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Optional Link for this Card */}
                  <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95]">
                      <Link2 className="h-3.5 w-3.5" />
                      <span>ลิงก์เชื่อมโยงเพิ่มเติมเฉพาะไพ่ใบที่ {cardDraft.id} (ไม่บังคับ)</span>
                    </div>
                    <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={cardDraft.linkLabel ?? ''}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, linkLabel: e.target.value }))
                        }
                        placeholder="ข้อความปุ่ม เช่น อ่านบทความขยายความ"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                      />
                      <input
                        type="url"
                        value={cardDraft.linkUrl ?? ''}
                        onChange={(e) =>
                          setCardDraft((prev) => ({ ...prev, linkUrl: e.target.value }))
                        }
                        placeholder="https://... หรือ #private-reading"
                        className="h-9 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveCard}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                    >
                      <Save className="h-4 w-4" />
                      <span>บันทึกไพ่ใบที่ {cardDraft.id}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: EDIT NUMEROLOGY 00, 0-99 ================= */}
          {activeTab === 'numerology' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="w-full max-w-sm">
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    เลือกหมายเลขที่ต้องการแก้ไข (00 และ 0–99)
                  </label>
                  <select
                    value={selectedNumCode}
                    onChange={(e) => setSelectedNumCode(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442] focus:border-[#5B21B6] focus:outline-none"
                  >
                    {numerologyEntries.map((item) => (
                      <option key={item.code} value={item.code}>
                        เลข {item.code} — {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSaveNumerology}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                >
                  <Save className="h-4 w-4" />
                  <span>บันทึกเลข {numDraft.code}</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    ชื่อหัวข้อคำทำนายเลข {numDraft.code}
                  </label>
                  <input
                    type="text"
                    value={numDraft.title}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, title: e.target.value }))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">คีย์เวิร์ดหลัก</label>
                  <input
                    type="text"
                    value={numDraft.keyword}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, keyword: e.target.value }))}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#3B1F6B]">โทนพลังงาน</label>
                  <input
                    type="text"
                    value={numDraft.energyTone}
                    onChange={(e) =>
                      setNumDraft((prev) => ({ ...prev, energyTone: e.target.value }))
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3 text-sm text-[#241442]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    ภาพรวม / การงาน
                  </label>
                  <textarea
                    rows={3}
                    value={numDraft.overviewAndWork}
                    onChange={(e) =>
                      setNumDraft((prev) => ({ ...prev, overviewAndWork: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-xs leading-relaxed text-[#241442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">การเงิน</label>
                  <textarea
                    rows={3}
                    value={numDraft.finance}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, finance: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-xs leading-relaxed text-[#241442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">ความรัก</label>
                  <textarea
                    rows={3}
                    value={numDraft.love}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, love: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-xs leading-relaxed text-[#241442]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">สุขภาพ</label>
                  <textarea
                    rows={3}
                    value={numDraft.health}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, health: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] p-3 text-xs leading-relaxed text-[#241442]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95]">
                  <Link2 className="h-3.5 w-3.5" />
                  <span>ลิงก์เชื่อมโยงเฉพาะหมายเลข {numDraft.code} (ไม่บังคับ)</span>
                </div>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={numDraft.linkLabel ?? ''}
                    onChange={(e) =>
                      setNumDraft((prev) => ({ ...prev, linkLabel: e.target.value }))
                    }
                    placeholder="เช่น ดูคลิปอธิบายพลังเลขนี้"
                    className="h-9 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                  />
                  <input
                    type="url"
                    value={numDraft.linkUrl ?? ''}
                    onChange={(e) => setNumDraft((prev) => ({ ...prev, linkUrl: e.target.value }))}
                    placeholder="https://... หรือ #contact"
                    className="h-9 rounded-lg border border-[#DDD2F4] bg-white px-3 text-xs text-[#241442]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3: SITE CONTENT & CORE IMAGES ================= */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              {/* Core Website Images Uploader */}
              <div className="rounded-xl border border-[#EAE2F8] bg-white p-5">
                <h3 className="text-sm font-bold text-[#241442]">
                  เปลี่ยนรูปภาพหลักในเว็บ (โลโก้ / หน้าแรก / ด้านหลังไพ่ / ปก Ebook / ร้านค้า)
                </h3>
                <p className="mt-1 text-xs text-[#645382]">
                  กดปุ่ม <strong>“เปลี่ยนรูป”</strong> แล้วเลือกไฟล์ภาพจากเครื่อง รูปจะอัปเดตบนหน้าเว็บทันที (ไม่ต้องกดบันทึกซ้ำ)
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {SITE_IMAGE_SLOTS.map((item) => {
                    const currentUrl = siteImages[item.slot] || item.fallback;
                    const isCustom = Boolean(siteImages[item.slot]);
                    return (
                      <div
                        key={item.slot}
                        className="flex flex-col justify-between rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5"
                      >
                        <div>
                          <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-[#E5DDF5] bg-white p-1.5">
                            <img
                              src={currentUrl}
                              alt={item.label}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <p className="mt-2.5 text-xs font-semibold text-[#241442]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#645382]">{item.hint}</p>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <label className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#4C1D95] px-2.5 text-xs font-semibold text-white hover:bg-[#3B1578]">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>เปลี่ยนรูป</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleSiteImageFile(item.slot, e)}
                              className="hidden"
                            />
                          </label>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteSiteImage(item.slot);
                                notify('คืนค่ารูปภาพเดิมเรียบร้อยแล้ว');
                              }}
                              className="inline-flex h-8 items-center justify-center rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs text-[#59487A] hover:bg-[#FAF8FF]"
                              title="คืนค่ารูปเดิม"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Brand & Hero Text */}
              <div className="space-y-4 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5">
                <div>
                  <h3 className="text-sm font-bold text-[#241442]">
                    ชื่อแบรนด์ สโลแกน และข้อความหน้าหลัก
                  </h3>
                  <p className="mt-0.5 text-xs text-[#645382]">
                    พิมพ์แก้ไขข้อความด้านล่างเสร็จแล้ว กดปุ่มสีม่วง <strong>“บันทึกข้อความทั้งหมด”</strong> เพื่อให้แสดงผลบนหน้าเว็บ
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">ชื่อแบรนด์ไทย</label>
                    <input
                      type="text"
                      value={siteDraft.brandThai}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, brandThai: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      ชื่อแบรนด์อังกฤษ
                    </label>
                    <input
                      type="text"
                      value={siteDraft.brandEn}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, brandEn: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">สโลแกน</label>
                    <input
                      type="text"
                      value={siteDraft.slogan}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, slogan: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">หัวข้อหน้าแรก</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitle}
                    onChange={(e) =>
                      setSiteDraft((prev) => ({ ...prev, heroTitle: e.target.value }))
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      เนื้อหาปรัชญา ย่อหน้าที่ 1
                    </label>
                    <textarea
                      rows={3}
                      value={siteDraft.heroParagraph1}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, heroParagraph1: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-white p-3 text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      เนื้อหาปรัชญา ย่อหน้าที่ 2
                    </label>
                    <textarea
                      rows={3}
                      value={siteDraft.heroParagraph2}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, heroParagraph2: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[#DDD2F4] bg-white p-3 text-xs leading-relaxed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B1F6B]">
                    ข้อความกล่องคำคมไฮไลต์
                  </label>
                  <input
                    type="text"
                    value={siteDraft.heroQuote}
                    onChange={(e) =>
                      setSiteDraft((prev) => ({ ...prev, heroQuote: e.target.value }))
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      ข้อความปุ่มหลัก (สีเหลืองทอง)
                    </label>
                    <input
                      type="text"
                      value={siteDraft.primaryCtaLabel}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, primaryCtaLabel: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      ข้อความปุ่มรอง (สีม่วงเข้ม)
                    </label>
                    <input
                      type="text"
                      value={siteDraft.secondaryCtaLabel}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, secondaryCtaLabel: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">LINE Official</label>
                    <input
                      type="text"
                      value={siteDraft.contactLineLabel}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, contactLineLabel: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">อีเมลติดต่อ</label>
                    <input
                      type="email"
                      value={siteDraft.contactEmail}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, contactEmail: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">เวลาทำการ</label>
                    <input
                      type="text"
                      value={siteDraft.contactHours}
                      onChange={(e) =>
                        setSiteDraft((prev) => ({ ...prev, contactHours: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveSiteConfig}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                  >
                    <Save className="h-4 w-4" />
                    <span>บันทึกข้อความทั้งหมด</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: ADD / REMOVE ICONS, MENUS & LINKS ================= */}
          {activeTab === 'icons' && (
            <div className="space-y-6">
              {/* Show/Hide Page Sections & Menu Items */}
              <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5">
                <h3 className="text-sm font-bold text-[#241442]">
                  เปิด / ปิด เมนูและส่วนแสดงผลบนหน้าเว็บ
                </h3>
                <p className="mt-1 text-xs text-[#59487A]">
                  ติ๊กออกหากต้องการซ่อนบางเมนูหรือบางส่วนออกจากหน้าเว็บชั่วคราว
                </p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {SECTION_TOGGLES.map((sec) => (
                    <label
                      key={sec.key}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5DDF5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#241442]"
                    >
                      <input
                        type="checkbox"
                        checked={siteDraft.visibleSections[sec.key]}
                        onChange={(e) =>
                          setSiteDraft((prev) => ({
                            ...prev,
                            visibleSections: {
                              ...prev.visibleSections,
                              [sec.key]: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 accent-[#4C1D95]"
                      />
                      <span>{sec.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Show/Hide Specific Icons */}
              <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5">
                <h3 className="text-sm font-bold text-[#241442]">เปิด / ปิด การแสดงไอคอนและปุ่มเครื่องมือ</h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      ['showPointsInHeader', 'แสดงแต้มสะสมบนแถบเมนูด้านบน'],
                      ['showCartInHeader', 'แสดงปุ่มไอคอน “ตะกร้า” บนแถบเมนู'],
                      ['showAuthInHeader', 'แสดงปุ่ม “เข้าสู่ระบบ” บนแถบเมนู'],
                      ['showShortcutIcons', 'แสดงไอคอนบนการ์ดทางลัดหน้าแรก'],
                      ['showCardSectionIcons', 'แสดงไอคอนหมวดคำทำนาย (การงาน/การเงิน/ความรัก)'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5DDF5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#241442]"
                    >
                      <input
                        type="checkbox"
                        checked={siteDraft.uiIcons[key]}
                        onChange={(e) =>
                          setSiteDraft((prev) => ({
                            ...prev,
                            uiIcons: { ...prev.uiIcons, [key]: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-[#4C1D95]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Add / Edit / Remove Shortcut Cards */}
              <div className="rounded-xl border border-[#EAE2F8] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#241442]">
                      การ์ดทางลัดใต้หน้าแรก (เพิ่ม / ลบ / เปลี่ยนไอคอนและลิงก์ได้)
                    </h3>
                    <p className="text-xs text-[#645382]">
                      ใส่ลิงก์ภายในเช่น <code>#wheel</code>, <code>#single-card</code>,{' '}
                      <code>#ebooks</code> หรือลิงก์ภายนอก <code>https://...</code>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addLinkItem('shortcutLinks')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3.5 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>เพิ่มการ์ดทางลัด</span>
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {siteDraft.shortcutLinks.map((item) => (
                    <div
                      key={item.id}
                      className="grid items-start gap-2.5 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5 sm:grid-cols-12"
                    >
                      <div className="flex items-center gap-2 sm:col-span-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DFD2F7] bg-white text-[#5B21B6]">
                          <DynamicIcon icon={item.icon} className="h-4 w-4" />
                        </div>
                        <select
                          value={item.icon}
                          onChange={(e) =>
                            updateLinkList('shortcutLinks', item.id, {
                              icon: e.target.value as CustomIconKey,
                            })
                          }
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2 text-xs"
                        >
                          {CUSTOM_ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) =>
                            updateLinkList('shortcutLinks', item.id, { label: e.target.value })
                          }
                          placeholder="ชื่อการ์ดทางลัด"
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={item.subtitle}
                          onChange={(e) =>
                            updateLinkList('shortcutLinks', item.id, { subtitle: e.target.value })
                          }
                          placeholder="คำอธิบายสั้น"
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 sm:col-span-3">
                        <input
                          type="text"
                          value={item.url}
                          onChange={(e) =>
                            updateLinkList('shortcutLinks', item.id, { url: e.target.value })
                          }
                          placeholder="#wheel หรือ https://..."
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          aria-label="ลบทางลัดนี้"
                          onClick={() => removeLinkItem('shortcutLinks', item.id)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F3C4C4] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add / Edit / Remove Social & External Link Icons */}
              <div className="rounded-xl border border-[#EAE2F8] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#241442]">
                      ปุ่มไอคอนลิงก์เชื่อมโยงโซเชียล / ช่องทางเพิ่มเติม (ส่วนติดต่ออาจารย์)
                    </h3>
                    <p className="text-xs text-[#645382]">
                      เพิ่มหรือลบปุ่มลิงก์ LINE, Facebook, YouTube, TikTok, ร้านค้า หรือหน้าแบบฟอร์มได้อิสระ
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addLinkItem('socialLinks')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3.5 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>เพิ่มไอคอนลิงก์</span>
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {siteDraft.socialLinks.map((item) => (
                    <div
                      key={item.id}
                      className="grid items-center gap-2.5 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5 sm:grid-cols-12"
                    >
                      <div className="flex items-center gap-2 sm:col-span-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DFD2F7] bg-white text-[#5B21B6]">
                          <DynamicIcon icon={item.icon} className="h-4 w-4" />
                        </div>
                        <select
                          value={item.icon}
                          onChange={(e) =>
                            updateLinkList('socialLinks', item.id, {
                              icon: e.target.value as CustomIconKey,
                            })
                          }
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2 text-xs"
                        >
                          {CUSTOM_ICON_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) =>
                            updateLinkList('socialLinks', item.id, { label: e.target.value })
                          }
                          placeholder="ชื่อปุ่ม เช่น LINE Official"
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={item.subtitle}
                          onChange={(e) =>
                            updateLinkList('socialLinks', item.id, { subtitle: e.target.value })
                          }
                          placeholder="ข้อความย่อย"
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 sm:col-span-3">
                        <input
                          type="url"
                          value={item.url}
                          onChange={(e) =>
                            updateLinkList('socialLinks', item.id, { url: e.target.value })
                          }
                          placeholder="https://..."
                          className="h-9 w-full rounded-lg border border-[#DDD2F4] bg-white px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          aria-label="ลบปุ่มลิงก์นี้"
                          onClick={() => removeLinkItem('socialLinks', item.id)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F3C4C4] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSiteConfig}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-6 text-sm font-semibold text-white hover:bg-[#3B1578]"
                >
                  <Save className="h-4 w-4" />
                  <span>บันทึกการตั้งค่าเมนู ไอคอน และลิงก์</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB 5: EXTERNAL DATABASE & BACKUP ================= */}
          {activeTab === 'database' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#3B1F6B]">
                  เชื่อมต่อแหล่งข้อมูลภายนอก (แยกตารางเลขศาสตร์และไพ่ 99 ใบ)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: 'builtin', label: 'ข้อมูลในแอป (พร้อมใช้)' },
                      { id: 'google-sheets', label: 'Google Sheets (CSV)' },
                      { id: 'json-url', label: 'JSON Endpoint' },
                      { id: 'supabase', label: 'Supabase Table' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDbDraft((prev) => ({ ...prev, mode: opt.id as DataSourceMode }))
                      }
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        dbDraft.mode === opt.id
                          ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                          : 'border-[#E5DDF5] bg-[#FAF8FF] text-[#3B1F6B] hover:bg-[#F1E9FC]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {(dbDraft.mode === 'google-sheets' || dbDraft.mode === 'json-url') && (
                <div className="space-y-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      1. URL ตารางเลขศาสตร์ 0–99,00 (แยกเดี่ยว)
                    </label>
                    <input
                      type="url"
                      value={dbDraft.numerologyUrl}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, numerologyUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      2. URL ตารางไพ่จิตเดิมแท้ 99 ใบ (แยกเดี่ยว)
                    </label>
                    <input
                      type="url"
                      value={dbDraft.oracleCardsUrl}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, oracleCardsUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                </div>
              )}

              {dbDraft.mode === 'supabase' && (
                <div className="grid gap-3 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      Supabase URL
                    </label>
                    <input
                      type="url"
                      value={dbDraft.supabaseUrl}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, supabaseUrl: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      Supabase Anon Key
                    </label>
                    <input
                      type="text"
                      value={dbDraft.supabaseAnonKey}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, supabaseAnonKey: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      ตารางเลขศาสตร์ (0–99,00)
                    </label>
                    <input
                      type="text"
                      value={dbDraft.supabaseNumerologyTable}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, supabaseNumerologyTable: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B1F6B]">
                      ตารางไพ่ 99 ใบ
                    </label>
                    <input
                      type="text"
                      value={dbDraft.supabaseCardsTable}
                      onChange={(e) =>
                        setDbDraft((prev) => ({ ...prev, supabaseCardsTable: e.target.value }))
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-[#DDD2F4] bg-white px-3 text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSyncDb}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'กำลังซิงค์...' : 'บันทึกและซิงค์ฐานข้อมูล'}</span>
                </button>
              </div>

              {/* Export / Import Backups & Templates */}
              <div className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-5">
                <h3 className="text-sm font-bold text-[#241442]">
                  สำรอง / นำเข้าข้อมูลที่แก้ไขทั้งหมด และดาวน์โหลดไฟล์ต้นแบบ
                </h3>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerJsonDownload('jitdermtae_full_backup.json', {
                        siteConfig,
                        oracleOverrides,
                        numerologyOverrides,
                      })
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3.5 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>สำรองการแก้ไขทั้งหมด (JSON)</span>
                  </button>

                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8CBF2] bg-white px-3.5 text-xs font-semibold text-[#3B1F6B] hover:bg-[#F3EEFC]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>นำเข้าไฟล์สำรอง (JSON)</span>
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImportBackupFile}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      triggerJsonDownload('jitdermtae_numerology_0_99_00.json', numerologyEntries)
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8CBF2] bg-white px-3.5 text-xs font-medium text-[#3B1F6B] hover:bg-[#F3EEFC]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>ตารางเลขศาสตร์ (101)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerJsonDownload('jitdermtae_oracle_cards_99.json', oracleCards)
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8CBF2] bg-white px-3.5 text-xs font-medium text-[#3B1F6B] hover:bg-[#F3EEFC]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>ตารางไพ่ 99 ใบ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onResetAllCustomizations();
                      notify('รีเซ็ตข้อความ ไอคอน และข้อมูลทั้งหมดกลับสู่ค่าเริ่มต้นแล้ว');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F3C4C4] bg-white px-3.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>คืนค่าเริ่มต้นทั้งหมด</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
