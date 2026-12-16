import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MIND_PROGRAMMING_CARDS, MindProgrammingCard } from '../data/mindProgrammingCards';
import {
  buildMindProgrammingSpeechScript,
  fetchMindProgrammingOverrides,
  mergeMindProgrammingCards,
  MindProgrammingOverridesMap,
  requestMindProgrammingTtsBlobUrl,
  tryBrowserThaiSpeechFallback,
} from '../services/mindProgrammingService';

interface AdminMindProgrammingTabProps {
  adminToken: string;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

type SourceFilter = 'all' | 'teacher-original' | 'co-created' | 'edited';

interface EditDraft {
  keyword: string;
  reflectionText: string;
  affirmationText: string;
  todayAction: string;
}

export const AdminMindProgrammingTab: React.FC<AdminMindProgrammingTabProps> = ({
  adminToken,
  onNotifySuccess,
  onNotifyError,
}) => {
  const [overrides, setOverrides] = useState<MindProgrammingOverridesMap>({});
  const [loadingOverrides, setLoadingOverrides] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  const [editingCardId, setEditingCardId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [savingCardId, setSavingCardId] = useState<number | null>(null);

  const [playingCardId, setPlayingCardId] = useState<number | null>(null);
  const [loadingAudioCardId, setLoadingAudioCardId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetchMindProgrammingOverrides().then((loaded) => {
      if (active) {
        setOverrides(loaded);
        setLoadingOverrides(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const stopAudio = useCallback(() => {
    audioSeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingCardId(null);
    setLoadingAudioCardId(null);
  }, []);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  const mergedCards = useMemo(
    () => mergeMindProgrammingCards(MIND_PROGRAMMING_CARDS, overrides),
    [overrides],
  );

  const editedCount = Object.keys(overrides).length;
  const teacherOriginalCount = MIND_PROGRAMMING_CARDS.filter(
    (c) => c.source === 'teacher-original',
  ).length;
  const coCreatedCount = MIND_PROGRAMMING_CARDS.length - teacherOriginalCount;

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedCards.filter((card) => {
      if (sourceFilter === 'teacher-original' && card.source !== 'teacher-original') return false;
      if (sourceFilter === 'co-created' && card.source !== 'co-created') return false;
      if (sourceFilter === 'edited' && !overrides[String(card.id)]) return false;
      if (!q) return true;
      return (
        String(card.id) === q ||
        String(card.id).padStart(2, '0') === q ||
        card.keyword.toLowerCase().includes(q) ||
        card.reflectionText.toLowerCase().includes(q) ||
        card.affirmationText.toLowerCase().includes(q) ||
        card.todayAction.toLowerCase().includes(q)
      );
    });
  }, [mergedCards, overrides, searchQuery, sourceFilter]);

  const handleStartEdit = (card: MindProgrammingCard) => {
    setEditingCardId(card.id);
    setEditDraft({
      keyword: card.keyword,
      reflectionText: card.reflectionText,
      affirmationText: card.affirmationText,
      todayAction: card.todayAction,
    });
  };

  const handleCancelEdit = () => {
    setEditingCardId(null);
    setEditDraft(null);
  };

  const handleSaveCard = async (cardId: number) => {
    if (!editDraft) return;
    setSavingCardId(cardId);
    try {
      const res = await fetch(`/api/admin/mind-programming/cards/${cardId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(editDraft),
      });
      const data = (await res.json().catch(() => null)) as {
        overrides?: MindProgrammingOverridesMap;
        error?: string;
      } | null;
      if (!res.ok) {
        onNotifyError(data?.error || 'ไม่สามารถบันทึกข้อความได้ กรุณาลองใหม่อีกครั้งค่ะ');
        return;
      }
      if (data?.overrides) {
        setOverrides(data.overrides);
      }
      setEditingCardId(null);
      setEditDraft(null);
      onNotifySuccess(
        `บันทึกชุดข้อความที่ ${String(cardId).padStart(2, '0')} (“${editDraft.keyword}”) ขึ้นหน้าเว็บเรียบร้อยแล้วค่ะ`,
      );
    } catch {
      onNotifyError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อบันทึกได้ค่ะ');
    } finally {
      setSavingCardId(null);
    }
  };

  const handleResetCard = async (cardId: number) => {
    setSavingCardId(cardId);
    try {
      const res = await fetch(`/api/admin/mind-programming/cards/${cardId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = (await res.json().catch(() => null)) as {
        overrides?: MindProgrammingOverridesMap;
        error?: string;
      } | null;
      if (!res.ok) {
        onNotifyError(data?.error || 'ไม่สามารถคืนค่าต้นฉบับได้ค่ะ');
        return;
      }
      if (data?.overrides) {
        setOverrides(data.overrides);
      }
      if (editingCardId === cardId) {
        setEditingCardId(null);
        setEditDraft(null);
      }
      onNotifySuccess(`คืนค่าต้นฉบับของชุดข้อความที่ ${String(cardId).padStart(2, '0')} เรียบร้อยแล้วค่ะ`);
    } catch {
      onNotifyError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ค่ะ');
    } finally {
      setSavingCardId(null);
    }
  };

  const handleTogglePreviewAudio = async (card: MindProgrammingCard) => {
    if (playingCardId === card.id || loadingAudioCardId === card.id) {
      stopAudio();
      return;
    }

    stopAudio();
    const seq = ++audioSeqRef.current;
    const script = buildMindProgrammingSpeechScript(card);
    setLoadingAudioCardId(card.id);

    try {
      const url = await requestMindProgrammingTtsBlobUrl(script);
      if (seq !== audioSeqRef.current) return;

      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        if (seq === audioSeqRef.current) {
          audioRef.current = null;
          setPlayingCardId(null);
        }
      };
      audio.onerror = () => {
        if (seq === audioSeqRef.current) {
          audioRef.current = null;
          setPlayingCardId(null);
          onNotifyError('ไม่สามารถเล่นไฟล์เสียงได้ กรุณาตรวจสอบระดับเสียงของอุปกรณ์ค่ะ');
        }
      };
      await audio.play();
      if (seq === audioSeqRef.current) {
        setLoadingAudioCardId(null);
        setPlayingCardId(card.id);
      }
    } catch {
      if (seq !== audioSeqRef.current) return;
      setLoadingAudioCardId(null);
      const started = tryBrowserThaiSpeechFallback(script, {
        onStart: () => {
          if (seq === audioSeqRef.current) setPlayingCardId(card.id);
        },
        onEnd: () => {
          if (seq === audioSeqRef.current) setPlayingCardId(null);
        },
        onError: () => {
          if (seq === audioSeqRef.current) setPlayingCardId(null);
        },
      });
      if (started) {
        setPlayingCardId(card.id);
      } else {
        onNotifyError('ไม่สามารถเปิดเสียงอ่านได้ในขณะนี้ กรุณาลองกดใหม่อีกครั้งค่ะ');
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Banner */}
      <div className="overflow-hidden rounded-2xl border-2 border-[#CFC2F2] bg-white">
        <div className="bg-gradient-to-r from-[#281A63] via-[#592A96] to-[#0F6E7A] px-5 py-4 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#FFE89E]">
                คลังข้อความหลังบ้านอาจารย์ · ตรวจสอบ อ่านทบทวน ทดลองฟังเสียง และแก้ไขขึ้นเว็บได้ทันที
              </p>
              <h3 className="mt-1 text-lg font-extrabold text-white">
                วงแสงลมหายใจ — สาส์นพลังใจจิตเดิมแท้ครบทั้ง 99 ชุดข้อความ
              </h3>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-[#FFE89E]">
              <Sparkles className="h-4 w-4" />
              <span>ทั้งหมด {MIND_PROGRAMMING_CARDS.length} ชุดข้อความ</span>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 bg-[#FAF8FF] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', `ทั้งหมด (${MIND_PROGRAMMING_CARDS.length})`],
                ['teacher-original', `ต้นฉบับอาจารย์ 1–43 (${teacherOriginalCount})`],
                ['co-created', `ชุดขยายพลังบวก 44–99 (${coCreatedCount})`],
                ['edited', `ที่แก้ไขแล้ว (${editedCount})`],
              ] as const
            ).map(([key, label]) => {
              const active = sourceFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSourceFilter(key)}
                  className={`h-9 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#4C1D95] text-white'
                      : 'border border-[#DCD3F2] bg-white text-[#3F3169] hover:bg-[#F1EBFC]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6F629E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาเลขชุด (1–99) หรือคำสำคัญ..."
              className="h-10 w-full rounded-xl border-2 border-[#D8CEF2] bg-white pr-3 pl-9 text-xs font-medium text-[#1F1554] placeholder:text-[#8E83B8] focus:border-[#5D33B3] focus:outline-none sm:text-sm"
            />
          </div>
        </div>
      </div>

      {loadingOverrides ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E5DDF5] bg-white py-10 text-sm font-semibold text-[#5A4B88]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>กำลังโหลดข้อมูลชุดข้อความทั้ง 99 ชุด...</span>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DDF5] bg-white py-10 text-center text-sm font-medium text-[#645382]">
          ไม่พบชุดข้อความที่ตรงกับคำค้นหา “{searchQuery}” ค่ะ
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCards.map((card) => {
            const isEditing = editingCardId === card.id && editDraft !== null;
            const isEdited = Boolean(overrides[String(card.id)]);
            const isLoadingAudio = loadingAudioCardId === card.id;
            const isPlayingAudio = playingCardId === card.id;
            const isSaving = savingCardId === card.id;

            return (
              <article
                key={card.id}
                className="overflow-hidden rounded-2xl border-2 border-[#D4C9F0] bg-white shadow-2xs"
              >
                {/* Card Top Header */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white sm:px-5 ${
                    card.source === 'teacher-original'
                      ? 'bg-gradient-to-r from-[#2D1C6E] via-[#5E289E] to-[#8322A0]'
                      : 'bg-gradient-to-r from-[#1A356B] via-[#1B5C85] to-[#0F6E7A]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-extrabold text-[#FFE89E] tabular-nums">
                      ชุดที่ {String(card.id).padStart(2, '0')} / 99
                    </span>
                    <h4 className="font-display text-lg font-extrabold text-white sm:text-xl">
                      คำว่า “<span className="text-[#FFE89E]">{card.keyword}</span>”
                    </h4>
                    <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-[#EAF8FA]">
                      {card.source === 'teacher-original' ? 'ต้นฉบับอาจารย์' : 'ชุดขยาย 44–99'}
                    </span>
                    {isEdited && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FFE89E] px-2 py-0.5 text-[11px] font-extrabold text-[#47146B]">
                        <Check className="h-3 w-3" />
                        แก้ไขแล้ว
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePreviewAudio(card)}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                        isPlayingAudio
                          ? 'bg-[#FFE89E] text-[#3E1063]'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>กำลังสร้างเสียง...</span>
                        </>
                      ) : isPlayingAudio ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5" />
                          <span>หยุดเสียง</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>ฟังเสียงอ่าน</span>
                        </>
                      )}
                    </button>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(card)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-[#3D1A78] hover:bg-[#F5EEFF] whitespace-nowrap"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>แก้ไขข้อความ</span>
                      </button>
                    )}

                    {isEdited && !isEditing && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleResetCard(card.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/30 bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>คืนค่าเดิม</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Body: Read Mode or Inline Edit Mode */}
                {isEditing && editDraft ? (
                  <div className="space-y-4 bg-[#FAF8FF] p-5">
                    <div>
                      <label className="block text-xs font-extrabold text-[#3B1F6B]">
                        คำว่า (หัวข้อพลังบวก)
                      </label>
                      <input
                        type="text"
                        value={editDraft.keyword}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, keyword: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-xl border-2 border-[#CFC2F2] bg-white px-3.5 text-sm font-bold text-[#1F1554] focus:border-[#5D33B3] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#2B3696]">
                        01. วันนี้คุณได้รับข้อความว่าอะไร
                      </label>
                      <textarea
                        rows={3}
                        value={editDraft.reflectionText}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, reflectionText: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border-2 border-[#C5CEF7] bg-white p-3 text-sm font-medium leading-relaxed text-[#1A1442] focus:border-[#2B3696] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#7A1FA2]">
                        02. คำโปรแกรมจิต (อ่านออกเสียงให้ตัวเองฟัง)
                      </label>
                      <textarea
                        rows={4}
                        value={editDraft.affirmationText}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, affirmationText: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border-2 border-[#D49FE3] bg-white p-3 text-sm font-bold leading-relaxed text-[#240D48] focus:border-[#7A1FA2] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0F6E7A]">
                        03. วันนี้คุณควรทำอย่างไร
                      </label>
                      <textarea
                        rows={2}
                        value={editDraft.todayAction}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, todayAction: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border-2 border-[#8AD5DC] bg-white p-3 text-sm font-semibold leading-relaxed text-[#0D3940] focus:border-[#0F6E7A] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4CAE8] bg-white px-4 text-xs font-bold text-[#4F4176] hover:bg-[#F4F0FC]"
                      >
                        <X className="h-4 w-4" />
                        <span>ยกเลิก</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveCard(card.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4C1D95] px-5 text-xs font-bold text-white hover:bg-[#3A1475] disabled:opacity-60"
                      >
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกขึ้นหน้าเว็บทันที'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 p-4 sm:p-5">
                    <div className="rounded-xl border border-[#C7CFF8] bg-[#F5F7FF] px-4 py-3">
                      <p className="text-xs font-extrabold text-[#2B3696]">
                        01. หมายถึง… (ข้อความจากจิตเดิมแท้)
                      </p>
                      <p className="mt-1 text-sm font-medium leading-relaxed text-[#1A1442] sm:text-[15px]">
                        <span className="mr-1 font-bold text-[#2B3696]">หมายถึง</span>
                        {card.reflectionText}
                      </p>
                    </div>

                    <div className="rounded-xl border-2 border-[#D49FE3] bg-[#FDF6FF] px-4 py-3.5">
                      <p className="text-xs font-extrabold text-[#7A1FA2]">
                        02. และพูดออกเสียงคุยกับตัวเองว่า…
                      </p>
                      <p className="mt-1.5 font-display text-base font-bold leading-relaxed text-[#260E4B] sm:text-lg">
                        “{card.affirmationText}”
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#8AD5DC] bg-[#ECF9FA] px-4 py-3">
                      <p className="text-xs font-extrabold text-[#0F6E7A]">
                        03. สิ่งที่ฉันควรทำในวันนี้คือ…
                      </p>
                      <p className="mt-1 text-sm font-semibold leading-relaxed text-[#0D3940] sm:text-[15px]">
                        <span className="mr-1 font-bold text-[#0F6E7A]">สิ่งที่ฉันควรทำคือ</span>“
                        {card.todayAction}”
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
