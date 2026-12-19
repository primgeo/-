import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  ExternalLink,
  PhoneCall,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { CARD_SHOP_PRODUCTS, EBOOK_PRODUCTS } from '../data/catalogData';
import { MemberProfile, MembershipTier, OrderLookupResult, ProductItem } from '../types/jitdermtae';
import { YouTubeReviewCard } from './YouTubeReviewCard';

interface VipEbookItem {
  productId: string;
  title: string;
  downloadUrl: string;
}

interface ShopAndEbooksSectionProps {
  onAddToCart: (product: ProductItem) => void;
  ebookCoverUrl?: string;
  shopDeckUrl?: string;
  showEbooks?: boolean;
  showCardShop?: boolean;
  recentOrderCodes?: string[];
  membershipTierId?: MembershipTier['id'];
  member?: MemberProfile | null;
  memberToken?: string | null;
  onOpenAuth?: (reason?: string) => void;
}

interface EbookSampleExcerpt {
  productId: string;
  buttonLabel: string;
  methodTag: string;
  chapterTitle: string;
  subtitle: string;
  openingQuote: string;
  paragraphs: string[];
  keyTakeawayTitle: string;
  keyTakeawayBody: string;
  practiceTitle: string;
  practiceSteps: string[];
  closingNote: string;
}

const EBOOK_SAMPLE_EXCERPTS: Record<string, EbookSampleExcerpt> = {
  'ebook-vol-1': {
    productId: 'ebook-vol-1',
    buttonLabel: 'อ่านตัวอย่างฟรี · วิธีที่ 1',
    methodTag: 'ตัวอย่างจาก Ebook เล่ม 1 · วิธีที่ 1 จาก 24 วิธี',
    chapterTitle: 'วิธีที่ 1: หยุดวิ่งตามความคิด เพื่อกลับมาได้ยินเสียงข้างใน',
    subtitle: 'จากเล่ม 1 “หยุดนิ่ง…ฟังเสียงข้างใน” · โดย อาจารย์วนีย์ณัท จิตเดิมแท้',
    openingQuote:
      '“เมื่อใจข้างนอกเงียบลงเพียงหนึ่งลมหายใจ คำตอบที่แท้จริงข้างในจะค่อยๆ ชัดเจนขึ้นโดยไม่ต้องฝืนบังคับ”',
    paragraphs: [
      'เวลาที่เรากำลังทุกข์ใจ กังวล หรือสับสน สิ่งแรกที่คนส่วนใหญ่มักทำคือ “พยายามคิดหาคำตอบให้เร็วที่สุด” เราจึงยิ่งวิ่งวนอยู่ในวงความคิดเดิมๆ ถามตัวเองซ้ำๆ ว่าทำไมถึงเป็นแบบนี้ หรือกลัวว่าอนาคตจะเกิดอะไรขึ้น จนเหนื่อยทั้งกายและใจ',
      'แท้จริงแล้ว ปมปัญหาในใจจำนวนมากไม่ได้หนักเพราะเหตุการณ์ตรงหน้าเพียงอย่างเดียว แต่หนักเพราะ “เสียงความคิดที่พูดแทรกไม่หยุด” จนกลบเสียงสงบของจิตเดิมแท้ไปหมด การแก้ปมที่ยั่งยืนจึงไม่ได้เริ่มจากการรีบแก้ข้างนอก แต่เริ่มจากการ “หยุดนิ่ง” เพื่อแยกให้ออกว่า เสียงไหนคือความกลัว และเสียงไหนคือความจริงใจของเราเอง',
    ],
    keyTakeawayTitle: 'หัวใจสำคัญของวิธีที่ 1',
    keyTakeawayBody:
      'คุณไม่จำเป็นต้องไล่ความคิดให้ออกไป เพียงแค่หยุดวิ่งตามมัน แล้วกลับมาสังเกตลมหายใจและร่างกายของตัวเองอย่างอ่อนโยน ความชัดเจนจะเกิดขึ้นเองเมื่อใจเริ่มนิ่ง',
    practiceTitle: 'แบบฝึกหัดทบทวนใจ 3 นาที (ลองทำได้ทันที)',
    practiceSteps: [
      'วางโทรศัพท์และภาระตรงหน้าลงชั่วครู่ นั่งในท่าที่สบายและผ่อนคลายบ่าไหล่',
      'หายใจเข้าลึกๆ ช้าๆ นับ 1–4 แล้วผ่อนลมหายใจออกยาวๆ นับ 1–6 ทำต่อเนื่อง 3 รอบ',
      'ถามตัวเองเบาๆ ว่า “ตอนนี้ใจเรากำลังรู้สึกอะไรอยู่จริง?” โดยไม่ต้องตัดสินว่าถูกหรือผิด แค่รับรู้ด้วยความเมตตา',
    ],
    closingNote:
      'นี่คือเพียงส่วนหนึ่งของ “วิธีที่ 1” — ใน Ebook เล่ม 1 ฉบับเต็มยังมีแนวทางปฏิบัติและแบบฝึกหัดครบทุกบท เพื่อพาคุณกลับมาอยู่กับความสงบและเสียงข้างในได้อย่างมั่นคงค่ะ',
  },
  'ebook-vol-2': {
    productId: 'ebook-vol-2',
    buttonLabel: 'อ่านตัวอย่างฟรี · วิธีที่ 5',
    methodTag: 'ตัวอย่างจาก Ebook เล่ม 2 · วิธีที่ 5 จาก 24 วิธี',
    chapterTitle: 'วิธีที่ 5: ตั้งคำถามกลับด้าน เพื่อปลดล็อกกรอบความคิดเดิม',
    subtitle: 'จากเล่ม 2 “เปลี่ยนมุมมอง…ปลดล็อกความคิด” · โดย อาจารย์วนีย์ณัท จิตเดิมแท้',
    openingQuote:
      '“หลายครั้งเราไม่ได้ติดอยู่ในทางตัน แต่เรากำลังมองประตูทางออกผ่านกรอบความเชื่อเดิมที่เคยเจ็บปวดมาก่อน”',
    paragraphs: [
      'สมองของเรามักจดจำประสบการณ์ที่ไม่สมหวังในอดีต แล้วสร้างเป็น “กรอบความคิดอัตโนมัติ” เพื่อปกป้องไม่ให้เราเจ็บซ้ำ เช่น “ฉันคงไม่ดีพอ”, “ทำไปก็คงไม่สำเร็จเหมือนเดิม” หรือ “คนรอบข้างคงไม่เข้าใจเราหรอก” ทั้งที่สถานการณ์วันนี้เปลี่ยนไปแล้ว',
      'วิธีที่ 5 ชวนคุณฝึกศิลปะการ “เปลี่ยนคำถาม” เพราะคำถามที่เราถามตัวเองจะเป็นตัวกำหนดทิศทางของใจ หากถามว่า “ทำไมฉันถึงโชคร้ายแบบนี้” ใจจะยิ่งหดหู่และมองหาแต่ความผิดพลาด แต่เมื่อเปลี่ยนคำถามกลับด้านเป็น “เหตุการณ์นี้กำลังสอนอะไร หรือเปิดโอกาสใหม่แบบไหนให้ฉันได้บ้าง” สมองและหัวใจจะเริ่มมองเห็นทางออกที่เบาสบายขึ้นทันที',
    ],
    keyTakeawayTitle: 'หัวใจสำคัญของวิธีที่ 5',
    keyTakeawayBody:
      'ความจริงมีหลายมุมมองเสมอ การปลดล็อกความคิดไม่ได้แปลว่าหลอกตัวเองว่าไม่เจ็บ แต่คือการอนุญาตให้ตัวเองมองเห็น “ความเป็นไปได้ใหม่” นอกเหนือจากความกลัวเดิม',
    practiceTitle: '3 คำถามปลดล็อกใจเมื่อเจอเรื่องติดขัด',
    practiceSteps: [
      'เขียนความคิดที่ทำให้คุณกังวลที่สุดในตอนนี้ลงบนกระดาษ 1 ประโยค',
      'ถามกลับตัวเองว่า “เรื่องนี้เป็นความจริง 100% หรือเป็นเพียงความกลัวที่ฉันคาดเดาไว้ล่วงหน้า?”',
      'ลองเขียนมุมมองใหม่ที่เป็นมิตรกับตัวเองขึ้นอีก 1 ข้อ เช่น “ถ้าเพื่อนสนิทเจอเรื่องนี้ ฉันจะให้กำลังใจเขาว่าอย่างไร?”',
    ],
    closingNote:
      'นี่คือตัวอย่างส่วนหนึ่งของ “วิธีที่ 5” — ใน Ebook เล่ม 2 ฉบับเต็มยังมีกรณีศึกษาจริงและเครื่องมือปรับมุมมองอีกหลายวิธี ที่ช่วยให้คุณคลายกรอบเดิมและก้าวต่อได้อย่างโล่งใจค่ะ',
  },
  'ebook-vol-3': {
    productId: 'ebook-vol-3',
    buttonLabel: 'อ่านตัวอย่างฟรี · วิธีที่ 11',
    methodTag: 'ตัวอย่างจาก Ebook เล่ม 3 · วิธีที่ 11 จาก 24 วิธี',
    chapterTitle: 'วิธีที่ 11: อนุญาตให้ตัวเองได้รู้สึก โดยไม่ซ้ำเติมหรือตัดสินหัวใจตัวเอง',
    subtitle: 'จากเล่ม 3 “โอบกอดทุกความรู้สึก…ด้วยความเมตตา” · โดย อาจารย์วนีย์ณัท จิตเดิมแท้',
    openingQuote:
      '“บาดแผลในใจไม่ได้หายไปเพราะเราแกล้งทำเป็นเข้มแข็ง แต่จะค่อยๆ คลี่คลายเมื่อเรายอมรับและโอบกอดความรู้สึกนั้นด้วยความเมตตา”',
    paragraphs: [
      'หลายคนเติบโตมากับความเชื่อว่า “คนเก่งต้องไม่ร้องไห้” หรือ “ไม่ควรเสียใจกับเรื่องเดิมๆ นานเกินไป” ทุกครั้งที่ความเศร้า ความน้อยใจ หรือความผิดหวังผุดขึ้นมา เราจึงรีบกดมันลงไป หรือดุตัวเองในใจว่า “ทำไมถึงยังอ่อนแออยู่อีก” จนความเจ็บปวดชั้นที่หนึ่งกลายเป็นความทุกข์ชั้นที่สองจากการตำหนิตัวเอง',
      'วิธีที่ 11 ชวนคุณวางบทบาท “ผู้พิพากษาในใจ” ลงชั่วคราว แล้วเปลี่ยนมาเป็น “เพื่อนที่เข้าใจตัวเองที่สุด” เมื่อคุณกล้าพูดกับใจตัวเองอย่างอ่อนโยนว่า “ไม่เป็นไรเลยที่วันนี้เรายังเสียใจอยู่” ความตึงเครียดที่ค้างคามานานจะเริ่มคลายตัวลง เหมือนก้อนน้ำแข็งที่ค่อยๆ ละลายเมื่อได้รับไออุ่นแห่งความเมตตา',
    ],
    keyTakeawayTitle: 'หัวใจสำคัญของวิธีที่ 11',
    keyTakeawayBody:
      'ทุกอารมณ์ที่เกิดขึ้นล้วนเป็นสัญญาณที่กำลังบอกว่าใจเราต้องการการดูแล การไม่ผลักไสความรู้สึกและไม่ซ้ำเติมตัวเอง คือจุดเริ่มต้นของการเยียวยาปมค้างใจอย่างแท้จริง',
    practiceTitle: 'แบบฝึกหัดโอบกอดใจตัวเอง (ทำได้ก่อนนอน 3 นาที)',
    practiceSteps: [
      'วางมือข้างหนึ่งเบาๆ ที่กลางหน้าอก เพื่อส่งสัญญาณความอบอุ่นและปลอดภัยให้ร่างกาย',
      'ตั้งชื่อความรู้สึกที่ค้างอยู่ในใจตอนนี้แบบตรงไปตรงมา เช่น “ตอนนี้ใจกำลังเหนื่อย” หรือ “ตอนนี้กำลังน้อยใจอยู่”',
      'พูดกับตัวเองในใจด้วยน้ำเสียงอ่อนโยนว่า “ขอบคุณที่อดทนมาถึงวันนี้นะ ฉันอนุญาตให้เธอได้พักและค่อยๆ เยียวยาตัวเอง”',
    ],
    closingNote:
      'นี่คือตัวอย่างส่วนหนึ่งของ “วิธีที่ 11” — ใน Ebook เล่ม 3 ฉบับเต็มยังมีวิธีคลายปมอดีต การให้อภัยตัวเอง และการกลับมาเป็นมิตรกับหัวใจตัวเองอีกครบทุกขั้นตอนค่ะ',
  },
  'ebook-vol-4': {
    productId: 'ebook-vol-4',
    buttonLabel: 'อ่านตัวอย่างฟรี · วิธีที่ 17',
    methodTag: 'ตัวอย่างจาก Ebook เล่ม 4 · วิธีที่ 17 จาก 24 วิธี',
    chapterTitle: 'วิธีที่ 17: ตั้งเข็มทิศชีวิตจากความจริงใจ ไม่ใช่จากแรงกดดันรอบข้าง',
    subtitle: 'จากเล่ม 4 “ก้าวไปข้างหน้า…สร้างชีวิตที่ปรารถนา” · โดย อาจารย์วนีย์ณัท จิตเดิมแท้',
    openingQuote:
      '“เมื่อก้าวเดินออกจากจุดที่สงบและรู้ชัดว่าใจเราปรารถนาสิ่งใด ทุกก้าวข้างหน้าจะมั่นคงและเบาสบายกว่าการวิ่งแข่งตามมาตรฐานของใครอื่น”',
    paragraphs: [
      'หลายครั้งที่เราพยายามตั้งเป้าหมายใหม่ๆ แล้วรู้สึกหมดไฟกลางทาง ไม่ใช่เพราะเราขาดความพยายาม แต่เพราะเป้าหมายเหล่านั้นอาจถูกสร้างขึ้นจาก “ความกลัวว่าจะไม่ดีพอ” หรือ “อยากให้คนอื่นยอมรับ” เมื่อใจข้างในไม่ได้เห็นด้วยอย่างแท้จริง การลงมือทำจึงเต็มไปด้วยแรงฝืนและความเหนื่อยล้า',
      'วิธีที่ 17 ชวนคุณแยกให้ออกระหว่าง “ความสำเร็จที่โลกบอกให้มี” กับ “ชีวิตที่ทำให้ใจคุณสงบและมีคุณค่าจริง” แล้วเริ่มออกแบบก้าวเล็กๆ ที่ทำได้ทันทีในวันนี้ เพราะการเปลี่ยนแปลงชีวิตที่ยั่งยืนไม่ได้เกิดจากการฝืนทำเรื่องใหญ่เกินกำลังในวันเดียว แต่เกิดจากการลงมือทำอย่างมีสติและสม่ำเสมอในทิศทางที่ตรงกับจิตเดิมแท้ของคุณ',
    ],
    keyTakeawayTitle: 'หัวใจสำคัญของวิธีที่ 17',
    keyTakeawayBody:
      'เป้าหมายที่ดีไม่จำเป็นต้องยิ่งใหญ่จนน่ากลัว แต่ต้อง “ชัดเจน ตรงกับใจ และเริ่มก้าวแรกได้จริงวันนี้” ความมั่นใจจะเติบโตขึ้นทุกครั้งที่คุณทำตามคำสัญญากับตัวเอง',
    practiceTitle: 'แบบฝึกหัดวางเข็มทิศชีวิต 3 ข้อ (เขียนลงสมุด)',
    practiceSteps: [
      'เขียนภาพชีวิตในอีก 1 ปีข้างหน้าที่ทำให้คุณตื่นมาแล้วรู้สึก “สบายใจและภูมิใจในตัวเอง” 1 ย่อหน้าสั้นๆ',
      'คัดเลือกเพียง “1 เรื่องสำคัญที่สุด” ที่ถ้าคุณเริ่มลงมือทำในเดือนนี้ จะช่วยให้เข้าใกล้ภาพชีวิตนั้นมากขึ้น',
      'แตกเรื่องนั้นให้เล็กลงเหลือ “ก้าวแรก 15 นาที” ที่คุณสามารถทำได้ทันทีภายในวันพรุ่งนี้ โดยไม่ต้องรอให้พร้อม 100%',
    ],
    closingNote:
      'นี่คือตัวอย่างส่วนหนึ่งของ “วิธีที่ 17” — ใน Ebook เล่ม 4 ฉบับเต็มยังมีแผนปฏิบัติการสร้างวินัยอย่างอ่อนโยน และแนวทางพาชีวิตก้าวไปข้างหน้าอย่างมั่นคงครบทุกบทค่ะ',
  },
};

export const ShopAndEbooksSection: React.FC<ShopAndEbooksSectionProps> = ({
  onAddToCart,
  ebookCoverUrl,
  shopDeckUrl,
  showEbooks = true,
  showCardShop = true,
  recentOrderCodes = [],
  membershipTierId = 'free',
  member = null,
  memberToken = null,
  onOpenAuth,
}) => {
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderLookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [previewSampleId, setPreviewSampleId] = useState<string | null>(null);
  const [vipEbooks, setVipEbooks] = useState<VipEbookItem[]>([]);
  const [vipEbooksLoading, setVipEbooksLoading] = useState(false);
  const [myOrders, setMyOrders] = useState<OrderLookupResult[]>([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);
  const activeSample = previewSampleId ? EBOOK_SAMPLE_EXCERPTS[previewSampleId] ?? null : null;
  const activeSampleProduct = activeSample
    ? EBOOK_PRODUCTS.find((p) => p.id === activeSample.productId) ?? null
    : null;

  const isVipMember =
    membershipTierId === 'vip-monthly' ||
    membershipTierId === 'vip-yearly' ||
    membershipTierId === 'vip-lifetime';

  const loadMemberEbookAccess = async (token: string) => {
    setVipEbooksLoading(true);
    setMyOrdersLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [vipRes, ordersRes] = await Promise.all([
        fetch('/api/member/vip-ebooks', { headers }),
        fetch('/api/member/my-orders', { headers }),
      ]);
      if (vipRes.ok) {
        const vipData = (await vipRes.json()) as { ebooks?: VipEbookItem[] };
        setVipEbooks(vipData.ebooks ?? []);
      } else {
        setVipEbooks([]);
      }
      if (ordersRes.ok) {
        const ordData = (await ordersRes.json()) as { orders?: OrderLookupResult[] };
        setMyOrders(ordData.orders ?? []);
      } else {
        setMyOrders([]);
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setVipEbooksLoading(false);
      setMyOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (!showEbooks) return;
    if (!memberToken) {
      setVipEbooks([]);
      setMyOrders([]);
      return;
    }
    void loadMemberEbookAccess(memberToken);
  }, [showEbooks, memberToken, membershipTierId, recentOrderCodes.length]);

  const vipEbookUrlMap = new Map<string, string>(
    vipEbooks
      .filter((eb) => /^https?:\/\//i.test(eb.downloadUrl.trim()))
      .map((eb) => [eb.productId, eb.downloadUrl.trim()]),
  );

  const handleLookup = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setLookupCode(clean);
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await fetch(`/api/orders/lookup?code=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as OrderLookupResult & { error?: string };
      if (!res.ok) {
        setLookupError(data.error || 'ไม่พบรหัสคำสั่งซื้อนี้');
        return;
      }
      setLookupResult(data);
    } catch {
      setLookupError('ไม่สามารถตรวจสอบสิทธิ์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <>
      {/* Ebook 24 วิธีแก้ปมปัญหาในใจ */}
      {showEbooks && (
        <section id="ebooks" className="theme-shop scroll-mt-28 border-b-2 border-[#9EBCEB] py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#248999]">
                ห้องสมุดพัฒนาตนเอง · โดย อาจารย์วนีย์ณัท จิตเดิมแท้
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                Ebook 24 วิธีแก้ปมปัญหาในใจ
              </h2>
              <p className="mt-2 text-base text-[#4B4376]">
                ถ่ายทอดแนวคิดปรัชญาและจิตวิทยาการดูแลใจอย่างเป็นขั้นตอน ครบทั้งเล่ม 1–4 และชุดรวมเล่มสมบูรณ์
              </p>
            </div>

            {/* VIP Free Ebook Instant Reading Panel */}
            {isVipMember && (
              <div className="mt-7 rounded-2xl border-2 border-[#A7DFC6] bg-gradient-to-br from-[#F2FBF6] via-white to-[#F4F0FE] p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E6B3C] text-[#FFE89E]">
                      <Crown className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#164E2E] sm:text-lg">
                        สิทธิ์อ่าน Ebook ฟรีสำหรับสมาชิก VIP ของคุณ
                        {member?.name ? ` (คุณ${member.name})` : ''}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#2F5E42] sm:text-sm">
                        {membershipTierId === 'vip-monthly'
                          ? 'สมาชิก VIP รายเดือน รับสิทธิ์เปิดอ่าน Ebook เล่ม 1 “หยุดนิ่ง…ฟังเสียงข้างใน” ฟรีทันทีค่ะ'
                          : 'สมาชิก VIP รายปี รับสิทธิ์เปิดอ่าน Ebook ครบชุดทั้งเล่ม 1–4 (24 วิธีแก้ปมปัญหาในใจ) ฟรีทันทีค่ะ'}
                      </p>
                    </div>
                  </div>

                  {memberToken ? (
                    <button
                      type="button"
                      onClick={() => void loadMemberEbookAccess(memberToken)}
                      disabled={vipEbooksLoading}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#A7DFC6] bg-white px-3 text-xs font-bold text-[#1E6B3C] hover:bg-[#E9F9EF] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${vipEbooksLoading ? 'animate-spin' : ''}`} />
                      <span>อัปเดตลิงก์</span>
                    </button>
                  ) : (
                    onOpenAuth && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAuth('ยืนยันรหัส PIN สมาชิก VIP เพื่อเปิดลิงก์อ่าน Ebook ฟรีทันทีค่ะ')
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1E6B3C] px-4 text-xs font-bold text-white hover:bg-[#16532E]"
                      >
                        <span>ยืนยันตัวตนเพื่อเปิดอ่านฟรี</span>
                      </button>
                    )
                  )}
                </div>

                {memberToken && vipEbooks.length > 0 && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {vipEbooks.map((eb) => {
                      const validUrl = /^https?:\/\//i.test(eb.downloadUrl.trim())
                        ? eb.downloadUrl.trim()
                        : '';
                      return (
                        <div
                          key={eb.productId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBEBD9] bg-white px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-[#241442] sm:text-sm">
                              {eb.title}
                            </p>
                            <p className="text-[11px] font-semibold text-[#1E6B3C]">
                              ปลดล็อกฟรีในสิทธิ์ VIP แล้ว
                            </p>
                          </div>
                          {validUrl ? (
                            <a
                              href={validUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#1E6B3C] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#16532E]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>เปิดอ่าน Ebook</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#645382]">
                              รออาจารย์แนบลิงก์ หรือทัก LINE @jitdermtae
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {EBOOK_PRODUCTS.map((item) => {
                const isBundle = item.id === 'ebook-bundle-4';
                const resolvedCover = ebookCoverUrl || item.imageUrl;
                const includedByVip =
                  (membershipTierId === 'vip-monthly' && item.id === 'ebook-vol-1') ||
                  ((membershipTierId === 'vip-yearly' || membershipTierId === 'vip-lifetime') &&
                    item.id !== 'ebook-bundle-4');
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-white ${
                      isBundle ? 'border-[#2E98A6] shadow-sm' : 'border-[#DCD7F2]'
                    }`}
                  >
                    {/* Portrait Book Cover Showcase (Vertical Aspect Ratio — Uncropped & Clean) */}
                    <div className="flex items-center justify-center border-b border-[#ECEAF8] bg-gradient-to-br from-[#FAF3FE] via-[#F2F3FD] to-[#EAF8FA] px-6 py-6">
                      <div className="aspect-[3/4] w-48 overflow-hidden rounded-xl border border-[#DFD2F7] bg-white shadow-md sm:w-52">
                        <img
                          src={resolvedCover}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#6D28D9]">
                            {item.tagLabel} · จิตเดิมแท้ Ebook
                          </p>
                          {includedByVip && (
                            <span className="text-[11px] font-semibold text-[#1E6B3C]">
                              ฟรีในสิทธิ์ VIP
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-lg font-bold leading-snug text-[#241442]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-[#5B21B6]">
                          {item.subtitle}
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#59487A]">
                          {item.description}
                        </p>

                        <ul className="mt-4 space-y-1.5 text-xs text-[#473866]">
                          {item.highlights.map((hl) => (
                            <li key={hl} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B21B6]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>

                        {EBOOK_SAMPLE_EXCERPTS[item.id] && (
                          <button
                            type="button"
                            onClick={() => setPreviewSampleId(item.id)}
                            className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#C8B9EE] bg-[#F7F4FE] px-3 text-xs font-bold text-[#4C1D95] transition-colors hover:border-[#6D28D9] hover:bg-[#EFE9FD]"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>{EBOOK_SAMPLE_EXCERPTS[item.id].buttonLabel}</span>
                          </button>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EFEAF9] pt-4">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-xl font-bold tabular-nums text-[#241442]">
                              {includedByVip ? 'ฟรี (VIP)' : `฿${item.price.toLocaleString('th-TH')}`}
                            </span>
                            {!includedByVip && item.originalPrice && (
                              <span className="text-xs tabular-nums text-[#8A7AA8] line-through">
                                ฿{item.originalPrice.toLocaleString('th-TH')}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#6E5C91]">
                            {includedByVip ? 'รวมในสิทธิ์สมาชิก VIP แล้ว' : 'ไฟล์ Ebook (เปิดอ่านออนไลน์/PDF)'}
                          </span>
                        </div>

                        {includedByVip && vipEbookUrlMap.get(item.id) ? (
                          <a
                            href={vipEbookUrlMap.get(item.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1E6B3C] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#16532E] whitespace-nowrap shrink-0"
                          >
                            <ExternalLink className="h-4 w-4" />
                            <span>เปิดอ่านฟรี</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAddToCart(item)}
                            className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                              isBundle
                                ? 'prism-gradient-btn text-white shadow-xs'
                                : 'border border-[#2E98A6] bg-[#E8F8FA] text-[#185B68] hover:bg-[#D5F2F6]'
                            }`}
                          >
                            <ShoppingBag className="h-4 w-4" />
                            <span>ใส่ตะกร้า</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Customer Ebook Approval Status & Download Lookup */}
            <div className="mt-10 rounded-2xl border border-[#DFD2F7] bg-white p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#241442]">
                    ตรวจสอบสิทธิ์และดาวน์โหลด Ebook ของฉัน
                  </h3>
                  <p className="mt-1 text-xs text-[#59487A]">
                    หลังสั่งซื้อ Ebook และอาจารย์อนุมัติสิทธิ์ในระบบแล้ว กรอกรหัสคำสั่งซื้อ (เช่น JDT-ORD-123456) เพื่อดาวน์โหลดไฟล์ทันที
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLookup(lookupCode);
                  }}
                  className="flex w-full max-w-md gap-2"
                >
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="กรอกรหัสคำสั่งซื้อ JDT-ORD-xxxxxx"
                    className="h-10 flex-1 rounded-xl border border-[#DDD2F4] bg-[#FAF8FF] px-3.5 text-sm text-[#241442] focus:border-[#5B21B6] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4C1D95] px-4 text-xs font-semibold text-white hover:bg-[#3B1578] disabled:opacity-60 whitespace-nowrap"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>{lookupLoading ? 'กำลังตรวจ...' : 'เช็คสิทธิ์'}</span>
                  </button>
                </form>
              </div>

              {recentOrderCodes.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#645382]">คำสั่งซื้อล่าสุดของคุณ:</span>
                  {recentOrderCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleLookup(code)}
                      className="rounded-lg border border-[#DFD2F7] bg-[#FAF8FF] px-2.5 py-1 font-semibold tabular-nums text-[#4C1D95] hover:bg-[#F3EEFC]"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              {lookupError && (
                <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                  {lookupError}
                </p>
              )}

              {lookupResult && (
                <div className="mt-4 rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#241442]">
                        คำสั่งซื้อ {lookupResult.orderCode} · คุณ{lookupResult.customerName}
                      </p>
                      {lookupResult.adminNote && (
                        <p className="mt-0.5 text-xs text-[#5B21B6]">
                          ข้อความจากอาจารย์: {lookupResult.adminNote}
                        </p>
                      )}
                    </div>

                    {lookupResult.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                        <Clock className="h-3.5 w-3.5" /> รออาจารย์ตรวจสอบและอนุมัติ
                      </span>
                    )}
                    {lookupResult.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#E9F9EF] px-3 py-1 text-xs font-semibold text-[#1E6B3C]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> อนุมัติแล้ว — พร้อมดาวน์โหลด
                      </span>
                    )}
                    {lookupResult.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#B91C1C]">
                        <XCircle className="h-3.5 w-3.5" /> ไม่ได้รับการอนุมัติ
                      </span>
                    )}
                  </div>

                  {lookupResult.status === 'approved' && lookupResult.downloads.length > 0 && (
                    <div className="mt-3.5 space-y-2 border-t border-[#E5DDF5] pt-3.5">
                      {lookupResult.downloads.map((dl) => (
                        <div
                          key={dl.productId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5DDF5] bg-white px-3.5 py-2.5"
                        >
                          <span className="text-xs font-semibold text-[#241442]">{dl.title}</span>
                          {/^https?:\/\//i.test(dl.downloadUrl.trim()) ? (
                            <a
                              href={dl.downloadUrl.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>ดาวน์โหลด Ebook</span>
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#645382]">
                              เปิดสิทธิ์แล้ว (รออาจารย์แนบลิงก์ไฟล์ในระบบหลังบ้าน หรือทัก LINE รับไฟล์)
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Logged-in Member's Automatic Order History & Direct Downloads */}
              {memberToken && (myOrdersLoading || myOrders.length > 0) && (
                <div className="mt-5 border-t border-[#EAE2F8] pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#241442]">
                      ประวัติคำสั่งซื้อ Ebook / ร้านค้าของฉัน ({myOrders.length} รายการ)
                    </h4>
                    <button
                      type="button"
                      onClick={() => void loadMemberEbookAccess(memberToken)}
                      disabled={myOrdersLoading}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B21B6] hover:underline disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${myOrdersLoading ? 'animate-spin' : ''}`} />
                      <span>รีเฟรชสถานะ</span>
                    </button>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {myOrders.map((ord) => (
                      <div
                        key={ord.orderCode}
                        className="rounded-xl border border-[#EAE2F8] bg-[#FAF8FF] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#241442] sm:text-sm">
                              {ord.orderCode} · ยอดสุทธิ ฿{ord.finalTotal.toLocaleString('th-TH')}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#59487A]">
                              {ord.items.map((it) => `${it.title} ×${it.quantity}`).join(' · ')}
                            </p>
                          </div>
                          {ord.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]">
                              <Clock className="h-3.5 w-3.5" /> รออาจารย์ตรวจสอบสลิป
                            </span>
                          )}
                          {ord.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#E9F9EF] px-2.5 py-1 text-[11px] font-semibold text-[#1E6B3C]">
                              <CheckCircle2 className="h-3.5 w-3.5" /> อนุมัติแล้ว — พร้อมเปิดอ่าน
                            </span>
                          )}
                          {ord.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C]">
                              <XCircle className="h-3.5 w-3.5" /> ไม่ได้รับการอนุมัติ
                            </span>
                          )}
                        </div>

                        {ord.status === 'approved' && ord.downloads.length > 0 && (
                          <div className="mt-2.5 space-y-1.5 border-t border-[#E5DDF5] pt-2.5">
                            {ord.downloads.map((dl) => (
                              <div
                                key={dl.productId}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5DDF5] bg-white px-3 py-2"
                              >
                                <span className="text-xs font-semibold text-[#241442]">{dl.title}</span>
                                {/^https?:\/\//i.test(dl.downloadUrl.trim()) ? (
                                  <a
                                    href={dl.downloadUrl.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F5C542] px-3 text-xs font-semibold text-[#241442] hover:bg-[#EAB62B]"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>เปิดอ่าน / ดาวน์โหลด</span>
                                  </a>
                                ) : (
                                  <span className="text-[11px] text-[#645382]">
                                    เปิดสิทธิ์แล้ว (ทัก LINE @jitdermtae รับไฟล์ได้ทันที)
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ร้านค้าไพ่ */}
      {showCardShop && (
        <section id="card-shop" className="theme-shop scroll-mt-28 border-b-2 border-[#95B2E6] py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#A83BB6]">
                สำรับไพ่คุณภาพงานพิมพ์สะสม · จัดส่งฟรีทั่วประเทศพร้อม Ebook และสิทธิ์เรียนส่วนตัว Online
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#1F1947] sm:text-3xl">
                ร้านค้า ไพ่ยิปซี และ ไพ่จิตเดิมแท้
              </h2>
              <p className="mt-2 text-base text-[#4B4376]">
                เลือกชุดไพ่จริงพร้อม Ebook ครบชุดและคอร์สสอนส่วนตัวทาง Online แบบเสียง 3–4 ครั้ง (นัดวันเวลาที่สะดวกทางไลน์แอด @jitdermtae)
              </p>
            </div>

            <div className="mt-7">
              <YouTubeReviewCard />
            </div>

            <div className="mt-9 grid gap-8 lg:grid-cols-2">
              {CARD_SHOP_PRODUCTS.map((deck) => {
                const isFlagship = deck.id === 'deck-jitdermtae-99';
                const resolvedImage = shopDeckUrl || deck.imageUrl;
                return (
                  <article
                    key={deck.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-[#FAF8FF] sm:flex-row ${
                      isFlagship ? 'border-[#CBB8EE]' : 'border-[#E5DDF5]'
                    }`}
                  >
                    {/* Vertical Card Back Product Preview — Uncropped Portrait */}
                    <div className="flex shrink-0 items-center justify-center border-b border-[#E5DDF5] bg-[#F3EEFC] p-6 sm:w-56 sm:border-r sm:border-b-0">
                      <div className="aspect-[3/4] w-44 overflow-hidden rounded-2xl border border-[#DFD2F7] bg-[#1E1038] shadow-md sm:w-full">
                        <img
                          src={resolvedImage}
                          alt={deck.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                    </div>

                    {/* Product Details & Price */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p className="text-xs font-semibold text-[#6D28D9]">
                          {deck.tagLabel}
                        </p>
                        <h3 className="mt-1 text-xl font-bold text-[#241442]">
                          {deck.title}
                        </h3>
                        {deck.copyrightNotice && (
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#D4B5F4] bg-[#F5ECFE] px-3 py-1.5 text-xs font-bold text-[#7A23A8]">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>{deck.copyrightNotice}</span>
                          </div>
                        )}
                        <p className="mt-2 text-sm font-medium leading-relaxed text-[#3B1F6B]">
                          {deck.subtitle}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-[#59487A]">
                          {deck.description}
                        </p>

                        <ul className="mt-4 space-y-2 text-sm text-[#3B2A5A]">
                          {deck.highlights.map((hl) => (
                            <li key={hl} className="flex items-start gap-2.5">
                              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#5B21B6]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>

                        {deck.contactCallbackNotice && (
                          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3D999] bg-[#FFFBEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#78350F]">
                            <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                            <span>{deck.contactCallbackNotice}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DDF5] pt-5">
                        <div>
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-display text-2xl font-bold tabular-nums text-[#241442]">
                              ฿{deck.price.toLocaleString('th-TH')}
                            </span>
                            {deck.originalPrice && (
                              <span className="text-sm tabular-nums text-[#8A7AA8] line-through">
                                ฿{deck.originalPrice.toLocaleString('th-TH')}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#645382]">จัดส่งฟรีทั่วประเทศ</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(deck)}
                          className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                            isFlagship
                              ? 'prism-gradient-btn text-white shadow-sm'
                              : 'border border-[#2E98A6] bg-[#E8F8FA] text-[#185B68] hover:bg-[#D5F2F6]'
                          }`}
                        >
                          <ShoppingBag className="h-4 w-4" />
                          <span>ใส่ตะกร้า</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Ebook Sample Preview Reader Modal (Vol 1 Method 1 & Vol 2 Method 5) */}
      {activeSample && activeSampleProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeSample.chapterTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18103D]/68 p-3 sm:p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewSampleId(null);
          }}
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4C5F5] bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="prism-dark-surface flex items-start justify-between gap-3 rounded-t-2xl px-5 py-4 text-white sm:px-6 sm:py-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCE8A6]">
                  <Sparkles className="h-3.5 w-3.5 text-[#7AE8E0]" />
                  <span>{activeSample.methodTag}</span>
                </p>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug sm:text-xl">
                  {activeSample.chapterTitle}
                </h3>
                <p className="mt-0.5 text-xs text-white/85">{activeSample.subtitle}</p>
              </div>
              <button
                type="button"
                aria-label="ปิดหน้าต่างตัวอย่าง"
                onClick={() => setPreviewSampleId(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Editorial Reading Content */}
            <div className="space-y-5 p-5 sm:p-7">
              <blockquote className="rounded-2xl border border-[#E4D9F7] bg-gradient-to-r from-[#FAF4FE] via-[#F6F5FE] to-[#EFF9FB] px-5 py-4 text-center font-display text-base font-bold leading-relaxed text-[#2A1D5C]">
                {activeSample.openingQuote}
              </blockquote>

              <div className="space-y-3.5 text-sm leading-relaxed text-[#2F2659] sm:text-base">
                {activeSample.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              <div className="rounded-2xl border border-[#CBE7EC] bg-[#F1FAFB] p-4 sm:p-5">
                <p className="text-xs font-bold text-[#155E6B]">{activeSample.keyTakeawayTitle}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1F4E59]">
                  {activeSample.keyTakeawayBody}
                </p>
              </div>

              <div className="rounded-2xl border border-[#F0DF9B] bg-[#FFFBEB] p-4 sm:p-5">
                <p className="text-xs font-bold text-[#7A5000]">{activeSample.practiceTitle}</p>
                <ol className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#523A0A]">
                  {activeSample.practiceSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C58B16] text-xs font-bold tabular-nums text-white">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <p className="text-xs leading-relaxed text-[#594E82]">{activeSample.closingNote}</p>

              {/* Sticky Footer Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2DAF5] bg-[#FAF8FF] p-4">
                <div>
                  <p className="text-xs font-bold text-[#241442]">{activeSampleProduct.title}</p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-display text-lg font-bold tabular-nums text-[#241442]">
                      ฿{activeSampleProduct.price.toLocaleString('th-TH')}
                    </span>
                    {activeSampleProduct.originalPrice && (
                      <span className="text-xs tabular-nums text-[#8A7AA8] line-through">
                        ฿{activeSampleProduct.originalPrice.toLocaleString('th-TH')}
                      </span>
                    )}
                    <span className="text-[11px] text-[#645382]">· ไฟล์ PDF ฉบับเต็ม</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewSampleId(null)}
                    className="h-10 rounded-xl border border-[#D4C8F3] bg-white px-4 text-xs font-semibold text-[#4B4376] hover:bg-[#F3EEFC]"
                  >
                    ปิดตัวอย่าง
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(activeSampleProduct);
                      setPreviewSampleId(null);
                    }}
                    className="prism-gradient-btn inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-xs whitespace-nowrap"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>สั่งซื้อเล่มเต็ม (฿{activeSampleProduct.price.toLocaleString('th-TH')})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
