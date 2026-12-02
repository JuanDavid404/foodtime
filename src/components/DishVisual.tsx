import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface DishVisualProps {
  image?: string;
  artworkKey?: string;
  name: string;
  className?: string;
}

function CustomCulinaryArtwork({ artworkKey, name }: { artworkKey?: string; name: string }) {
  if (artworkKey === 'caldo-de-mote') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#ede7df] via-[#e4ddd3] to-[#d5ccc0] flex items-center justify-center">
        <svg viewBox="0 0 280 210" className="h-full w-full" aria-label={name}>
          <defs>
            <radialGradient id="moteTableGlow" cx="25%" cy="20%" r="75%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>
            <radialGradient id="moteBowlRim" cx="45%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#57534e" />
              <stop offset="100%" stopColor="#292524" />
            </radialGradient>
            <radialGradient id="moteBroth" cx="48%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="65%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#a16207" />
            </radialGradient>
            <filter id="softDropMote" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="4" dy="8" stdDeviation="7" floodColor="#1c1917" floodOpacity="0.28" />
            </filter>
          </defs>
          <rect width="280" height="210" fill="url(#moteTableGlow)" />
          {/* Linen napkin corner */}
          <polygon points="185,210 280,145 280,210" fill="#d6d0c4" />
          {/* Limón & rocoto side dish */}
          <circle cx="52" cy="158" r="19" fill="#f5f5f4" filter="url(#softDropMote)" />
          <circle cx="52" cy="158" r="14" fill="#dc2626" />
          <circle cx="49" cy="154" r="3" fill="#fca5a5" opacity="0.55" />
          {/* Main ceramic soup bowl */}
          <circle cx="148" cy="108" r="76" fill="url(#moteBowlRim)" filter="url(#softDropMote)" />
          <circle cx="148" cy="108" r="66" fill="url(#moteBroth)" />
          {/* Tender beef & pork cuts */}
          <rect x="135" y="72" width="38" height="24" rx="8" transform="rotate(-12 135 72)" fill="#78350f" />
          <rect x="142" y="76" width="28" height="12" rx="5" transform="rotate(-12 142 76)" fill="#92400e" />
          <rect x="108" y="106" width="30" height="20" rx="7" transform="rotate(14 108 106)" fill="#5c2d16" />
          {/* Andean white corn (mote) kernels */}
          <ellipse cx="116" cy="84" rx="7.5" ry="6" fill="#fef9c3" />
          <ellipse cx="128" cy="94" rx="7" ry="5.5" fill="#fef08a" />
          <ellipse cx="102" cy="96" rx="7" ry="6" fill="#fefce8" />
          <ellipse cx="152" cy="118" rx="8" ry="6" fill="#fef9c3" />
          <ellipse cx="168" cy="108" rx="7.5" ry="6" fill="#fef08a" />
          <ellipse cx="136" cy="130" rx="7.5" ry="5.5" fill="#fefce8" />
          <ellipse cx="166" cy="128" rx="7" ry="5.5" fill="#fef9c3" />
          <ellipse cx="182" cy="96" rx="6.5" ry="5.5" fill="#fefce8" />
          {/* Fresh hierbabuena & green onion garnish */}
          <ellipse cx="145" cy="103" rx="9" ry="4.5" transform="rotate(-25 145 103)" fill="#15803d" />
          <ellipse cx="156" cy="98" rx="8" ry="4" transform="rotate(20 156 98)" fill="#16a34a" />
          <circle cx="122" cy="116" r="3.5" fill="#22c55e" />
          <circle cx="160" cy="116" r="3" fill="#16a34a" />
          {/* Subtle rising steam */}
          <path d="M132 58 Q126 42 135 28" stroke="rgba(255,255,255,0.55)" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M158 52 Q165 36 155 22" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#eee8df] via-[#e5ded4] to-[#d9d0c5] flex items-center justify-center">
      <svg viewBox="0 0 280 210" className="h-full w-full" aria-label={name}>
        <defs>
          <radialGradient id="rojosTableGlow" cx="25%" cy="20%" r="75%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <radialGradient id="rojosPlate" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e7e5e4" />
          </radialGradient>
          <radialGradient id="rojosSauce" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="70%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </radialGradient>
          <filter id="softDropRojos" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="4" dy="8" stdDeviation="7" floodColor="#1c1917" floodOpacity="0.22" />
          </filter>
        </defs>
        <rect width="280" height="210" fill="url(#rojosTableGlow)" />
        {/* Side grated cheese ramekin */}
        <circle cx="48" cy="54" r="21" fill="#fafaf9" filter="url(#softDropRojos)" />
        <circle cx="48" cy="54" r="15" fill="#fef3c7" />
        {/* Main stoneware plate */}
        <circle cx="148" cy="108" r="78" fill="url(#rojosPlate)" filter="url(#softDropRojos)" />
        <circle cx="148" cy="108" r="68" fill="#fafaf9" />
        {/* Rich crimson Peruvian tomato sauce base */}
        <circle cx="142" cy="112" r="48" fill="url(#rojosSauce)" opacity="0.92" />
        {/* Glazed spaghetti strands */}
        <path d="M100 100 Q138 74 176 102" stroke="#fca5a5" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        <path d="M98 114 Q140 136 178 112" stroke="#fed7aa" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        <path d="M108 128 Q144 104 172 130" stroke="#fdba74" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M112 92 Q146 116 176 92" stroke="#fecaca" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        {/* Braised chicken thigh */}
        <ellipse cx="164" cy="90" rx="28" ry="18" transform="rotate(-16 164 90)" fill="#9a3412" />
        <ellipse cx="162" cy="87" rx="22" ry="12" transform="rotate(-16 162 87)" fill="#c2410c" />
        {/* Fresh basil/parsley leaf & grated parmesan */}
        <ellipse cx="136" cy="108" rx="8" ry="4" transform="rotate(-30 136 108)" fill="#16a34a" />
        <circle cx="128" cy="116" r="2.5" fill="#fef3c7" />
        <circle cx="144" cy="120" r="2.5" fill="#fef3c7" />
        <circle cx="134" cy="98" r="2" fill="#fef3c7" />
      </svg>
    </div>
  );
}

export function DishVisual({ image, artworkKey, name, className = '' }: DishVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (image && !imgError) {
    return (
      <img
        src={image}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (artworkKey) {
    return (
      <div className={`h-full w-full ${className}`}>
        <CustomCulinaryArtwork artworkKey={artworkKey} name={name} />
      </div>
    );
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-zinc-100 text-orange-600 ${className}`}
    >
      <Utensils className="h-8 w-8 opacity-75" />
      <span className="mt-2 px-3 text-center text-xs font-medium text-zinc-600">{name}</span>
    </div>
  );
}
