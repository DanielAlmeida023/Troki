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
    {/* Top-left organic cluster matching Screen 2 */}
    <ellipse cx="42" cy="-6" rx="44" ry="30" transform="rotate(-28 42 -6)" fill="#FCC015" />
    <ellipse cx="26" cy="28" rx="34" ry="25" transform="rotate(-24 26 28)" fill="#FCC015" />
    <ellipse cx="91" cy="18" rx="18" ry="13" transform="rotate(-38 91 18)" fill="#FCC015" />
    <ellipse cx="-2" cy="78" rx="14" ry="12" transform="rotate(-15 -2 78)" fill="#FCC015" />
    <ellipse cx="44" cy="78" rx="13" ry="10" transform="rotate(-25 44 78)" fill="#FCC015" />

    {/* Top-right organic cluster matching Screen 2 */}
    <ellipse cx="352" cy="7" rx="11" ry="12" fill="#FCC015" />
    <ellipse cx="406" cy="24" rx="32" ry="32" fill="#FCC015" />
    <ellipse cx="418" cy="58" rx="22" ry="26" fill="#FCC015" />
    <ellipse cx="378" cy="74" rx="14" ry="16" fill="#FCC015" />
  </svg>
);

export const SailboatAndWavesScene: React.FC = () => (
  <div className="relative w-full h-[270px] select-none overflow-hidden flex items-end justify-center">
    {/* Animated subtle deep-water wave layer */}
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

    {/* Animated mid-water wave layer */}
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

    {/* Exact White Sailboat from Screen 2 rocking on the waves */}
    <div className="relative z-20 mb-[22px] animate-boat">
      <svg
        width="235"
        height="215"
        viewBox="0 0 260 240"
        className="overflow-visible drop-shadow-[0_8px_20px_rgba(0,20,80,0.22)]"
      >
        {/* Left main curved sail */}
        <path
          d="M 164 20 C 118 54, 78 102, 54 150 C 92 146, 122 150, 146 160 L 166 30 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        {/* Right jib sail */}
        <path
          d="M 171 38 L 210 154 C 192 160, 174 160, 158 158 L 171 55 Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Mast cap */}
        <circle cx="166" cy="20" r="5" fill="#FFFFFF" />
        {/* Mast base */}
        <path d="M 149 158 L 143 182" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" />
        {/* Thick flowing wave-hull stroke under the sails */}
        <path
          d="M 24 182 C 66 168, 108 176, 146 186 C 182 195, 212 190, 236 184 C 228 214, 198 224, 154 218 C 114 212, 74 190, 24 190 C 16 189, 16 184, 24 182 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>

    {/* Bottom White Sheet Wave Cutout matching Screen 2 */}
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
    {/* Top arrow */}
    <path
      d="M25.5 14.5L31.5 10.5C33.2 9.4 35.5 10 36.5 11.8L41.5 20.5L36.2 23.5L32.5 17.2L27.5 26L21.5 22.5L25.5 14.5Z"
      fill="#FCC015"
    />
    <polygon points="44,16 44,27 33,25" fill="#FCC015" />
    {/* Bottom-right arrow */}
    <path
      d="M49.5 31.5L53.5 38.5C54.5 40.3 53.8 42.6 52 43.6L43 48.5L40 43.2L46.5 39.5L41 30.5L47 27L49.5 31.5Z"
      fill="#FCC015"
    />
    <polygon points="43,52 34,45 43,39" fill="#FCC015" />
    {/* Bottom-left arrow */}
    <path
      d="M27.5 48.5H19.5C17.4 48.5 15.8 46.8 15.8 44.7L16 34.5H22.2V42H31V48.5H27.5Z"
      fill="#FCC015"
    />
    <polygon points="12,37 20,28 26,37" fill="#FCC015" />
  </svg>
);

export const HeroBasketIllustration: React.FC<{ className?: string }> = ({
  className = 'w-28 h-24',
}) => (
  <img
    src="/hero-basket.png"
    alt="Canasta Troki"
    className={`select-none object-contain ${className}`}
    draggable={false}
  />
);

export const CategoryCircleIcon: React.FC<{
  category: string;
  active?: boolean;
}> = ({ category, active = false }) => {
  const code = category.toUpperCase();
  return (
    <div
      className={`w-[64px] h-[64px] rounded-full flex items-center justify-center transition-transform duration-200 ${
        active
          ? 'bg-[#0047FF] ring-4 ring-[#FCC015] scale-105 shadow-md'
          : 'bg-[#4D8AF0] hover:scale-105 shadow-sm'
      }`}
    >
      {code === 'CALCULADORAS' && (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <rect x="16" y="10" width="32" height="44" rx="6" fill="#1E293B" />
          <rect x="20" y="15" width="24" height="10" rx="2" fill="#A7F3D0" />
          <g fill="#E2E8F0">
            <rect x="20" y="29" width="6" height="5" rx="1" />
            <rect x="29" y="29" width="6" height="5" rx="1" />
            <rect x="38" y="29" width="6" height="5" rx="1" />
            <rect x="20" y="37" width="6" height="5" rx="1" />
            <rect x="29" y="37" width="6" height="5" rx="1" />
            <rect x="38" y="37" width="6" height="5" rx="1" fill="#FCC015" />
            <rect x="20" y="45" width="6" height="5" rx="1" />
            <rect x="29" y="45" width="6" height="5" rx="1" />
            <rect x="38" y="45" width="6" height="5" rx="1" fill="#38BDF8" />
          </g>
        </svg>
      )}
      {code === 'BATAS' && (
        <img
          src="/hero-basket.png"
          alt="Batas"
          className="w-11 h-11 object-contain select-none"
          draggable={false}
        />
      )}
      {(code === 'DIBUJO' || code === 'ELECTRONICA') && (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          {/* Technical Bottle / Container matching Screen 7 */}
          <rect x="26" y="10" width="12" height="5" rx="2" fill="#93C5FD" />
          <path
            d="M25 15 H39 L42 24 V50 C42 52.2 40.2 54 38 54 H26 C23.8 54 22 52.2 22 50 V24 L25 15 Z"
            fill="#F8FAFC"
          />
          <circle cx="32" cy="36" r="6" fill="#15803D" />
          <path d="M29 36 L32 32 L35 36 L32 40 Z" fill="#FDE047" />
        </svg>
      )}
      {code === 'LIBROS' && (
        <svg viewBox="0 0 64 64" className="w-11 h-11">
          {/* 3D Book / Loaf silhouette matching Screen 7 */}
          <path
            d="M14 26 C14 20, 24 18, 36 20 L48 24 C50 25, 52 28, 52 32 V46 C52 49, 49 50, 46 50 L18 46 C15 45, 14 42, 14 38 Z"
            fill="#B45309"
          />
          <path
            d="M38 24 C42 21, 50 22, 52 27 C53 31, 51 34, 51 38 L51 47 C51 49, 46 50, 41 49 L41 33 C39 30, 36 27, 38 24 Z"
            fill="#FEF3C7"
          />
        </svg>
      )}
      {code === 'MAQUETAS' && (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <rect x="14" y="18" width="36" height="28" rx="4" fill="#0D9488" />
          <rect x="22" y="26" width="20" height="12" rx="2" fill="#1E293B" />
          <circle cx="19" cy="24" r="2.5" fill="#FCC015" />
          <circle cx="45" cy="24" r="2.5" fill="#FCC015" />
          <rect x="20" y="14" width="24" height="4" fill="#E2E8F0" />
          <rect x="20" y="46" width="24" height="4" fill="#E2E8F0" />
        </svg>
      )}
      {code === 'ACCESORIOS' && (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path
            d="M12 26 Q32 22 52 26 L50 38 Q42 42 35 35 Q32 32 29 35 Q22 42 14 38 Z"
            fill="#E0F2FE"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <path d="M11 26 Q32 21 53 26" stroke="#001E5A" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};
