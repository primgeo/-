import React from 'react';
import {
  BookOpen,
  Compass,
  Globe,
  Heart,
  Layers,
  Mail,
  MessageCircle,
  Phone,
  ShoppingBag,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';
import { CustomIconKey } from '../types/jitdermtae';

export const CUSTOM_ICON_OPTIONS: Array<{ key: CustomIconKey; label: string }> = [
  { key: 'compass', label: 'เข็มทิศ / วงล้อ' },
  { key: 'layers', label: 'สำรับไพ่' },
  { key: 'book', label: 'หนังสือ / Ebook' },
  { key: 'sparkles', label: 'ประกาย / คำทำนาย' },
  { key: 'heart', label: 'หัวใจ / ความรัก' },
  { key: 'message', label: 'แชท / LINE' },
  { key: 'globe', label: 'เว็บไซต์ / เพจ' },
  { key: 'video', label: 'วิดีโอ / YouTube' },
  { key: 'shopping', label: 'ร้านค้า / ตะกร้า' },
  { key: 'phone', label: 'โทรศัพท์' },
  { key: 'mail', label: 'อีเมล' },
  { key: 'star', label: 'ดาว / รีวิว' },
];

export const DynamicIcon: React.FC<{ icon: CustomIconKey; className?: string }> = ({
  icon,
  className = 'h-5 w-5',
}) => {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'message':
      return <MessageCircle className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'star':
      return <Star className={className} />;
    default:
      return <Compass className={className} />;
  }
};
