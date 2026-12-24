import { useState } from 'react';
import {
  BookOpen,
  Dumbbell,
  HeartPulse,
  Home,
  Pill,
  Printer,
  ShoppingBag,
  Shirt,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';

interface ProductVisualProps {
  image?: string;
  visualKey?: string;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

export function ProductVisual({
  image,
  visualKey,
  alt,
  className = 'w-full h-full',
  fit = 'contain',
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} ${fit === 'contain' ? 'object-contain p-2' : 'object-cover'}`}
      />
    );
  }

  return (
    <div className={`${className} flex items-center justify-center p-3 select-none`} aria-label={alt}>
      <VisualIllustration visualKey={visualKey || 'default'} />
    </div>
  );
}

function VisualIllustration({ visualKey }: { visualKey: string }) {
  switch (visualKey) {
    case 'medicine_rx':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#F0F9FF" />
          <ellipse cx="90" cy="144" rx="44" ry="7" fill="#BAE6FD" />
          <rect x="40" y="54" width="66" height="84" rx="10" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
          <rect x="40" y="54" width="66" height="22" rx="8" fill="#0369A1" />
          <text x="73" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="sans-serif">Rx</text>
          <rect x="52" y="88" width="42" height="6" rx="3" fill="#CBD5E1" />
          <rect x="52" y="102" width="32" height="6" rx="3" fill="#BAE6FD" />
          <circle cx="58" cy="122" r="5" fill="#0EA5E9" />
          <circle cx="73" cy="122" r="5" fill="#0EA5E9" />
          <circle cx="88" cy="122" r="5" fill="#0EA5E9" />
          <g transform="translate(118 82) rotate(-28)">
            <rect x="-14" y="-30" width="28" height="60" rx="14" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
            <path d="M-14 0H14V16C14 23.732 7.732 30 0 30C-7.732 30 -14 23.732 -14 16V0Z" fill="#0369A1" />
          </g>
        </svg>
      );
    case 'medicine_otc':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#ECFEFF" />
          <ellipse cx="90" cy="144" rx="40" ry="7" fill="#A5F3FC" />
          <rect x="44" y="60" width="92" height="72" rx="14" fill="#FFFFFF" stroke="#0E7490" strokeWidth="2.5" />
          <rect x="72" y="42" width="36" height="18" rx="6" fill="#0E7490" />
          <rect x="83" y="76" width="14" height="40" rx="4" fill="#0E7490" />
          <rect x="70" y="89" width="40" height="14" rx="4" fill="#0E7490" />
          <circle cx="122" cy="54" r="14" fill="#10B981" />
          <path d="M116 54L120 58L128 50" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'biryani':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FFF7ED" />
          <path d="M72 48C72 40 78 38 78 32" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <path d="M90 46C90 38 96 36 96 28" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          <path d="M108 48C108 40 114 38 114 32" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="90" cy="134" rx="48" ry="10" fill="#FED7AA" />
          <path d="M40 86C40 120 62 134 90 134C118 134 140 120 140 86H40Z" fill="#9A3412" />
          <ellipse cx="90" cy="86" rx="50" ry="18" fill="#FDE68A" stroke="#C2410C" strokeWidth="2.5" />
          <ellipse cx="90" cy="84" rx="40" ry="12" fill="#F59E0B" />
          <circle cx="72" cy="80" r="6" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="1.5" />
          <circle cx="104" cy="85" r="7" fill="#7C2D12" />
          <circle cx="88" cy="79" r="5" fill="#DC2626" opacity="0.85" />
          <path d="M112 76C116 72 122 74 120 80" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'burger':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FEF2F2" />
          <ellipse cx="90" cy="142" rx="48" ry="8" fill="#FECACA" />
          <path d="M44 82C44 54 64 42 90 42C116 42 136 54 136 82H44Z" fill="#D97706" />
          <circle cx="70" cy="58" r="2.5" fill="#FEF3C7" />
          <circle cx="90" cy="54" r="2.5" fill="#FEF3C7" />
          <circle cx="110" cy="60" r="2.5" fill="#FEF3C7" />
          <rect x="40" y="82" width="100" height="10" rx="5" fill="#16A34A" />
          <path d="M44 92H136L122 104L110 96H44V92Z" fill="#FACC15" />
          <rect x="42" y="96" width="96" height="18" rx="8" fill="#78350F" />
          <rect x="46" y="114" width="88" height="22" rx="10" fill="#B45309" />
        </svg>
      );
    case 'household':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#ECFEFF" />
          <ellipse cx="90" cy="142" rx="44" ry="8" fill="#CFFAFE" />
          <rect x="48" y="66" width="44" height="72" rx="12" fill="#0E7490" />
          <rect x="60" y="44" width="20" height="22" rx="4" fill="#155E75" />
          <path d="M52 44H88L84 36H64L52 44Z" fill="#06B6D4" />
          <rect x="54" y="86" width="32" height="32" rx="5" fill="#FFFFFF" opacity="0.92" />
          <circle cx="70" cy="102" r="9" fill="#FACC15" />
          <rect x="102" y="78" width="34" height="60" rx="10" fill="#10B981" />
          <rect x="112" y="66" width="14" height="12" rx="3" fill="#047857" />
          <circle cx="119" cy="108" r="8" fill="#FFFFFF" opacity="0.88" />
        </svg>
      );
    case 'photocopy':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#EEF2FF" />
          <rect x="58" y="34" width="64" height="34" rx="4" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2.5" />
          <rect x="34" y="62" width="112" height="58" rx="12" fill="#1E293B" />
          <rect x="46" y="74" width="40" height="8" rx="4" fill="#4338CA" />
          <circle cx="122" cy="78" r="4" fill="#22C55E" />
          <circle cx="134" cy="78" r="4" fill="#E87A14" />
          <rect x="54" y="98" width="72" height="46" rx="4" fill="#FFFFFF" stroke="#6366F1" strokeWidth="2.5" />
          <rect x="66" y="108" width="48" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="66" y="119" width="38" height="5" rx="2.5" fill="#A5B4FC" />
          <rect x="66" y="130" width="42" height="5" rx="2.5" fill="#CBD5E1" />
        </svg>
      );
    case 'earbuds':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#EFF6FF" />
          <ellipse cx="90" cy="140" rx="44" ry="8" fill="#BFDBFE" opacity="0.6" />
          <rect x="52" y="68" width="76" height="62" rx="22" fill="#0F172A" />
          <rect x="52" y="68" width="76" height="26" rx="14" fill="#1E293B" />
          <line x1="54" y1="93" x2="126" y2="93" stroke="#475569" strokeWidth="1.5" />
          <circle cx="90" cy="112" r="2.5" fill="#38BDF8" />
          <rect x="64" y="38" width="16" height="36" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="72" cy="46" r="6" fill="#2563EB" />
          <rect x="100" y="38" width="16" height="36" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="108" cy="46" r="6" fill="#2563EB" />
        </svg>
      );
    case 'smartwatch':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#EEF2FF" />
          <rect x="70" y="26" width="40" height="128" rx="10" fill="#1E293B" />
          <rect x="56" y="48" width="68" height="84" rx="18" fill="#0F172A" stroke="#64748B" strokeWidth="3" />
          <rect x="123" y="76" width="5" height="16" rx="2.5" fill="#475569" />
          <text x="90" y="84" textAnchor="middle" fill="#F8FAFC" fontSize="22" fontWeight="700" fontFamily="monospace">10:09</text>
          <path d="M72 104H82L86 96L91 110L95 101L98 104H108" stroke="#E87A14" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="90" cy="118" r="2.2" fill="#38BDF8" />
        </svg>
      );
    case 'charger':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#F0F9FF" />
          <rect x="56" y="54" width="68" height="72" rx="12" fill="#0F172A" />
          <rect x="64" y="62" width="52" height="56" rx="8" fill="#1E293B" />
          <rect x="70" y="36" width="8" height="20" rx="2" fill="#94A3B8" />
          <rect x="102" y="36" width="8" height="20" rx="2" fill="#94A3B8" />
          <rect x="74" y="102" width="12" height="5" rx="2.5" fill="#38BDF8" />
          <rect x="94" y="102" width="12" height="5" rx="2.5" fill="#38BDF8" />
          <path d="M92 70L82 86H90L87 98L99 81H91L92 70Z" fill="#E87A14" />
        </svg>
      );
    case 'panjabi':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FFFBEB" />
          <path
            d="M66 42L90 50L114 42L138 64L126 84L116 76V140H64V76L54 84L42 64L66 42Z"
            fill="#F5F0E6"
            stroke="#92400E"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M78 46L90 56L102 46" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="90" y1="56" x2="90" y2="96" stroke="#B45309" strokeWidth="2.2" />
          <circle cx="90" cy="66" r="2" fill="#78350F" />
          <circle cx="90" cy="76" r="2" fill="#78350F" />
          <circle cx="90" cy="86" r="2" fill="#78350F" />
          <path d="M64 118H116" stroke="#D6C8B0" strokeWidth="1.5" strokeDasharray="4 4" />
        </svg>
      );
    case 'bag':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FEF3C7" />
          <path d="M68 62V52C68 42 78 36 90 36C102 36 112 42 112 52V62" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <rect x="44" y="60" width="92" height="72" rx="12" fill="#92400E" />
          <path d="M44 74C44 66 50 60 58 60H122C130 60 136 66 136 74V94C136 98 132 102 128 102H52C48 102 44 98 44 94V74Z" fill="#B45309" />
          <rect x="66" y="94" width="8" height="16" rx="2" fill="#D97706" />
          <rect x="106" y="94" width="8" height="16" rx="2" fill="#D97706" />
          <rect x="66" y="100" width="8" height="6" rx="1" fill="#FDE68A" />
          <rect x="106" y="100" width="8" height="6" rx="1" fill="#FDE68A" />
        </svg>
      );
    case 'serum':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FDF2F8" />
          <ellipse cx="90" cy="142" rx="34" ry="7" fill="#FBCFE8" />
          <rect x="81" y="34" width="18" height="20" rx="8" fill="#1E293B" />
          <rect x="74" y="50" width="32" height="14" rx="4" fill="#E2E8F0" />
          <rect x="64" y="64" width="52" height="74" rx="14" fill="#D97706" />
          <rect x="68" y="68" width="14" height="64" rx="7" fill="#FBBF24" opacity="0.35" />
          <rect x="64" y="84" width="52" height="36" fill="#FFFFFF" opacity="0.92" />
          <rect x="74" y="93" width="32" height="4" rx="2" fill="#BE185D" />
          <rect x="78" y="102" width="24" height="3" rx="1.5" fill="#94A3B8" />
          <circle cx="90" cy="111" r="2.5" fill="#E87A14" />
        </svg>
      );
    case 'skincare':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FCE7F3" />
          <rect x="44" y="66" width="32" height="70" rx="8" fill="#FFFFFF" stroke="#F472B6" strokeWidth="2" />
          <rect x="52" y="50" width="16" height="16" rx="3" fill="#BE185D" />
          <rect x="82" y="54" width="32" height="82" rx="8" fill="#BE185D" />
          <rect x="90" y="42" width="16" height="12" rx="3" fill="#0F172A" />
          <rect x="86" y="78" width="24" height="34" rx="3" fill="#FFFFFF" opacity="0.9" />
          <rect x="118" y="96" width="30" height="40" rx="10" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.5" />
          <rect x="116" y="88" width="34" height="10" rx="4" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.5" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#ECFEFF" />
          <path d="M56 76L88 128H124L98 76H56Z" fill="#FEF08A" opacity="0.55" />
          <ellipse cx="90" cy="138" rx="36" ry="8" fill="#0E2424" />
          <path d="M104 134L114 82L84 56" stroke="#0E7490" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M52 68C56 54 78 48 94 56L52 68Z" fill="#0E2424" />
          <line x1="56" y1="68" x2="90" y2="57" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'matcha':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#F0FDF4" />
          <rect x="52" y="42" width="76" height="96" rx="12" fill="#FFFFFF" stroke="#86EFAC" strokeWidth="2.5" />
          <rect x="52" y="42" width="76" height="18" rx="6" fill="#15803D" />
          <circle cx="90" cy="92" r="24" fill="#DCFCE7" />
          <circle cx="90" cy="92" r="16" fill="#16A34A" />
          <path d="M84 96C86 86 94 82 100 84C98 94 90 98 84 96Z" fill="#FFFFFF" opacity="0.85" />
          <rect x="70" y="122" width="40" height="5" rx="2.5" fill="#15803D" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#EEF2FF" />
          <rect x="52" y="38" width="78" height="104" rx="8" fill="#0E2424" />
          <rect x="52" y="38" width="12" height="104" rx="4" fill="#E87A14" />
          <rect x="72" y="56" width="46" height="8" rx="3" fill="#FFFFFF" />
          <rect x="72" y="70" width="32" height="6" rx="2" fill="#94A3B8" />
          <rect x="72" y="96" width="46" height="28" rx="6" fill="#163636" />
          <path d="M84 114L93 105L99 111L109 101" stroke="#E87A14" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'fitness':
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[160px] max-h-[160px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FFF7ED" />
          <rect x="44" y="78" width="92" height="14" rx="5" fill="#1E293B" />
          <rect x="34" y="60" width="14" height="50" rx="5" fill="#E87A14" />
          <rect x="50" y="66" width="10" height="38" rx="4" fill="#C2410C" />
          <rect x="132" y="60" width="14" height="50" rx="5" fill="#E87A14" />
          <rect x="120" y="66" width="10" height="38" rx="4" fill="#C2410C" />
          <path d="M56 122C74 138 106 138 124 122" stroke="#0F766E" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 180" className="w-full h-full max-w-[150px] max-h-[150px]" fill="none">
          <rect x="20" y="20" width="140" height="140" rx="28" fill="#FFF4E8" />
          <rect x="54" y="54" width="72" height="72" rx="16" fill="#E87A14" />
          <circle cx="90" cy="90" r="18" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );
  }
}

export function BusinessIcon({ iconKey, className = 'h-5 w-5' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'grocery':
      return <ShoppingBag className={className} />;
    case 'pharmacy':
      return <Pill className={className} />;
    case 'restaurant':
      return <UtensilsCrossed className={className} />;
    case 'electronics':
      return <Smartphone className={className} />;
    case 'fashion':
      return <Shirt className={className} />;
    case 'beauty':
      return <Sparkles className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'photocopy':
      return <Printer className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'books':
      return <BookOpen className={className} />;
    case 'sports':
      return <Dumbbell className={className} />;
    default:
      return <ShoppingBag className={className} />;
  }
}
