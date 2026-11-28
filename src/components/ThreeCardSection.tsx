import React, { useMemo, useState } from 'react';
import {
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
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { sanitizeLinkUrl } from '../services/siteCustomizationStore';
import { MembershipTier, OracleCard, ThreeCardCategory } from '../types/jitdermtae';
import { OracleCardBack, OracleCardFace } from './OracleCardFace';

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
}

interface SubTopicMeta {
  id: string;
  label: string;
  promptHint: string;
  /** Optional override when a sub-topic inside unseen leans toward advice */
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
    id: 'unseen',
    label: 'สิ่งที่มองไม่เห็น',
    subtitle: 'สิ่งศักดิ์สิทธิ์ แรงหนุนเบื้องหลัง และคำแนะนำทางออก',
    icon: Eye,
    subTopics: [
      { id: 'unseen-sacred', label: 'สิ่งศักดิ์สิทธิ์', promptHint: 'รับฟังสัญญาณแห่งศรัทธา แรงเกื้อหนุนจากสิ่งศักดิ์สิทธิ์ และการเสริมบุญใจ' },
      {
        id: 'unseen-solution',
        label: 'คำแนะนำทางออก',
        promptHint: 'เปิดมุมมองเหนือความกังวลเพื่อมองเห็นทางออกที่ซ่อนอยู่ในสถานการณ์นี้',
        readingFieldOverride: 'advice',
      },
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

const POSITION_TITLES = [
  'ตำแหน่งที่ 1 · รากฐานและสถานการณ์ปัจจุบัน',
  'ตำแหน่งที่ 2 · บทเรียนใจและสิ่งที่กำลังขับเคลื่อน',
  'ตำแหน่งที่ 3 · แนวโน้มและทางคลี่คลาย',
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
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ThreeCardCategory | null>('work');
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<string>('work-problem');
  const [shuffledIds, setShuffledIds] = useState<number[]>(() => shuffleCardIds(cards));
  const [isShuffling, setIsShuffling] = useState(false);
  const [drawnCardIds, setDrawnCardIds] = useState<number[]>([]);
  const [unlockedSession, setUnlockedSession] = useState(false);
  const [quotaAlert, setQuotaAlert] = useState<string | null>(null);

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
  const selectableRow = useMemo(
    () =>
      shuffledIds
        .slice(0, 15)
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

  const handleSelectCategory = (cat: ThreeCardCategory) => {
    const meta = CATEGORIES.find((c) => c.id === cat);
    setSelectedCategory(cat);
    setSelectedSubTopicId(meta?.subTopics[0]?.id ?? '');
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
  };

  const handleSelectSubTopic = (subTopicId: string) => {
    setSelectedSubTopicId(subTopicId);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
  };

  const handleUnlockWithPoints = () => {
    if (!onSpendPointsForThreeCards) return;
    const ok = onSpendPointsForThreeCards();
    if (!ok) {
      setQuotaAlert('แต้มสะสมไม่เพียงพอ (ต้องใช้ 100 แต้ม) สามารถสะสมเพิ่มจากภารกิจเช็คอินหรือชวนเพื่อนได้ค่ะ');
      return;
    }
    setUnlockedSession(true);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    setShuffledIds(shuffleCardIds(cards));
  };

  const finishThreeCardSession = (cat: ThreeCardCategory, trioCards: OracleCard[]) => {
    if (unlockedSession) {
      setUnlockedSession(false);
    } else {
      onThreeCardsCompleted?.(cat, trioCards);
    }
  };

  const handleShuffle = () => {
    if (!selectedCategory || isShuffling) return;
    if (requiresUnlock) {
      setQuotaAlert(
        'กรุณากด “ใช้ 100 แต้ม เปิดไพ่ 3 ใบ” หรือสมัครสมาชิกพื้นฐาน/VIP เพื่อเปิดไพ่ 3 ใบค่ะ',
      );
      return;
    }
    setIsShuffling(true);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    window.setTimeout(() => {
      setShuffledIds(shuffleCardIds(cards));
      setIsShuffling(false);
    }, 450);
  };

  const handleQuickDrawThree = () => {
    if (!selectedCategory || isShuffling) return;
    if (requiresUnlock) {
      setQuotaAlert(
        'กรุณากด “ใช้ 100 แต้ม เปิดไพ่ 3 ใบ” หรืออัปเกรดสมาชิก VIP เพื่อเปิดไพ่ 3 ใบไม่จำกัดค่ะ',
      );
      return;
    }
    setIsShuffling(true);
    setDrawnCardIds([]);
    setQuotaAlert(null);
    window.setTimeout(() => {
      const freshIds = shuffleCardIds(cards);
      const trioIds = freshIds.slice(0, 3);
      const trioCards = trioIds
        .map((id) => cardMap.get(id))
        .filter((c): c is OracleCard => Boolean(c));
      setShuffledIds(freshIds);
      setDrawnCardIds(trioIds);
      setIsShuffling(false);
      finishThreeCardSession(selectedCategory, trioCards);
    }, 500);
  };

  const handlePickSlotCard = (card: OracleCard) => {
    if (!selectedCategory || isShuffling) return;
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

  return (
    <section id="three-cards" className="border-b border-[#EAE2F8] bg-[#FAF8FF] py-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#6D28D9]">
            อ่านพลังงานเจาะลึก 3 ตำแหน่ง · ฐานข้อมูลเฉพาะไพ่จิตเดิมแท้ 99 ใบ
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#241442] sm:text-3xl">
            สุ่มไพ่ 3 ใบ — เลือกหมวดและหัวข้อคำถามเจาะลึก
          </h2>
          <p className="mt-2 text-base text-[#59487A]">
            ขั้นตอนที่ 1 เลือกหมวดหลักที่สนใจ จากนั้นเลือกหัวข้อคำถามเฉพาะเจาะจง แล้วสับไพ่เปิดให้ครบทั้ง 3 ตำแหน่ง
          </p>
        </div>

        {/* Quota & Membership Status Strip for 3-Card Mode */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDF5] bg-white px-4 py-3 text-xs text-[#473866]">
          <div>
            {isVip ? (
              <span className="font-semibold text-[#1E6B3C]">
                สิทธิ์สมาชิก VIP: เปิดไพ่จิตเดิมแท้ 3 ใบแบบเฉพาะเจาะจงได้ไม่จำกัดคำถาม
              </span>
            ) : unlockedSession ? (
              <span className="font-semibold text-[#1E6B3C]">
                แลก {THREE_CARD_POINTS_COST} แต้มสำเร็จ! เลือกเปิดไพ่ 3 ใบในหัวข้อที่ต้องการได้เลยค่ะ
              </span>
            ) : isBasic && !isBasicThreeCardTrialExpired ? (
              <span>
                สมาชิกพื้นฐาน (ทดลองฟรี 7 วัน — วันที่{' '}
                <strong className="text-[#4C1D95]">{basicThreeCardTrialDaysUsed}/7</strong>): เปิดไพ่ 3 ใบวันละ 3 ครั้ง (วันนี้คงเหลือ{' '}
                <strong className="text-[#4C1D95]">{basicThreeCardsLeft} ครั้ง</strong> · หมดสิทธิ์ใช้{' '}
                <strong>{THREE_CARD_POINTS_COST} แต้ม/ครั้ง</strong>)
              </span>
            ) : isBasic && isBasicThreeCardTrialExpired ? (
              <span className="font-semibold text-[#92400E]">
                สมาชิกพื้นฐาน: ครบสิทธิ์ทดลองเปิดไพ่ 3 ใบฟรี 7 วันแล้ว · สมัคร VIP เพื่อเปิดไม่จำกัด หรือใช้ {THREE_CARD_POINTS_COST} แต้ม/ครั้ง
              </span>
            ) : (
              <span>
                โหมดไพ่ 3 ใบเฉพาะเจาะจง: สมาชิกพื้นฐาน 99 บ. (ฟรีวันละ 3 ครั้ง นาน 7 วัน) · VIP ไม่จำกัด · หรือสมาชิกฟรีใช้{' '}
                <strong className="text-[#4C1D95]">{THREE_CARD_POINTS_COST} แต้ม/ครั้ง</strong>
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
              <span>{isFree ? 'ดูแพ็กเกจพื้นฐาน 99 บ. / VIP' : 'อัปเกรด VIP เปิดไม่จำกัด'}</span>
            </button>
          )}
        </div>

        {/* Step 1: 6 Main Category Selector Cards */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-colors duration-150 ${
                  isSelected
                    ? 'border-[#4C1D95] bg-[#4C1D95] text-white shadow-sm'
                    : 'border-[#E5DDF5] bg-white text-[#241442] hover:border-[#B69CE9] hover:bg-[#F5F0FC]'
                }`}
              >
                {showIcons && (
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      isSelected ? 'bg-white/15 text-[#F8DC88]' : 'bg-[#F3EEFC] text-[#5B21B6]'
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
                        isSelected ? 'text-[#F8DC88]' : 'text-[#7D6C9E]'
                      }`}
                    >
                      ({cat.subTopics.length} หัวข้อ)
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-xs leading-relaxed ${
                      isSelected ? 'text-white/85' : 'text-[#645382]'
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
          <div className="mt-5 rounded-2xl border border-[#DFD2F7] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#6D28D9]">
                  ขั้นตอนที่ 2 · เลือกหัวข้อคำถามใน{activeCategoryMeta.label}
                </p>
                {activeSubTopic && (
                  <p className="mt-0.5 text-xs text-[#59487A]">
                    เจาะลึกเรื่อง “<strong className="text-[#241442]">{activeSubTopic.label}</strong>” — {activeSubTopic.promptHint}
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
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'border-[#4C1D95] bg-[#F5C542] text-[#241442] shadow-xs'
                        : 'border-[#E5DDF5] bg-[#FAF8FF] text-[#3B1F6B] hover:border-[#B69CE9] hover:bg-[#F3EEFC]'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5 text-[#4C1D95]" />}
                    <span>{topic.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Controls + Quota Gate or 3 Card Slots */}
        <div className="mt-6 rounded-2xl border border-[#E5DDF5] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAF9] pb-5">
            <div>
              <p className="text-xs font-semibold text-[#6D28D9]">
                {activeCategoryMeta && activeSubTopic
                  ? `${activeCategoryMeta.label} · หัวข้อ: ${activeSubTopic.label}`
                  : 'กรุณาเลือกหมวดและหัวข้อคำถามด้านบนก่อนเริ่มสับไพ่'}
              </p>
              <p className="mt-1 text-sm text-[#473866]">
                {activeCategoryMeta
                  ? drawnCards.length < 3
                    ? requiresUnlock
                      ? `กดใช้ ${THREE_CARD_POINTS_COST} แต้มเพื่อเปิดไพ่ 3 ใบ หรือสมัครสมาชิก VIP เพื่อเปิดไม่จำกัด`
                      : `เลือกหยิบไพ่เพิ่มอีก ${3 - drawnCards.length} ใบ หรือกด “สุ่มเปิดทั้ง 3 ใบ”`
                    : `เปิดครบทั้ง 3 ตำแหน่งแล้ว อ่านคำทำนายเฉพาะเรื่อง “${activeSubTopic?.label ?? activeCategoryMeta.label}” ด้านล่าง`
                  : 'เลือกหมวดและหัวข้อเพื่อให้ระบบดึงคำทำนายเฉพาะด้านจากไพ่ทั้ง 3 ใบ'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {requiresUnlock ? (
                <>
                  <button
                    type="button"
                    onClick={handleUnlockWithPoints}
                    disabled={points < THREE_CARD_POINTS_COST}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-5 text-sm font-semibold text-[#241442] transition-colors hover:bg-[#EAB62B] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Coins className="h-4 w-4" />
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
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4C1D95] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#3B1578] whitespace-nowrap shrink-0"
                    >
                      <Crown className="h-4 w-4 text-[#F8DC88]" />
                      <span>สมัครสมาชิก VIP</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!selectedCategory || isShuffling}
                    onClick={handleShuffle}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D8CBF2] bg-[#FAF8FF] px-4 text-sm font-medium text-[#3B1F6B] transition-colors hover:bg-[#F1E9FC] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Shuffle className={`h-4 w-4 ${isShuffling ? 'animate-spin' : ''}`} />
                    <span>สับไพ่</span>
                  </button>

                  <button
                    type="button"
                    disabled={!selectedCategory || isShuffling}
                    onClick={handleQuickDrawThree}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F5C542] px-5 text-sm font-semibold text-[#241442] transition-colors hover:bg-[#EAB62B] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{drawnCards.length === 3 ? 'สุ่มไพ่ 3 ใบใหม่' : 'สุ่มเปิดทั้ง 3 ใบ'}</span>
                  </button>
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

          {/* Friendly Lock / Redeem Notice when quota is exhausted or trial ended and no cards currently shown */}
          {requiresUnlock && drawnCards.length === 0 && (
            <div className="mt-6 rounded-2xl border border-[#DFD2F7] bg-[#FAF8FF] p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#3B1F6B] text-[#F8DC88]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#241442]">
                {isBasic && isBasicThreeCardTrialExpired
                  ? 'ครบสิทธิ์ทดลองเปิดไพ่ 3 ใบฟรี 7 วันสำหรับสมาชิกพื้นฐานแล้วค่ะ'
                  : isBasic
                    ? 'ใช้สิทธิ์เปิดไพ่ 3 ใบฟรีวันนี้ครบ 3 ครั้งแล้วค่ะ'
                    : 'ปลดล็อกการเปิดไพ่จิตเดิมแท้ 3 ใบแบบเฉพาะเจาะจง'}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-[#59487A]">
                คุณสามารถใช้ <strong>{THREE_CARD_POINTS_COST} แต้มสะสม</strong> เพื่อเปิดไพ่ 3 ใบในหัวข้อ “
                <strong>{activeSubTopic?.label ?? activeCategoryMeta?.label}</strong>” ได้ทันที (แต้มคงเหลือ{' '}
                <strong className="tabular-nums text-[#4C1D95]">{points.toLocaleString('th-TH')} แต้ม</strong>) หรือสมัคร{' '}
                <strong>สมาชิก VIP (299 บาท/เดือน)</strong> เพื่อเปิดไพ่ 3 ใบได้ไม่จำกัดคำถามค่ะ
              </p>
            </div>
          )}

          {!requiresUnlock && selectedCategory && drawnCards.length < 3 && (
            <div className="mt-6">
              <p className="mb-3 text-xs text-[#645382]">
                ตั้งจิตถึงเรื่อง “<strong>{activeSubTopic?.label ?? activeCategoryMeta?.label}</strong>” แล้วคลิกเลือกไพ่ทีละใบ ({drawnCards.length}/3):
              </p>
              <div className="fan-scroll overflow-x-auto pb-3">
                <div className="mx-auto flex w-max items-end gap-2 px-2 pt-2">
                  {selectableRow.map((card, idx) => {
                    const alreadyPicked = drawnCardIds.includes(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={alreadyPicked || isShuffling}
                        onClick={() => handlePickSlotCard(card)}
                        aria-label={`เลือกไพ่ตำแหน่งที่ ${idx + 1}`}
                        className={`h-28 w-20 shrink-0 rounded-xl transition-transform duration-150 ${
                          alreadyPicked
                            ? 'opacity-25 scale-95 cursor-not-allowed'
                            : 'hover:-translate-y-2 focus-visible:-translate-y-2 focus-visible:outline-2 focus-visible:outline-[#4C1D95]'
                        }`}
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

          {/* 3 Card Positions Grid */}
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((slotIndex) => {
              const card = drawnCards[slotIndex];
              const cardLink = sanitizeLinkUrl(card?.linkUrl);
              return (
                <div
                  key={slotIndex}
                  className="flex flex-col rounded-2xl border border-[#EAE2F8] bg-[#FAF8FF] p-5"
                >
                  <p className="text-center text-xs font-semibold text-[#5B21B6]">
                    {POSITION_TITLES[slotIndex]}
                  </p>

                  <div className="mt-4 flex flex-1 flex-col items-center">
                    {card ? (
                      <>
                        <OracleCardFace
                          card={card}
                          customImageUrl={customImages[card.id]}
                          size="md"
                        />
                        <div className="mt-4 w-full text-center">
                          <p className="text-xs text-[#6D28D9] tabular-nums">
                            ใบที่ {card.id} / 99 · {card.mood}
                          </p>
                          <h3 className="mt-1 text-base font-bold text-[#241442]">
                            {card.thaiName}
                          </h3>
                          <p className="font-serif-en text-xs text-[#645382]">
                            {card.englishName}
                          </p>
                        </div>

                        {activeCategoryMeta && (
                          <div className="mt-4 w-full space-y-3 border-t border-[#E7DFF7] pt-4 text-left">
                            <div>
                              <p className="text-xs font-semibold text-[#4C1D95]">
                                คำทำนาย{activeCategoryMeta.label}
                                {activeSubTopic ? ` · ${activeSubTopic.label}` : ''}
                              </p>
                              <p className="mt-1 text-sm leading-relaxed text-[#473866]">
                                {card.readings[readingField]}
                              </p>
                            </div>

                            {readingField !== 'advice' && (
                              <div className="rounded-lg border border-[#E9D99B] bg-[#FFFDF5] p-3">
                                <p className="text-xs font-semibold text-[#6B4E00]">
                                  คำแนะนำเฉพาะใบนี้ ({activeSubTopic?.label ?? activeCategoryMeta.label})
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-[#473866]">
                                  {card.readings.advice}
                                </p>
                              </div>
                            )}

                            {cardLink && (
                              <a
                                href={cardLink}
                                target={cardLink.startsWith('#') ? undefined : '_blank'}
                                rel={cardLink.startsWith('#') ? undefined : 'noopener noreferrer'}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C1D95] hover:underline"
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
                        <div className="flex aspect-[3/4] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBB8EE] bg-white/80 p-4 text-center">
                          <span className="font-display text-2xl font-semibold tabular-nums text-[#B49AE4]">
                            0{slotIndex + 1}
                          </span>
                          <span className="mt-2 text-xs text-[#79679B]">
                            {selectedCategory
                              ? 'รอเปิดไพ่ตำแหน่งนี้'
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

          {drawnCards.length === 3 && activeCategoryMeta && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DFD2F7] bg-[#F7F3FD] px-6 py-5">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold text-[#5B21B6]">
                  บทสรุปภาพรวม 3 ใบ · {activeCategoryMeta.label}
                  {activeSubTopic ? ` (${activeSubTopic.label})` : ''}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2F1E4D]">
                  สำหรับคำถามเรื่อง <strong>“{activeSubTopic?.label ?? activeCategoryMeta.label}”</strong>{' '}
                  จากไพ่ทั้ง 3 ใบ ({drawnCards.map((c) => `“${c.thaiName}”`).join(' → ')})
                  สะท้อนเส้นทางจากการทำความเข้าใจรากฐานปัจจุบัน ({drawnCards[0].cardMeaning})
                  สู่การโอบรับบทเรียนใจ ({drawnCards[1].cardMeaning})
                  และคลี่คลายไปสู่ความชัดเจนและสงบใจผ่าน “{drawnCards[2].thaiName}”
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#CBB8EE] bg-white px-4 text-xs font-semibold text-[#4C1D95] transition-colors hover:bg-[#F3EEFC] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>ล้างกระดานและสับใหม่</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
