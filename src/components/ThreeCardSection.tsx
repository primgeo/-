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
  QuestionSubTopic,
} from '../data/divinationQuestions';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { playCardFlipReveal, playCardShuffleRiffle } from '../services/soundEffects';
import { MembershipTier, OracleCard, ThreeCardCategory } from '../types/jitdermtae';
import {
  FormattedMoodLines,
  FormattedOracleText,
  FormattedSymbolList,
  ORACLE_ASPECT_EMOJI,
} from '../utils/formatOracleReading';
import { DeckPhase, FlippingOracleCard, OracleDeckStage } from './OracleDeckStage';

interface ThreeCardSectionProps {
  /** STRICT ISOLATION: receives ONLY Oracle Cards 1–99 */
  cards: OracleCard[];
  customImages: Record<number, string>;
  customCardBackUrl?: string;
  showIcons?: boolean;
  membershipTierId?: MembershipTier['id'];
  basicThreeCardsLeft?: number;
  basicThreeCardTrialDaysUsed?: number;
  isBasicThreeCardTrialExpired?: boolean;
  points?: number;
  onThreeCardsCompleted?: (category: ThreeCardCategory, drawn: OracleCard[]) => void;
  onSpendPointsForThreeCards?: () => boolean;
  onUpgradeClick?: () => void;
  onRequestReview?: (readingType: string) => void;
  onShareReading?: (payload: {
    cards: [OracleCard, OracleCard, OracleCard];
    categoryLabel: string;
    topicLabel: string;
    readingField: ThreeCardCategory;
  }) => void;
}

interface CategoryMeta {
  id: ThreeCardCategory;
  label: string;
  emoji: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  subTopics: QuestionSubTopic[];
}

const THREE_CARD_POINTS_COST = 100;
const MAX_CUSTOM_QUESTION_LENGTH = 200;

const CUSTOM_QUESTION_PLACEHOLDERS: Record<ThreeCardCategory, string> = {
  study: 'เช่น ผลสอบหรือการเรียนต่อที่ตั้งใจไว้จะมีพัฒนาการจากอดีตถึงอนาคตอย่างไร?',
  work: 'เช่น งานที่ทำอยู่หรือโอกาสเปลี่ยนงานใหม่ในช่วง 3 เดือนข้างหน้าจะเป็นอย่างไร?',
  finance: 'เช่น รายรับ โชคลาภ หรือการเจรจา/ขายทรัพย์สินที่วางแผนไว้จะมีแนวโน้มอย่างไร?',
  love: 'เช่น ความสัมพันธ์กับคนที่นึกถึงในใจมีที่มาเป็นอย่างไร และอนาคตจะพัฒนาไปทางไหน?',
  health: 'เช่น สภาวะกายและใจในตอนนี้มีต้นเหตุจากอะไร และควรดูแลฟื้นฟูอย่างไรในอนาคต?',
  advice: 'เช่น เรื่องที่กำลังติดค้างในใจตอนนี้ จิตเดิมแท้ต้องการสื่อสารและแนะนำแนวทางใด?',
};

const CATEGORY_ICONS: Record<ThreeCardCategory, React.FC<{ className?: string }>> = {
  study: GraduationCap,
  work: Briefcase,
  finance: Coins,
  love: Heart,
  health: HeartPulse,
  advice: Compass,
};

const CATEGORIES: CategoryMeta[] = DIVINATION_QUESTION_CATEGORIES.map((cat) => ({
  ...cat,
  emoji: ORACLE_ASPECT_EMOJI[cat.id] ?? '✨',
  icon: CATEGORY_ICONS[cat.id],
}));

const POSITION_META = [
  {
    short: 'อดีต',
    emoji: '🕰️',
    title: '🕰️ ใบที่ 1 · อดีต (รากฐานและเหตุการณ์ที่ผ่านมา)',
    accentText: 'text-[#A83BB6]',
    accentBorder: 'border-[#DFB8E8]',
    accentBg: 'bg-[#FCF5FE]',
  },
  {
    short: 'ปัจจุบัน',
    emoji: '✨',
    title: '✨ ใบที่ 2 · ปัจจุบัน (สถานการณ์และความรู้สึกตอนนี้)',
    accentText: 'text-[#3948B3]',
    accentBorder: 'border-[#BDC5F0]',
    accentBg: 'bg-[#F4F6FE]',
  },
  {
    short: 'อนาคต',
    emoji: '🌅',
    title: '🌅 ใบที่ 3 · อนาคต (แนวโน้มทิศทางและผลลัพธ์ที่จะเกิดขึ้น)',
    accentText: 'text-[#1E7C8B]',
    accentBorder: 'border-[#A7DCE3]',
    accentBg: 'bg-[#EFFAFB]',
  },
];

function shuffleCardIds(deck: OracleCard[]): number[] {
  const copy = deck.map((c) => c.id);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ThreeCardSection: React.FC<ThreeCardSectionProps> = ({
  cards,
  customImages,
  customCardBackUrl,
  showIcons = true,
  membershipTierId = 'free',
  basicThreeCardsLeft = 3,
  basicThreeCardTrialDaysUsed = 1,
  isBasicThreeCardTrialExpired = false,
  points = 0,
  onThreeCardsCompleted,
  onSpendPointsForThreeCards,
  onUpgradeClick,
  onRequestReview,
  onShareReading,
}) => {
  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const isBasic = membershipTierId === 'basic';
  const isFree = membershipTierId === 'free';
  const hasBasicSpecificTrial = isBasic && !isBasicThreeCardTrialExpired;
  const canUseSpecificQuestions = isVip || hasBasicSpecificTrial;

  const [selectedCategory, setSelectedCategory] = useState<ThreeCardCategory | null>('work');
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<string>(() =>
    isVip ? (CATEGORIES.find((c) => c.id === 'work')?.subTopics[0]?.id ?? '') : '',
  );
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const [shuffledIds, setShuffledIds] = useState<number[]>(() => shuffleCardIds(cards));
  const [deckPhase, setDeckPhase] = useState<DeckPhase>('idle');
  const [drawnCardIds, setDrawnCardIds] = useState<number[]>([]);
  const [unlockedSession, setUnlockedSession] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const [vipSpecificModal, setVipSpecificModal] = useState<{
    categoryLabel: string;
    topicLabel: string;
    promptHint: string;
  } | null>(null);
  const shuffleIntervalRef = useRef<number | null>(null);

  // Ensure users without specific-question access stay on category overview
  useEffect(() => {
    if (!canUseSpecificQuestions && selectedSubTopicId !== '') {
      setSelectedSubTopicId('');
    }
    if (!canUseSpecificQuestions && customQuestion !== '') {
      setCustomQuestion('');
    }
  }, [canUseSpecificQuestions, selectedSubTopicId, customQuestion]);

  const hasFreeThreeCardRight =
    isVip || (isBasic && !isBasicThreeCardTrialExpired && basicThreeCardsLeft > 0);
  const requiresUnlock = !hasFreeThreeCardRight && !unlockedSession;

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const orderedCards = useMemo(
    () =>
      shuffledIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c)),
    [shuffledIds, cardMap],
  );

  // Derive live drawnCards so edits reflect immediately
  const drawnCards = useMemo(
    () =>
      drawnCardIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c)),
    [drawnCardIds, cardMap],
  );

  const activeCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory) ?? null;
  const trimmedCustomQuestion = canUseSpecificQuestions ? customQuestion.trim() : '';
  const activeSubTopic =
    canUseSpecificQuestions && !trimmedCustomQuestion && selectedSubTopicId
      ? (activeCategoryMeta?.subTopics.find((st) => st.id === selectedSubTopicId) ?? null)
      : null;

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

  const handleSelectCategory = (cat: ThreeCardCategory) => {
    stopShuffleTimer();
    const meta = CATEGORIES.find((c) => c.id === cat);
    setSelectedCategory(cat);
    setSelectedSubTopicId(isVip ? (meta?.subTopics[0]?.id ?? '') : '');
    setCustomQuestion('');
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
  };

  const handleSelectSubTopic = (subTopicId: string, topic?: QuestionSubTopic) => {
    if (subTopicId !== '' && !canUseSpecificQuestions) {
      setVipSpecificModal({
        categoryLabel: activeCategoryMeta?.label ?? 'หมวดคำถาม',
        topicLabel: topic?.label ?? 'คำถามแบบเจาะจง',
        promptHint:
          topic?.promptHint ??
          'เจาะลึกคำตอบแบบเฉพาะเจาะจงผ่านไพ่จิตเดิมแท้ 3 ใบ (อดีต · ปัจจุบัน · อนาคต)',
      });
      return;
    }
    stopShuffleTimer();
    setSelectedSubTopicId(subTopicId);
    setCustomQuestion('');
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
  };

  const handleCustomQuestionChange = (value: string) => {
    const nextValue = value.slice(0, MAX_CUSTOM_QUESTION_LENGTH);
    setCustomQuestion(nextValue);
    if (nextValue.trim().length > 0 && selectedSubTopicId !== '') {
      setSelectedSubTopicId('');
    }
  };

  const handleUnlockWithPoints = () => {
    if (!onSpendPointsForThreeCards) return;
    const ok = onSpendPointsForThreeCards();
    if (!ok) {
      setQuotaAlert(
        'แต้มสะสมไม่เพียงพอ (ต้องใช้ 100 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ',
      );
      return;
    }
    stopShuffleTimer();
    setUnlockedSession(true);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
  };

  const finishThreeCardSession = (cat: ThreeCardCategory, trioCards: OracleCard[]) => {
    if (unlockedSession) {
      setUnlockedSession(false);
    } else {
      onThreeCardsCompleted?.(cat, trioCards);
    }
  };

  const handleStartShuffle = () => {
    if (!selectedCategory) return;
    if (requiresUnlock) {
      setQuotaAlert(
        'กรุณากด “ใช้ 100 แต้ม เปิดไพ่ 3 ใบ” หรือสมัครสมาชิกพื้นฐาน/VIP เพื่อเปิดไพ่ 3 ใบค่ะ',
      );
      return;
    }
    stopShuffleTimer();
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setDeckPhase('shuffling');
    setShuffledIds(shuffleCardIds(cards));
    shuffleIntervalRef.current = window.setInterval(() => {
      setShuffledIds(shuffleCardIds(cards));
    }, 280);
  };

  const handleStopShuffle = () => {
    stopShuffleTimer();
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('spread');
  };

  const handleResetDeck = () => {
    stopShuffleTimer();
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
  };

  const handleQuickDrawThree = () => {
    if (!selectedCategory) return;
    if (requiresUnlock) {
      setQuotaAlert(
        'กรุณากด “ใช้ 100 แต้ม เปิดไพ่ 3 ใบ” หรืออัปเกรดสมาชิก VIP เพื่อเปิดไพ่ 3 ใบไม่จำกัดค่ะ',
      );
      return;
    }
    stopShuffleTimer();
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setDeckPhase('shuffling');
    playCardShuffleRiffle();
    window.setTimeout(() => playCardShuffleRiffle(), 260);
    window.setTimeout(() => {
      const freshIds = shuffleCardIds(cards);
      const trioIds = freshIds.slice(0, 3);
      const trioCards = trioIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c));
      setShuffledIds(freshIds);
      setDrawnCardIds(trioIds);
      setDeckPhase('spread');
      playCardFlipReveal(0);
      window.setTimeout(() => playCardFlipReveal(1), 180);
      window.setTimeout(() => playCardFlipReveal(2), 360);
      finishThreeCardSession(selectedCategory, trioCards);
    }, 650);
  };

  const handlePickSlotCard = (card: OracleCard) => {
    if (!selectedCategory || deckPhase !== 'spread') return;
    if (requiresUnlock) {
      setQuotaAlert(
        'กรุณากด “ใช้ 100 แต้ม เปิดไพ่ 3 ใบ” หรืออัปเกรดสมาชิก VIP เพื่อเปิดไพ่ 3 ใบค่ะ',
      );
      return;
    }
    if (drawnCardIds.length >= 3) return;
    if (drawnCardIds.includes(card.id)) return;

    const nextIds = [...drawnCardIds, card.id];
    setDrawnCardIds(nextIds);
    if (nextIds.length === 3) {
      const nextCards = nextIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c));
      finishThreeCardSession(selectedCategory, nextCards);
    }
  };

  const readingField: ThreeCardCategory =
    activeSubTopic?.readingFieldOverride ?? activeCategoryMeta?.id ?? 'work';

  const topicHeadingLabel = trimmedCustomQuestion
    ? trimmedCustomQuestion
    : activeSubTopic
      ? activeSubTopic.label
      : activeCategoryMeta
        ? `ภาพรวม${activeCategoryMeta.label}`
        : 'ภาพรวมชีวิต';

  return (
    <section
      id="three-cards"
      className="theme-divination scroll-mt-28 border-b-2 border-[#A9B5F0] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#3948B3]">
            🔮 อ่านพลังงานเจาะลึก 3 ตำแหน่ง (อดีต · ปัจจุบัน · อนาคต) · ฐานข้อมูลไพ่จิตเดิมแท้ 99 ใบ
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            สุ่มไพ่ 3 ใบ — อดีต ปัจจุบัน อนาคต
          </h2>
          <p className="mt-2 text-base leading-relaxed text-[#4B4376]">
            เลือกหมวดหลัก (และเลือกหัวข้อคำถามแบบเจาะจงได้สำหรับสมาชิก VIP ขึ้นไป) จากนั้นกด “สับไพ่” และกด “หยุด”
            เพื่อคลี่ไพ่ 99 ใบ เลือกหยิบให้ครบ 3 ใบตามลำดับ อดีต → ปัจจุบัน → อนาคต เพื่ออ่านคำทำนายฉบับเต็มค่ะ
          </p>
        </div>

        {/* Quota & Membership Status Strip for 3-Card Mode */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5F4] bg-white px-4 py-3 text-xs text-[#3C3568]">
          <div>
            {isVip ? (
              <span className="font-semibold text-[#186A76]">
                👑 สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 3 ใบ พร้อมเลือกคำถามแบบเจาะจงได้ไม่จำกัดคำถามค่ะ
              </span>
            ) : unlockedSession ? (
              <span className="font-semibold text-[#186A76]">
                ✨ แลก {THREE_CARD_POINTS_COST} แต้มสำเร็จ! สับไพ่และเปิดไพ่ 3 ใบในหมวดที่เลือกได้เลยค่ะ
              </span>
            ) : isBasic && !isBasicThreeCardTrialExpired ? (
              <span>
                สมาชิกพื้นฐาน 99 บ. (ทดลอง 3 ใบ + คำถามเจาะจง/พิมพ์ถามเองฟรี 7 วัน — วันที่{' '}
                <strong className="text-[#3948B3]">{basicThreeCardTrialDaysUsed}/7</strong>): วันนี้คงเหลือ{' '}
                <strong className="text-[#3948B3]">{basicThreeCardsLeft} ครั้ง</strong> · หลังครบ 7 วันอัปเกรด{' '}
                <strong className="text-[#A83BB6]">VIP ขึ้นไป</strong> เพื่อใช้ต่อไม่จำกัด
              </span>
            ) : isBasic && isBasicThreeCardTrialExpired ? (
              <span className="font-semibold text-[#92400E]">
                สมาชิกพื้นฐาน: ครบสิทธิ์ทดลองเปิดไพ่ 3 ใบและคำถามเจาะจง/พิมพ์ถามเอง 7 วันแล้ว · สมัคร VIP เพื่อใช้ต่อไม่จำกัด หรือใช้ {THREE_CARD_POINTS_COST} แต้ม/ครั้งสำหรับภาพรวมหมวด
              </span>
            ) : (
              <span>
                โหมดไพ่ 3 ใบ: สมาชิกพื้นฐาน 99 บ. (เปิดภาพรวมหมวดฟรีวันละ 3 ครั้ง นาน 7 วัน) ·{' '}
                <strong className="text-[#A83BB6]">VIP 999 บ. ปลดล็อกคำถามเจาะจงไม่จำกัด</strong> · หรือใช้{' '}
                <strong className="text-[#3948B3]">{THREE_CARD_POINTS_COST} แต้ม/ครั้ง</strong>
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
              <span>{isFree ? 'ดูแพ็กเกจพื้นฐาน 99 บ. / VIP' : 'อัปเกรด VIP ปลดล็อกเจาะจง'}</span>
            </button>
          )}
        </div>

        {/* Step 1: Main Category Selector Cards */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all duration-150 ${
                  isSelected
                    ? 'prism-dark-surface border-transparent text-white shadow-md'
                    : 'border-[#DCD7F2] bg-white text-[#1F1947] hover:border-[#8FD4DD] hover:bg-[#F4FBFC]'
                }`}
              >
                {showIcons && (
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      isSelected ? 'bg-white/15 text-[#9EE8F0]' : 'bg-[#F2EEFC] text-[#5846B4]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span aria-hidden="true">{cat.emoji}</span>
                    <span className="font-display text-sm font-semibold">{cat.label}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isSelected ? 'text-[#B4EEF4]' : 'text-[#6A6294]'
                      }`}
                    >
                      ({cat.subTopics.length} หัวข้อ)
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-xs leading-relaxed ${
                      isSelected ? 'text-white/85' : 'text-[#554D80]'
                    }`}
                  >
                    {cat.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step 2: Specific Sub-Topic Selector for Chosen Category (VIP Exclusive for Specific Sub-Topics) */}
        {activeCategoryMeta && (
          <div className="mt-5 rounded-2xl border border-[#D8D4F0] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#A83BB6]">
                  ขั้นตอนที่ 2 · เลือกหัวข้อคำถามใน{activeCategoryMeta.label}
                </p>
                {trimmedCustomQuestion ? (
                  <p className="mt-1 text-xs leading-relaxed text-[#4B4376]">
                    ✍️ คำถามที่ตั้งจิตถามเอง: “<strong className="text-[#1F1947]">{trimmedCustomQuestion}</strong>” — อ่านคำตอบผ่านไพ่ 3 ใบ (อดีต · ปัจจุบัน · อนาคต)
                  </p>
                ) : activeSubTopic ? (
                  <p className="mt-1 text-xs leading-relaxed text-[#4B4376]">
                    ✨ เจาะลึกเรื่อง “<strong className="text-[#1F1947]">{activeSubTopic.label}</strong>” —{' '}
                    {activeSubTopic.promptHint}
                  </p>
                ) : (
                  <p className="mt-1 text-xs leading-relaxed text-[#4B4376]">
                    {activeCategoryMeta.emoji} กำลังเลือก{' '}
                    <strong className="text-[#1F1947]">ภาพรวม{activeCategoryMeta.label}</strong>{' '}
                    {hasBasicSpecificTrial
                      ? `· สมาชิกพื้นฐานทดลองเลือกคำถามเจาะจงหรือพิมพ์คำถามเองได้ฟรี 7 วัน (วันที่ ${basicThreeCardTrialDaysUsed}/7)`
                      : isBasic
                        ? '· ครบสิทธิ์ทดลองคำถามเจาะจงและพิมพ์คำถามเอง 7 วันแล้ว หากต้องการใช้ต่อกรุณาอัปเกรดเป็น VIP ขึ้นไปค่ะ'
                        : !isVip &&
                          '· หากต้องการเลือกคำถามแบบเจาะจงรายหัวข้อหรือพิมพ์คำถามเอง สงวนสิทธิ์เฉพาะสมาชิก VIP ขึ้นไป (999 บ./เดือน) ค่ะ'}
                  </p>
                )}
              </div>

              {hasBasicSpecificTrial ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#3730A3] shrink-0">
                  <Sparkles className="h-3 w-3 text-[#4F46E5]" />
                  <span>พื้นฐาน · ทดลองใช้ 7 วัน ({basicThreeCardTrialDaysUsed}/7)</span>
                </span>
              ) : isBasic ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6C7F5] bg-[#FDF5FF] px-2.5 py-1 text-[11px] font-bold text-[#8E24AA] shrink-0">
                  <Lock className="h-3 w-3 text-[#A83BB6]" />
                  <span>ครบ 7 วันแล้ว · อัปเกรด VIP</span>
                </span>
              ) : (
                !isVip && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[#E6C7F5] bg-[#FDF5FF] px-2.5 py-1 text-[11px] font-bold text-[#8E24AA] shrink-0">
                    <Crown className="h-3 w-3 text-[#D97706]" />
                    <span>หัวข้อเจาะจงเฉพาะ VIP ขึ้นไป</span>
                  </span>
                )
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSelectSubTopic('')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                  !activeSubTopic && !trimmedCustomQuestion
                    ? 'border-[#2E98A6] bg-[#E6F7F9] text-[#175C68] shadow-2xs'
                    : 'border-[#DCD7F2] bg-[#FAF9FE] text-[#352C68] hover:border-[#B69CE9] hover:bg-[#F3EEFC]'
                }`}
              >
                {!activeSubTopic && !trimmedCustomQuestion && (
                  <Check className="h-3.5 w-3.5 text-[#248999]" />
                )}
                <span>
                  {activeCategoryMeta.emoji} ภาพรวม{activeCategoryMeta.label}
                </span>
              </button>

              {activeCategoryMeta.subTopics.map((topic) => {
                const isActive = activeSubTopic?.id === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectSubTopic(topic.id, topic)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                      !canUseSpecificQuestions
                        ? 'border-dashed border-[#D3C2EA] bg-[#FCF9FF] text-[#5B4D84] hover:border-[#A83BB6] hover:bg-[#F8ECFE] hover:text-[#7E2296]'
                        : isActive
                          ? 'border-[#2E98A6] bg-[#E6F7F9] text-[#175C68] shadow-2xs'
                          : 'border-[#DCD7F2] bg-[#FAF9FE] text-[#352C68] hover:border-[#B69CE9] hover:bg-[#F3EEFC]'
                    }`}
                  >
                    {!canUseSpecificQuestions ? (
                      <Lock className="h-3 w-3 shrink-0 text-[#A83BB6]" />
                    ) : (
                      isActive && <Check className="h-3.5 w-3.5 text-[#248999]" />
                    )}
                    <span>{topic.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Free-Text Question Input (VIP+ unlimited, Basic 7-day trial, then locked to VIP+) */}
            <div className="mt-4 border-t border-[#EAE6F7] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="three-custom-question-input"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E2563]"
                >
                  <PenLine className="h-3.5 w-3.5 shrink-0 text-[#A83BB6]" />
                  <span>
                    พิมพ์คำถามของคุณเองใน{activeCategoryMeta.label} (ตั้งจิตถามเฉพาะเรื่องได้ทุกหมวด)
                  </span>
                </label>
                {isVip ? (
                  <span className="text-[11px] font-medium tabular-nums text-[#6B6394]">
                    {customQuestion.length}/{MAX_CUSTOM_QUESTION_LENGTH} ตัวอักษร
                  </span>
                ) : hasBasicSpecificTrial ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3730A3]">
                    <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5">
                      พื้นฐาน · ทดลองใช้ 7 วัน ({basicThreeCardTrialDaysUsed}/7)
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
                    id="three-custom-question-input"
                    type="text"
                    value={customQuestion}
                    maxLength={MAX_CUSTOM_QUESTION_LENGTH}
                    onChange={(e) => handleCustomQuestionChange(e.target.value)}
                    placeholder={CUSTOM_QUESTION_PLACEHOLDERS[activeCategoryMeta.id]}
                    className="h-11 w-full rounded-xl border border-[#CFC6EE] bg-[#FDFCFE] pl-3.5 pr-10 text-sm text-[#1F1947] placeholder:text-[#8A82B0] transition-colors focus:border-[#2E98A6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2E98A6]/20"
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
                  id="three-custom-question-input"
                  onClick={() =>
                    setVipSpecificModal({
                      categoryLabel: activeCategoryMeta.label,
                      topicLabel: 'พิมพ์คำถามเฉพาะเจาะจงของคุณเอง',
                      promptHint: isBasic
                        ? `ครบสิทธิ์ทดลองพิมพ์คำถามเอง 7 วันสำหรับสมาชิกพื้นฐานแล้วค่ะ อัปเกรดเป็นสมาชิก VIP ขึ้นไปเพื่อตั้งจิตพิมพ์คำถามเองใน${activeCategoryMeta.label}ได้ไม่จำกัดค่ะ`
                        : `ตั้งจิตพิมพ์คำถามที่ต้องการรู้ใน${activeCategoryMeta.label}ด้วยตัวคุณเอง เพื่อเปิดไพ่ 3 ใบ (อดีต · ปัจจุบัน · อนาคต) ได้ไม่จำกัดคำถามค่ะ`,
                    })
                  }
                  className="mt-2 flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-dashed border-[#D3C2EA] bg-[#FCF9FF] px-3.5 text-left text-xs text-[#6B6394] transition-colors hover:border-[#A83BB6] hover:bg-[#F8ECFE] hover:text-[#7E2296]"
                >
                  <span className="truncate">
                    {CUSTOM_QUESTION_PLACEHOLDERS[activeCategoryMeta.id]}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#FDF3FF] px-2 py-1 text-[11px] font-bold text-[#8E24AA]">
                    <Crown className="h-3 w-3 text-[#D97706]" />
                    <span>{isBasic ? 'อัปเกรด VIP' : 'ปลดล็อก VIP'}</span>
                  </span>
                </button>
              )}

              {canUseSpecificQuestions && trimmedCustomQuestion && (
                <div className="mt-2.5 flex items-start justify-between gap-2 rounded-xl border border-[#BFE2E8] bg-[#F2FAFB] px-3.5 py-2.5 text-xs leading-relaxed text-[#175C68]">
                  <div>
                    <p className="font-bold text-[#145866]">
                      ✍️ คำถามที่คุณตั้งจิตถามเอง ({activeCategoryMeta.label}):
                    </p>
                    <p className="mt-0.5 font-medium text-[#1F1947]">“{trimmedCustomQuestion}”</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomQuestion('')}
                    className="shrink-0 rounded-lg border border-[#BFE2E8] bg-white px-2 py-1 text-[11px] font-semibold text-[#185B68] hover:bg-[#E6F7F9]"
                  >
                    ล้างข้อความ
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Deck Controls + Quota Gate + 9x11 Spread + 3 Flipped Cards */}
        <div className="mt-6 rounded-2xl border border-[#D8D4F0] bg-white p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEAF8] pb-5">
            <div>
              <p className="text-xs font-semibold text-[#3948B3]">
                {activeCategoryMeta
                  ? `${activeCategoryMeta.emoji} ${activeCategoryMeta.label} · หัวข้อ: ${topicHeadingLabel}`
                  : 'กรุณาเลือกหมวดและหัวข้อคำถามด้านบนก่อนเริ่มสับไพ่'}
              </p>
              <p className="mt-1 text-sm text-[#4B4376]">
                {activeCategoryMeta
                  ? drawnCards.length < 3
                    ? requiresUnlock
                      ? `กดใช้ ${THREE_CARD_POINTS_COST} แต้มเพื่อเปิดไพ่ 3 ใบ หรือสมัครสมาชิก VIP เพื่อเปิดไม่จำกัด`
                      : `สับไพ่แล้วกดหยุดเพื่อคลี่ 99 ใบ และเลือกหยิบให้ครบ 3 ใบ (อดีต → ปัจจุบัน → อนาคต) หรือกดสุ่มด่วน`
                    : `เปิดครบทั้ง 3 ตำแหน่ง (อดีต · ปัจจุบัน · อนาคต) แล้ว อ่านคำทำนายและบทสรุปด้านล่าง`
                  : 'เลือกหมวดและหัวข้อเพื่อให้ระบบดึงคำทำนายเฉพาะด้านจากไพ่ทั้ง 3 ใบ'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {requiresUnlock ? (
                <>
                  <button
                    type="button"
                    onClick={handleUnlockWithPoints}
                    disabled={points < THREE_CARD_POINTS_COST}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-5 text-sm font-semibold text-[#185B68] transition-colors hover:bg-[#D5F2F6] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Coins className="h-4 w-4 text-[#248999]" />
                    <span>
                      {points >= THREE_CARD_POINTS_COST
                        ? `ใช้ ${THREE_CARD_POINTS_COST} แต้ม เปิดไพ่ 3 ใบ`
                        : `แต้มไม่พอ (ต้องการ ${THREE_CARD_POINTS_COST} แต้ม)`}
                    </span>
                  </button>
                  {onUpgradeClick && (
                    <button
                      type="button"
                      onClick={onUpgradeClick}
                      className="prism-gradient-btn inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap shrink-0"
                    >
                      <Crown className="h-4 w-4 text-[#FCE8A6]" />
                      <span>สมัครสมาชิก VIP</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!selectedCategory || deckPhase === 'shuffling'}
                    onClick={handleQuickDrawThree}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#2E98A6] bg-[#E8F8FA] px-4 text-xs font-semibold text-[#185B68] transition-colors hover:bg-[#D5F2F6] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#248999]" />
                    <span>{drawnCards.length === 3 ? 'สุ่มไพ่ 3 ใบใหม่อัตโนมัติ' : 'สุ่มเปิดทั้ง 3 ใบทันที'}</span>
                  </button>
                  {drawnCards.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetDeck}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D0EE] bg-[#F7F5FD] px-3.5 text-xs font-semibold text-[#382F70] transition-colors hover:bg-[#EEEAF9] whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>ล้างกระดาน</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {quotaAlert && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-4 py-2.5 text-xs font-medium text-[#78350F]"
            >
              {quotaAlert}
            </p>
          )}

          {/* Friendly Lock Notice when quota is exhausted */}
          {requiresUnlock && drawnCards.length === 0 && (
            <div className="mt-6 rounded-2xl border border-[#D8D4F0] bg-[#F7F5FD] p-6 text-center">
              <div className="prism-dark-surface mx-auto flex h-12 w-12 items-center justify-center rounded-full text-[#FCE8A6]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#1F1947]">
                {isBasic && isBasicThreeCardTrialExpired
                  ? 'ครบสิทธิ์ทดลองเปิดไพ่ 3 ใบฟรี 7 วันสำหรับสมาชิกพื้นฐานแล้วค่ะ'
                  : isBasic
                    ? 'ใช้สิทธิ์เปิดไพ่ 3 ใบฟรีวันนี้ครบ 3 ครั้งแล้วค่ะ'
                    : 'ปลดล็อกการเปิดไพ่จิตเดิมแท้ 3 ใบ (อดีต · ปัจจุบัน · อนาคต)'}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#4B4376]">
                คุณสามารถใช้ <strong>{THREE_CARD_POINTS_COST} แต้มสะสม</strong> เพื่อเปิดไพ่ 3 ใบในหัวข้อ “
                <strong>{topicHeadingLabel}</strong>” ได้ทันที (แต้มคงเหลือ{' '}
                <strong className="tabular-nums text-[#3948B3]">{points.toLocaleString('th-TH')} แต้ม</strong>) หรือสมัคร{' '}
                <strong>สมาชิก VIP (999 บาท/เดือน)</strong> เพื่อเปิดไพ่ 3 ใบและเจาะจงคำถามได้ไม่จำกัดค่ะ
              </p>
            </div>
          )}

          {/* Center Stack -> Left/Right Shuffle -> Stop -> 9x11 Spread (Shown until 3 cards picked) */}
          {!requiresUnlock && selectedCategory && drawnCards.length < 3 && (
            <div className="mt-6">
              <OracleDeckStage
                orderedCards={orderedCards}
                phase={deckPhase}
                maxPick={3}
                selectedCardIds={drawnCardIds}
                customCardBackUrl={customCardBackUrl}
                promptLabel={`โหมดเปิดไพ่ 3 ใบ (อดีต · ปัจจุบัน · อนาคต) · เรื่อง: ${topicHeadingLabel}`}
                slotLabels={['อดีต', 'ปัจจุบัน', 'อนาคต']}
                onStartShuffle={handleStartShuffle}
                onStopShuffle={handleStopShuffle}
                onPickCard={handlePickSlotCard}
                onResetDeck={handleResetDeck}
              />
            </div>
          )}

          {/* 3 Card Positions Grid: Past -> Present -> Future */}
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((slotIndex) => {
              const card = drawnCards[slotIndex];
              const pos = POSITION_META[slotIndex];
              const cardLink = sanitizeLinkUrl(card?.linkUrl);
              return (
                <div
                  key={slotIndex}
                  className={`flex flex-col rounded-2xl border p-5 ${pos.accentBorder} ${pos.accentBg}`}
                >
                  <p className={`text-center text-xs font-bold ${pos.accentText}`}>
                    {pos.title}
                  </p>

                  <div className="mt-4 flex flex-1 flex-col items-center">
                    {card ? (
                      <>
                        <FlippingOracleCard
                          card={card}
                          customImageUrl={customImages[card.id]}
                          customCardBackUrl={customCardBackUrl}
                          size="md"
                          delayMs={120 + slotIndex * 180}
                        />
                        <div className="mt-4 w-full text-center">
                          <p className={`text-xs font-semibold tabular-nums ${pos.accentText}`}>
                            🃏 ใบที่ {card.id} / 99
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-[#1F1947]">
                            {card.thaiName}
                          </h3>
                          <p className="font-serif-en text-xs font-medium text-[#5A5284]">
                            {card.englishName}
                          </p>
                        </div>

                        {activeCategoryMeta && (
                          <div className="mt-4 w-full space-y-3.5 border-t border-[#DEDBF2] pt-4 text-left">
                            {/* Full Face Content: Mood, Core Meaning & Symbolism */}
                            <div className="space-y-3 rounded-xl border border-[#E5E2F5] bg-white p-4">
                              <div>
                                <p className="mb-1.5 text-xs font-bold text-[#A83BB6]">
                                  🌙 อารมณ์ของภาพ
                                </p>
                                <FormattedMoodLines mood={card.mood} compact />
                              </div>
                              <div className="border-t border-[#F0EEF9] pt-2.5">
                                <p className="mb-1.5 text-xs font-bold text-[#3948B3]">
                                  🃏 ความหมายหลักของหน้าไพ่
                                </p>
                                <FormattedOracleText
                                  text={card.cardMeaning}
                                  aspect="meaning"
                                  compact
                                />
                              </div>
                              <div className="border-t border-[#F0EEF9] pt-2.5">
                                <p className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-[#248999]">
                                  {showIcons && <Eye className="h-3.5 w-3.5" />}
                                  <span>🔍 รายละเอียดสัญลักษณ์หน้าไพ่</span>
                                </p>
                                <FormattedSymbolList
                                  visualDescription={card.visualDescription}
                                  compact
                                />
                              </div>
                            </div>

                            {/* Full Selected Category Reading */}
                            <div className="rounded-xl border border-[#D5D1EF] bg-white p-4">
                              <p className="mb-2 text-xs font-bold text-[#3948B3]">
                                {activeCategoryMeta.emoji} คำทำนายช่วง{pos.short} ·{' '}
                                {activeCategoryMeta.label}
                                {trimmedCustomQuestion
                                  ? ` (“${trimmedCustomQuestion}”)`
                                  : activeSubTopic
                                    ? ` (${activeSubTopic.label})`
                                    : ''}
                              </p>
                              <FormattedOracleText
                                text={getCardReadingByCategory(card, readingField)}
                                aspect={readingField}
                                compact
                                className="text-[#2A2352]"
                              />
                            </div>

                            {/* Full Card Advice */}
                            {readingField !== 'advice' && (
                              <div className="rounded-xl border border-[#BFE2E8] bg-[#EFFAFB] p-4">
                                <p className="mb-1.5 text-xs font-bold text-[#185B68]">
                                  🧭 คำแนะนำจากไพ่ใบนี้ ({pos.short})
                                </p>
                                <FormattedOracleText
                                  text={card.readings.advice}
                                  aspect="advice"
                                  compact
                                  className="text-[#1A4B56]"
                                />
                              </div>
                            )}

                            {cardLink && (
                              <a
                                href={cardLink}
                                target={cardLink.startsWith('#') ? undefined : '_blank'}
                                rel={cardLink.startsWith('#') ? undefined : 'noopener noreferrer'}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3948B3] hover:underline"
                              >
                                <span>{card.linkLabel?.trim() || 'ลิงก์เพิ่มเติมของไพ่ใบนี้'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex w-full max-w-[200px] flex-1 flex-col items-center justify-center py-6">
                        <div className="flex aspect-[3/4] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#C7C1E8] bg-white/85 p-4 text-center">
                          <span aria-hidden="true" className="text-2xl">
                            {pos.emoji}
                          </span>
                          <span className={`mt-1 font-display text-xl font-bold ${pos.accentText}`}>
                            {pos.short}
                          </span>
                          <span className="mt-1 text-xs font-semibold tabular-nums text-[#7C74A6]">
                            ใบที่ {slotIndex + 1}
                          </span>
                          <span className="mt-2 text-xs text-[#6B6394]">
                            {selectedCategory
                              ? 'รอเลือกจากกองไพ่ 99 ใบ'
                              : 'เลือกหมวดก่อนเปิดไพ่'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comprehensive Full-Detail Synthesis Summary (Past -> Present -> Future) */}
          {drawnCards.length === 3 && activeCategoryMeta && (
            <div className="mt-8 rounded-2xl border border-[#BFE2E8] bg-gradient-to-br from-[#FAF5FE] via-white to-[#ECF9FB] p-5 shadow-xs sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1DEF4] pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#248999]">
                    <BookOpenText className="h-4 w-4" />
                    <span>
                      🔮 บทสรุปภาพรวมคำทำนาย 3 ใบ (อดีต → ปัจจุบัน → อนาคต)
                    </span>
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#1F1947] sm:text-xl">
                    {activeCategoryMeta.emoji} สรุปความหมาย{activeCategoryMeta.label} · เรื่อง “{topicHeadingLabel}”
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#554D80]">
                    ลำดับไพ่ที่ได้:{' '}
                    <strong>🕰️ ใบที่ 1 (อดีต) “{drawnCards[0].thaiName}”</strong> →{' '}
                    <strong>✨ ใบที่ 2 (ปัจจุบัน) “{drawnCards[1].thaiName}”</strong> →{' '}
                    <strong>🌅 ใบที่ 3 (อนาคต) “{drawnCards[2].thaiName}”</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleResetDeck}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CFC9EC] bg-white px-4 text-xs font-semibold text-[#382F70] transition-colors hover:border-[#2E98A6] hover:bg-[#EAF8FA] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#2E98A6]" />
                  <span>ล้างกระดานและสับใหม่</span>
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-[#E7D4EE] bg-[#FDF9FE] p-4 sm:p-5">
                  <p className="mb-2.5 text-sm font-bold text-[#A83BB6]">
                    🕰️ 1. ช่วงอดีต (ที่มาและรากฐานของเรื่อง “{topicHeadingLabel}”) — ไพ่ใบที่{' '}
                    {drawnCards[0].id} “{drawnCards[0].thaiName}”
                  </p>
                  <div className="space-y-3">
                    <FormattedOracleText
                      text={drawnCards[0].cardMeaning}
                      aspect="past"
                      className="text-[#3C2955]"
                    />
                    <div className="border-t border-[#EEDBF5] pt-2.5">
                      <FormattedOracleText
                        text={getCardReadingByCategory(drawnCards[0], readingField)}
                        aspect={readingField}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D4DAFA] bg-[#F6F8FF] p-4 sm:p-5">
                  <p className="mb-2.5 text-sm font-bold text-[#3948B3]">
                    ✨ 2. ช่วงปัจจุบัน (สิ่งที่กำลังเผชิญและพลังใจตอนนี้) — ไพ่ใบที่{' '}
                    {drawnCards[1].id} “{drawnCards[1].thaiName}”
                  </p>
                  <div className="space-y-3">
                    <FormattedOracleText
                      text={drawnCards[1].cardMeaning}
                      aspect="present"
                      className="text-[#27316B]"
                    />
                    <div className="border-t border-[#DDE3FB] pt-2.5">
                      <FormattedOracleText
                        text={getCardReadingByCategory(drawnCards[1], readingField)}
                        aspect={readingField}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#BFE2E8] bg-[#F1FAFB] p-4 sm:p-5">
                  <p className="mb-2.5 text-sm font-bold text-[#1E7C8B]">
                    🌅 3. ช่วงอนาคต (แนวโน้มทิศทางและผลลัพธ์ที่จะคลี่คลาย) — ไพ่ใบที่{' '}
                    {drawnCards[2].id} “{drawnCards[2].thaiName}”
                  </p>
                  <div className="space-y-3">
                    <FormattedOracleText
                      text={drawnCards[2].cardMeaning}
                      aspect="future"
                      className="text-[#194E59]"
                    />
                    <div className="border-t border-[#D1ECF0] pt-2.5">
                      <FormattedOracleText
                        text={getCardReadingByCategory(drawnCards[2], readingField)}
                        aspect={readingField}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#D5D1EF] bg-white p-4 sm:p-5">
                  <p className="mb-3 text-sm font-bold text-[#2E2563]">
                    🧭 แนวทางปฏิบัติและข้อคิดรวมจากจิตเดิมแท้ สำหรับเรื่อง “{topicHeadingLabel}”
                  </p>
                  <div className="space-y-3.5">
                    <div className="rounded-lg bg-[#FCF8FE] p-3.5">
                      <p className="mb-1.5 text-xs font-bold text-[#A83BB6]">
                        🕰️ ทบทวนบทเรียนจากอดีต ({drawnCards[0].thaiName}):
                      </p>
                      <FormattedOracleText
                        text={drawnCards[0].readings.advice}
                        aspect="advice"
                        compact
                        className="text-[#352C68]"
                      />
                    </div>
                    <div className="rounded-lg bg-[#F6F8FF] p-3.5">
                      <p className="mb-1.5 text-xs font-bold text-[#3948B3]">
                        ✨ รับมือและวางใจในปัจจุบัน ({drawnCards[1].thaiName}):
                      </p>
                      <FormattedOracleText
                        text={drawnCards[1].readings.advice}
                        aspect="advice"
                        compact
                        className="text-[#352C68]"
                      />
                    </div>
                    <div className="rounded-lg bg-[#F1FAFB] p-3.5">
                      <p className="mb-1.5 text-xs font-bold text-[#1E7C8B]">
                        🌅 เปิดรับทิศทางสู่อนาคต ({drawnCards[2].thaiName}):
                      </p>
                      <FormattedOracleText
                        text={drawnCards[2].readings.advice}
                        aspect="advice"
                        compact
                        className="text-[#352C68]"
                      />
                    </div>
                  </div>
                </div>

                {(onShareReading || onRequestReview) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFB8E8] bg-gradient-to-r from-[#FDF6FE] via-white to-[#EEF9FB] px-4 py-3.5">
                    <div className="flex items-start gap-2.5">
                      <div className="prism-dark-surface flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#FCE8A6]">
                        <MessageSquareHeart className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#1F1947]">
                          คำทำนายไพ่ 3 ใบช่วยให้คุณเห็นภาพชัดขึ้นไหมคะ?
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#554D80]">
                          แชร์ภาพสรุปไพ่ 3 ใบพร้อมรีวิว หรือเขียนรีวิวลงชุมชนรับ <strong>+30 แต้มสะสม</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {onShareReading && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareReading({
                              cards: [drawnCards[0], drawnCards[1], drawnCards[2]],
                              categoryLabel: activeCategoryMeta.label,
                              topicLabel: topicHeadingLabel,
                              readingField,
                            })
                          }
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#5846B4] bg-white px-3.5 text-xs font-bold text-[#2E2268] transition-colors hover:bg-[#F3EEFC] whitespace-nowrap shrink-0"
                        >
                          <Share2 className="h-3.5 w-3.5 text-[#5846B4]" />
                          <span>แชร์ภาพคำทำนาย 3 ใบ</span>
                        </button>
                      )}
                      {onRequestReview && (
                        <button
                          type="button"
                          onClick={() => onRequestReview('ไพ่จิตเดิมแท้ 3 ใบ')}
                          className="prism-gradient-btn inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                        >
                          <MessageSquareHeart className="h-3.5 w-3.5" />
                          <span>เขียนรีวิวรับ +30 แต้ม</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Popup: Specific Question Gating for Non-VIP Members in 3-Card Mode */}
      {vipSpecificModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="three-vip-specific-title"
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
                <span>{isBasic ? 'ครบสิทธิ์ทดลอง 7 วัน · อัปเกรด VIP' : 'เฉพาะสมาชิก VIP ขึ้นไป'}</span>
              </span>
              <h3
                id="three-vip-specific-title"
                className="mt-2.5 text-lg font-bold text-[#1F1947]"
              >
                {isBasic
                  ? 'ครบสิทธิ์ทดลอง 7 วันแล้ว · อัปเกรดเป็น VIP เพื่อใช้ต่อค่ะ'
                  : 'คำถามเฉพาะเจาะจงและพิมพ์คำถามเอง สำหรับสมาชิก VIP ขึ้นไปค่ะ'}
              </h3>
            </div>

            <div className="mt-4 rounded-xl border border-[#E6DCF7] bg-[#FAF7FF] px-4 py-3 text-left">
              <p className="text-xs font-bold text-[#A83BB6]">
                หัวข้อเจาะจงที่คุณเลือก ({vipSpecificModal.categoryLabel}):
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
                  เพื่อเปิดไพ่ 3 ใบและเจาะจงคำถามได้ไม่จำกัดค่ะ
                </p>
              ) : (
                <p>
                  👑 การเลือกเจาะจงคำถามรายหัวข้อและการพิมพ์คำถามเพิ่มเติมเองในโหมดเปิดไพ่ 3 ใบ สงวนสิทธิ์เฉพาะ{' '}
                  <strong className="text-[#1F1947]">
                    สมาชิก VIP ขึ้นไป (เริ่มต้น 999 บ./เดือน)
                  </strong>{' '}
                  เพื่อรับสิทธิ์เปิดไพ่ 3 ใบเจาะลึกได้ไม่จำกัดคำถามค่ะ
                </p>
              )}
              <p className="rounded-xl border border-[#D4EBF0] bg-[#F2FAFB] px-3.5 py-2.5 text-xs leading-relaxed text-[#18525E]">
                🃏 สมาชิกพื้นฐาน (99 บ./เดือน) และสมาชิกฟรี สามารถเลือกดูตาม{' '}
                <strong>หมวดหลัก</strong> ได้ตามปกติ และโหมดเปิดไพ่ 1 ใบก็มีคำทำนายละเอียดครบทุกด้านอยู่แล้วค่ะ ✨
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
                เข้าใจแล้ว · ดูภาพรวมหมวดนี้ต่อ
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
