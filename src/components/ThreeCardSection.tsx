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
  Heart,
  HeartPulse,
  Lock,
  MessageSquareHeart,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { playCardFlipReveal, playCardShuffleRiffle } from '../services/soundEffects';
import { MembershipTier, OracleCard, ThreeCardCategory } from '../types/jitdermtae';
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

interface SubTopicMeta {
  id: string;
  label: string;
  promptHint: string;
  readingFieldOverride?: ThreeCardCategory;
}

interface CategoryMeta {
  id: ThreeCardCategory;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  subTopics: SubTopicMeta[];
}

const THREE_CARD_POINTS_COST = 100;

const CATEGORIES: CategoryMeta[] = [
  {
    id: 'work',
    label: 'หมวดการงาน',
    subtitle: 'ปัญหาด้านการงาน สมัครงาน ตกงาน งานเสริม และคนในที่ทำงาน',
    icon: Briefcase,
    subTopics: [
      { id: 'work-problem', label: 'ปัญหาด้านการงาน', promptHint: 'สำรวจต้นตอความติดขัดในงานปัจจุบันและจุดที่ควรคลี่คลาย' },
      { id: 'work-apply', label: 'สมัครงาน', promptHint: 'ดูพลังงานโอกาสการสมัครงาน การสัมภาษณ์ และการเตรียมความพร้อม' },
      { id: 'work-unemployed', label: 'ตกงาน', promptHint: 'รับกำลังใจและมองเห็นทิศทางเริ่มต้นใหม่ในช่วงเปลี่ยนผ่านอาชีพ' },
      { id: 'work-sidejob', label: 'งานเสริม', promptHint: 'ตรวจสอบศักยภาพรายได้เสริม ช่องทางต่อยอด และจังหวะลงมือทำ' },
      {
        id: 'work-colleagues',
        label: 'หัวหน้างาน เพื่อนร่วมงาน ลูกน้อง',
        promptHint: 'อ่านพลังงานความสัมพันธ์ในทีม การสื่อสาร และการวางขอบเขตอย่างพอดี',
      },
    ],
  },
  {
    id: 'finance',
    label: 'หมวดการเงิน',
    subtitle: 'ปัญหาด้านการเงิน รายรับ รายจ่าย หนี้สิน โชคลาภ และการลงทุน',
    icon: Coins,
    subTopics: [
      { id: 'fin-problem', label: 'ปัญหาด้านการเงิน', promptHint: 'เจาะลึกจุดรั่วไหลและมุมมองการปรับสมดุลทางการเงินอย่างมีสติ' },
      { id: 'fin-income', label: 'รายรับ', promptHint: 'ส่องแนวโน้มกระแสเงินเข้า โอกาสเพิ่มรายได้ และแรงหนุนทางการเงิน' },
      { id: 'fin-expense', label: 'รายจ่าย', promptHint: 'เตือนสติเรื่องค่าใช้จ่ายที่คาดไม่ถึงและการจัดลำดับความสำคัญ' },
      { id: 'fin-debt', label: 'หนี้สิน', promptHint: 'ค้นหาจังหวะการคลี่คลายภาระหนี้สินและแนวทางวางแผนอย่างใจเย็น' },
      { id: 'fin-luck', label: 'โชคลาภ', promptHint: 'ตรวจเช็กกระแสโชคลาภ โอกาสพิเศษ และสิ่งที่ช่วยเสริมดวงการเงิน' },
      { id: 'fin-invest', label: 'การลงทุน', promptHint: 'ประเมินความรอบคอบ จังหวะการตัดสินใจ และสิ่งที่ควรระวังก่อนลงทุน' },
    ],
  },
  {
    id: 'love',
    label: 'หมวดความรัก',
    subtitle: 'คนโสด เนื้อคู่ คนคุย คนมีคู่ รักสามเส้า ครอบครัว และคนใกล้ตัว',
    icon: Heart,
    subTopics: [
      { id: 'love-problem', label: 'ปัญหาด้านความรัก', promptHint: 'เข้าใจปมความไม่เข้าใจในรักครั้งนี้และวิธีสื่อสารด้วยใจสงบ' },
      { id: 'love-single', label: 'คนโสด', promptHint: 'สำรวจพลังงานความรักของคนโสดและจังหวะการเปิดใจให้คนที่ใช่' },
      { id: 'love-soulmate', label: 'เนื้อคู่', promptHint: 'มองหาลักษณะพลังงานของคู่ที่เกื้อหนุนจิตเดิมแท้ของคุณ' },
      { id: 'love-crush', label: 'แอบรักคนอื่น', promptHint: 'สะท้อนความรู้สึกภายในใจและทิศทางความชัดเจนกับคนที่คุณแอบชอบ' },
      { id: 'love-triangle', label: 'รักสามเส้า', promptHint: 'มองสถานการณ์รักสามเส้าตามความเป็นจริงเพื่อปกป้องหัวใจตนเอง' },
      { id: 'love-secret', label: 'รักปิดบัง', promptHint: 'ทบทวนความสัมพันธ์ที่เปิดเผยไม่ได้และสิ่งที่หัวใจต้องการอย่างแท้จริง' },
      { id: 'love-ex', label: 'อดีตความรักที่พึ่งจบ', promptHint: 'เยียวยาใจหลังการเลิกรา เรียนรู้บทเรียน และก้าวต่อไปอย่างเบาสบาย' },
      { id: 'love-talking', label: 'คนคุย', promptHint: 'อ่านท่าทีและแนวโน้มพัฒนาการของความสัมพันธ์กับคนคุยในตอนนี้' },
      { id: 'love-couple', label: 'คนมีคู่', promptHint: 'ดูแลความเข้าใจ ความไว้วางใจ และการประคองรักระยะยาวให้มั่นคง' },
      { id: 'love-family', label: 'ครอบครัว', promptHint: 'สร้างความอบอุ่น ความเข้าใจ และคลายความตึงเครียดภายในครอบครัว' },
      { id: 'love-relationship', label: 'ความสัมพันธ์', promptHint: 'มองภาพรวมความผูกพันและการปรับสมดุลระหว่างการให้และการรับ' },
      {
        id: 'love-closeones',
        label: 'เพื่อน ญาติ พี่น้อง คนใกล้ตัว',
        promptHint: 'อ่านพลังงานความสัมพันธ์กับเพื่อน ญาติพี่น้อง และคนรอบข้าง',
      },
    ],
  },
  {
    id: 'health',
    label: 'หมวดสุขภาพ',
    subtitle: 'ปัญหาด้านสุขภาพ สุขภาพกาย สุขภาพใจ และการเดินทาง',
    icon: HeartPulse,
    subTopics: [
      { id: 'health-problem', label: 'ปัญหาด้านสุขภาพ', promptHint: 'สังเกตสัญญาณเตือนของร่างกายและสิ่งที่ควรหันกลับมาดูแลอย่างจริงจัง' },
      { id: 'health-body', label: 'สุขภาพกาย', promptHint: 'ตรวจสมดุลการพักผ่อน พละกำลัง และพฤติกรรมการดูแลร่างกาย' },
      { id: 'health-mind', label: 'สุขภาพใจ', promptHint: 'สำรวจความเครียด ความเหนื่อยล้าทางอารมณ์ และวิธีพักใจให้กลับมาสงบ' },
      { id: 'health-travel', label: 'การเดินทาง', promptHint: 'ดูความราบรื่นของการเดินทาง สิ่งที่ควรเตรียมพร้อม และความปลอดโปร่งใจ' },
    ],
  },
  {
    id: 'advice',
    label: 'คำแนะนำจากจิตเดิมแท้',
    subtitle: 'ข้อคิดเชิงปรัชญา ทางออกที่สงบใจ และการตัดสินใจสำคัญ',
    icon: Compass,
    subTopics: [
      { id: 'advice-life', label: 'คำแนะนำทางออกชีวิต', promptHint: 'สรุปข้อคิดสำคัญที่จิตเดิมแท้อยากสื่อสารกับคุณในช่วงเวลานี้' },
      { id: 'advice-decision', label: 'การตัดสินใจสำคัญ', promptHint: 'ช่วยจัดระเบียบความคิดเพื่อให้เลือกเส้นทางที่ตรงกับใจแท้ที่สุด' },
      { id: 'advice-healing', label: 'การเยียวยาใจและปล่อยวาง', promptHint: 'คลายความยึดติดและความกังวลสะสมเพื่อกลับคืนสู่ความสงบภายใน' },
    ],
  },
];

const POSITION_META = [
  {
    short: 'อดีต',
    title: 'ใบที่ 1 · อดีต (รากฐานและเหตุการณ์ที่ผ่านมา)',
    accentText: 'text-[#A83BB6]',
    accentBorder: 'border-[#DFB8E8]',
    accentBg: 'bg-[#FCF5FE]',
  },
  {
    short: 'ปัจจุบัน',
    title: 'ใบที่ 2 · ปัจจุบัน (สถานการณ์และความรู้สึกตอนนี้)',
    accentText: 'text-[#3948B3]',
    accentBorder: 'border-[#BDC5F0]',
    accentBg: 'bg-[#F4F6FE]',
  },
  {
    short: 'อนาคต',
    title: 'ใบที่ 3 · อนาคต (แนวโน้มทิศทางและผลลัพธ์ที่จะเกิดขึ้น)',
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
  const [selectedCategory, setSelectedCategory] = useState<ThreeCardCategory | null>('work');
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<string>('work-problem');
  const [shuffledIds, setShuffledIds] = useState<number[]>(() => shuffleCardIds(cards));
  const [deckPhase, setDeckPhase] = useState<DeckPhase>('idle');
  const [drawnCardIds, setDrawnCardIds] = useState<number[]>([]);
  const [unlockedSession, setUnlockedSession] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);
  const shuffleIntervalRef = useRef<number | null>(null);

  const isVip =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';
  const isBasic = membershipTierId === 'basic';
  const isFree = membershipTierId === 'free';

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
  const activeSubTopic =
    activeCategoryMeta?.subTopics.find((st) => st.id === selectedSubTopicId) ??
    activeCategoryMeta?.subTopics[0] ??
    null;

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
    setSelectedSubTopicId(meta?.subTopics[0]?.id ?? '');
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
  };

  const handleSelectSubTopic = (subTopicId: string) => {
    stopShuffleTimer();
    setSelectedSubTopicId(subTopicId);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
    setDeckPhase('idle');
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

  const topicHeadingLabel = activeSubTopic?.label ?? activeCategoryMeta?.label ?? 'ภาพรวมชีวิต';

  return (
    <section
      id="three-cards"
      className="prism-section-backdrop scroll-mt-28 border-b border-[#CFC9EC] py-16"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#3948B3]">
            อ่านพลังงานเจาะลึก 3 ตำแหน่ง (อดีต · ปัจจุบัน · อนาคต) · ฐานข้อมูลไพ่จิตเดิมแท้ 99 ใบ
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
            สุ่มไพ่ 3 ใบ — อดีต ปัจจุบัน อนาคต
          </h2>
          <p className="mt-2 text-base text-[#4B4376]">
            เลือกหมวดหลักและหัวข้อคำถามเฉพาะเจาะจง จากนั้นกด “สับไพ่” และกด “หยุด” เพื่อคลี่ไพ่ 99 ใบ (11 แถว แถวละ 9 ใบ)
            เลือกหยิบให้ครบ 3 ใบตามลำดับ อดีต → ปัจจุบัน → อนาคต เพื่ออ่านคำทำนายฉบับเต็ม
          </p>
        </div>

        {/* Quota & Membership Status Strip for 3-Card Mode */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5F4] bg-white px-4 py-3 text-xs text-[#3C3568]">
          <div>
            {isVip ? (
              <span className="font-semibold text-[#186A76]">
                สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 3 ใบแบบเฉพาะเจาะจงได้ไม่จำกัดคำถาม
              </span>
            ) : unlockedSession ? (
              <span className="font-semibold text-[#186A76]">
                แลก {THREE_CARD_POINTS_COST} แต้มสำเร็จ! สับไพ่และเลือกเปิดไพ่ 3 ใบในหัวข้อที่ต้องการได้เลยค่ะ
              </span>
            ) : isBasic && !isBasicThreeCardTrialExpired ? (
              <span>
                สมาชิกพื้นฐาน (ทดลองฟรี 7 วัน — วันที่{' '}
                <strong className="text-[#3948B3]">{basicThreeCardTrialDaysUsed}/7</strong>): เปิดไพ่ 3 ใบวันละ 3 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#3948B3]">{basicThreeCardsLeft} ครั้ง</strong> · หมดสิทธิ์ใช้{' '}
                <strong>{THREE_CARD_POINTS_COST} แต้ม/ครั้ง</strong>)
              </span>
            ) : isBasic && isBasicThreeCardTrialExpired ? (
              <span className="font-semibold text-[#92400E]">
                สมาชิกพื้นฐาน: ครบสิทธิ์ทดลองเปิดไพ่ 3 ใบฟรี 7 วันแล้ว · สมัคร VIP เพื่อเปิดไม่จำกัด หรือใช้ {THREE_CARD_POINTS_COST} แต้ม/ครั้ง
              </span>
            ) : (
              <span>
                โหมดไพ่ 3 ใบเฉพาะเจาะจง: สมาชิกพื้นฐาน 99 บ. (ฟรีวันละ 3 ครั้ง นาน 7 วัน) · VIP ไม่จำกัด · หรือสมาชิกฟรีใช้{' '}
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
              <span>{isFree ? 'ดูแพ็กเกจพื้นฐาน 99 บ. / VIP' : 'อัปเกรด VIP เปิดไม่จำกัด'}</span>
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
                  <div className="flex items-center gap-2">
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

        {/* Step 2: Specific Sub-Topic Selector for Chosen Category */}
        {activeCategoryMeta && (
          <div className="mt-5 rounded-2xl border border-[#D8D4F0] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#A83BB6]">
                  ขั้นตอนที่ 2 · เลือกหัวข้อคำถามใน{activeCategoryMeta.label}
                </p>
                {activeSubTopic && (
                  <p className="mt-0.5 text-xs text-[#4B4376]">
                    เจาะลึกเรื่อง “<strong className="text-[#1F1947]">{activeSubTopic.label}</strong>” — {activeSubTopic.promptHint}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {activeCategoryMeta.subTopics.map((topic) => {
                const isActive = activeSubTopic?.id === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectSubTopic(topic.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? 'border-[#2E98A6] bg-[#E6F7F9] text-[#175C68] shadow-2xs'
                        : 'border-[#DCD7F2] bg-[#FAF9FE] text-[#352C68] hover:border-[#B69CE9] hover:bg-[#F3EEFC]'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5 text-[#248999]" />}
                    <span>{topic.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Deck Controls + Quota Gate + 9x11 Spread + 3 Flipped Cards */}
        <div className="mt-6 rounded-2xl border border-[#D8D4F0] bg-white p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEAF8] pb-5">
            <div>
              <p className="text-xs font-semibold text-[#3948B3]">
                {activeCategoryMeta && activeSubTopic
                  ? `${activeCategoryMeta.label} · หัวข้อ: ${activeSubTopic.label}`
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
                    : 'ปลดล็อกการเปิดไพ่จิตเดิมแท้ 3 ใบแบบเฉพาะเจาะจง'}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#4B4376]">
                คุณสามารถใช้ <strong>{THREE_CARD_POINTS_COST} แต้มสะสม</strong> เพื่อเปิดไพ่ 3 ใบในหัวข้อ “
                <strong>{topicHeadingLabel}</strong>” ได้ทันที (แต้มคงเหลือ{' '}
                <strong className="tabular-nums text-[#3948B3]">{points.toLocaleString('th-TH')} แต้ม</strong>) หรือสมัคร{' '}
                <strong>สมาชิก VIP (299 บาท/เดือน)</strong> เพื่อเปิดไพ่ 3 ใบได้ไม่จำกัดคำถามค่ะ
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
                            ใบที่ {card.id} / 99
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
                            {/* Full Face Content: Mood & Core Meaning */}
                            <div className="rounded-xl border border-[#E5E2F5] bg-white p-3.5 space-y-2">
                              <div>
                                <p className="text-[11px] font-semibold text-[#A83BB6]">
                                  อารมณ์ของภาพ
                                </p>
                                <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-[#2A2352]">
                                  {card.mood}
                                </p>
                              </div>
                              <div className="border-t border-[#F0EEF9] pt-2">
                                <p className="text-[11px] font-semibold text-[#3948B3]">
                                  ความหมายหลักของหน้าไพ่
                                </p>
                                <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-[#2A2352]">
                                  {card.cardMeaning}
                                </p>
                              </div>
                              <div className="border-t border-[#F0EEF9] pt-2">
                                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#248999]">
                                  {showIcons && <Eye className="h-3 w-3" />}
                                  <span>รายละเอียดสัญลักษณ์หน้าไพ่</span>
                                </p>
                                <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-[#4B4376]">
                                  {card.visualDescription}
                                </p>
                              </div>
                            </div>

                            {/* Full Selected Category Reading */}
                            <div className="rounded-xl border border-[#D5D1EF] bg-white p-3.5">
                              <p className="text-xs font-bold text-[#3948B3]">
                                คำทำนายช่วง{pos.short} · {activeCategoryMeta.label}
                                {activeSubTopic ? ` (${activeSubTopic.label})` : ''}
                              </p>
                              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#2A2352]">
                                {card.readings[readingField]}
                              </p>
                            </div>

                            {/* Full Card Advice */}
                            {readingField !== 'advice' && (
                              <div className="rounded-xl border border-[#BFE2E8] bg-[#EFFAFB] p-3.5">
                                <p className="text-xs font-bold text-[#185B68]">
                                  คำแนะนำจากไพ่ใบนี้ ({pos.short})
                                </p>
                                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#1F4F5A]">
                                  {card.readings.advice}
                                </p>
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
                          <span className={`font-display text-xl font-bold ${pos.accentText}`}>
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
            <div className="mt-8 rounded-2xl border border-[#BFE2E8] bg-gradient-to-br from-[#FAF5FE] via-white to-[#ECF9FB] p-6 shadow-xs sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1DEF4] pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#248999]">
                    <BookOpenText className="h-4 w-4" />
                    <span>
                      บทสรุปภาพรวมคำทำนาย 3 ใบ (อดีต → ปัจจุบัน → อนาคต)
                    </span>
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#1F1947] sm:text-xl">
                    สรุปความหมาย{activeCategoryMeta.label} · เรื่อง “{topicHeadingLabel}”
                  </h3>
                  <p className="mt-1 text-xs text-[#554D80]">
                    ลำดับไพ่ที่ได้: <strong>ใบที่ 1 (อดีต) “{drawnCards[0].thaiName}”</strong> →{' '}
                    <strong>ใบที่ 2 (ปัจจุบัน) “{drawnCards[1].thaiName}”</strong> →{' '}
                    <strong>ใบที่ 3 (อนาคต) “{drawnCards[2].thaiName}”</strong>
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

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#2A2352]">
                <div className="rounded-xl border border-[#E7D4EE] bg-[#FDF9FE] p-4">
                  <p className="text-xs font-bold text-[#A83BB6]">
                    1. ช่วงอดีต (ที่มาและรากฐานของเรื่อง “{topicHeadingLabel}”) — ไพ่ใบที่ {drawnCards[0].id} “{drawnCards[0].thaiName}”
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">
                    พื้นฐานและเหตุการณ์ที่ผ่านมาของคุณในเรื่อง{topicHeadingLabel} สะท้อนผ่านไพ่ “{drawnCards[0].thaiName}” ที่มีความหมายว่า{' '}
                    {drawnCards[0].cardMeaning} เมื่อพิจารณาใน{activeCategoryMeta.label}โดยตรง พบว่า {drawnCards[0].readings[readingField]}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D4DAFA] bg-[#F6F8FF] p-4">
                  <p className="text-xs font-bold text-[#3948B3]">
                    2. ช่วงปัจจุบัน (สิ่งที่กำลังเผชิญและพลังใจตอนนี้) — ไพ่ใบที่ {drawnCards[1].id} “{drawnCards[1].thaiName}”
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">
                    สถานการณ์ปัจจุบันของคุณเชื่อมโยงเข้าสู่พลังงานของไพ่ “{drawnCards[1].thaiName}” ซึ่งสื่อถึง{' '}
                    {drawnCards[1].cardMeaning} โดยในด้าน{activeCategoryMeta.label}สำหรับเรื่อง{topicHeadingLabel} กำลังแสดงให้เห็นว่า{' '}
                    {drawnCards[1].readings[readingField]}
                  </p>
                </div>

                <div className="rounded-xl border border-[#BFE2E8] bg-[#F1FAFB] p-4">
                  <p className="text-xs font-bold text-[#1E7C8B]">
                    3. ช่วงอนาคต (แนวโน้มทิศทางและผลลัพธ์ที่จะคลี่คลาย) — ไพ่ใบที่ {drawnCards[2].id} “{drawnCards[2].thaiName}”
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">
                    แนวโน้มที่จะเกิดขึ้นต่อไปในเรื่อง{topicHeadingLabel} จะเคลื่อนไปสู่พลังงานของไพ่ “{drawnCards[2].thaiName}” ที่หมายถึง{' '}
                    {drawnCards[2].cardMeaning} ซึ่งใน{activeCategoryMeta.label}บ่งชี้ว่า {drawnCards[2].readings[readingField]}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D5D1EF] bg-white p-4 sm:p-5">
                  <p className="text-xs font-bold text-[#2E2563]">
                    แนวทางปฏิบัติและข้อคิดรวมจากจิตเดิมแท้ สำหรับเรื่อง “{topicHeadingLabel}”
                  </p>
                  <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#352C68]">
                    <li>
                      • <strong>ทบทวนบทเรียนจากอดีต ({drawnCards[0].thaiName}):</strong> {drawnCards[0].readings.advice}
                    </li>
                    <li>
                      • <strong>รับมือและวางใจในปัจจุบัน ({drawnCards[1].thaiName}):</strong> {drawnCards[1].readings.advice}
                    </li>
                    <li>
                      • <strong>เปิดรับทิศทางสู่อนาคต ({drawnCards[2].thaiName}):</strong> {drawnCards[2].readings.advice}
                    </li>
                  </ul>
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
    </section>
  );
};
