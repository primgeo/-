import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'ios' | 'android'>(() => (isAndroid ? 'android' : 'ios'));

  // Automatically hide when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'ios');
    setShowGuideModal(true);
  };

  const modalContent =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1F1947]/65 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D8D0F2] bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="prism-accent-bar h-1 w-full" aria-hidden="true" />

              <div className="flex items-start justify-between gap-3 border-b border-[#ECE8FA] bg-gradient-to-r from-[#FAF6FF] to-[#F0FAFC] px-5 py-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="ไอคอนแอปจิตเดิมแท้"
                    className="h-12 w-12 shrink-0 rounded-2xl border border-[#DDD5F5] bg-white p-0.5 shadow-xs"
                  />
                  <div>
                    <h3
                      id="pwa-install-title"
                      className="font-display text-base font-bold text-[#1F1947]"
                    >
                      ติดตั้งแอป “จิตเดิมแท้” ลงหน้าจอ
                    </h3>
                    <p className="text-xs text-[#5E558B]">
                      เปิดใช้งานเต็มจอเหมือนแอปมือถือ พร้อมไอคอนบนหน้าจอโฮม
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="ปิดหน้าต่างวิธีติดตั้ง"
                  className="rounded-lg p-1.5 text-[#6D6499] transition-colors hover:bg-[#EFEBFD] hover:text-[#1F1947]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 px-5 py-4">
                {isInAppBrowser && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                      หากเปิดลิงก์จากใน LINE หรือ Facebook
                    </p>
                    <p className="mt-1 text-amber-800">
                      ให้กดจุด 3 จุดมุมขวาล่าง แล้วเลือก <strong>“เปิดในเบราว์เซอร์เริ่มต้น (Safari / Chrome)”</strong> ก่อน จึงจะเพิ่มแอปลงหน้าจอโฮมได้ค่ะ
                    </p>
                  </div>
                )}

                {/* Device Selector */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3EFFC] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ios')}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                      activeTab === 'ios'
                        ? 'bg-white text-[#45248A] shadow-xs'
                        : 'text-[#62588F] hover:text-[#2A225A]'
                    }`}
                  >
                    iPhone / iPad (Safari)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('android')}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                      activeTab === 'android'
                        ? 'bg-white text-[#175C68] shadow-xs'
                        : 'text-[#62588F] hover:text-[#2A225A]'
                    }`}
                  >
                    Android / คอม (Chrome)
                  </button>
                </div>

                {activeTab === 'ios' ? (
                  <ol className="space-y-2.5 text-sm text-[#2A225A]">
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#ECE8FA] bg-[#FAF8FF] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#5846B4] text-xs font-bold text-white">
                        1
                      </span>
                      <div className="text-xs leading-relaxed">
                        เปิดหน้านี้ด้วยเบราว์เซอร์ <strong>Safari</strong> แล้วแตะปุ่ม{' '}
                        <span className="inline-flex items-center gap-1 rounded bg-[#ECE7FA] px-1.5 py-0.5 font-semibold text-[#45248A]">
                          <Share className="h-3 w-3" /> แชร์
                        </span>{' '}
                        ที่แถบด้านล่างหน้าจอ
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#ECE8FA] bg-[#FAF8FF] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#5846B4] text-xs font-bold text-white">
                        2
                      </span>
                      <div className="text-xs leading-relaxed">
                        เลื่อนลงมาแล้วแตะ{' '}
                        <span className="inline-flex items-center gap-1 rounded bg-[#ECE7FA] px-1.5 py-0.5 font-semibold text-[#45248A]">
                          <PlusSquare className="h-3 w-3" /> เพิ่มไปยังหน้าจอโฮม
                        </span>{' '}
                        (Add to Home Screen)
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#ECE8FA] bg-[#FAF8FF] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#5846B4] text-xs font-bold text-white">
                        3
                      </span>
                      <div className="text-xs leading-relaxed">
                        แตะคำว่า <strong>“เพิ่ม (Add)”</strong> มุมขวาบน — ไอคอน{' '}
                        <strong>จิตเดิมแท้</strong> จะปรากฏบนหน้าจอมือถือทันทีค่ะ
                      </div>
                    </li>
                  </ol>
                ) : (
                  <ol className="space-y-2.5 text-sm text-[#2A225A]">
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#DCF0F3] bg-[#F3FAFB] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#2E98A6] text-xs font-bold text-white">
                        1
                      </span>
                      <div className="text-xs leading-relaxed">
                        เปิดหน้านี้ด้วยเบราว์เซอร์ <strong>Google Chrome</strong> แล้วแตะปุ่มเมนู{' '}
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#DFF3F6] px-1.5 py-0.5 font-semibold text-[#175C68]">
                          <MoreVertical className="h-3 w-3" /> จุด 3 จุด
                        </span>{' '}
                        ที่มุมขวาบน
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#DCF0F3] bg-[#F3FAFB] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#2E98A6] text-xs font-bold text-white">
                        2
                      </span>
                      <div className="text-xs leading-relaxed">
                        เลือก <strong>“ติดตั้งแอป (Install app)”</strong> หรือ{' '}
                        <strong>“เพิ่มลงในหน้าจอหลัก”</strong>
                      </div>
                    </li>
                    <li className="flex items-start gap-2.5 rounded-xl border border-[#DCF0F3] bg-[#F3FAFB] p-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#2E98A6] text-xs font-bold text-white">
                        3
                      </span>
                      <div className="text-xs leading-relaxed">
                        กดยืนยัน <strong>“ติดตั้ง”</strong> — แอปจะขึ้นไอคอน <strong>จิตเดิมแท้</strong>{' '}
                        พร้อมเปิดใช้งานเต็มจอเหมือนแอปจริงค่ะ
                      </div>
                    </li>
                  </ol>
                )}

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="prism-gradient-btn w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-xs transition-transform hover:scale-[1.01]"
                >
                  เข้าใจแล้ว ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={isInstallable ? 'กดเพื่อติดตั้งแอปจิตเดิมแท้ลงเครื่องทันที' : 'ดูวิธีติดตั้งแอปจิตเดิมแท้ลงหน้าจอมือถือ'}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#D4B8EE] bg-gradient-to-r from-[#FBF3FE] to-[#F0ECFE] px-2.5 text-xs font-semibold text-[#6E2799] transition-all hover:border-[#A83BB6] hover:from-[#F6E4FA] hover:to-[#E7DFFC] whitespace-nowrap sm:px-3 sm:text-sm"
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 text-[#9E2FAD] sm:h-4 sm:w-4" />
        ) : (
          <Smartphone className="h-3.5 w-3.5 text-[#6A45BA] sm:h-4 sm:w-4" />
        )}
        <span className="sm:hidden">ติดตั้ง</span>
        <span className="hidden sm:inline">ติดตั้งแอป</span>
      </button>

      {modalContent}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>โหมดออฟไลน์ — กำลังแสดงข้อมูลที่บันทึกไว้ในเครื่อง</span>
    </div>
  );
};
