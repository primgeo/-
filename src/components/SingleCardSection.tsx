import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  Briefcase,
  Check,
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
  PenLine,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DIVINATION_QUESTION_CATEGORIES,
  getCardReadingByCategory,
} from '../data/divinationQuestions';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { MembershipTier, OracleCard } from '../types/jitdermtae';
import {
  FormattedMoodLines,
  FormattedOracleText,
  FormattedSymbolList,
  ORACLE_ASPECT_EMOJI,
} from '../utils/formatOracleReading';
import { DeckPhase, FlippingOracleCard, OracleDeckStage } from './OracleDeckStage';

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
  basicTrialDaysUsed?: number;
  isBasicTrialExpired?: boolean;
  points?: number;
  onCardDrawn?: (card: OracleCard) => void;
  onSpendPointsForCard?: () => boolean;
  requiresGuestRegistration?: boolean;
  onPromptRegister?: (reason: string) => void;
  onUpgradeClick?: () => void;
  onGoToThreeCards?: () => void;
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

const FOCUS_TOPICS: Array<{ id: SingleFocusTopic; label: string; emoji: string }> = [
  { id: 'overview', label: 'ภาพรวมทุกด้าน', emoji: '🔮' },
  { id: 'study', label: 'หมวดการเรียน', emoji: '🎓' },
  { id: 'work', label: 'หมวดการงาน', emoji: '💼' },
  { id: 'finance', label: 'หมวดการเงิน', emoji: '💰' },
  { id: 'love', label: 'หมวดความรัก', emoji: '💖' },
  { id: 'health', label: 'หมวดสุขภาพ', emoji: '🌿' },
  { id: 'advice', label: 'คำแนะนำจากจิตเดิมแท้', emoji: '🧭' },
];

const CUSTOM_QUESTION_PLACEHOLDERS: Record<SingleFocusTopic, string> = {
  overview: 'เช่น เดือนนี้ชีวิตโดยรวมควรโฟกัสเรื่องอะไร หรือมีเหตุการณ์สำคัญใดรออยู่?',
  study: 'เช่น ผลสอบปลายภาคหรือการสอบชิงทุนครั้งนี้จะเป็นอย่างไร และควรเตรียมตัวด้านไหน?',
  work: 'เช่น โปรเจกต์ที่กำลังทำอยู่ หรือการเปลี่ยนงานใน 3 เดือนนี้จะมีแนวโน้มเป็นอย่างไร?',
  finance: 'เช่น การเงินที่รออยู่หรือการเจรจาธุรกิจ/ขายทรัพย์สินครั้งนี้จะมีผลลัพธ์อย่างไร?',
  love: 'เช่น คนที่กำลังคุยอยู่คิดอย่างไรกับเรา และความสัมพันธ์ช่วงนี้ควรวางใจแบบไหน?',
  health: 'เช่น สุขภาพกายและใจในช่วงนี้มีจุดไหนที่ควรดูแลพักผ่อนเป็นพิเศษหรือไม่?',
  advice: 'เช่น ในสถานการณ์ที่กำลังลังเลตอนนี้ จิตเดิมแท้ต้องการเตือนหรือแนะนำอะไร?',
};

const MAX_CUSTOM_QUESTION_LENGTH = 200;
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
  basicTrialDaysUsed = 1,
  isBasicTrialExpired = false,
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
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const [pickedCardId, setPickedCardId] = useState<number | null>(null);
  const [unlockedExtraDraw, setUnlockedExtraDraw] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const [vipSpecificModal, setVipSpecificModal] = useState<{
    categoryLabel: string;
    topicLabel: string;
    promptHint: string;
  } | null>(null);
  const shuffleIntervalRef = useRef<number | null>(null);

  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const isBasic = membershipTierId === 'basic';
  const hasBasicSpecificTrial = isBasic && !isBasicTrialExpired;
  const canUseSpecificQuestions = isVip || hasBasicSpecificTrial;
  const blockedByTrialEnd = membershipTierId === 'free' && isFreeTrialExpired && !unlockedExtraDraw;
  const needsExtraDraw = !isVip && !blockedByTrialEnd && freeCardsLeft <= 0 && !unlockedExtraDraw;

  // Clear specific/custom question if user loses specific-question permission (e.g. Basic 7-day trial ended)
  useEffect(() => {
    if (!canUseSpecificQuestions) {
      if (selectedSubTopicId !== null) setSelectedSubTopicId(null);
      if (customQuestion !== '') setCustomQuestion('');
    }
  }, [canUseSpecificQuestions, selectedSubTopicId, customQuestion]);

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
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ (ไม่ต้องกรอกข้อมูลเยอะ) เพื่อรับสิทธิ์เปิดไพ่จิตเดิมแท้ 1 ใบฟรีวันละ 1 ครั้ง ตลอด 7 วัน พร้อมแต้มต้อนรับ 300 แต้มค่ะ',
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
        'ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ เพื่อยืนยันบัญชีและรับแต้มต้อนรับ 300 แต้มค่ะ',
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

  const trimmedCustomQuestion = canUseSpecificQuestions ? customQuestion.trim() : '';

  const activeSubTopic =
    canUseSpecificQuestions && !trimmedCustomQuestion && activeCategoryDef && selectedSubTopicId
      ? activeCategoryDef.subTopics.find((st) => st.id === selectedSubTopicId) ?? null
      : null;

  const activeTopicDef =
    FOCUS_TOPICS.find((t) => t.id === focusTopic) ?? FOCUS_TOPICS[0];
  const activeFocusLabel = trimmedCustomQuestion
    ? `${activeTopicDef.label} · “${trimmedCustomQuestion}”`
    : activeSubTopic
      ? `${activeTopicDef.label} · ${activeSubTopic.label}`
      : activeTopicDef.label;

  const handleSelectMainCategory = (topicId: SingleFocusTopic) => {
    setFocusTopic(topicId);
    setSelectedSubTopicId(null);
    setCustomQuestion('');
  };

  const handleSelectSubTopic = (subTopicId: string | null) => {
    setSelectedSubTopicId(subTopicId);
    setCustomQuestion('');
  };

  const handleCustomQuestionChange = (value: string) => {
    const nextValue = value.slice(0, MAX_CUSTOM_QUESTION_LENGTH);
    setCustomQuestion(nextValue);
    if (nextValue.trim().length > 0 && selectedSubTopicId !== null) {
      setSelectedSubTopicId(null);
    }
  };

  return (
    <section
      id="single-card"
      className="theme-divination-alt scroll-mt-28 border-b-2 border-[#C7A6EC] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#A83BB6]">
              🃏 สำรับไพ่ปรัชญาและจิตวิทยา · ฐานข้อมูลเฉพาะไพ่ 99 ใบ (ใบที่ 1–99)
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
              ดวงไพ่จิตเดิมแท้ 99 ใบ — แบบ 1 ใบ
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[#4B4376]">
              เลือกหมวดหลักที่ต้องการถาม จากนั้นกด “สับไพ่” ให้ไพ่สลับซ้าย–ขวา แล้วกด “หยุด” เพื่อคลี่ไพ่ครบ 99 ใบ
              (11 แถว แถวละ 9 ใบ) และเลือกหยิบ 1 ใบเพื่อพลิกอ่านคำทำนายละเอียดครบทุกด้านค่ะ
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

        {/* Focus Main Category Selector for 1-Card Reading */}
        <div className="mt-6 rounded-2xl border border-[#DDD9F2] bg-[#F8F6FE] p-4 sm:p-5">
          <p className="text-sm font-bold text-[#3948B3]">
            ✨ เลือกหมวดหลักที่ต้องการเปิดไพ่ (สามารถสลับดูได้ทั้งก่อนและหลังเปิดไพ่):
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {FOCUS_TOPICS.map((topic) => {
              const active = focusTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => handleSelectMainCategory(topic.id)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                    active
                      ? 'prism-gradient-btn border-transparent text-white shadow-xs'
                      : 'border-[#DCD7F2] bg-white text-[#352C68] hover:border-[#2E98A6] hover:bg-[#EEF9FA]'
                  }`}
                >
                  <span aria-hidden="true">{topic.emoji}</span>
                  <span>{topic.label}</span>
                </button>
              );
            })}
          </div>

          {focusTopic === 'overview' && (
            <p className="mt-3.5 rounded-xl border border-[#E4DFF5] bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#554D80]">
              {isVip ? (
                <>
                  👑 สิทธิ์สมาชิก VIP ของคุณเปิดใช้งานแล้ว · กดเลือกหมวดหลักด้านบนเพื่อเลือก{' '}
                  <strong className="text-[#A83BB6]">คำถามแบบเฉพาะเจาะจง</strong> หรือพิมพ์คำถามเองได้ไม่จำกัดค่ะ
                </>
              ) : hasBasicSpecificTrial ? (
                <>
                  ✨ สมาชิกพื้นฐาน (ทดลองสิทธิ์คำถามเจาะจงและพิมพ์คำถามเอง 7 วัน — วันที่{' '}
                  <strong className="text-[#3948B3]">{basicTrialDaysUsed}/7</strong>) · เลือกหัวข้อเจาะจงหรือพิมพ์คำถามของคุณเองด้านล่างได้เลยค่ะ (หลังครบ 7 วัน อัปเกรดเป็น VIP เพื่อใช้ต่อไม่จำกัด)
                </>
              ) : isBasic ? (
                <>
                  💡 ครบสิทธิ์ทดลองคำถามเจาะจงและพิมพ์คำถามเอง 7 วันแล้วค่ะ · สมาชิกพื้นฐานยังคงเลือกเปิดไพ่ตาม{' '}
                  <strong className="text-[#3948B3]">หมวดหลัก</strong> ได้ทุกวัน หากต้องการเลือกคำถามเจาะจงหรือพิมพ์คำถามเพิ่มเติม กรุณาอัปเกรดเป็น{' '}
                  <strong className="text-[#A83BB6]">VIP ขึ้นไป</strong> ค่ะ
                </>
              ) : (
                <>
                  💡 สมาชิกฟรีทดลองเปิดไพ่ 1 ใบตามหมวดหลักได้ 7 วัน (คำทำนายละเอียดครบทุกด้านอยู่แล้วค่ะ) · ส่วน{' '}
                  <strong className="text-[#A83BB6]">คำถามแบบเฉพาะเจาะจงและช่องพิมพ์คำถามเอง</strong>{' '}
                  สงวนสิทธิ์สำหรับสมาชิก VIP ขึ้นไป (หรือทดลองใช้ 7 วันเมื่อสมัครสมาชิกพื้นฐาน) ค่ะ
                </>
              )}
            </p>
          )}

          {/* Specific Sub-Topics Selector: Unlocked for VIP+ & Basic (7-day trial), Locked after 7 days / Free */}
          {activeCategoryDef && (
            <div className="mt-4 border-t border-[#E4DFF5] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A83BB6]">
                  {canUseSpecificQuestions ? (
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#A83BB6]" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    คำถามแบบเฉพาะเจาะจงใน{activeCategoryDef.label} ({activeCategoryDef.subTopics.length} หัวข้อ)
                  </span>
                </p>
                {isVip ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#BCE4EA] bg-[#EEF9FA] px-2.5 py-1 text-[11px] font-bold text-[#14606E]">
                    <Crown className="h-3 w-3 text-[#D97706]" />
                    <span>สิทธิ์ VIP · แตะเลือกคำถามเจาะจงได้เลยค่ะ</span>
                  </span>
                ) : hasBasicSpecificTrial ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#3730A3]">
                    <Sparkles className="h-3 w-3 text-[#4F46E5]" />
                    <span>พื้นฐาน · ทดลองใช้ฟรี 7 วัน (วันที่ {basicTrialDaysUsed}/7)</span>
                  </span>
                ) : isBasic ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#F5D0FE] bg-[#FDF5FF] px-2.5 py-1 text-[11px] font-bold text-[#8E24AA]">
                    <Lock className="h-3 w-3 text-[#A83BB6]" />
                    <span>ครบ 7 วันแล้ว · อัปเกรด VIP เพื่อใช้ต่อ</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6C7F5] bg-[#FDF5FF] px-2.5 py-1 text-[11px] font-bold text-[#8E24AA]">
                    <Crown className="h-3 w-3 text-[#D97706]" />
                    <span>สำหรับสมาชิก VIP ขึ้นไป</span>
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#554D80]">
                {isVip
                  ? 'สิทธิ์สมาชิก VIP สามารถเลือกเปิดไพ่ 1 ใบแบบภาพรวมของหมวด เลือกคำถามแบบเฉพาะเจาะจง หรือพิมพ์คำถามเองได้ไม่จำกัดค่ะ'
                  : hasBasicSpecificTrial
                    ? `สมาชิกพื้นฐานได้รับสิทธิ์ทดลองเลือกคำถามเฉพาะเจาะจงและพิมพ์คำถามเองได้ 7 วัน (วันที่ ${basicTrialDaysUsed}/7) · หลังจากครบ 7 วันจะเลือกได้เฉพาะหมวดหลัก และอัปเกรดเป็น VIP เพื่อใช้ต่อได้ค่ะ`
                    : isBasic
                      ? 'ครบสิทธิ์ทดลองคำถามเจาะจง 7 วันสำหรับสมาชิกพื้นฐานแล้วค่ะ ตอนนี้สามารถเลือกดูภาพรวมหมวดหลักได้ตามปกติ หรืออัปเกรดเป็น VIP ขึ้นไปเพื่อปลดล็อกคำถามเจาะจงและพิมพ์คำถามเองค่ะ'
                      : 'สมาชิกฟรีสามารถเลือกหมวดหลักเพื่อเปิดไพ่ 1 ใบได้ตลอด 7 วัน (คำทำนายละเอียดครบทุกด้านอยู่แล้วค่ะ) · ส่วนการเลือกคำถามแบบเฉพาะเจาะจงสงวนสิทธิ์สำหรับสมาชิก VIP ขึ้นไปค่ะ'}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectSubTopic(null)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !activeSubTopic && !trimmedCustomQuestion
                      ? 'border-[#3948B3] bg-[#3948B3] text-white shadow-2xs'
                      : 'border-[#D5CEF0] bg-white text-[#352C68] hover:border-[#3948B3] hover:bg-[#F2F3FD]'
                  }`}
                >
                  <span aria-hidden="true">{activeTopicDef.emoji}</span>
                  <span>
                    ภาพรวม{activeCategoryDef.label}
                    {!activeSubTopic && !trimmedCustomQuestion ? ' (กำลังเลือก)' : ''}
                  </span>
                </button>

                {activeCategoryDef.subTopics.map((st) => {
                  const isSelected = activeSubTopic?.id === st.id;
                  if (canUseSpecificQuestions) {
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleSelectSubTopic(st.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                          isSelected
                            ? 'prism-gradient-btn border-transparent text-white shadow-xs'
                            : 'border-[#D8CCF2] bg-white text-[#3F2E75] hover:border-[#A83BB6] hover:bg-[#FAF2FE] hover:text-[#7E2296]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#FFE89E]" />
                        ) : (
                          <Sparkles className="h-3 w-3 shrink-0 text-[#A83BB6]" />
                        )}
                        <span>{st.label}</span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        setVipSpecificModal({
                          categoryLabel: activeCategoryDef.label,
                          topicLabel: st.label,
                          promptHint: st.promptHint,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#D1BFE8] bg-white/90 px-3 py-1.5 text-xs font-medium text-[#5A4D82] transition-colors hover:border-[#A83BB6] hover:bg-[#FAF2FE] hover:text-[#7E2296]"
                    >
                      <Lock className="h-3 w-3 shrink-0 text-[#A83BB6]" />
                      <span>{st.label}</span>
                    </button>
                  );
                })}
              </div>

              {canUseSpecificQuestions && activeSubTopic && (
                <div className="mt-3 rounded-xl border border-[#D8C5F5] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#382A6B]">
                  <p className="font-bold text-[#8E24AA]">
                    🎯 คำถามเจาะจงที่เลือก: “{activeSubTopic.label}”
                  </p>
                  <p className="mt-0.5 text-[#554D80]">{activeSubTopic.promptHint}</p>
                </div>
              )}
            </div>
          )}

          {/* Custom Free-Text Question Input (VIP+ unlimited, Basic 7-day trial, then locked to VIP+) */}
          <div className="mt-4 border-t border-[#E4DFF5] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="single-custom-question-input"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E2563]"
              >
                <PenLine className="h-3.5 w-3.5 shrink-0 text-[#A83BB6]" />
                <span>พิมพ์คำถามของคุณเองใน{activeTopicDef.label} (ตั้งจิตถามเฉพาะเรื่องได้ทุกหมวด)</span>
              </label>
              {isVip ? (
                <span className="text-[11px] font-medium tabular-nums text-[#6B6394]">
                  {customQuestion.length}/{MAX_CUSTOM_QUESTION_LENGTH} ตัวอักษร
                </span>
              ) : hasBasicSpecificTrial ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3730A3]">
                  <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5">
                    พื้นฐาน · ทดลองใช้ 7 วัน ({basicTrialDaysUsed}/7)
                  </span>
                  <span className="tabular-nums text-[#6B6394]">
                    {customQuestion.length}/{MAX_CUSTOM_QUESTION_LENGTH}
                  </span>
                </span>
              ) : isBasic ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6C7F5] bg-[#FDF5FF] px-2 py-0.5 text-[11px] font-bold text-[#8E24AA]">
                  <Lock className="h-3 w-3" />
                  <span>ครบ 7 วันแล้ว · อัปเกรด VIP</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6C7F5] bg-[#FDF5FF] px-2 py-0.5 text-[11px] font-bold text-[#8E24AA]">
                  <Lock className="h-3 w-3" />
                  <span>เฉพาะ VIP ขึ้นไป</span>
                </span>
              )}
            </div>

            {canUseSpecificQuestions ? (
              <div className="relative mt-2">
                <input
                  id="single-custom-question-input"
                  type="text"
                  value={customQuestion}
                  maxLength={MAX_CUSTOM_QUESTION_LENGTH}
                  onChange={(e) => handleCustomQuestionChange(e.target.value)}
                  placeholder={CUSTOM_QUESTION_PLACEHOLDERS[focusTopic]}
                  className="h-11 w-full rounded-xl border border-[#CFC6EE] bg-white pl-3.5 pr-10 text-sm text-[#1F1947] placeholder:text-[#8A82B0] transition-colors focus:border-[#A83BB6] focus:outline-none focus:ring-2 focus:ring-[#A83BB6]/20"
                />
                {customQuestion.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomQuestion('')}
                    aria-label="ล้างคำถามที่พิมพ์"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#6A6294] transition-colors hover:bg-[#F3EEFC] hover:text-[#1F1947]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                id="single-custom-question-input"
                onClick={() =>
                  setVipSpecificModal({
                    categoryLabel: activeTopicDef.label,
                    topicLabel: 'พิมพ์คำถามเฉพาะเจาะจงของคุณเอง',
                    promptHint: isBasic
                      ? `ครบสิทธิ์ทดลองพิมพ์คำถามเอง 7 วันสำหรับสมาชิกพื้นฐานแล้วค่ะ อัปเกรดเป็นสมาชิก VIP ขึ้นไปเพื่อตั้งจิตพิมพ์คำถามเองใน${activeTopicDef.label}ได้ไม่จำกัดค่ะ`
                      : `ตั้งจิตพิมพ์คำถามที่ต้องการรู้ใน${activeTopicDef.label}ด้วยตัวคุณเองได้ไม่จำกัดคำถาม (สิทธิ์สำหรับสมาชิก VIP ขึ้นไปค่ะ)`,
                  })
                }
                className="mt-2 flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#D1BFE8] bg-white/90 px-3.5 text-left text-xs text-[#6B6394] transition-colors hover:border-[#A83BB6] hover:bg-[#FAF2FE] hover:text-[#7E2296]"
              >
                <span className="truncate">{CUSTOM_QUESTION_PLACEHOLDERS[focusTopic]}</span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FDF3FF] px-2 py-1 text-[11px] font-bold text-[#8E24AA]">
                  <Crown className="h-3 w-3 text-[#D97706]" />
                  <span>{isBasic ? 'อัปเกรด VIP' : 'ปลดล็อก VIP'}</span>
                </span>
              </button>
            )}

            {canUseSpecificQuestions && trimmedCustomQuestion && (
              <div className="mt-2.5 flex items-start justify-between gap-2 rounded-xl border border-[#D8C5F5] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#382A6B]">
                <div>
                  <p className="font-bold text-[#8E24AA]">
                    ✍️ คำถามที่คุณตั้งจิตถามเอง ({activeTopicDef.label}):
                  </p>
                  <p className="mt-0.5 font-medium text-[#1F1947]">“{trimmedCustomQuestion}”</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomQuestion('')}
                  className="shrink-0 rounded-lg border border-[#E2DAF5] px-2 py-1 text-[11px] font-semibold text-[#554D80] hover:bg-[#F5F2FC]"
                >
                  ล้างข้อความ
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quota & Trial Status Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5F4] bg-[#F5F8FD] px-4 py-3 text-xs text-[#3C3568]">
          <div>
            {requiresGuestRegistration ? (
              <span className="font-semibold text-[#3948B3]">
                ล็อกอินสมาชิกฟรีด้วยเบอร์โทรศัพท์ · รับสิทธิ์เปิดไพ่ 1 ใบฟรีวันละ 1 ครั้ง (7 วันหลังลงทะเบียน) + 300 แต้ม
              </span>
            ) : isVip ? (
              <span className="font-semibold text-[#186A76]">
                👑 สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 1 ใบไม่จำกัดครั้ง พร้อมเลือกหมวดและคำถามแบบเฉพาะเจาะจงได้ทันที
              </span>
            ) : blockedByTrialEnd ? (
              <span className="font-semibold text-[#92400E]">
                ครบสิทธิ์สมาชิกฟรี 7 วันหลังลงทะเบียนแล้ว · สมัครสมาชิกเพื่อเปิดต่อ หรือใช้ {EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง
              </span>
            ) : unlockedExtraDraw ? (
              <span className="font-semibold text-[#186A76]">
                ✨ แลก {EXTRA_CARD_POINTS_COST} แต้มสำเร็จ! สามารถสับและเลือกหยิบไพ่เพิ่มได้ 1 ใบด้านล่างค่ะ
              </span>
            ) : membershipTierId === 'basic' ? (
              <span>
                สมาชิกพื้นฐาน (99 บ./เดือน): เปิดไพ่ฟรีวันละ 1 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#3948B3]">{freeCardsLeft} ครั้ง</strong> · เปิดเพิ่มใช้{' '}
                <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ใบ</strong>)
              </span>
            ) : (
              <span>
                สมาชิกฟรี (7 วันหลังลงทะเบียน — วันที่ <strong className="text-[#3948B3]">{freeTrialDaysUsed}/7</strong>): เปิดฟรีวันละ 1 ครั้ง (วันนี้คงเหลือ{' '}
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
              ขอบคุณที่ร่วมฝึกสติกับไพ่จิตเดิมแท้ตลอด 7 วัน คุณสามารถสมัครสมาชิกพื้นฐาน (<strong>99 บาท/เดือน</strong>) หรือ VIP (<strong>999 บาท/เดือน</strong>) หรือใช้ <strong>{EXTRA_CARD_POINTS_COST} แต้ม/ครั้ง</strong> เพื่อเปิดไพ่ต่อได้ทันที (คงเหลือ{' '}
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
                  <span>อัปเกรด VIP 999 บ. (เปิดไม่จำกัด)</span>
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
              promptLabel={`โหมดเปิดไพ่ 1 ใบ · หมวดที่เลือก: ${activeFocusLabel}`}
              onStartShuffle={handleStartShuffle}
              onStopShuffle={handleStopShuffle}
              onPickCard={handlePickCard}
              onResetDeck={handleResetDeck}
            />
          </div>
        )}

        {/* Revealed Single Card Reading with 3D Flip + Beautiful Formatted Content & Matching Emojis */}
        {pickedCard && (
          <div className="mt-8 rounded-2xl border border-[#D4D0EE] bg-gradient-to-b from-[#FAF8FE] to-[#F2FAFB] p-5 sm:p-8">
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
                    🃏 ไพ่จิตเดิมแท้ใบที่ {pickedCard.id} จาก 99 ใบ
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-[#1F1947]">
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
                  <div className="flex items-center gap-2 text-base font-bold text-[#2E2563]">
                    <BookOpenText className="h-5 w-5 shrink-0 text-[#248999]" />
                    <h4>
                      {activeTopicDef.emoji} สรุปคำทำนายฉบับเข้าใจง่าย · {activeFocusLabel}
                    </h4>
                  </div>

                  <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-[#EAE4F8] bg-white/90 p-4">
                      <p className="text-[15px] leading-[1.85] text-[#2A2352]">
                        🔮 ไพ่จิตเดิมแท้ที่คุณหยิบได้คือ{' '}
                        <strong className="text-[#1F1947]">
                          ใบที่ {pickedCard.id} “{pickedCard.thaiName}” ({pickedCard.englishName})
                        </strong>{' '}
                        สะท้อนพลังงานและอารมณ์หลักของสถานการณ์นี้ว่า:
                      </p>
                      <div className="mt-2.5 border-l-3 border-[#C7A6EC] pl-3.5">
                        <FormattedMoodLines mood={pickedCard.mood} />
                      </div>
                    </div>

                    {focusTopic === 'overview' ? (
                      <div className="space-y-3.5">
                        <div className="rounded-xl border border-[#E5E2F5] bg-white p-4">
                          {trimmedCustomQuestion && (
                            <div className="mb-3 rounded-xl border border-[#E5CCF5] bg-[#FDF7FF] px-3.5 py-2.5">
                              <p className="text-xs font-bold text-[#8E24AA]">
                                ✍️ คำถามที่คุณตั้งจิตถามเอง: “{trimmedCustomQuestion}”
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-[#554D80]">
                                อ่านคำตอบของคำถามนี้ผ่านแก่นความหมายและคำแนะนำจากไพ่จิตเดิมแท้ด้านล่างค่ะ
                              </p>
                            </div>
                          )}
                          <p className="mb-2 text-sm font-bold text-[#3948B3]">
                            {ORACLE_ASPECT_EMOJI.meaning} แก่นความหมายสำคัญของหน้าไพ่
                          </p>
                          <FormattedOracleText text={pickedCard.cardMeaning} aspect="meaning" />
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#DCE0F7] bg-white p-4">
                        {trimmedCustomQuestion ? (
                          <div className="mb-3 rounded-xl border border-[#E5CCF5] bg-[#FDF7FF] px-3.5 py-2.5">
                            <p className="text-xs font-bold text-[#8E24AA]">
                              ✍️ คำถามที่คุณตั้งจิตถามเอง: “{trimmedCustomQuestion}”
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#554D80]">
                              อ่านคำตอบเฉพาะเรื่องนี้ผ่านพลังงานของ{activeTopicDef.label}และคำแนะนำจากไพ่จิตเดิมแท้ค่ะ
                            </p>
                          </div>
                        ) : (
                          activeSubTopic && (
                            <div className="mb-3 rounded-xl border border-[#E5CCF5] bg-[#FDF7FF] px-3.5 py-2.5">
                              <p className="text-xs font-bold text-[#8E24AA]">
                                🎯 คำถามเฉพาะเจาะจงที่คุณตั้งจิตถาม: “{activeSubTopic.label}”
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-[#554D80]">
                                {activeSubTopic.promptHint}
                              </p>
                            </div>
                          )
                        )}
                        <p className="mb-2.5 text-sm font-bold text-[#3948B3]">
                          {activeTopicDef.emoji} คำทำนายเน้นด้าน{activeFocusLabel}
                        </p>
                        <FormattedOracleText
                          text={getCardReadingByCategory(pickedCard, focusTopic)}
                          aspect={focusTopic}
                        />
                      </div>
                    )}

                    {focusTopic !== 'advice' && (
                      <div className="rounded-xl border border-[#BEE3EA] bg-[#EEF9FB] p-4 sm:p-5">
                        <p className="mb-2 text-sm font-bold text-[#145866]">
                          🧭 แนวทางที่จิตเดิมแท้แนะนำให้คุณนำไปปรับใช้
                        </p>
                        <FormattedOracleText
                          text={pickedCard.readings.advice}
                          aspect="advice"
                          className="text-[#184B56]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Full Original Card Meaning, Mood & Symbolism (Un-abridged & Airy) */}
                <div className="rounded-2xl border border-[#DCD7F2] bg-white p-5 sm:p-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#F1E6F9] bg-[#FDF9FF] p-4">
                      <p className="mb-2 text-sm font-bold text-[#A83BB6]">
                        🌙 อารมณ์ของภาพ
                      </p>
                      <FormattedMoodLines mood={pickedCard.mood} />
                    </div>
                    <div className="rounded-xl border border-[#E4E8FA] bg-[#F8F9FF] p-4">
                      <p className="mb-2 text-sm font-bold text-[#3948B3]">
                        🃏 ความหมายหลักของหน้าไพ่
                      </p>
                      <FormattedOracleText text={pickedCard.cardMeaning} aspect="meaning" />
                    </div>
                  </div>
                  <div className="mt-5 border-t border-[#ECE9F8] pt-5">
                    <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#248999]">
                      {showIcons && <Eye className="h-4 w-4" />}
                      <span>🔍 รายละเอียดสัญลักษณ์บนหน้าไพ่</span>
                    </div>
                    <FormattedSymbolList visualDescription={pickedCard.visualDescription} />
                  </div>
                </div>

                {/* Full Aspect Readings + Advice (Scannable & Richly Spaced) */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div
                    className={`rounded-2xl border bg-white p-5 ${
                      focusTopic === 'work' || focusTopic === 'study'
                        ? 'border-[#3948B3] ring-2 ring-[#3948B3]/20'
                        : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-2 text-base font-bold text-[#2A225A]">
                      {showIcons &&
                        (focusTopic === 'study' ? (
                          <GraduationCap className="h-4 w-4 text-[#3948B3]" />
                        ) : (
                          <Briefcase className="h-4 w-4 text-[#3948B3]" />
                        ))}
                      <h4>
                        {focusTopic === 'study'
                          ? '🎓 การเรียน / การศึกษา'
                          : '💼 การงาน / การเรียน'}
                      </h4>
                    </div>
                    <FormattedOracleText
                      text={
                        focusTopic === 'study'
                          ? getCardReadingByCategory(pickedCard, 'study')
                          : pickedCard.readings.work
                      }
                      aspect={focusTopic === 'study' ? 'study' : 'work'}
                      className="text-[#352E60]"
                    />
                  </div>

                  <div
                    className={`rounded-2xl border bg-white p-5 ${
                      focusTopic === 'finance'
                        ? 'border-[#2E98A6] ring-2 ring-[#2E98A6]/20'
                        : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-2 text-base font-bold text-[#2A225A]">
                      {showIcons && <Coins className="h-4 w-4 text-[#248999]" />}
                      <h4>💰 การเงิน</h4>
                    </div>
                    <FormattedOracleText
                      text={pickedCard.readings.finance}
                      aspect="finance"
                      className="text-[#352E60]"
                    />
                  </div>

                  <div
                    className={`rounded-2xl border bg-white p-5 ${
                      focusTopic === 'love'
                        ? 'border-[#A83BB6] ring-2 ring-[#A83BB6]/20'
                        : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-2 text-base font-bold text-[#2A225A]">
                      {showIcons && <Heart className="h-4 w-4 text-[#A83BB6]" />}
                      <h4>💖 ความรัก</h4>
                    </div>
                    <FormattedOracleText
                      text={pickedCard.readings.love}
                      aspect="love"
                      className="text-[#352E60]"
                    />
                  </div>

                  <div
                    className={`rounded-2xl border bg-white p-5 ${
                      focusTopic === 'health'
                        ? 'border-[#2E98A6] ring-2 ring-[#2E98A6]/20'
                        : 'border-[#DCD7F2]'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-2 text-base font-bold text-[#2A225A]">
                      {showIcons && <HeartPulse className="h-4 w-4 text-[#248999]" />}
                      <h4>🌿 สุขภาพ</h4>
                    </div>
                    <FormattedOracleText
                      text={pickedCard.readings.health}
                      aspect="health"
                      className="text-[#352E60]"
                    />
                  </div>

                  <div
                    className={`rounded-2xl border bg-[#F6F5FD] p-5 sm:col-span-2 ${
                      focusTopic === 'advice'
                        ? 'border-[#5846B4] ring-2 ring-[#5846B4]/20'
                        : 'border-[#CFC9EC]'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-2 text-base font-bold text-[#2A225A]">
                      {showIcons && <Compass className="h-4 w-4 text-[#5846B4]" />}
                      <h4>🧭 คำแนะนำจากจิตเดิมแท้</h4>
                    </div>
                    <FormattedOracleText
                      text={pickedCard.readings.advice}
                      aspect="advice"
                      className="text-[#2B2457]"
                    />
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

      {/* Modal Popup: Specific Question Gating for Free & Basic 99 (VIP+ Required) */}
      {vipSpecificModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="single-vip-specific-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140E30]/65 p-4 backdrop-blur-xs"
          onClick={() => setVipSpecificModal(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-[#D7C4F3] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setVipSpecificModal(null)}
              aria-label="ปิดหน้าต่าง"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#6A6294] transition-colors hover:bg-[#F3EEFC] hover:text-[#1F1947]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="prism-dark-surface mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-[#FCE8A6] shadow-md">
              <Crown className="h-7 w-7" />
            </div>

            <div className="mt-4 text-center">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#FDF3FF] px-3 py-1 text-xs font-bold text-[#9C27B0]">
                <Lock className="h-3 w-3" />
                <span>{isBasic ? 'ครบสิทธิ์ทดลอง 7 วัน · อัปเกรด VIP' : 'สำหรับสมาชิก VIP ขึ้นไป'}</span>
              </span>
              <h3
                id="single-vip-specific-title"
                className="mt-2.5 text-lg font-bold text-[#1F1947]"
              >
                {isBasic
                  ? 'ครบสิทธิ์ทดลอง 7 วันแล้ว · อัปเกรดเป็น VIP เพื่อใช้ต่อค่ะ'
                  : 'คำถามเฉพาะเจาะจงและพิมพ์คำถามเอง สำหรับสมาชิก VIP ขึ้นไปค่ะ'}
              </h3>
            </div>

            <div className="mt-4 rounded-xl border border-[#E6DCF7] bg-[#FAF7FF] px-4 py-3 text-left">
              <p className="text-xs font-bold text-[#A83BB6]">
                หัวข้อเจาะจงที่คุณสนใจ ({vipSpecificModal.categoryLabel}):
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#1F1947]">
                ✨ “{vipSpecificModal.topicLabel}”
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#554D80]">
                {vipSpecificModal.promptHint}
              </p>
            </div>

            <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#3C3568]">
              {isBasic ? (
                <p>
                  👑 สิทธิ์ทดลองเลือกคำถามเฉพาะเจาะจงและพิมพ์คำถามเพิ่มเติม 7 วันสำหรับสมาชิกพื้นฐานครบกำหนดแล้วค่ะ กรุณาอัปเกรดเป็น{' '}
                  <strong className="text-[#1F1947]">
                    สมาชิก VIP ขึ้นไป (เริ่มต้น 999 บ./เดือน)
                  </strong>{' '}
                  เพื่อใช้งานต่อได้ไม่จำกัดค่ะ
                </p>
              ) : (
                <p>
                  👑 การเลือกคำถามแบบเฉพาะเจาะจงรายหัวข้อและการพิมพ์คำถามเพิ่มเติมเอง (ทั้งโหมดเปิดไพ่ 1 ใบ และ 3 ใบ) สงวนสิทธิ์เฉพาะ{' '}
                  <strong className="text-[#1F1947]">
                    สมาชิก VIP ขึ้นไป (เริ่มต้น 999 บ./เดือน)
                  </strong>{' '}
                  ค่ะ
                </p>
              )}
              <p className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] px-3.5 py-2.5 text-xs leading-relaxed text-[#18525E]">
                🃏 สำหรับสมาชิกพื้นฐานและสมาชิกฟรี สามารถเลือกดูตาม <strong>หมวดหลัก</strong> เพื่อเปิดไพ่ 1 ใบได้ตามปกติ ซึ่งคำทำนายของเรามีความละเอียดครบทุกด้านอยู่แล้วค่ะ ✨
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {onUpgradeClick && (
                <button
                  type="button"
                  onClick={() => {
                    setVipSpecificModal(null);
                    onUpgradeClick();
                  }}
                  className="prism-gradient-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold text-white"
                >
                  <Crown className="h-4 w-4 text-[#FCE8A6]" />
                  <span>อัปเกรดสมาชิก VIP (999 บ./เดือน)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setVipSpecificModal(null)}
                className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#D6D0EE] bg-[#F8F6FE] px-4 text-xs font-semibold text-[#3C3568] transition-colors hover:bg-[#EFEBFB]"
              >
                เข้าใจแล้ว · เปิดไพ่ 1 ใบตามหมวดหลักต่อ
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
