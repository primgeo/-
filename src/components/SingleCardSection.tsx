import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Coins,
  Compass,
  Crown,
  ExternalLink,
  Eye,
  Heart,
  HeartPulse,
  Lock,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { MembershipTier, OracleCard } from '../types/jitdermtae';
import { OracleCardBack, OracleCardFace } from './OracleCardFace';

interface SingleCardSectionProps {
  /** STRICT ISOLATION: receives ONLY Oracle Cards 1–99 */
  cards: OracleCard[];
  customImages: Record<number, string>;
  customCardBackUrl?: string;
  showIcons?: boolean;
  membershipTierId?: MembershipTier['id'];
  freeCardsLeft?: number;
  freeTrialDaysUsed?: number;
  isFreeTrialExpired?: boolean;
  points?: number;
  onCardDrawn?: (card: OracleCard) => void;
  onSpendPointsForCard?: () => boolean;
  onUpgradeClick?: () => void;
}

const EXTRA_CARD_POINTS_COST = 50;

function shuffleIds(deck: OracleCard[]): number[] {
  const copy = deck.map((c) => c.id);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const SingleCardSection: React.FC<SingleCardSectionProps> = ({
  cards,
  customImages,
  customCardBackUrl,
  showIcons = true,
  membershipTierId = 'free',
  freeCardsLeft = 3,
  freeTrialDaysUsed = 1,
  isFreeTrialExpired = false,
  points = 0,
  onCardDrawn,
  onSpendPointsForCard,
  onUpgradeClick,
}) => {
  const [shuffledIds, setShuffledIds] = useState<number[]>(() => shuffleIds(cards));
  const [isShuffling, setIsShuffling] = useState(false);
  const [pickedCardId, setPickedCardId] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [unlockedExtraDraw, setUnlockedExtraDraw] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);

  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const blockedByTrialEnd = membershipTierId === 'free' && isFreeTrialExpired && !unlockedExtraDraw;
  const needsExtraDraw = !isVip && !blockedByTrialEnd && freeCardsLeft <= 0 && !unlockedExtraDraw;

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const fannedSpread = useMemo(
    () =>
      shuffledIds
        .slice(0, 19)
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c)),
    [shuffledIds, cardMap],
  );

  // Derive live pickedCard so edits made in SiteEditorModal reflect instantaneously!
  const pickedCard = pickedCardId ? cardMap.get(pickedCardId) ?? null : null;
  const safeCardLink = sanitizeLinkUrl(pickedCard?.linkUrl);

  const handleShuffle = () => {
    if (isShuffling) return;
    if (blockedByTrialEnd) {
      setQuotaAlert(
        'คุณใช้สิทธิ์เปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว กรุณาสมัครสมาชิกพื้นฐาน (99 บ.) หรือใช้ 50 แต้มเพื่อเปิดไพ่ 1 ครั้งค่ะ',
      );
      return;
    }
    setIsShuffling(true);
    setPickedCardId(null);
    setQuotaAlert(null);
    window.setTimeout(() => {
      setShuffledIds(shuffleIds(cards));
      setIsShuffling(false);
    }, 520);
  };

  const handleUnlockWithPoints = () => {
    if (!onSpendPointsForCard) return;
    const ok = onSpendPointsForCard();
    if (!ok) {
      setQuotaAlert('แต้มสะสมไม่เพียงพอ (ต้องใช้ 50 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ');
      return;
    }
    setUnlockedExtraDraw(true);
    setPickedCardId(null);
    setQuotaAlert(null);
    setShuffledIds(shuffleIds(cards));
  };

  const handlePickCard = (card: OracleCard) => {
    if (isShuffling) return;
    if (blockedByTrialEnd) {
      setQuotaAlert('คุณใช้สิทธิ์เปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว กรุณาสมัครสมาชิกหรือกดใช้ 50 แต้มเพื่อเปิดไพ่ต่อค่ะ');
      return;
    }
    if (needsExtraDraw) {
      setQuotaAlert(
        'สิทธิ์เปิดไพ่ 1 ใบประจำวันนี้ครบแล้วค่ะ กด “ใช้ 50 แต้มเพื่อเปิดเพิ่ม 1 ครั้ง” หรืออัปเกรดเป็น VIP เพื่อเปิดไม่จำกัด',
      );
      return;
    }
    setPickedCardId(card.id);
    if (unlockedExtraDraw) {
      setUnlockedExtraDraw(false);
    } else {
      onCardDrawn?.(card);
    }
  };

  return (
    <section id="single-card" className="border-b border-[#EAE2F8] bg-white py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#6D28D9]">
              สำรับไพ่ปรัชญาและจิตวิทยา · ฐานข้อมูลเฉพาะไพ่ 99 ใบ (ใบที่ 1–99)
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#241442] sm:text-3xl">
              ดวงไพ่จิตเดิมแท้ 99 ใบ — แบบ 1 ใบ
            </h2>
            <p className="mt-2 text-base text-[#59487A]">
              ตั้งคำถามในใจให้ชัดเจน กด “สับไพ่” แล้วเลือกหยิบไพ่ 1 ใบจากกองที่คลี่ไว้
              เพื่อดูอารมณ์ภาพ ความหมาย รายละเอียดภาพ และคำทำนายเฉพาะของไพ่ใบนั้น
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleShuffle}
              disabled={isShuffling}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#3B1578] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Shuffle className={`h-4 w-4 ${isShuffling ? 'animate-spin' : ''}`} />
              <span>{isShuffling ? 'กำลังสับไพ่ 99 ใบ...' : 'สับไพ่'}</span>
            </button>

            {pickedCard && (
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D8CBF2] bg-[#FAF8FF] px-4 text-sm font-medium text-[#3B1F6B] transition-colors hover:bg-[#F1E9FC] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>เลือกใบใหม่</span>
              </button>
            )}
          </div>
        </div>

        {/* Quota & Trial Status Banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDF5] bg-[#FAF8FF] px-4 py-3 text-xs text-[#473866]">
          <div>
            {isVip ? (
              <span className="font-semibold text-[#1E6B3C]">
                สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 1 ใบได้ไม่จำกัดครั้งต่อวัน
              </span>
            ) : blockedByTrialEnd ? (
              <span className="font-semibold text-[#92400E]">
                สิทธิ์ทดลองเปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว · สมัครสมาชิกเพื่อเปิดต่อ หรือใช้ {EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง
              </span>
            ) : unlockedExtraDraw ? (
              <span className="font-semibold text-[#1E6B3C]">
                แลก {EXTRA_CARD_POINTS_COST} แต้มสำเร็จ! สามารถเลือกหยิบไพ่เพิ่มได้ 1 ใบด้านล่างค่ะ
              </span>
            ) : membershipTierId === 'basic' ? (
              <span>
                สมาชิกพื้นฐาน (99 บ./เดือน): เปิดไพ่ฟรีวันละ 1 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#4C1D95]">{freeCardsLeft} ครั้ง</strong> · เปิดเพิ่มใช้{' '}
                <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ใบ</strong>)
              </span>
            ) : (
              <span>
                สมาชิกฟรี (ทดลอง 7 วัน — วันที่ <strong className="text-[#4C1D95]">{freeTrialDaysUsed}/7</strong>): เปิดฟรีวันละ 3 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#4C1D95]">{freeCardsLeft} ครั้ง</strong> · หมดสิทธิ์ใช้{' '}
                <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง</strong>)
              </span>
            )}
          </div>

          {!isVip && onUpgradeClick && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4C1D95] px-3 text-xs font-semibold text-white hover:bg-[#3B1578]"
            >
              <Crown className="h-3.5 w-3.5 text-[#F8DC88]" />
              <span>{blockedByTrialEnd ? 'สมัครสมาชิกเพื่อเปิดต่อ' : 'อัปเกรดเปิดไม่จำกัด'}</span>
            </button>
          )}
        </div>

        {quotaAlert && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-4 py-2.5 text-xs font-medium text-[#78350F]"
          >
            {quotaAlert}
          </p>
        )}

        {/* Free 7-Day Trial Expired Gate (Subscribe OR Redeem 50 Points) */}
        {!pickedCard && blockedByTrialEnd && (
          <div className="mt-8 rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#3B1F6B] text-[#F8DC88]">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#241442]">
              ครบสิทธิ์ทดลองเปิดไพ่ 1 ใบฟรี 7 วันแล้วค่ะ
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#59487A]">
              ขอบคุณที่ร่วมฝึกสติกับไพ่จิตเดิมแท้ตลอด 7 วัน คุณสามารถสมัครสมาชิกพื้นฐาน (<strong>99 บาท/เดือน</strong>) หรือ VIP (<strong>299 บาท/เดือน</strong>) หรือใช้ <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง</strong> เพื่อเปิดไพ่ต่อได้ทันที (คงเหลือ{' '}
              <strong className="tabular-nums text-[#4C1D95]">{points.toLocaleString('th-TH')} แต้ม</strong>)
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleUnlockWithPoints}
                disabled={points < EXTRA_CARD_POINTS_COST}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-5 text-sm font-semibold text-[#241442] hover:bg-[#EAB62B] disabled:opacity-50"
              >
                <Coins className="h-4 w-4" />
                <span>
                  {points >= EXTRA_CARD_POINTS_COST
                    ? `ใช้ ${EXTRA_CARD_POINTS_COST} แต้ม เปิดไพ่ 1 ใบ`
                    : `แต้มไม่พอ (ต้องใช้ ${EXTRA_CARD_POINTS_COST} แต้ม)`}
                </span>
              </button>
              {onUpgradeClick && (
                <button
                  type="button"
                  onClick={onUpgradeClick}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                >
                  <Crown className="h-4 w-4 text-[#F8DC88]" />
                  <span>ดูแพ็กเกจสมาชิก (เริ่มต้น 99 บ./เดือน)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Daily Quota Reached -> Offer 50 Points Extra Draw */}
        {!pickedCard && needsExtraDraw && (
          <div className="mt-8 rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
              <Coins className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#241442]">
              ใช้สิทธิ์เปิดไพ่ 1 ใบประจำวันนี้ครบแล้วค่ะ
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#59487A]">
              คุณสามารถใช้ <strong>{EXTRA_CARD_POINTS_COST} แต้มสะสม</strong> เพื่อเปิดไพ่จิตเดิมแท้เพิ่มอีก 1 ครั้งได้ทันที (คงเหลือปัจจุบัน{' '}
              <strong className="tabular-nums text-[#4C1D95]">{points.toLocaleString('th-TH')} แต้ม</strong>) หรืออัปเกรดเป็น VIP เพื่อเปิดไพ่ไม่จำกัดตลอดทั้งวัน
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleUnlockWithPoints}
                disabled={points < EXTRA_CARD_POINTS_COST}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-5 text-sm font-semibold text-[#241442] hover:bg-[#EAB62B] disabled:opacity-50"
              >
                <Coins className="h-4 w-4" />
                <span>
                  {points >= EXTRA_CARD_POINTS_COST
                    ? `ใช้ ${EXTRA_CARD_POINTS_COST} แต้ม เปิดไพ่เพิ่ม 1 ครั้ง`
                    : `แต้มไม่พอ (ต้องใช้ ${EXTRA_CARD_POINTS_COST} แต้ม)`}
                </span>
              </button>
              {onUpgradeClick && (
                <button
                  type="button"
                  onClick={onUpgradeClick}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-5 text-sm font-semibold text-white hover:bg-[#3B1578]"
                >
                  <Crown className="h-4 w-4 text-[#F8DC88]" />
                  <span>อัปเกรด VIP 299 บ. (เปิดไม่จำกัด)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Center Deck Stack + Interactive Spread */}
        {!pickedCard && !blockedByTrialEnd && !needsExtraDraw && (
          <div className="mt-8 rounded-2xl border border-[#E5DDF5] bg-[#FAF8FF] p-6 sm:p-8">
            <div className="flex flex-col items-center">
              <div className="relative h-44 w-32 sm:h-48 sm:w-36">
                <div
                  className={`absolute inset-0 transition-transform duration-300 ${
                    isShuffling ? '-translate-x-5 -rotate-6' : '-translate-x-1.5 -rotate-3'
                  }`}
                >
                  <OracleCardBack
                    className="h-full w-full"
                    compact
                    customBackUrl={customCardBackUrl}
                  />
                </div>
                <div
                  className={`absolute inset-0 transition-transform duration-300 ${
                    isShuffling ? 'translate-x-5 rotate-6' : 'translate-x-1.5 rotate-3'
                  }`}
                >
                  <OracleCardBack
                    className="h-full w-full"
                    compact
                    customBackUrl={customCardBackUrl}
                  />
                </div>
                <div className="relative h-full w-full">
                  <OracleCardBack
                    className="h-full w-full shadow-md"
                    customBackUrl={customCardBackUrl}
                  />
                </div>
              </div>

              <p className="mt-4 text-sm font-medium text-[#3B1F6B]">
                {isShuffling
                  ? 'กำลังสลับพลังงานสำรับไพ่จิตเดิมแท้ทั้ง 99 ใบ...'
                  : 'คลิกเลือกไพ่ 1 ใบที่ดึงดูดสายตาคุณมากที่สุดจากกองด้านล่าง'}
              </p>
              <p className="mt-1 text-xs text-[#6E5C91]">
                สำรับพร้อมเปิด {cards.length} ใบ · แสดงคลี่ให้เลือกทีละ 19 ตำแหน่ง (กดสับไพ่เพื่อสุ่มกองใหม่)
              </p>
            </div>

            <div className="fan-scroll mt-8 overflow-x-auto pb-4">
              <div className="mx-auto flex w-max items-end justify-center px-6 pt-5">
                {fannedSpread.map((card, index) => {
                  const isHovered = hoveredIdx === index;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handlePickCard(card)}
                      onMouseEnter={() => setHoveredIdx(index)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      aria-label={`เลือกไพ่ใบที่ ${index + 1} จากกอง`}
                      style={{
                        transform: isHovered ? 'translateY(-16px) scale(1.04)' : 'translateY(0)',
                        zIndex: isHovered ? 30 : index + 1,
                      }}
                      className="-ml-8 first:ml-0 h-36 w-24 shrink-0 rounded-xl transition-transform duration-200 focus-visible:z-40 focus-visible:-translate-y-4 focus-visible:outline-2 focus-visible:outline-[#F5C542] sm:-ml-9 sm:h-40 sm:w-28"
                    >
                      <OracleCardBack
                        className="h-full w-full"
                        compact
                        customBackUrl={customCardBackUrl}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Revealed Single Card Reading */}
        {pickedCard && (
          <div className="mt-8 rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-6 sm:p-8">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center lg:col-span-4">
                <OracleCardFace
                  card={pickedCard}
                  customImageUrl={customImages[pickedCard.id]}
                  size="lg"
                />
                <div className="mt-4 text-center">
                  <p className="text-xs font-medium text-[#6D28D9] tabular-nums">
                    ไพ่จิตเดิมแท้ใบที่ {pickedCard.id} จาก 99 ใบ
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#241442]">
                    {pickedCard.thaiName}
                  </h3>
                  <p className="font-serif-en text-sm font-medium text-[#5D4C7E]">
                    {pickedCard.englishName}
                  </p>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-8">
                <div className="rounded-xl border border-[#E5DDF5] bg-white p-5 sm:p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-[#6D28D9]">อารมณ์ของภาพ</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#241442]">
                        {pickedCard.mood}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#6D28D9]">ความหมายไพ่</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#241442]">
                        {pickedCard.cardMeaning}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-[#F1EBF9] pt-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9]">
                      {showIcons && <Eye className="h-3.5 w-3.5" />}
                      <span>รายละเอียดภาพ</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#473866]">
                      {pickedCard.visualDescription}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E5DDF5] bg-white p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#3B1F6B]">
                      {showIcons && <Briefcase className="h-4 w-4 text-[#5B21B6]" />}
                      <h4>การงาน</h4>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#473866]">
                      {pickedCard.readings.work}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5DDF5] bg-white p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#3B1F6B]">
                      {showIcons && <Coins className="h-4 w-4 text-[#B48305]" />}
                      <h4>การเงิน</h4>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#473866]">
                      {pickedCard.readings.finance}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5DDF5] bg-white p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#3B1F6B]">
                      {showIcons && <Heart className="h-4 w-4 text-[#7C3AED]" />}
                      <h4>ความรัก</h4>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#473866]">
                      {pickedCard.readings.love}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E5DDF5] bg-white p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#3B1F6B]">
                      {showIcons && <HeartPulse className="h-4 w-4 text-[#059669]" />}
                      <h4>สุขภาพ</h4>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#473866]">
                      {pickedCard.readings.health}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#DFC77A] bg-[#FFFDF5] p-5 sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#3B1F6B]">
                      {showIcons && <Compass className="h-4 w-4 text-[#B48305]" />}
                      <h4>คำแนะนำจากจิตเดิมแท้</h4>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#3B2A5A]">
                      {pickedCard.readings.advice}
                    </p>
                  </div>
                </div>

                {safeCardLink && (
                  <div className="flex justify-end">
                    <a
                      href={safeCardLink}
                      target={safeCardLink.startsWith('#') ? undefined : '_blank'}
                      rel={safeCardLink.startsWith('#') ? undefined : 'noopener noreferrer'}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#4C1D95] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#3B1578]"
                    >
                      <span>{pickedCard.linkLabel?.trim() || 'อ่านเพิ่มเติมเกี่ยวกับไพ่ใบนี้'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
