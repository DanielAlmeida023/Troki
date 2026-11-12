import React from 'react';

export const AnimatedBoat: React.FC = () => {
  return (
    <div className="relative w-full h-64 flex flex-col items-center justify-end overflow-hidden">
      {/* Background Floating Stars & Golden Sparkles */}
      <div className="absolute top-4 left-6 animate-float-bubble" style={{ animationDelay: '0s' }}>
        <svg width="34" height="34" viewBox="0 0 40 40" fill="#FFC107">
          <polygon points="20,2 24,14 36,20 24,26 20,38 16,26 4,20 16,14" />
        </svg>
      </div>
      <div className="absolute top-16 left-14 animate-float-bubble" style={{ animationDelay: '1.2s' }}>
        <svg width="22" height="22" viewBox="0 0 40 40" fill="#FFD54F">
          <polygon points="20,4 23,15 34,20 23,25 20,36 17,25 6,20 17,15" />
        </svg>
      </div>
      <div className="absolute top-8 right-8 animate-float-bubble" style={{ animationDelay: '0.6s' }}>
        <svg width="38" height="38" viewBox="0 0 40 40" fill="#FFC107">
          <polygon points="20,2 24,14 36,20 24,26 20,38 16,26 4,20 16,14" />
        </svg>
      </div>
      <div className="absolute top-20 right-16 animate-float-bubble" style={{ animationDelay: '1.8s' }}>
        <svg width="24" height="24" viewBox="0 0 40 40" fill="#FFD54F">
          <polygon points="20,4 23,15 34,20 23,25 20,36 17,25 6,20 17,15" />
        </svg>
      </div>

      {/* Floating Boat Container with Physics Bobbing */}
      <div className="relative z-20 mb-8 animate-boat transition-transform">
        <svg
          width="180"
          height="130"
          viewBox="0 0 180 130"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-lg"
        >
          {/* Main Sail (White with subtle inner depth) */}
          <path
            d="M 98 12 L 98 88 L 138 88 C 138 88 128 40 98 12 Z"
            fill="#FFFFFF"
          />
          {/* Mast Mast line / gap */}
          <rect x="94" y="8" width="3" height="84" fill="#0D47A1" opacity="0.15" />
          {/* Fore Sail (Triangular front sail) */}
          <path
            d="M 90 24 L 90 88 L 52 88 C 52 88 64 56 90 24 Z"
            fill="#FFFFFF"
          />
          {/* Boat Hull - Elegant curved hull */}
          <path
            d="M 36 94 C 55 92 125 92 150 94 C 146 112 50 114 36 94 Z"
            fill="#FFFFFF"
          />
          {/* Water Splash at bow */}
          <circle cx="34" cy="98" r="3" fill="#FFFFFF" opacity="0.6" className="animate-ping" />
        </svg>
      </div>

      {/* Multi-layered Rolling Waves (Screen 2 Ocean Effect) */}
      <div className="absolute bottom-0 left-0 right-0 h-28 pointer-events-none z-10">
        {/* Deep Water Layer (Oscillating) */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="absolute bottom-4 w-[200%] h-20 fill-[#0B3C7B]/40 animate-wave-slow"
        >
          <path d="M0,0 C150,90 350,-40 500,50 C650,140 900,-20 1200,40 L1200,120 L0,120 Z" />
        </svg>

        {/* Mid Wave Layer */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="absolute bottom-2 w-[200%] h-20 fill-[#0D47A1]/60 animate-wave-fast"
        >
          <path d="M0,30 C300,110 600,-20 900,60 C1050,100 1150,20 1200,40 L1200,120 L0,120 Z" />
        </svg>

        {/* Foreground Crest Wave (Pure Crisp White Curved Base) */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="absolute -bottom-1 w-full h-16 fill-[#FFFFFF]"
        >
          <path d="M0,45 C250,95 450,10 700,55 C950,100 1100,30 1200,40 L1200,120 L0,120 Z" />
        </svg>
      </div>
    </div>
  );
};
