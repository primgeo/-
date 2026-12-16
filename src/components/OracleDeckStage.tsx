import React, { useEffect, useState } from 'react';
import { Check, Hand, RotateCcw, Shuffle, Square, Volume2, VolumeX } from 'lucide-react';
import {
  isSoundEnabled,
  playCardFlipReveal,
  playCardShuffleRiffle,
  playCardSpreadFan,
  subscribeSoundPreference,
  toggleSoundEnabled,
  unlockAudioEngine,
} from '../services/soundEffects';
import { OracleCard } from '../types/jitdermtae';
import { OracleCardBack, OracleCardFace } from './OracleCardFace';

export type DeckPhase = 'idle' | 'shuffling' | 'spread';

interface OracleDeckStageProps {
  /** All 99 cards in current shuffled order */
  orderedCards: OracleCard[];
  phase: DeckPhase;
  maxPick: 1 | 3;
  selectedCardIds: number[];
  customCardBackUrl?: string;
  disabled?: boolean;
  /** Optional subtitle prompt shown above the deck/grid */
  promptLabel?: string;
  /** Slot labels when maxPick === 3, e.g. ['อดีต', 'ปัจจุบัน', 'อนาคต'] */
  slotLabels?: string[];
  onStartShuffle: () => void;
  onStopShuffle: () => void;
  onPickCard: (card: OracleCard) => void;
  onResetDeck: () => void;
}

export const OracleDeckStage: React.FC<OracleDeckStageProps> = ({
  orderedCards,
  phase,
  maxPick,
  selectedCardIds,
  customCardBackUrl,
  disabled = false,
  promptLabel,
  slotLabels = ['อดีต', 'ปัจจุบัน', 'อนาคต'],
  onStartShuffle,
  onStopShuffle,
  onPickCard,
  onResetDeck,
}) => {
  const [shufflePassCount, setShufflePassCount] = useState(0);
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());

  useEffect(() => {
    return subscribeSoundPreference(setSoundOn);
  }, []);

  useEffect(() => {
    if (phase !== 'shuffling') {
      setShufflePassCount(0);
      return;
    }
    const timer = window.setInterval(() => {
      setShufflePassCount((prev) => prev + 1);
      playCardShuffleRiffle();
    }, 230);
    return () => window.clearInterval(timer);
  }, [phase]);

  const handleStartWithSound = () => {
    unlockAudioEngine();
    playCardShuffleRiffle();
    onStartShuffle();
  };

  const handleStopWithSound = () => {
    unlockAudioEngine();
    playCardSpreadFan();
    onStopShuffle();
  };

  const handlePickWithSound = (card: OracleCard) => {
    unlockAudioEngine();
    playCardFlipReveal(selectedCardIds.length);
    onPickCard(card);
  };

  return (
    <div className="relative rounded-2xl border border-[#D8D4F0] bg-gradient-to-b from-white via-[#F9F7FE] to-[#EFF7FA] p-5 shadow-xs sm:p-8">
      {/* Phase 1 & 2: Single Stacked Deck in Center -> Continuous Left/Right Shuffle */}
      {phase !== 'spread' && (
        <div className="flex flex-col items-center py-4 text-center">
          <div className="mb-1 flex w-full items-center justify-end">
            <button
              type="button"
              onClick={() => toggleSoundEnabled()}
              aria-label={soundOn ? 'ปิดเสียงเอฟเฟกต์สับไพ่' : 'เปิดเสียงเอฟเฟกต์สับไพ่'}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCD6F2] bg-white px-2.5 text-[11px] font-semibold text-[#4B4376] transition-colors hover:border-[#2E98A6] hover:text-[#185B68]"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#248999]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#9A92BA]" />
              )}
              <span>{soundOn ? 'เสียงสับไพ่: เปิด' : 'ปิดเสียง'}</span>
            </button>
          </div>
          <p className="text-xs font-semibold tracking-wide text-[#5846B4]">
            {phase === 'shuffling'
              ? `กำลังสับไพ่จิตเดิมแท้ทั้ง 99 ใบ สลับซ้าย–ขวาอย่างต่อเนื่อง (รอบที่ ${shufflePassCount + 1})`
              : promptLabel || 'สำรับไพ่จิตเดิมแท้ครบ 99 ใบ วางพร้อมอยู่ตรงกลาง'}
          </p>

          {/* Animated Deck Table Stage */}
          <div className="relative my-7 flex h-56 w-full max-w-[360px] items-center justify-center sm:h-64">
            {/* Soft prismatic aura beneath deck */}
            <div
              className={`pointer-events-none absolute h-44 w-64 rounded-full blur-2xl transition-opacity duration-300 ${
                phase === 'shuffling'
                  ? 'bg-gradient-to-r from-[#C448C7]/35 via-[#4E4AC4]/30 to-[#38B5BE]/35 opacity-100'
                  : 'bg-gradient-to-r from-[#C448C7]/15 via-[#5846B4]/15 to-[#38B5BE]/15 opacity-75'
              }`}
            />

            {/* Back Stack Depth Cards (always present for tactile 1-deck look) */}
            <div className="relative h-48 w-32 sm:h-52 sm:w-36">
              {/* Bottom stack thickness */}
              <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-xl border border-[#BFAEE8] bg-[#462F8A]/80 shadow-sm" />
              <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-xl border border-[#C9BCEE] bg-[#3B3999]/90 shadow-sm" />

              {/* Left-to-Right gliding card layer 1 */}
              <div
                className={`absolute inset-0 transition-transform duration-300 ${
                  phase === 'shuffling' ? 'animate-shuffle-lr' : '-translate-x-1 -rotate-2'
                }`}
              >
                <OracleCardBack
                  className="h-full w-full shadow-md"
                  compact
                  customBackUrl={customCardBackUrl}
                />
              </div>

              {/* Right-to-Left gliding card layer 2 */}
              <div
                className={`absolute inset-0 transition-transform duration-300 ${
                  phase === 'shuffling' ? 'animate-shuffle-rl' : 'translate-x-1 rotate-2'
                }`}
              >
                <OracleCardBack
                  className="h-full w-full shadow-md"
                  compact
                  customBackUrl={customCardBackUrl}
                />
              </div>

              {/* Extra interleaving layers visible during active shuffling */}
              {phase === 'shuffling' && (
                <>
                  <div className="animate-shuffle-lr-delayed absolute inset-0">
                    <OracleCardBack
                      className="h-full w-full shadow-lg"
                      compact
                      customBackUrl={customCardBackUrl}
                    />
                  </div>
                  <div className="animate-shuffle-rl-delayed absolute inset-0">
                    <OracleCardBack
                      className="h-full w-full shadow-lg"
                      compact
                      customBackUrl={customCardBackUrl}
                    />
                  </div>
                </>
              )}

              {/* Center anchor top card */}
              <div
                className={`relative z-20 h-full w-full ${
                  phase === 'shuffling' ? 'animate-shuffle-center' : ''
                }`}
              >
                <OracleCardBack
                  className="h-full w-full shadow-lg ring-1 ring-[#38B5BE]/40"
                  customBackUrl={customCardBackUrl}
                />
              </div>
            </div>
          </div>

          <p className="max-w-lg text-sm leading-relaxed text-[#4B4376]">
            {phase === 'shuffling'
              ? 'ตั้งจิตนึกถึงคำถามในใจ เมื่อรู้สึกถึงจังหวะที่นิ่งและใช่ที่สุด ให้กดปุ่ม “หยุดสับไพ่” เพื่อคลี่ไพ่ทั้ง 99 ใบออกเป็น 11 แถว (แถวละ 9 ใบ)'
              : `ตั้งจิตอธิษฐานให้ชัดเจน แล้วกดปุ่ม “สับไพ่” เพื่อให้ไพ่ทั้ง 99 ใบสลับซ้าย–ขวา จากนั้นกด “หยุด” เพื่อคลี่ไพ่เรียง 9×11 และเลือกหยิบ ${maxPick} ใบ`}
          </p>

          {/* Primary Shuffle / Stop Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {phase === 'idle' ? (
              <button
                type="button"
                disabled={disabled}
                onClick={handleStartWithSound}
                className="prism-gradient-btn inline-flex h-12 items-center gap-2.5 rounded-xl px-7 text-sm font-semibold text-white shadow-md transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-4 w-4" />
                <span>สับไพ่จิตเดิมแท้ (99 ใบ)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopWithSound}
                className="inline-flex h-12 items-center gap-2.5 rounded-xl border-2 border-[#2B95A4] bg-[#E8F8FA] px-7 text-sm font-bold text-[#195663] shadow-md transition-transform duration-150 hover:scale-[1.03] hover:bg-[#D5F2F6] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Square className="h-4 w-4 fill-current text-[#248392]" />
                <span>หยุดสับไพ่ · คลี่ไพ่ 99 ใบ (11 แถว × 9 ใบ)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Phase 3: Spread all 99 cards in exact 11 rows x 9 cards per row */}
      {phase === 'spread' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DEF4] pb-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5846B4]">
                <Hand className="h-3.5 w-3.5 text-[#2E98A6]" />
                <span>
                  คลี่สำรับครบ 99 ใบ (11 แถว · แถวละ 9 ใบ) — เลือกแล้ว{' '}
                  <strong className="tabular-nums text-[#A83BB6]">
                    {selectedCardIds.length}/{maxPick}
                  </strong>{' '}
                  ใบ
                </span>
              </p>
              <p className="mt-0.5 text-xs text-[#5A5284]">
                {maxPick === 1
                  ? 'แตะเลือกไพ่ 1 ใบที่ดึงดูดใจคุณมากที่สุด เพื่อพลิกเปิดหน้าไพ่และรับคำทำนายฉบับเต็ม'
                  : selectedCardIds.length < 3
                    ? `กำลังเลือกใบที่ ${selectedCardIds.length + 1} (${slotLabels[selectedCardIds.length] ?? ''}) — แตะไพ่ที่ดึงดูดใจคุณได้เลยค่ะ`
                    : 'เลือกครบทั้ง 3 ใบ (อดีต · ปัจจุบัน · อนาคต) แล้ว อ่านคำทำนายด้านล่าง'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSoundEnabled()}
                aria-label={soundOn ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#CFC9EC] bg-white px-3 text-xs font-semibold text-[#4B4376] transition-colors hover:border-[#2E98A6] hover:text-[#185B68]"
              >
                {soundOn ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#248999]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#9A92BA]" />
                )}
                <span>{soundOn ? 'เสียง' : 'ปิด'}</span>
              </button>
              <button
                type="button"
                onClick={onResetDeck}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#CFC9EC] bg-white px-3.5 text-xs font-semibold text-[#3C3473] transition-colors hover:border-[#2E98A6] hover:bg-[#EDF9FA] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#2E98A6]" />
                <span>รวมกองและสับใหม่</span>
              </button>
            </div>
          </div>

          {/* Mini Selection Progress Slots for 3-Card Mode */}
          {maxPick === 3 && (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {[0, 1, 2].map((slotIdx) => {
                const pickedId = selectedCardIds[slotIdx];
                const isNext = selectedCardIds.length === slotIdx;
                return (
                  <div
                    key={slotIdx}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      pickedId
                        ? 'border-[#2E98A6] bg-[#E8F7F9] text-[#195663]'
                        : isNext
                          ? 'border-[#B041BD] bg-[#FAF0FC] text-[#7D248A]'
                          : 'border-[#E1DEF4] bg-white text-[#766EA0]'
                    }`}
                  >
                    {pickedId ? (
                      <Check className="h-3.5 w-3.5 text-[#248392]" />
                    ) : (
                      <span className="tabular-nums">0{slotIdx + 1}</span>
                    )}
                    <span>
                      {slotLabels[slotIdx]} {pickedId ? '(เลือกแล้ว)' : isNext ? '· กำลังเลือก' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Exact 9 Columns x 11 Rows = 99 Cards Grid */}
          <div className="mt-5 overflow-x-auto pb-2">
            <div className="mx-auto grid min-w-[320px] max-w-[820px] grid-cols-9 gap-1.5 sm:gap-2.5">
              {orderedCards.slice(0, 99).map((card, index) => {
                const pickOrderIdx = selectedCardIds.indexOf(card.id);
                const isSelected = pickOrderIdx !== -1;
                const isDonePicking = selectedCardIds.length >= maxPick;

                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={disabled || isSelected || isDonePicking}
                    onClick={() => handlePickWithSound(card)}
                    aria-label={`เลือกไพ่แถวที่ ${Math.floor(index / 9) + 1} ใบที่ ${(index % 9) + 1}`}
                    style={{
                      animationDelay: `${Math.min(index * 4, 240)}ms`,
                    }}
                    className={`animate-spread-pop group relative aspect-[2/3] w-full rounded-lg transition-transform duration-150 focus-visible:z-30 focus-visible:scale-115 focus-visible:outline-2 focus-visible:outline-[#2E98A6] ${
                      isSelected
                        ? 'z-20 scale-95 ring-2 ring-[#2E98A6] opacity-90'
                        : isDonePicking
                          ? 'opacity-45 cursor-default'
                          : 'cursor-pointer hover:z-30 hover:-translate-y-1.5 hover:scale-120 hover:shadow-lg'
                    }`}
                  >
                    <OracleCardBack
                      className={`h-full w-full rounded-lg ${
                        isSelected
                          ? 'border-[#2E98A6]'
                          : 'group-hover:border-[#C448C7] group-hover:ring-2 group-hover:ring-[#C448C7]/40'
                      }`}
                      compact
                      customBackUrl={customCardBackUrl}
                    />
                    {isSelected && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#1F1947]/65 font-display text-xs font-bold text-white sm:text-sm">
                        {maxPick === 1 ? '✓' : pickOrderIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#6B6394] tabular-nums">
            แสดงครบทั้งสำรับ 99 ใบ (แถวที่ 1–11 · แถวละ 9 ใบ) · แตะใบที่ดึงดูดสายตาเพื่อพลิกเปิดคำทำนาย
          </p>
        </div>
      )}
    </div>
  );
};

interface FlippingOracleCardProps {
  card: OracleCard;
  customImageUrl?: string;
  customCardBackUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  delayMs?: number;
}

/** Smooth 3D card flip from Jitdermtae card back -> real card front image */
export const FlippingOracleCard: React.FC<FlippingOracleCardProps> = ({
  card,
  customImageUrl,
  customCardBackUrl,
  size = 'lg',
  delayMs = 120,
}) => {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
    const t = window.setTimeout(() => setFlipped(true), delayMs);
    return () => window.clearTimeout(t);
  }, [card.id, delayMs]);

  const widthClass =
    size === 'sm'
      ? 'w-full max-w-[190px]'
      : size === 'md'
        ? 'w-full max-w-[230px]'
        : 'w-full max-w-[280px]';

  return (
    <div className={`perspective-1000 mx-auto ${widthClass}`}>
      <div
        className={`transform-style-3d relative aspect-[3/4] w-full transition-transform duration-700 ease-out ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* Card Back Face */}
        <div className="backface-hidden absolute inset-0">
          <OracleCardBack
            className="h-full w-full rounded-2xl shadow-md"
            customBackUrl={customCardBackUrl}
          />
        </div>

        {/* Card Front Face (flipped 180deg) */}
        <div className="backface-hidden rotate-y-180 absolute inset-0">
          <OracleCardFace card={card} customImageUrl={customImageUrl} size={size} />
        </div>
      </div>
    </div>
  );
};
