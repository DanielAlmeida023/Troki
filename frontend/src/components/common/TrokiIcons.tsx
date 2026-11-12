import React from 'react';

export const TrokiCoinIcon: React.FC<{ className?: string; size?: number }> = ({ className = '', size = 20 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block shrink-0 ${className}`}
    >
      {/* Top Yellow/Amber Arrow */}
      <path
        d="M 50 15 A 35 35 0 0 1 85 50 L 93 42 L 87 64 L 65 58 L 73 50 A 23 23 0 0 0 50 27 Z"
        fill="#FFB800"
      />
      {/* Bottom Navy Blue Arrow */}
      <path
        d="M 50 85 A 35 35 0 0 1 15 50 L 7 58 L 13 36 L 35 42 L 27 50 A 23 23 0 0 0 50 73 Z"
        fill="#0D3B73"
      />
      {/* Inner Sailboat & Waves */}
      <path
        d="M 47 38 L 47 52 L 36 52 Z"
        fill="#0D3B73"
      />
      <path
        d="M 50 33 L 64 52 L 50 52 Z"
        fill="#0D3B73"
      />
      <path
        d="M 33 56 C 42 54 58 54 67 56 C 65 60 40 62 33 56 Z"
        fill="#0D3B73"
      />
      {/* Star */}
      <polygon
        points="38,34 40,38 44,40 40,42 38,46 36,42 32,40 36,38"
        fill="#0D3B73"
      />
    </svg>
  );
};

export const TrokiFullLogo: React.FC<{ className?: string; size?: number }> = ({ className = '', size = 180 }) => {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* Graphic Mark */}
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-sm"
        >
          {/* Top Circular Arrow (Vibrant Amber/Yellow) */}
          <path
            d="M 100 28 C 139 28 172 61 172 100 L 188 84 L 176 128 L 132 116 L 148 100 C 148 73 126 52 100 52 C 84 52 70 60 61 72 L 43 54 C 57 38 77 28 100 28 Z"
            fill="#FFB800"
          />
          {/* Bottom Circular Arrow (Deep Navy PUCP) */}
          <path
            d="M 100 172 C 61 172 28 139 28 100 L 12 116 L 24 72 L 68 84 L 52 100 C 52 127 74 148 100 148 C 116 148 130 140 139 128 L 157 146 C 143 162 123 172 100 172 Z"
            fill="#0C2340"
          />
          {/* Compass Star */}
          <polygon
            points="76,68 80,78 90,82 80,86 76,96 72,86 62,82 72,78"
            fill="#0C2340"
          />
          {/* Sailboat Sails */}
          <path
            d="M 96 76 L 96 112 L 68 112 Z"
            fill="#0C2340"
          />
          <path
            d="M 102 66 L 136 112 L 102 112 Z"
            fill="#0C2340"
          />
          {/* Sailboat Hull & Ocean Wave */}
          <path
            d="M 64 120 C 80 114 120 114 142 120 C 136 130 78 134 64 120 Z"
            fill="#0C2340"
          />
          <path
            d="M 60 128 C 85 120 125 122 144 130 C 135 137 72 140 60 128 Z"
            fill="#0C2340"
          />
        </svg>
      </div>

      {/* Brand Typography */}
      <div className="mt-2 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#0C2340] flex items-center justify-center">
          <span>Troki</span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFB800] ml-0.5 inline-block -mt-5"></span>
        </h1>
        <div className="flex items-center justify-center gap-2 mt-1">
          <span className="h-[2px] w-6 bg-[#0C2340]/40"></span>
          <span className="text-xs font-bold tracking-widest text-[#0C2340] uppercase">PUCP</span>
          <span className="h-[2px] w-6 bg-[#0C2340]/40"></span>
        </div>
      </div>
    </div>
  );
};
