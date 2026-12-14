import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  Briefcase,
  Coins,
  Compass,
  Crown,
  ExternalLink,
  Eye,
  GraduationCap,
  Heart,
  HeartPulse,
  Lock,
  MessageSquareHeart,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  DIVINATION_QUESTION_CATEGORIES,
  getCardReadingByCategory,
} from '../data/divinationQuestions';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { MembershipTier, OracleCard } from '../types/jitdermtae';
import { DeckPhase, FlippingOracleCard, OracleDeckStage } from './OracleDeckStage';
import { ReadingVoiceButton } from './ReadingVoiceButton';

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
  requiresGuestRegistration?: boolean;
  onPromptRegister?: (reason: string) => void;
  onUpgradeClick?: () => void;
  onRequestReview?: (readingType: string) => void;
  onShareReading?: (payload: {
    card: OracleCard;
    focusKey: SingleFocusTopic;
    focusLabel: string;
  }) => void;
}

export type SingleFocusTopic =
  | 'overview'
  | 'study'
  | 'work'
  | 'finance'
  | 'love'
  | 'health'
  | 'advice';

const FOCUS_TOPICS: Array<{ id: SingleFocusTopic; label: string }> = [
  { id: 'overview', label: 'ภาพรวมทุกด้าน' },
  { id: 'study', label: 'หมวดการเรียน' },
  { id: 'work', label: 'หมวดการงาน' },
  { id: 'finance', label: 'หมวดการเงิน' },
  { id: 'love', label: 'หมวดความรัก' },
  { id: 'health', label: 'หมวดสุขภาพ' },
  { id: 'advice', label: 'คำแนะนำจากจิตเดิมแท้' },
];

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
  freeCardsLeft = 1,
  freeTrialDaysUsed = 1,
  isFreeTrialExpired = false,
  points = 0,
  onCardDrawn,
  onSpendPointsForCard,
  requiresGuestRegistration = false,
  onPromptRegister,
  onUpgradeClick,
  onRequestReview,
  onShareReading,
}) => {
  const [shuffledIds, setShuffledIds] = useState<number[]>(() => shuffleIds(cards));
  const [deckPhase, setDeckPhase] = useState<DeckPhase>('idle');
  const [focusTopic, setFocusTopic] = useState<SingleFocusTopic>('overview');
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<string>('');
  const [pickedCardId, setPickedCardId] = useState<number | null>(null);
  const [unlockedExtraDraw, setUnlockedExtraDraw] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const shuffleIntervalRef = useRef<number | null>(null);

  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const blockedByTrialEnd = membershipTierId === 'free' && isFreeTrialExpired && !unlockedExtraDraw;
  const needsExtraDraw = !isVip && !blockedByTrialEnd && freeCardsLeft <= 0 && !unlockedExtraDraw;

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const orderedCards = useMemo(
    () =>
      shuffledIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c)),
    [shuffledIds, cardMap],
  );

  // Derive live pickedCard so edits made in SiteEditorModal reflect instantaneously!
  const pickedCard = pickedCardId ? cardMap.get(pickedCardId) ?? null : null;
  const safeCardLink = sanitizeLinkUrl(pickedCard?.linkUrl);

  useEffect(() => {
    return () => {
      if (shuffleIntervalRef.current !== null) {
        window.clearInterval(shuffleIntervalRef.current);
      }
    };
  }, []);

  const stopShuffleTimer = () => {
    if (shuffleIntervalRef.current !== null) {
      window.clearInterval(shuffleIntervalRef.current);
      shuffleIntervalRef.current = null;
    }
  };

  const handleStartShuffle = () => {
    if (blockedByTrialEnd) {
      setQuotaAlert(
        'คุณใช้สิทธิ์เปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว กรุณาสมัครสมาชิกพื้นฐาน (99 บ.) หรือใช้ 50 แต้มเพื่อเปิดไพ่ 1 ครั้งค่ะ',
      );
      return;
    }
    if (needsExtraDraw) {
      setQuotaAlert(
        'สิทธิ์เปิดไพ่ 1 ใบประจำวันนี้ครบแล้วค่ะ กด “ใช้ 50 แต้มเพื่อเปิดเพิ่ม 1 ครั้ง” หรืออัปเกรดเป็น VIP เพื่อเปิดไม่จำกัด',
      );
      return;
    }
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'คุณทดลองเปิดไพ่จิตเดิมแท้ฟรี 1 ครั้งแรกแล้วค่ะ ลงทะเบียนสมาชิกฟรี 10 วินาทีเพื่อรับสิทธิ์เปิดไพ่ฟรีทุกวัน ครบ 7 วัน พร้อมเก็บแต้มสะสม 300 แต้มไม่ให้หายค่ะ',
      );
      return;
    }
    stopShuffleTimer();
    setPickedCardId(null);
    setQuotaAlert(null);
    setDeckPhase('shuffling');
    setShuffledIds(shuffleIds(cards));
    shuffleIntervalRef.current = window.setInterval(() => {
      setShuffledIds(shuffleIds(cards));
    }, 280);
  };

  const handleStopShuffle = () => {
    stopShuffleTimer();
    setShuffledIds(shuffleIds(cards));
    setDeckPhase('spread');
  };

  const handleResetDeck = () => {
    stopShuffleTimer();
    setPickedCardId(null);
    setQuotaAlert(null);
    setShuffledIds(shuffleIds(cards));
    setDeckPhase('idle');
  };

  const handleUnlockWithPoints = () => {
    if (requiresGuestRegistration && onPromptRegister) {
      onPromptRegister(
        'ลงทะเบียนสมาชิกฟรี 10 วินาทีเพื่อเก็บแต้ม 300 แต้มไว้ในชื่อของคุณ และใช้ 50 แต้มเปิดไพ่เพิ่มได้ทันทีค่ะ',
      );
      return;
    }
    if (!onSpendPointsForCard) return;
    const ok = onSpendPointsForCard();
    if (!ok) {
      setQuotaAlert(
        'แต้มสะสมไม่เพียงพอ (ต้องใช้ 50 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ',
      );
      return;
    }
    stopShuffleTimer();
    setUnlockedExtraDraw(true);
    setPickedCardId(null);
    setQuotaAlert(null);
    setShuffledIds(shuffleIds(cards));
    setDeckPhase('idle');
  };

  const handlePickCard = (card: OracleCard) => {
    if (deckPhase !== 'spread') return;
    if (blockedByTrialEnd) {
      setQuotaAlert(
        'คุณใช้สิทธิ์เปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว กรุณาสมัครสมาชิกหรือกดใช้ 50 แต้มเพื่อเปิดไพ่ต่อค่ะ',
      );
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

  const activeCategoryDef =
    focusTopic === 'overview'
      ? null
      : DIVINATION_QUESTION_CATEGORIES.find((c) => c.id === focusTopic) ?? null;
  const activeSubTopic =
    activeCategoryDef?.subTopics.find((st) => st.id === selectedSubTopicId) ?? null;

  const baseFocusLabel =
    FOCUS_TOPICS.find((t) => t.id === focusTopic)?.label ?? 'ภาพรวมทุกด้าน';
  const activeFocusLabel = activeSubTopic
    ? `${baseFocusLabel} · ${activeSubTopic.label}`
    : baseFocusLabel;

  const getFocusedReadingText = (card: OracleCard): string => {
    if (focusTopic === 'overview') {
      return `${card.cardMeaning}\n\nด้านการงาน / การเรียน: ${card.readings.work}\nด้านการเงิน: ${card.readings.finance}\nด้านความรัก: ${card.readings.love}\nด้านสุขภาพ: ${card.readings.health}`;
    }
    return getCardReadingByCategory(card, focusTopic);
  };

  return (
    <section
      id="single-card"
      className="prism-section-backdrop-alt scroll-mt-28 border-b border-[#CFC9EC] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A83BB6]">
              สำรับไพ่ปรัชญาและจิตวิทยา · ฐานข้อมูลเฉพาะไพ่ 99 ใบ (ใบที่ 1–99)
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
              ดวงไพ่จิตเดิมแท้ 99 ใบ — แบบ 1 ใบ
            </h2>
            <p className="mt-2 text-base text-[#4B4376]">
              เลือกหมวดที่ต้องการถาม จากนั้นกด “สับไพ่” ให้ไพ่สลับซ้าย–ขวา แล้วกด “หยุด” เพื่อคลี่ไพ่ครบ 99 ใบ
              (11 แถว แถวละ 9 ใบ) และเลือกหยิบ 1 ใบเพื่อพลิกอ่านคำทำนายฉบับเต็ม
            </p>
          </div>

          {pickedCard && (
            <button
              type="button"
              onClick={handleResetDeck}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#C9C2E8] bg-[#F6F4FD] px-4 text-sm font-semibold text-[#382F70] transition-colors hover:border-[#2E98A6] hover:bg-[#EAF8FA] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-[#2E98A6]" />
              <span>กลับไปสับไพ่เลือกใบใหม่</span>
            </button>
          )}
        </div>

        {/* Focus Category Selector for 1-Card Reading */}
        <div className="mt-6 rounded-2xl border border-[#DDD9F2] bg-[#F8F6FE] p-4 sm:p-5">
          <p className="text-xs font-semibold text-[#3948B3]">
            เลือกหมวดคำถามที่ต้องการ (สามารถสลับดูได้ทั้งก่อนและหลังเปิดไพ่):
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {FOCUS_TOPICS.map((topic) => {
              const active = focusTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setFocusTopic(topic.id);
                    setSelectedSubTopicId('');
                  }}
                  className={`inline-flex h-9 items-center rounded-xl border px-3.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'prism-gradient-btn border-transparent text-white shadow-xs'
                      : 'border-[#DCD7F2] bg-white text-[#352C68] hover:border-[#2E98A6] hover:bg-[#EEF9FA]'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>

          {activeCategoryDef && (
            <div className="mt-4 border-t border-[#E4DFF5] pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#A83BB6]">
                  เจาะจงคำถามใน{activeCategoryDef.label} ({activeCategoryDef.subTopics.length} หัวข้อ):
                </p>
                {activeSubTopic && (
                  <p className="text-[11px] text-[#4B4376]">{activeSubTopic.promptHint}</p>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSubTopicId('')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !selectedSubTopicId
                      ? 'border-[#3948B3] bg-[#3948B3] text-white'
                      : 'border-[#DDD7F2] bg-white text-[#473866] hover:border-[#2E98A6] hover:bg-[#EEF9FA]'
                  }`}
                >
                  ภาพรวม{activeCategoryDef.label}
                </button>
                {activeCategoryDef.subTopics.map((st) => {
                  const isSelected = selectedSubTopicId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedSubTopicId(st.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'border-[#5846B4] bg-[#5846B4] text-white'
                          : 'border-[#DDD7F2] bg-white text-[#352C68] hover:border-[#2E98A6] hover:bg-[#EEF9FA]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Quota & Trial Status Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5F4] bg-[#F5F8FD] px-4 py-3 text-xs text-[#3C3568]">
          <div>
            {isVip ? (
              <span className="font-semibold text-[#186A76]">
                สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 1 ใบได้ไม่จำกัดครั้งต่อวัน
              </span>
            ) : blockedByTrialEnd ? (
              <span className="font-semibold text-[#92400E]">
                สิทธิ์ทดลองเปิดไพ่ 1 ใบฟรีครบ 7 วันแล้ว · สมัครสมาชิกเพื่อเปิดต่อ หรือใช้ {EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง
              </span>
            ) : unlockedExtraDraw ? (
              <span className="font-semibold text-[#186A76]">
                แลก {EXTRA_CARD_POINTS_COST} แต้มสำเร็จ! สามารถสับและเลือกหยิบไพ่เพิ่มได้ 1 ใบด้านล่างค่ะ
              </span>
            ) : membershipTierId === 'basic' ? (
              <span>
                สมาชิกพื้นฐาน (99 บ./เดือน): เปิดไพ่ฟรีวันละ 1 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#3948B3]">{freeCardsLeft} ครั้ง</strong> · เปิดเพิ่มใช้{' '}
                <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ใบ</strong>)
              </span>
            ) : (
              <span>
                สมาชิกฟรี (ทดลอง 7 วัน — วันที่ <strong className="text-[#3948B3]">{freeTrialDaysUsed}/7</strong>): เปิดฟรีวันละ 1 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#3948B3]">{freeCardsLeft} ครั้ง</strong> · หลังจากนั้นใช้{' '}
                <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง</strong> หรือสมัครสมาชิกอื่น)
              </span>
            )}
          </div>

          {!isVip && onUpgradeClick && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="prism-gradient-btn inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              <Crown className="h-3.5 w-3.5 text-[#FCE8A6]" />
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

        {/* Free 7-Day Trial Expired Gate */}
        {!pickedCard && blockedByTrialEnd && (
          <div className="mt-8 rounded-2xl border border-[#D8D4F0] bg-[#F7F5FD] p-8 text-center">
            <div className="prism-dark-surface mx-auto flex h-14 w-14 items-center justify-center rounded-full text-[#FCE8A6]">
              <Lock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#1F1947]">
              ครบสิทธิ์ทดลองเปิดไพ่ 1 ใบฟรี 7 วันแล้วค่ะ
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4B4376]">
              ขอบคุณที่ร่วมฝึกสติกับไพ่จิตเดิมแท้ตลอด 7 วัน คุณสามารถสมัครสมาชิกพื้นฐาน (<strong>99 บาท/เดือน</strong>) หรือ VIP (<strong>299 บาท/เดือน</strong>) หรือใช้ <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง</strong> เพื่อเปิดไพ่ต่อได้ทันที (คงเหลือ{' '}
              <strong className="tabular-nums text-[#3948B3]">{points.toLocaleString('th-TH')} แต้ม</strong>)
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleUnlockWithPoints}
                disabled={points < EXTRA_CARD_POINTS_COST}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-5 text-sm font-semibold text-[#185B68] hover:bg-[#D5F2F6] disabled:opacity-50"
              >
                <Coins className="h-4 w-4 text-[#248999]" />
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
                  className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                >
                  <Crown className="h-4 w-4 text-[#FCE8A6]" />
                  <span>ดูแพ็กเกจสมาชิก (เริ่มต้น 99 บ./เดือน)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Daily Quota Reached Gate */}
        {!pickedCard && needsExtraDraw && (
          <div className="mt-8 rounded-2xl border border-[#D8D4F0] bg-[#F7F5FD] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F8FA] text-[#248999]">
              <Coins className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#1F1947]">
              ใช้สิทธิ์เปิดไพ่ 1 ใบประจำวันนี้ครบแล้วค่ะ
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4B4376]">
              คุณสามารถใช้ <strong>{EXTRA_CARD_POINTS_COST} แต้มสะสม</strong> เพื่อเปิดไพ่จิตเดิมแท้เพิ่มอีก 1 ครั้งได้ทันที (คงเหลือปัจจุบัน{' '}
              <strong className="tabular-nums text-[#3948B3]">{points.toLocaleString('th-TH')} แต้ม</strong>) หรืออัปเกรดเป็น VIP เพื่อเปิดไพ่ไม่จำกัดตลอดทั้งวัน
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleUnlockWithPoints}
                disabled={points < EXTRA_CARD_POINTS_COST}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-5 text-sm font-semibold text-[#185B68] hover:bg-[#D5F2F6] disabled:opacity-50"
              >
                <Coins className="h-4 w-4 text-[#248999]" />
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
                  className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                >
                  <Crown className="h-4 w-4 text-[#FCE8A6]" />
                  <span>อัปเกรด VIP 299 บ. (เปิดไม่จำกัด)</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Center Deck -> Shuffle Left/Right -> Stop -> 9x11 Spread */}
        {!pickedCard && !blockedByTrialEnd && !needsExtraDraw && (
          <div className="mt-7">
            <OracleDeckStage
              orderedCards={orderedCards}
              phase={deckPhase}
              maxPick={1}
              selectedCardIds={pickedCardId ? [pickedCardId] : []}
              customCardBackUrl={customCardBackUrl}
              promptLabel={`โหมดเปิดไพ่ 1 ใบ · หัวข้อที่เน้น: ${activeFocusLabel}`}
              onStartShuffle={handleStartShuffle}
              onStopShuffle={handleStopShuffle}
              onPickCard={handlePickCard}
              onResetDeck={handleResetDeck}
            />
          </div>
        )}

        {/* Revealed Single Card Reading with 3D Flip + Full Content + Clear Category Summary */}
        {pickedCard && (
          <div className="mt-8 rounded-2xl border border-[#D4D0EE] bg-gradient-to-b from-[#FAF8FE] to-[#F2FAFB] p-6 sm:p-8">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="flex flex-col items-center lg:col-span-4">
                <FlippingOracleCard
                  card={pickedCard}
                  customImageUrl={customImages[pickedCard.id]}
                  customCardBackUrl={customCardBackUrl}
                  size="lg"
                />
                <div className="mt-4 text-center">
                  <p className="text-xs font-semibold text-[#A83BB6] tabular-nums">
                    ไพ่จิตเดิมแท้ใบที่ {pickedCard.id} จาก 99 ใบ
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#1F1947]">
                    {pickedCard.thaiName}
                  </h3>
                  <p className="font-serif-en text-sm font-medium text-[#4B4376]">
                    {pickedCard.englishName}
                  </p>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-8">
                {/* Comprehensive Easy-to-Understand Summary for Selected Category */}
                <div className="rounded-2xl border border-[#BFE2E8] bg-gradient-to-br from-[#FBF6FE] via-white to-[#ECF9FB] p-5 shadow-2xs sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#2E2563]">
                      <BookOpenText className="h-4 w-4 text-[#248999]" />
                      <h4>สรุปคำทำนายฉบับเข้าใจง่าย · {activeFocusLabel}</h4>
                    </div>
                    <ReadingVoiceButton
                      readingKey={`single-${pickedCard.id}-${focusTopic}`}
                      idleLabel="ฟังเสียงอ่านคำทำนาย"
                      getSpeechText={() =>
                        [
                          `ไพ่จิตเดิมแท้ ใบที่ ${pickedCard.id} ${pickedCard.thaiName}`,
                          `อารมณ์ของภาพ ... ${pickedCard.mood}`,
                          `ความหมายหลักของหน้าไพ่ ... ${pickedCard.cardMeaning}`,
                          `คำทำนายใน${activeFocusLabel} ... ${getFocusedReadingText(pickedCard)}`,
                          focusTopic !== 'advice'
                            ? `คำแนะนำจากจิตเดิมแท้ ... ${pickedCard.readings.advice}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ... ')
                      }
                    />
                  </div>
                  <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#2A2352]">
                    <p>
                      ไพ่จิตเดิมแท้ที่คุณหยิบได้คือ <strong>ใบที่ {pickedCard.id} “{pickedCard.thaiName}” ({pickedCard.englishName})</strong>{' '}
                      ซึ่งสะท้อนพลังงานและอารมณ์หลักของสถานการณ์นี้ว่า{' '}
                      <span className="whitespace-pre-line">{pickedCard.mood}</span>
                    </p>
                    <p className="whitespace-pre-line">
                      <strong>เจาะลึกใน{activeFocusLabel}:</strong> {getFocusedReadingText(pickedCard)}
                    </p>
                    {focusTopic !== 'advice' && (
                      <p className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] px-4 py-3 text-sm leading-relaxed text-[#1A505C]">
                        <strong>แนวทางที่จิตเดิมแท้แนะนำให้คุณนำไปปรับใช้:</strong> {pickedCard.readings.advice}
                      </p>
                    )}
                  </div>
                </div>

                {/* Full Original Card Meaning, Mood & Symbolism (Un-abridged) */}
                <div className="rounded-xl border border-[#DCD7F2] bg-white p-5 sm:p-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-[#A83BB6]">อารมณ์ของภาพ</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#1F1947]">
                        {pickedCard.mood}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#3948B3]">ความหมายหลักของหน้าไพ่</p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#1F1947]">
                        {pickedCard.cardMeaning}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 border-t border-[#ECE9F8] pt-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#248999]">
                      {showIcons && <Eye className="h-3.5 w-3.5" />}
                      <span>รายละเอียดสัญลักษณ์บนหน้าไพ่</span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#3F376A]">
                      {pickedCard.visualDescription}
                    </p>
                  </div>
                </div>

                {/* Full Aspect Readings + Advice */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div
                    className={`rounded-xl border bg-white p-5 ${
                      focusTopic === 'work' || focusTopic === 'study'
                        ? 'border-[#3948B3] ring-1 ring-[#3948B3]/25'
                        : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons &&
                        (focusTopic === 'study' ? (
                          <GraduationCap className="h-4 w-4 text-[#3948B3]" />
                        ) : (
                          <Briefcase className="h-4 w-4 text-[#3948B3]" />
                        ))}
                      <h4>{focusTopic === 'study' ? 'การเรียน / การศึกษา' : 'การงาน / การเรียน'}</h4>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F376A]">
                      {focusTopic === 'study'
                        ? getCardReadingByCategory(pickedCard, 'study')
                        : pickedCard.readings.work}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border bg-white p-5 ${
                      focusTopic === 'finance' ? 'border-[#2E98A6] ring-1 ring-[#2E98A6]/25' : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Coins className="h-4 w-4 text-[#248999]" />}
                      <h4>การเงิน</h4>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F376A]">
                      {pickedCard.readings.finance}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border bg-white p-5 ${
                      focusTopic === 'love' ? 'border-[#A83BB6] ring-1 ring-[#A83BB6]/25' : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Heart className="h-4 w-4 text-[#A83BB6]" />}
                      <h4>ความรัก</h4>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F376A]">
                      {pickedCard.readings.love}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border bg-white p-5 ${
                      focusTopic === 'health' ? 'border-[#2E98A6] ring-1 ring-[#2E98A6]/25' : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <HeartPulse className="h-4 w-4 text-[#248999]" />}
                      <h4>สุขภาพ</h4>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F376A]">
                      {pickedCard.readings.health}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border bg-[#F6F5FD] p-5 sm:col-span-2 ${
                      focusTopic === 'advice' ? 'border-[#5846B4] ring-1 ring-[#5846B4]/25' : 'border-[#CFC9EC]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#2A225A]">
                      {showIcons && <Compass className="h-4 w-4 text-[#5846B4]" />}
                      <h4>คำแนะนำจากจิตเดิมแท้</h4>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#2F285B]">
                      {pickedCard.readings.advice}
                    </p>
                  </div>
                </div>

                {(onShareReading || onRequestReview) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4C5F5] bg-gradient-to-r from-[#FAF4FE] via-[#F4F6FE] to-[#EEF9FA] px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#A83BB6] shadow-2xs">
                        <MessageSquareHeart className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1F1947]">
                          ประทับใจคำทำนายไพ่จิตเดิมแท้ใบนี้ไหมคะ?
                        </p>
                        <p className="text-[11px] text-[#554D80]">
                          แชร์ภาพหน้าไพ่พร้อมคำทำนาย หรือเขียนรีวิวลงชุมชนรับ +30 แต้มสะสม
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {onShareReading && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareReading({
                              card: pickedCard,
                              focusKey: focusTopic,
                              focusLabel: activeFocusLabel,
                            })
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#5846B4] bg-white px-3.5 text-xs font-bold text-[#2E2268] transition-colors hover:bg-[#F3EEFC] whitespace-nowrap shrink-0"
                        >
                          <Share2 className="h-3.5 w-3.5 text-[#5846B4]" />
                          <span>แชร์ภาพคำทำนาย</span>
                        </button>
                      )}
                      {onRequestReview && (
                        <button
                          type="button"
                          onClick={() => onRequestReview('ไพ่จิตเดิมแท้ 1 ใบ')}
                          className="prism-gradient-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                        >
                          <span>เขียนรีวิวรับ +30 แต้ม</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetDeck}
                    className="prism-gradient-btn inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>สับไพ่และเปิดใบใหม่</span>
                  </button>

                  {safeCardLink && (
                    <a
                      href={safeCardLink}
                      target={safeCardLink.startsWith('#') ? undefined : '_blank'}
                      rel={safeCardLink.startsWith('#') ? undefined : 'noopener noreferrer'}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-4 text-xs font-semibold text-[#185B68] transition-colors hover:bg-[#D5F2F6]"
                    >
                      <span>{pickedCard.linkLabel?.trim() || 'อ่านเพิ่มเติมเกี่ยวกับไพ่ใบนี้'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
