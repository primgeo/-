export type SoulCategoryId =
  | 'self_worth'
  | 'emotional'
  | 'inner_child'
  | 'love'
  | 'family'
  | 'money'
  | 'career'
  | 'health'
  | 'social'
  | 'purpose';

export interface SoulCategoryMeta {
  id: SoulCategoryId;
  order: number;
  emoji: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  imageUrl: string;
  headerGradient: string;
  softBg: string;
  borderColor: string;
  textDark: string;
  accentHex: string;
  barGradient: string;
  strongAdvice: string;
  growingAdvice: string;
  healingAdvice: string;
  breathPracticeHint: string;
  ebookHint: string;
}

export const SOUL_ASSESSMENT_BANNER_URL =
  '/src/assets/images/soul_journey_banner_1797706453383.jpg';

const IMG_INNER = '/src/assets/images/soul_inner_self_1797706454329.jpg';
const IMG_LOVE = '/src/assets/images/soul_love_harmony_1797706454989.jpg';
const IMG_WEALTH = '/src/assets/images/soul_wealth_energy_1797706455455.jpg';
const IMG_PURPOSE = '/src/assets/images/soul_life_purpose_1797706455892.jpg';

export const SOUL_CATEGORIES: SoulCategoryMeta[] = [
  {
    id: 'self_worth',
    order: 1,
    emoji: '👑',
    title: 'ตัวตนและคุณค่าในตัวเอง',
    shortTitle: 'คุณค่าตัวเอง',
    subtitle: 'ความรักตัวเอง ความมั่นใจ และการยอมรับตัวตนที่แท้จริง',
    imageUrl: IMG_INNER,
    headerGradient: 'from-[#5B21B6] via-[#6D28D9] to-[#4C1D95]',
    softBg: 'bg-[#F5F0FF]',
    borderColor: 'border-[#C4B5FD]',
    textDark: 'text-[#3B0764]',
    accentHex: '#6D28D9',
    barGradient: 'from-[#7C3AED] to-[#4C1D95]',
    strongAdvice:
      'คุณมีฐานใจที่มั่นคงและเห็นคุณค่าในตัวเองอย่างเป็นธรรมชาติ กล้ายืนหยัดในแบบที่เป็นตัวเองโดยไม่หวั่นไหวต่อคำตัดสินภายนอก',
    growingAdvice:
      'คุณเริ่มรักและยอมรับตัวเองได้ดีแล้ว แต่อาจยังมีบางจังหวะที่เผลอเปรียบเทียบตัวเองกับคนอื่น ลองชื่นชมความสำเร็จเล็กๆ ของตัวเองทุกเย็นนะคะ',
    healingAdvice:
      'ใจของคุณอาจกำลังโหยหาการยอมรับและเผลอตำหนิตัวเองบ่อยเกินไป ถึงเวลาลดเสียงวิจารณ์ในหัวแล้วกลับมาโอบกอดตัวเองอย่างอ่อนโยนค่ะ',
    breathPracticeHint: 'ชุดคำพูดพลังใจหมวด “รักตัวเองและเห็นคุณค่าในตนเอง” ในวงแสงลมหายใจ',
    ebookHint: 'Ebook เล่ม 1: หยุดนิ่ง…ฟังเสียงข้างใน',
  },
  {
    id: 'emotional',
    order: 2,
    emoji: '🌊',
    title: 'อารมณ์และความเครียดสะสม',
    shortTitle: 'สมดุลอารมณ์',
    subtitle: 'การรู้เท่าทันความโกรธ เศร้า กังวล และพื้นที่พักใจ',
    imageUrl: IMG_INNER,
    headerGradient: 'from-[#0369A1] via-[#0284C7] to-[#0E7490]',
    softBg: 'bg-[#EFF8FF]',
    borderColor: 'border-[#93C5FD]',
    textDark: 'text-[#0C4A6E]',
    accentHex: '#0284C7',
    barGradient: 'from-[#0EA5E9] to-[#0369A1]',
    strongAdvice:
      'คุณมีวุฒิภาวะทางอารมณ์สูง สามารถสังเกตความรู้สึกของตัวเองได้ทันโดยไม่ถูกอารมณ์พัดพาไปง่ายๆ',
    growingAdvice:
      'โดยรวมคุณจัดการอารมณ์ได้ดี แต่อาจยังเก็บความเหนื่อยใจไว้เงียบๆ ในวันที่งานหนัก ลองแบ่งเวลาหายใจลึกๆ 5 นาทีก่อนนอนทุกคืนค่ะ',
    healingAdvice:
      'มีสัญญาณของอารมณ์ค้างคาและความเครียดสะสมที่ไม่ได้ระบายออก อย่าฝืนเข้มแข็งคนเดียวนะคะ ให้พื้นที่ตัวเองได้พักและปล่อยความรู้สึกออกมาอย่างปลอดภัยค่ะ',
    breathPracticeHint: 'ฝึกหายใจกรอบสี่เหลี่ยม 1–4 ในวงแสงลมหายใจ วันละ 1 รอบก่อนนอน',
    ebookHint: 'Ebook เล่ม 3: โอบกอดทุกความรู้สึก…ด้วยความเมตตา',
  },
  {
    id: 'inner_child',
    order: 3,
    emoji: '🦋',
    title: 'ปมในอดีตและจิตใต้สำนึก',
    shortTitle: 'คลายปมในใจ',
    subtitle: 'ความเชื่อฝังใจจากวัยเด็ก ความกลัวซ่อนเร้น และการปลดล็อกวงจรเดิม',
    imageUrl: IMG_INNER,
    headerGradient: 'from-[#86198F] via-[#A21CAF] to-[#701A75]',
    softBg: 'bg-[#FDF2FE]',
    borderColor: 'border-[#E8B4F8]',
    textDark: 'text-[#581C87]',
    accentHex: '#A21CAF',
    barGradient: 'from-[#C026D3] to-[#7E22CE]',
    strongAdvice:
      'คุณเข้าใจบทเรียนในอดีตและไม่ปล่อยให้เรื่องเก่ามาบงการปัจจุบัน ทำให้ใจเบาสบายและพร้อมเปิดรับสิ่งใหม่เสมอ',
    growingAdvice:
      'คุณตระหนักรู้เรื่องปมเก่าได้ดีขึ้นมาก แต่บางเหตุการณ์ที่คล้ายอดีตยังอาจสะกิดใจได้บ้าง หมั่นบอกตัวเองว่าวันนี้คุณโตและปลอดภัยแล้วนะคะ',
    healingAdvice:
      'มีเงาอดีตหรือความเชื่อเดิมบางอย่างที่คอยดึงรั้งใจคุณอยู่โดยไม่รู้ตัว การค่อยๆ ทำความเข้าใจเด็กน้อยในใจจะช่วยปลดล็อกชีวิตให้เบาลงอย่างมากค่ะ',
    breathPracticeHint: 'ชุดคำพูดปลดปล่อยอดีตและให้อภัยตัวเองในวงแสงลมหายใจ',
    ebookHint: 'Ebook เล่ม 2: เปลี่ยนมุมมอง…ปลดล็อกความคิด',
  },
  {
    id: 'love',
    order: 4,
    emoji: '💖',
    title: 'ความรักและคู่ครอง',
    shortTitle: 'ความรักคู่ครอง',
    subtitle: 'รูปแบบความผูกพัน ความไว้ใจ และการเปิดรับความรักที่อบอุ่น',
    imageUrl: IMG_LOVE,
    headerGradient: 'from-[#BE123C] via-[#E11D48] to-[#9F1239]',
    softBg: 'bg-[#FFF1F5]',
    borderColor: 'border-[#FDA4AF]',
    textDark: 'text-[#881337]',
    accentHex: '#E11D48',
    barGradient: 'from-[#F43F5E] to-[#BE123C]',
    strongAdvice:
      'คุณมีพลังความรักที่อบอุ่น มั่นคง และเคารพพื้นที่กันและกัน พร้อมดึงดูดและรักษาความสัมพันธ์ที่จริงใจได้อย่างงดงาม',
    growingAdvice:
      'คุณให้ความสำคัญกับความรักอย่างจริงใจ แต่อาจยังมีบางมุมที่กลัวเสียใจหรือคาดหวังสูงไปนิด ลองสื่อสารความต้องการจากใจอย่างนุ่มนวลมากขึ้นค่ะ',
    healingAdvice:
      'หัวใจของคุณอาจยังมีแผลเก่าจากความรักหรือความกลัวถูกทอดทิ้งซ่อนอยู่ เริ่มจากการเติมความรักให้ตัวเองเต็มก่อน แล้วรักที่ดีจะเข้ามาหาอย่างเป็นธรรมชาติค่ะ',
    breathPracticeHint: 'ชุดคำพูดเปิดรับความรักที่คู่ควรและเมตตาต่อหัวใจตนเอง',
    ebookHint: 'Ebook เล่ม 3: โอบกอดทุกความรู้สึก…ด้วยความเมตตา',
  },
  {
    id: 'family',
    order: 5,
    emoji: '🏡',
    title: 'ครอบครัวและสายสัมพันธ์',
    shortTitle: 'ครอบครัวขอบเขต',
    subtitle: 'ความอบอุ่นในบ้าน ความกตัญญู และการตั้งขอบเขตอย่างเมตตา',
    imageUrl: IMG_LOVE,
    headerGradient: 'from-[#C2410C] via-[#EA580C] to-[#9A3412]',
    softBg: 'bg-[#FFF7ED]',
    borderColor: 'border-[#FDBA74]',
    textDark: 'text-[#7C2D12]',
    accentHex: '#EA580C',
    barGradient: 'from-[#F97316] to-[#C2410C]',
    strongAdvice:
      'คุณจัดสมดุลระหว่างความรักครอบครัวกับพื้นที่ส่วนตัวได้อย่างน่ารัก ทำให้บ้านเป็นแหล่งพลังใจที่ดีของคุณ',
    growingAdvice:
      'คุณรักและห่วงใยคนในครอบครัวมาก บางครั้งจึงเผลอแบกรับความคาดหวังไว้เกินกำลัง ลองฝึกพูดปฏิเสธอย่างสุภาพโดยไม่รู้สึกผิดดูนะคะ',
    healingAdvice:
      'คุณอาจกำลังแบกภาระทางใจหรือความตึงเครียดจากความสัมพันธ์ในครอบครัวไว้คนเดียว การตั้งขอบเขตที่ชัดเจนด้วยความรักจะช่วยเยียวยาทั้งคุณและทุกคนในบ้านค่ะ',
    breathPracticeHint: 'ชุดคำพูดสร้างขอบเขตใจที่สงบและแผ่เมตตาให้ครอบครัว',
    ebookHint: 'Ebook เล่ม 2: เปลี่ยนมุมมอง…ปลดล็อกความคิด',
  },
  {
    id: 'money',
    order: 6,
    emoji: '💰',
    title: 'การเงินและความมั่งคั่ง',
    shortTitle: 'การเงินมั่งคั่ง',
    subtitle: 'ทัศนคติเรื่องเงิน ความกลัวขาดแคลน และพื้นที่รับความอุดมสมบูรณ์',
    imageUrl: IMG_WEALTH,
    headerGradient: 'from-[#B45309] via-[#D97706] to-[#92400E]',
    softBg: 'bg-[#FFFBEB]',
    borderColor: 'border-[#FCD34D]',
    textDark: 'text-[#78350F]',
    accentHex: '#D97706',
    barGradient: 'from-[#F59E0B] to-[#B45309]',
    strongAdvice:
      'คุณมีความสัมพันธ์ที่ดีกับเงิน รู้คุณค่า วางแผนได้รอบคอบ และเปิดใจรับความมั่งคั่งเข้ามาได้อย่างไหลลื่น',
    growingAdvice:
      'คุณตั้งใจสร้างความมั่นคงได้ดีแล้ว แต่อาจยังมีความกังวลลึกๆ เวลามีรายจ่ายก้อนใหญ่ ลองเปลี่ยนคำพูดในใจจาก “กลัวไม่พอ” เป็น “ฉันจัดการและดึงดูดเงินได้ดี” ค่ะ',
    healingAdvice:
      'ความเชื่อเดิมเรื่องเงินหรือความกลัวขาดแคลนอาจกำลังบีบพื้นที่โชคลาภของคุณอยู่ ลองเริ่มขอบคุณเงินทุกบาทที่เข้า–ออก และวางแผนการเงินทีละก้าวอย่างใจเย็นนะคะ',
    breathPracticeHint: 'ชุดคำพูดเปิดรับความอุดมสมบูรณ์และโชคลาภในวงแสงลมหายใจ',
    ebookHint: 'Ebook เล่ม 4: ก้าวไปข้างหน้า…สร้างชีวิตที่ปรารถนา',
  },
  {
    id: 'career',
    order: 7,
    emoji: '🚀',
    title: 'การงานและศักยภาพ',
    shortTitle: 'การงานศักยภาพ',
    subtitle: 'ความภูมิใจในงาน ภาวะหมดไฟ และทิศทางความสำเร็จที่ใช่',
    imageUrl: IMG_WEALTH,
    headerGradient: 'from-[#1D4ED8] via-[#2563EB] to-[#1E40AF]',
    softBg: 'bg-[#EFF6FF]',
    borderColor: 'border-[#93C5FD]',
    textDark: 'text-[#1E3A8A]',
    accentHex: '#2563EB',
    barGradient: 'from-[#3B82F6] to-[#1D4ED8]',
    strongAdvice:
      'คุณมองเห็นศักยภาพของตัวเองชัดเจน ทำงานอย่างมีพลังและมีทิศทางเติบโตที่สอดคล้องกับเป้าหมายชีวิต',
    growingAdvice:
      'คุณมีความสามารถสูงและรับผิดชอบดี แต่อาจยังลังเลเวลาต้องก้าวสู่โอกาสใหม่ๆ ลองให้โอกาสตัวเองทดลองสิ่งใหม่ทีละขั้นโดยไม่ต้องรอให้สมบูรณ์แบบ 100% ค่ะ',
    healingAdvice:
      'คุณอาจกำลังเหนื่อยล้า หมดไฟ หรือรู้สึกว่างานที่ทำยังไม่ตอบโจทย์หัวใจ ถึงเวลาหยุดทบทวนจุดแข็งที่แท้จริงและวางแผนก้าวต่อไปอย่างมีสติค่ะ',
    breathPracticeHint: 'ชุดคำพูดปลุกพลังความมั่นใจและความสำเร็จในงาน',
    ebookHint: 'Ebook เล่ม 4: ก้าวไปข้างหน้า…สร้างชีวิตที่ปรารถนา',
  },
  {
    id: 'health',
    order: 8,
    emoji: '🌿',
    title: 'สุขภาพ กาย และพลังงานชีวิต',
    shortTitle: 'สุขภาพพลังงาน',
    subtitle: 'การนอนหลับ การฟังสัญญาณร่างกาย และสมดุลพลังงานรายวัน',
    imageUrl: IMG_WEALTH,
    headerGradient: 'from-[#047857] via-[#059669] to-[#065F46]',
    softBg: 'bg-[#ECFDF5]',
    borderColor: 'border-[#6EE7B7]',
    textDark: 'text-[#064E3B]',
    accentHex: '#059669',
    barGradient: 'from-[#10B981] to-[#047857]',
    strongAdvice:
      'คุณใส่ใจดูแลร่างกายได้ดีมาก ทั้งการพักผ่อนและฟังสัญญาณกายใจ ทำให้มีพลังชีวิตสดใสพร้อมลุยทุกวัน',
    growingAdvice:
      'คุณรู้วิธีดูแลตัวเองดี แต่อาจยังเผลอนอนดึกหรือฝืนร่างกายในวันที่งานยุ่ง ลองตั้งเวลาพักสายตาและดื่มน้ำให้สม่ำเสมอขึ้นอีกนิดนะคะ',
    healingAdvice:
      'ร่างกายของคุณกำลังส่งสัญญาณขอการพักผ่อนและการดูแลอย่างจริงจัง เริ่มจากเรื่องง่ายที่สุดวันนี้คือการนอนให้เร็วขึ้นและหยุดเร่งรีบกับตัวเองค่ะ',
    breathPracticeHint: 'ฝึกหายใจช้าๆ ลึกๆ ฟื้นฟูร่างกายในวงแสงลมหายใจทุกเช้า–ก่อนนอน',
    ebookHint: 'Ebook เล่ม 1: หยุดนิ่ง…ฟังเสียงข้างใน',
  },
  {
    id: 'social',
    order: 9,
    emoji: '🤝',
    title: 'สังคม การสื่อสาร และเสน่ห์เมตตา',
    shortTitle: 'สังคมสื่อสาร',
    subtitle: 'สภาพแวดล้อมกัลยาณมิตร การสื่อสารจริงใจ และการรักษาพลังงานตัวเอง',
    imageUrl: IMG_LOVE,
    headerGradient: 'from-[#0F766E] via-[#0D9488] to-[#115E59]',
    softBg: 'bg-[#F0FDFA]',
    borderColor: 'border-[#5EEAD4]',
    textDark: 'text-[#134E4A]',
    accentHex: '#0D9488',
    barGradient: 'from-[#14B8A6] to-[#0F766E]',
    strongAdvice:
      'คุณมีเสน่ห์เมตตาในการสื่อสาร รู้จักเลือกคบกัลยาณมิตร และอยู่ร่วมกับผู้อื่นได้อย่างสบายใจโดยไม่สูญเสียตัวตน',
    growingAdvice:
      'คุณเข้ากับคนอื่นได้ดีและเป็นที่รักของคนรอบข้าง แต่อาจยังเกรงใจคนอื่นมากไปในบางครั้ง ลองสื่อสารความรู้สึกจริงอย่างตรงไปตรงมาด้วยน้ำเสียงอบอุ่นนะคะ',
    healingAdvice:
      'คุณอาจกำลังอยู่ในสภาพแวดล้อมที่ดึงพลังงาน หรือรู้สึกเหนื่อยจากการต้องเอาใจคนรอบข้างตลอดเวลา ถึงเวลาคัดกรองวงสังคมที่เคารพใจคุณมากขึ้นค่ะ',
    breathPracticeHint: 'ชุดคำพูดเสริมเมตตามหานิยมและปกป้องพลังงานใจ',
    ebookHint: 'Ebook เล่ม 2: เปลี่ยนมุมมอง…ปลดล็อกความคิด',
  },
  {
    id: 'purpose',
    order: 10,
    emoji: '✨',
    title: 'เป้าหมายชีวิต จิตวิญญาณ และความสุขบั้นปลาย',
    shortTitle: 'เป้าหมายจิตใจ',
    subtitle: 'ความหมายของชีวิต การปล่อยวาง ความสงบใจ และความสุขระยะยาว',
    imageUrl: IMG_PURPOSE,
    headerGradient: 'from-[#3730A3] via-[#4338CA] to-[#312E81]',
    softBg: 'bg-[#EEF2FF]',
    borderColor: 'border-[#A5B4FC]',
    textDark: 'text-[#1E1B4B]',
    accentHex: '#4338CA',
    barGradient: 'from-[#6366F1] to-[#312E81]',
    strongAdvice:
      'คุณเชื่อมโยงกับจิตเดิมแท้ได้อย่างลึกซึ้ง เห็นความหมายของชีวิตชัดเจน และรู้จักสร้างความสงบสุขได้จากภายในใจตัวเอง',
    growingAdvice:
      'คุณมีเข็มทิศใจที่ดีและเริ่มมองเห็นภาพความสุขระยะยาวแล้ว หมั่นให้เวลาเงียบๆ อยู่กับตัวเองสัปดาห์ละครั้งเพื่อทบทวนทิศทางชีวิตนะคะ',
    healingAdvice:
      'คุณอาจกำลังรู้สึกเคว้งคว้างหรือวิ่งตามเป้าหมายของคนอื่นจนลืมถามใจตัวเอง ลองหยุดพักสักครู่แล้วกลับมาฟังเสียงความสุขเรียบง่ายในใจคุณค่ะ',
    breathPracticeHint: 'ชุดคำพูดเชื่อมโยงจิตเดิมแท้และวางใจในเส้นทางชีวิต',
    ebookHint: 'Ebook เล่ม 4: ก้าวไปข้างหน้า…สร้างชีวิตที่ปรารถนา',
  },
];

export interface SoulAnswerOption {
  value: 5 | 4 | 3 | 2 | 1;
  emoji: string;
  label: string;
  shortLabel: string;
  sublabel: string;
  selectedBg: string;
  selectedBorder: string;
  selectedText: string;
  idleBorder: string;
  dotColor: string;
}

export const SOUL_ANSWER_OPTIONS: SoulAnswerOption[] = [
  {
    value: 5,
    emoji: '🌟',
    label: 'ตรงกับฉันมากที่สุด',
    shortLabel: 'ตรงมากที่สุด',
    sublabel: 'เกิดขึ้นเป็นประจำ / รู้สึกแบบนี้ชัดเจนมาก',
    selectedBg: 'bg-[#ECFDF5]',
    selectedBorder: 'border-[#059669]',
    selectedText: 'text-[#065F46]',
    idleBorder: 'border-[#D8D0F2] hover:border-[#059669]',
    dotColor: 'bg-[#059669]',
  },
  {
    value: 4,
    emoji: '😊',
    label: 'ค่อนข้างตรง / เป็นบ่อย',
    shortLabel: 'ค่อนข้างตรง',
    sublabel: 'ส่วนใหญ่รู้สึกหรือเป็นแบบนี้บ่อยครั้ง',
    selectedBg: 'bg-[#EFF6FF]',
    selectedBorder: 'border-[#2563EB]',
    selectedText: 'text-[#1E40AF]',
    idleBorder: 'border-[#D8D0F2] hover:border-[#2563EB]',
    dotColor: 'bg-[#2563EB]',
  },
  {
    value: 3,
    emoji: '🌤️',
    label: 'ปานกลาง / เป็นบางครั้ง',
    shortLabel: 'เป็นบางครั้ง',
    sublabel: 'ขึ้นอยู่กับสถานการณ์หรืออารมณ์ในวันนั้น',
    selectedBg: 'bg-[#FFFBEB]',
    selectedBorder: 'border-[#D97706]',
    selectedText: 'text-[#92400E]',
    idleBorder: 'border-[#D8D0F2] hover:border-[#D97706]',
    dotColor: 'bg-[#D97706]',
  },
  {
    value: 2,
    emoji: '🌧️',
    label: 'ไม่ค่อยตรง / นานๆ ครั้ง',
    shortLabel: 'ไม่ค่อยตรง',
    sublabel: 'แทบไม่ค่อยรู้สึกหรือเกิดขึ้นน้อยมาก',
    selectedBg: 'bg-[#FFF1F5]',
    selectedBorder: 'border-[#E11D48]',
    selectedText: 'text-[#9F1239]',
    idleBorder: 'border-[#D8D0F2] hover:border-[#E11D48]',
    dotColor: 'bg-[#E11D48]',
  },
  {
    value: 1,
    emoji: '🌑',
    label: 'ไม่ตรงกับฉันเลย',
    shortLabel: 'ไม่ตรงเลย',
    sublabel: 'ไม่ใช่ตัวฉันหรือยังไม่เกิดขึ้นเลยในตอนนี้',
    selectedBg: 'bg-[#F5F3FF]',
    selectedBorder: 'border-[#6D28D9]',
    selectedText: 'text-[#4C1D95]',
    idleBorder: 'border-[#D8D0F2] hover:border-[#6D28D9]',
    dotColor: 'bg-[#6D28D9]',
  },
];
