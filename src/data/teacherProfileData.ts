export interface TeacherCertification {
  title: string;
  institution: string;
}

export interface TeacherDeckSuit {
  range: string;
  name: string;
  colorName: string;
  swatchClass: string;
  meaning: string;
}

export interface TeacherCourseItem {
  title: string;
  metric: string;
  description: string;
}

export interface TeacherOrgExperience {
  organization: string;
  scope: string;
  detail: string;
}

export interface TeacherVolunteerTrip {
  round: string;
  dateLabel: string;
  target: string;
  location: string;
  imageUrl: string;
}

export interface TeacherGalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
}

export interface TeacherSocialChannel {
  id: 'youtube' | 'tiktok' | 'facebook' | 'line';
  platform: string;
  handle: string;
  url: string;
}

export const TEACHER_PROFILE_PDF_URL = '/assets/aistudio/________________efc34ae4.pdf';
export const TEACHER_PORTRAIT_URL = '/assets/teacher-profile/teacher_portrait.jpg';

export const TEACHER_SOCIAL_CHANNELS: TeacherSocialChannel[] = [
  {
    id: 'youtube',
    platform: 'YouTube',
    handle: '@jitdermtae',
    url: 'https://www.youtube.com/@jitdermtae',
  },
  {
    id: 'tiktok',
    platform: 'TikTok',
    handle: '@jitdermtae',
    url: 'https://www.tiktok.com/@jitdermtae',
  },
  {
    id: 'facebook',
    platform: 'Facebook',
    handle: 'facebook.com/jitdermtae',
    url: 'https://facebook.com/jitdermtae',
  },
  {
    id: 'line',
    platform: 'LINE Official',
    handle: '@jitdermtae',
    url: 'https://lin.ee/5DMZK1r',
  },
];

export const TEACHER_IDENTITY = {
  fullName: 'อาจารย์วนีย์ณัท เจริญพันธ์',
  alias: 'อาจารย์วนีย์ณัท จิตเดิมแท้',
  brandEn: 'JITDERMTAE',
  educationDegree: 'ปริญญาตรี คณะวิทยาศาสตร์ สาขาชีววิทยาประยุกต์',
  educationInstitution: 'มหาวิทยาลัยราชภัฏจันทรเกษม',
  experienceSince: 'พ.ศ. 2560 – ปัจจุบัน',
  philosophyQuote:
    'ไพ่คือสะพานที่ช่วยให้ผู้คนเปิดใจฟังเสียงภายในของตนเอง และจิตวิทยา NLP คือกุญแจที่ช่วยให้เห็นทางออกและตัดสินใจได้อย่างมีสติ',
  bioParagraphs: [
    'จากจุดเปลี่ยนครั้งสำคัญในชีวิตที่ต้องเผชิญกับการสูญเสีย อาจารย์วนีย์ณัทตัดสินใจลาออกจากงานประจำเพื่อทุ่มเทให้กับการทำรายการพยากรณ์ดวงชะตาผ่านช่อง YouTube อย่างจริงจัง พร้อมศึกษาค้นคว้าศาสตร์พยากรณ์อย่างต่อเนื่องควบคู่กับศาสตร์จิตวิทยา NLP และการวิเคราะห์พฤติกรรมมนุษย์ เพราะตระหนักดีว่าการทำนายด้วยไพ่เพียงอย่างเดียวอาจไม่เพียงพอต่อการคลี่คลายปัญหาในทุกมิติของชีวิต',
    'เอกลักษณ์ในการให้คำปรึกษาของอาจารย์ คือการผสาน “ไพ่” ซึ่งเป็นเครื่องมือที่ผู้คนคุ้นเคยและเปิดรับได้ง่าย เข้ากับกระบวนการโค้ชด้วยศาสตร์ NLP ตั้งแต่ขั้นตอนการตั้งคำถาม เพื่อสำรวจสภาวะอารมณ์และความต้องการที่แท้จริงก่อนเปิดไพ่ ทำให้ผู้รับคำปรึกษาได้รับทั้งคำทำนายที่ตรงจุดและแนวทางตัดสินใจที่นำไปใช้ได้จริง',
    'ตลอดประสบการณ์ให้คำปรึกษาอย่างต่อเนื่องตั้งแต่ปี พ.ศ. 2560 อาจารย์ค้นพบว่าความทุกข์ส่วนใหญ่ของผู้คน ไม่ว่าจะเป็นเรื่องความรัก การงาน หรือครอบครัว ล้วนมีรากฐานมาจากความสัมพันธ์ที่ไม่สอดคล้องกับตัวเอง ขาดความเชื่อมั่น และไม่เห็นคุณค่าในตนเอง จึงได้พัฒนาทั้งไพ่จิตเดิมแท้ 99 ใบ หลักสูตรสอนไพ่เชิงบวก และคอร์สปรับเปลี่ยนตัวเองในระดับจิตใต้สำนึกขึ้นเพื่อส่งต่อพลังใจให้ผู้คนอย่างยั่งยืน',
  ],
};

export const TEACHER_KEY_METRICS = [
  {
    value: 'ตั้งแต่ พ.ศ. 2560',
    label: 'ประสบการณ์พยากรณ์และให้คำปรึกษาต่อเนื่อง',
  },
  {
    value: '99 ใบ',
    label: 'ผู้ประพันธ์และออกแบบไพ่จิตเดิมแท้ ชุดมืออาชีพ',
  },
  {
    value: '400+ คน',
    label: 'ลูกศิษย์หลักสูตรพยากรณ์ออนไลน์และยิปซีโค้ช',
  },
  {
    value: '4 ครั้ง',
    label: 'โครงการจิตอาสา “เติมฝันกับฟ้าใส” และวิทยากรองค์กร',
  },
] as const;

export const TEACHER_NLP_CERTIFICATIONS: TeacherCertification[] = [
  {
    title: 'NLP Master Coach รุ่นที่ 2',
    institution: 'รับรองโดย ท่านอาจารย์วันชัย ประชาเรืองวิทย์',
  },
  {
    title: 'Certified Practitioner of Time Line Therapy™',
    institution: 'Approved by the Time Line Therapy Association, USA',
  },
  {
    title: 'Certified Hypnotherapist',
    institution: 'Approved by American Board of Hypnotherapy (ABH)',
  },
  {
    title: 'Ultimate Leadership & Therapeutic Coaching',
    institution: 'Certified Practitioner of Neuro-Linguistic Programming (NLP)',
  },
];

export const JITDERMTAE_DECK_SUITS: TeacherDeckSuit[] = [
  {
    range: 'ใบที่ 1–43',
    name: 'ชุดหลัก (จิตเดิมแท้)',
    colorName: 'สีขาว',
    swatchClass: 'bg-white border border-[#C8C2E6]',
    meaning: 'แก่นพลังงานชีวิต สถานการณ์หลัก และบทเรียนสำคัญของจิตใจ',
  },
  {
    range: 'ใบที่ 44–57',
    name: 'ชุดไม้เท้า',
    colorName: 'สีแดง',
    swatchClass: 'bg-[#D93848]',
    meaning: 'แรงบันดาลใจ การงาน การลงมือทำ และความมุ่งมั่นสร้างสรรค์',
  },
  {
    range: 'ใบที่ 58–71',
    name: 'ชุดดาบ',
    colorName: 'สีเทาเข้ม',
    swatchClass: 'bg-[#475569]',
    meaning: 'ความคิด การตัดสินใจ การสื่อสาร และการก้าวข้ามอุปสรรค',
  },
  {
    range: 'ใบที่ 72–85',
    name: 'ชุดเหรียญ',
    colorName: 'สีเหลือง',
    swatchClass: 'bg-[#EAB308]',
    meaning: 'การเงิน ทรัพย์สิน ความมั่นคง และผลลัพธ์ที่จับต้องได้',
  },
  {
    range: 'ใบที่ 86–99',
    name: 'ชุดถ้วย',
    colorName: 'สีฟ้า',
    swatchClass: 'bg-[#2596BE]',
    meaning: 'ความรัก ความรู้สึก ความสัมพันธ์ และความสงบอิ่มเอมทางใจ',
  },
];

export const TEACHER_DIVINATION_COURSES: TeacherCourseItem[] = [
  {
    title: 'คอร์สไพ่ออนไลน์ ระดับ 1 “ดูเป็นเห็นเงินล้าน”',
    metric: 'นักเรียน 202 คน',
    description:
      'ปูพื้นฐานการอ่านไพ่และสื่อสารคำทำนายอย่างเข้าใจมนุษย์ เน้นการให้คำแนะนำในเชิงบวกเสมอ',
  },
  {
    title: 'คอร์สไพ่ออนไลน์ ระดับ 2 “ดูเป็นเห็นเงินล้าน”',
    metric: 'นักเรียน 113 คน',
    description:
      'ต่อยอดการเชื่อมโยงหน้าไพ่เชิงลึก การวิเคราะห์สถานการณ์ซับซ้อน และการแนะนำแนวทางปฏิบัติ',
  },
  {
    title: 'คอร์สออนไลน์ “ศาสตร์ตัวเลข 0123456789”',
    metric: 'นักเรียน 89 คน',
    description:
      'เรียนรู้รหัสพลังงานตัวเลขและการประยุกต์ใช้ร่วมกับชีวิตประจำวันอย่างมีเหตุผลและเข้าใจง่าย',
  },
  {
    title: 'หลักสูตรยิปซีโค้ช (Gypsy Coach)',
    metric: 'รับใบประกาศแล้ว 11 ท่าน',
    description:
      'หลักสูตรเฉพาะทางสำหรับผู้ผ่านครบทั้ง 3 คอร์สและคอร์สรักตัวเอง เน้นการทำนายด้วยคำพูดพลังบวกและการโค้ชใจอย่างมืออาชีพ',
  },
];

export const TEACHER_COACHING_COURSES: TeacherCourseItem[] = [
  {
    title: 'คอร์ส “การรักตัวเอง” (Self-Love Workshop)',
    metric: 'อบรม 6 ชั่วโมง / 1 วัน',
    description:
      'สร้างคุณค่า ความเชื่อมั่น ศรัทธาในตัวเอง และแรงดึงดูดที่ดีในชีวิต เห็นการเปลี่ยนแปลงภายในได้ทันทีหลังจบคลาส',
  },
  {
    title: 'หลักสูตร 3 Days (ผ่าน Call LINE)',
    metric: 'ดูแลใกล้ชิด 3 วัน',
    description:
      'ค้นหาและปลดล็อกสิ่งที่คอยดึงรั้งชีวิตหรือปมปัญหาที่ทำให้วนลูปอยู่กับอารมณ์ลบจากอดีต',
  },
  {
    title: 'หลักสูตร “Power of Love”',
    metric: 'โปรแกรมจิต 7–21 วัน',
    description:
      'ฝึกฝนพลังงานบวกและการสื่อสารกับจิตใต้สำนึกอย่างต่อเนื่องเพื่อให้เกิดความชัดเจนและสงบมั่นคง',
  },
  {
    title: 'หลักสูตร 7 Days (ผ่าน Call LINE)',
    metric: 'ฟื้นฟูจิตใจ 7 วัน',
    description:
      'เยียวยาภาวะจิตใจไม่เสถียรจากเหตุการณ์สะเทือนใจในอดีต ค่อยๆ พาใจกลับมาแข็งแรงและเดินต่อได้',
  },
  {
    title: 'Coaching One on One (Private Coach)',
    metric: 'โค้ชส่วนตัวเชิงลึก',
    description:
      'กระบวนการบำบัดและปรับเปลี่ยนปมในอดีตด้วยเทคนิคย้อนเวลาบำบัด (Time Line Therapy™) อย่างเป็นขั้นตอน',
  },
];

export const TEACHER_ORG_EXPERIENCES: TeacherOrgExperience[] = [
  {
    organization: 'สวนนงนุช พัทยา',
    scope: 'ระดับผู้บริหารและหัวหน้างาน',
    detail:
      'วิทยากรสัมมนาเพิ่มศักยภาพบุคลากรและอบรม “คอร์สรักตัวเอง” เสริมสร้างพลังใจและทัศนคติเชิงบวกในการบริหารทีม',
  },
  {
    organization: 'หน่วยงาน AIA',
    scope: 'พัฒนาบุคลากรและการทำงานเป็นทีม',
    detail:
      'วิทยากรอบรมเพิ่มศักยภาพองค์กร เสริมพลังความร่วมมือ ความเชื่อมั่น และเป้าหมายร่วมกันของทีมงาน',
  },
  {
    organization: 'นักกีฬาพาราลิมปิก และนักกีฬาวอลเลย์บอลทีมชาติ',
    scope: 'โครงการยกระดับความเชื่อและศักยภาพนักกีฬา',
    detail:
      'ร่วมเป็นส่วนหนึ่งของทีมวิทยากรในการเสริมสร้างความเชื่อมั่น พลังใจ และสภาวะจิตใจที่แข็งแกร่งให้กับนักกีฬาทีมชาติและกีฬาหลากหลายประเภท',
  },
  {
    organization: 'ศาลเยาวชนและครอบครัวจังหวัดนนทบุรี',
    scope: '6 ธันวาคม 2561 · โค้ชชิ่งเยาวชนและครอบครัว',
    detail:
      'ร่วมเป็นวิทยากรสัมมนาเพิ่มศักยภาพเด็กและเยาวชนด้วยศาสตร์จิตวิทยา NLP เพื่อฟื้นฟูความหวังและทิศทางชีวิตใหม่',
  },
  {
    organization: 'หน่วยงานเยาวชน สถานฝึกอบรม และองค์กรเพื่อสังคม',
    scope: 'โครงการพัฒนาศักยภาพและเยียวยาจิตใจ',
    detail:
      'ร่วมทีมวิทยากรอบรม ณ เรือนจำ, สถานพินิจและคุ้มครองเด็กและเยาวชน จ.ปทุมธานี, ศูนย์ฝึกอบรมฯ บ้านบึง จ.ชลบุรี (กิจกรรม FreeFish ครั้งที่ 17), โรงเรียนศรีสังวาลย์, สมาคมส่งเสริมสถานภาพสตรีฯ, บ้านพักเด็กฉุกเฉิน, บ้านกรุณา, บ้านเมตตา และบ้านปราณี',
  },
];

export const TEACHER_VOLUNTEER_TRIPS: TeacherVolunteerTrip[] = [
  {
    round: 'ครั้งที่ 1',
    dateLabel: '23 ตุลาคม 2563',
    target: 'นักเรียน โรงเรียนบ้านตะวันใหม่',
    location: 'จังหวัดสมุทรปราการ',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_1.jpg',
  },
  {
    round: 'ครั้งที่ 2',
    dateLabel: '11 ธันวาคม 2563',
    target: 'คุณครู โรงเรียนวัดบ้านบางลายเหนือ',
    location: 'จังหวัดพิจิตร',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_2.jpg',
  },
  {
    round: 'ครั้งที่ 3',
    dateLabel: '12 พฤศจิกายน 2563',
    target: 'นักเรียน โรงเรียนวัดบ้านบางลายเหนือ',
    location: 'จังหวัดพิจิตร',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_3.jpg',
  },
  {
    round: 'ครั้งที่ 4',
    dateLabel: '14 ธันวาคม 2563',
    target: 'คุณครูและนักเรียน โรงเรียนอนุบาลเทศบาล ต.บ้านพราน',
    location: 'จังหวัดกำแพงเพชร / พิจิตร',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_4.jpg',
  },
];

export const TEACHER_GALLERY_ITEMS: TeacherGalleryItem[] = [
  {
    id: 'deck-main',
    title: 'ไพ่จิตเดิมแท้ ชุดมืออาชีพ (ใบที่ 1–43 ชุดหลัก)',
    category: 'ผลงานการประพันธ์ไพ่',
    caption: 'หน้าไพ่ชุดหลัก 43 ใบ สีขาว พร้อมคู่มือและความหมายที่อาจารย์ประพันธ์ขึ้นเองทั้งหมด',
    imageUrl: '/assets/teacher-profile/deck_jitdermtae_1.jpg',
  },
  {
    id: 'deck-suits',
    title: 'ไพ่จิตเดิมแท้ 4 ชุดสีพลังงาน (ใบที่ 44–99)',
    category: 'ผลงานการประพันธ์ไพ่',
    caption: 'ครบ 4 หมวดสี: ไม้เท้า (แดง), ดาบ (เทาเข้ม), เหรียญ (เหลือง) และถ้วย (ฟ้า)',
    imageUrl: '/assets/teacher-profile/deck_jitdermtae_2.jpg',
  },
  {
    id: 'gypsy-coach',
    title: 'มอบใบประกาศหลักสูตรยิปซีโค้ช (Gypsy Coach)',
    category: 'ลูกศิษย์และหลักสูตรพยากรณ์',
    caption: 'บรรยากาศการมอบใบประกาศนียบัตรแก่ผู้สำเร็จหลักสูตรยิปซีโค้ชและคอร์สพยากรณ์เชิงบวก',
    imageUrl: '/assets/teacher-profile/gypsy_coach_graduates.jpg',
  },
  {
    id: 'nongnooch',
    title: 'อบรมคอร์สรักตัวเอง ผู้บริหารสวนนงนุช พัทยา',
    category: 'วิทยากรองค์กร',
    caption: 'อาจารย์วนีย์ณัทและทีมวิทยากรร่วมอบรมเพิ่มศักยภาพระดับผู้บริหารและหัวหน้างาน สวนนงนุช พัทยา',
    imageUrl: '/assets/teacher-profile/nongnooch_executives.jpg',
  },
  {
    id: 'nonthaburi-court',
    title: 'Coaching ศาลเยาวชนและครอบครัวจังหวัดนนทบุรี',
    category: 'วิทยากรเยาวชนและสังคม',
    caption: 'กิจกรรมสัมมนาและโค้ชชิ่งเพิ่มศักยภาพเยาวชนด้วยศาสตร์ NLP วันที่ 6 ธันวาคม 2561',
    imageUrl: '/assets/teacher-profile/nonthaburi_court.jpg',
  },
  {
    id: 'self-love',
    title: 'บรรยากาศคลาส “คอร์สการรักตัวเอง”',
    category: 'หลักสูตรพัฒนาตนเอง',
    caption: 'การอบรมเชิงปฏิบัติการที่ช่วยสร้างความเชื่อมั่น เห็นคุณค่าในตนเอง และเยียวยาใจอย่างใกล้ชิด',
    imageUrl: '/assets/teacher-profile/self_love_workshop.jpg',
  },
  {
    id: 'freefish-17',
    title: 'กิจกรรม FreeFish ครั้งที่ 17 ศูนย์ฝึกอบรมฯ บ้านบึง',
    category: 'วิทยากรเยาวชนและสังคม',
    caption: 'ร่วมทีมวิทยากรจัดกิจกรรมสร้างแรงบันดาลใจแก่เยาวชน ศูนย์ฝึกอบรมฯ บ้านบึง จ.ชลบุรี',
    imageUrl: '/assets/teacher-profile/freefish_youth.jpg',
  },
  {
    id: 'fahsai-1',
    title: 'โครงการจิตอาสา “เติมฝันกับฟ้าใส” ครั้งที่ 1',
    category: 'กลุ่มฟ้าใสด้วยมือเรา',
    caption: 'กิจกรรมจิตอาสาร่วมกับลูกศิษย์ ณ โรงเรียนบ้านตะวันใหม่ จ.สมุทรปราการ (23/10/2563)',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_1.jpg',
  },
  {
    id: 'fahsai-2',
    title: 'โครงการจิตอาสา “เติมฝันกับฟ้าใส” ครั้งที่ 2',
    category: 'กลุ่มฟ้าใสด้วยมือเรา',
    caption: 'กิจกรรมอบรมเสริมพลังใจคุณครู โรงเรียนวัดบ้านบางลายเหนือ จ.พิจิตร (11/12/2563)',
    imageUrl: '/assets/teacher-profile/volunteer_fahsai_2.jpg',
  },
];
