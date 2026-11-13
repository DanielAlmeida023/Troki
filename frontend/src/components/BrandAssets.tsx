import React from 'react';

export const OfficialLogo: React.FC<{ className?: string }> = ({ className = 'w-56 h-auto' }) => (
  <img
    src="/logo.png"
    alt="Troki PUCP"
    className={`select-none object-contain ${className}`}
    draggable={false}
  />
);

export const TrokiCoin: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <img
    src="/troki-coin.png"
    alt="Trokilines"
    style={{ width: size, height: size }}
    className={`inline-block shrink-0 select-none object-contain ${className}`}
    draggable={false}
  />
);

export const FourPointSparkle: React.FC<{
  size?: number;
  color?: string;
  className?: string;
}> = ({ size = 64, color = '#FCC015', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    className={`overflow-visible select-none ${className}`}
  >
    <path
      d="M 50 4 C 54 34, 66 46, 96 50 C 66 54, 54 66, 50 96 C 46 66, 34 54, 4 50 C 34 46, 46 34, 50 4 Z"
      fill={color}
      stroke={color}
      strokeWidth={7}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

export const YellowCornerBlobs: React.FC = () => (
  <svg
    viewBox="0 0 414 260"
    className="pointer-events-none absolute top-0 left-0 w-full h-auto z-10 select-none"
    preserveAspectRatio="xMidYMin slice"
  >
    <ellipse cx="42" cy="-6" rx="44" ry="30" transform="rotate(-28 42 -6)" fill="#FCC015" />
    <ellipse cx="26" cy="28" rx="34" ry="25" transform="rotate(-24 26 28)" fill="#FCC015" />
    <ellipse cx="91" cy="18" rx="18" ry="13" transform="rotate(-38 91 18)" fill="#FCC015" />
    <ellipse cx="-2" cy="78" rx="14" ry="12" transform="rotate(-15 -2 78)" fill="#FCC015" />
    <ellipse cx="44" cy="78" rx="13" ry="10" transform="rotate(-25 44 78)" fill="#FCC015" />

    <ellipse cx="352" cy="7" rx="11" ry="12" fill="#FCC015" />
    <ellipse cx="406" cy="24" rx="32" ry="32" fill="#FCC015" />
    <ellipse cx="418" cy="58" rx="22" ry="26" fill="#FCC015" />
    <ellipse cx="378" cy="74" rx="14" ry="16" fill="#FCC015" />
  </svg>
);

export const SailboatAndWavesScene: React.FC = () => (
  <div className="relative w-full h-[270px] select-none overflow-hidden flex items-end justify-center">
    <svg
      viewBox="0 0 800 160"
      className="absolute bottom-[18px] left-[-25%] w-[150%] h-[110px] opacity-25 animate-wave-slow pointer-events-none"
      preserveAspectRatio="none"
    >
      <path
        d="M 0 70 Q 100 30, 200 70 T 400 70 T 600 70 T 800 70 L 800 160 L 0 160 Z"
        fill="#60A5FA"
      />
    </svg>

    <svg
      viewBox="0 0 800 160"
      className="absolute bottom-[8px] left-[-20%] w-[140%] h-[95px] opacity-35 animate-wave-fast pointer-events-none"
      preserveAspectRatio="none"
    >
      <path
        d="M 0 80 Q 100 45, 200 80 T 400 80 T 600 80 T 800 80 L 800 160 L 0 160 Z"
        fill="#93C5FD"
      />
    </svg>

    <div className="relative z-20 mb-[22px] animate-boat">
      <svg
        width="235"
        height="215"
        viewBox="0 0 260 240"
        className="overflow-visible drop-shadow-[0_8px_20px_rgba(0,20,80,0.22)]"
      >
        <path
          d="M 164 20 C 118 54, 78 102, 54 150 C 92 146, 122 150, 146 160 L 166 30 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 171 38 L 210 154 C 192 160, 174 160, 158 158 L 171 55 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <circle cx="166" cy="20" r="5" fill="#FFFFFF" />
        <path d="M 149 158 L 143 182" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" />
        <path
          d="M 24 182 C 66 168, 108 176, 146 186 C 182 195, 212 190, 236 184 C 228 214, 198 224, 154 218 C 114 212, 74 190, 24 190 C 16 189, 16 184, 24 182 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>

    <svg
      viewBox="0 0 414 90"
      className="absolute bottom-[-1px] left-0 w-full h-[74px] z-30 pointer-events-none"
      preserveAspectRatio="none"
    >
      <path
        d="M 0 10 C 42 22, 82 44, 114 60 C 142 48, 176 52, 216 66 C 254 78, 286 78, 314 62 C 348 42, 382 26, 414 24 L 414 90 L 0 90 Z"
        fill="#FFFFFF"
      />
    </svg>
  </div>
);

export const RecyclingBadgeIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className}>
    <path
      d="M25.5 14.5L31.5 10.5C33.2 9.4 35.5 10 36.5 11.8L41.5 20.5L36.2 23.5L32.5 17.2L27.5 26L21.5 22.5L25.5 14.5Z"
      fill="#FCC015"
    />
    <polygon points="44,16 44,27 33,25" fill="#FCC015" />
    <path
      d="M49.5 31.5L53.5 38.5C54.5 40.3 53.8 42.6 52 43.6L43 48.5L40 43.2L46.5 39.5L41 30.5L47 27L49.5 31.5Z"
      fill="#FCC015"
    />
    <polygon points="43,52 34,45 43,39" fill="#FCC015" />
    <path
      d="M27.5 48.5H19.5C17.4 48.5 15.8 46.8 15.8 44.7L16 34.5H22.2V42H31V48.5H27.5Z"
      fill="#FCC015"
    />
    <polygon points="12,37 20,28 26,37" fill="#FCC015" />
  </svg>
);

/* Clean, professional circular economy academic illustration (Replacing ambiguous shapes) */
export const CircularEconomyHeroIllustration: React.FC<{ className?: string }> = ({
  className = 'w-28 h-28',
}) => (
  <svg viewBox="0 0 120 120" fill="none" className={className}>
    {/* Soft subtle circular glow */}
    <circle cx="60" cy="60" r="52" fill="#FFFFFF" fillOpacity="0.12" />

    {/* Outer smooth circular economy arrows */}
    {/* Arrow 1: Golden curve top right to bottom */}
    <path
      d="M 60 16 A 44 44 0 0 1 104 60 A 44 44 0 0 1 76 100"
      stroke="#FCC015"
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
    />
    <polygon points="76,93 68,103 82,107" fill="#FCC015" />

    {/* Arrow 2: Crisp white curve bottom left to top */}
    <path
      d="M 60 104 A 44 44 0 0 1 16 60 A 44 44 0 0 1 44 20"
      stroke="#FFFFFF"
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
    />
    <polygon points="44,27 52,17 38,13" fill="#FFFFFF" />

    {/* Center Academic Book of Continuous Reuse */}
    {/* Left Page */}
    <path
      d="M 60 44 C 50 40, 36 41, 28 45 L 28 75 C 36 71, 50 70, 60 74 Z"
      fill="#FFFFFF"
      stroke="#001E5A"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <line x1="33" y1="52" x2="54" y2="50" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <line x1="33" y1="58" x2="54" y2="56" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <line x1="33" y1="64" x2="48" y2="62" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />

    {/* Right Page */}
    <path
      d="M 60 44 C 70 40, 84 41, 92 45 L 92 75 C 84 71, 70 70, 60 74 Z"
      fill="#FFFFFF"
      stroke="#001E5A"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <line x1="66" y1="50" x2="87" y2="52" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <line x1="66" y1="56" x2="87" y2="58" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <line x1="66" y1="62" x2="80" y2="64" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />

    {/* Center Book Spine */}
    <line x1="60" y1="44" x2="60" y2="74" stroke="#0047FF" strokeWidth="3" strokeLinecap="round" />

    {/* Golden Bookmark Ribbon Hanging Out */}
    <path
      d="M 60 72 L 60 84 L 64 81 L 68 84 L 68 72 Z"
      fill="#FCC015"
      stroke="#D97706"
      strokeWidth="1"
    />
  </svg>
);

export const CategoryCircleIcon: React.FC<{
  category: string;
  active?: boolean;
}> = ({ category, active = false }) => {
  const code = (category || '').toUpperCase();
  return (
    <div
      className={`w-[60px] h-[60px] rounded-full flex items-center justify-center transition-all duration-200 ${
        active
          ? 'bg-[#0047FF] ring-4 ring-[#FCC015] scale-105 shadow-md'
          : 'bg-[#4D8AF0] hover:scale-105 shadow-sm'
      }`}
    >
      {/* CALCULADORAS: Clean scientific calculator */}
      {code === 'CALCULADORAS' && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <rect x="12" y="6" width="24" height="36" rx="5" fill="#FFFFFF" stroke="#001E5A" strokeWidth="2.5" />
          <rect x="16" y="10" width="16" height="8" rx="2" fill="#D1FAE5" stroke="#059669" strokeWidth="1.5" />
          <g fill="#001E5A">
            <circle cx="18" cy="23" r="1.8" />
            <circle cx="24" cy="23" r="1.8" />
            <circle cx="30" cy="23" r="1.8" />
            <circle cx="18" cy="29" r="1.8" />
            <circle cx="24" cy="29" r="1.8" />
            <circle cx="30" cy="29" r="1.8" />
            <circle cx="18" cy="35" r="1.8" />
            <circle cx="24" cy="35" r="1.8" />
            <rect x="28" y="33.5" width="4.5" height="3" rx="1" fill="#FCC015" />
          </g>
        </svg>
      )}

      {/* BATAS: Laboratory white coat */}
      {code === 'BATAS' && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <path
            d="M16 10 L24 16 L32 10 L40 18 L36 24 L33 21 V38 H15 V21 L12 24 L8 18 Z"
            fill="#FFFFFF"
            stroke="#001E5A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M24 16 V38" stroke="#0047FF" strokeWidth="2" />
          <circle cx="24" cy="22" r="1.4" fill="#FCC015" />
          <circle cx="24" cy="28" r="1.4" fill="#FCC015" />
          <rect x="27" y="22" width="4" height="5" rx="1" stroke="#001E5A" strokeWidth="1.5" fill="#FFFFFF" />
        </svg>
      )}

      {/* LIBROS: Academic books stack */}
      {code === 'LIBROS' && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <path d="M10 14 L24 18 L38 14 V32 L24 36 L10 32 Z" fill="#FFFFFF" stroke="#001E5A" strokeWidth="2.5" />
          <path d="M24 18 V36" stroke="#0047FF" strokeWidth="2" />
          <path d="M10 23 L24 27 L38 23" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M10 27 L24 31 L38 27" stroke="#CBD5E1" strokeWidth="2" />
        </svg>
      )}

      {/* DIBUJO: Drafting set square and compass */}
      {code === 'DIBUJO' && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <polygon points="10,38 38,38 10,10" fill="#FFFFFF" stroke="#001E5A" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="16,34 30,34 16,20" fill="#4D8AF0" stroke="#001E5A" strokeWidth="1.8" />
          <line x1="20" y1="34" x2="20" y2="31" stroke="#001E5A" strokeWidth="2" />
          <line x1="24" y1="34" x2="24" y2="31" stroke="#001E5A" strokeWidth="2" />
        </svg>
      )}

      {/* MAQUETAS / ELECTRONICA: Microcontroller / Breadboard kit */}
      {(code === 'MAQUETAS' || code === 'ELECTRONICA') && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <rect x="12" y="12" width="24" height="24" rx="4" fill="#0D9488" stroke="#001E5A" strokeWidth="2.5" />
          <rect x="18" y="18" width="12" height="12" rx="2" fill="#1E293B" />
          <line x1="12" y1="17" x2="8" y2="17" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="12" y1="24" x2="8" y2="24" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="12" y1="31" x2="8" y2="31" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="17" x2="40" y2="17" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="24" x2="40" y2="24" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="31" x2="40" y2="31" stroke="#FCC015" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}

      {/* ACCESORIOS: Laboratory safety glasses */}
      {code === 'ACCESORIOS' && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none">
          <path
            d="M8 20 C14 18, 20 18, 24 21 C28 18, 34 18, 40 20 L38 29 C34 33, 27 33, 24 26 C21 33, 14 33, 10 29 Z"
            fill="#FFFFFF"
            stroke="#001E5A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M7 20 H41" stroke="#FCC015" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}

      {/* Dynamic Fallback for any other category */}
      {!['CALCULADORAS', 'BATAS', 'LIBROS', 'DIBUJO', 'MAQUETAS', 'ELECTRONICA', 'ACCESORIOS'].includes(code) && (
        <svg viewBox="0 0 48 48" className="w-8 h-8 fill-none stroke-white" strokeWidth="2.5">
          <circle cx="24" cy="24" r="16" />
          <path d="M16 24 L22 30 L32 18" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
};
