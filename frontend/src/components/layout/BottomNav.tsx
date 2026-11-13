import React from 'react';
import { useApp } from '../../context/AppContext';
import { RecyclingBadgeIcon } from '../BrandAssets';

export const BottomNav: React.FC = () => {
  const { currentView, navigate } = useApp();

  if (currentView === 'splash' || currentView === 'login') {
    return null;
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 z-40 select-none pointer-events-none pb-[env(safe-area-inset-bottom)]">
      {/* Soft Golden Wave Base matching Screens 3, 4, 5, 6, 7 */}
      <div className="w-full bg-[#F9DA67] rounded-t-[32px] pt-1.5 pb-2 px-3 pointer-events-auto shadow-[0_-6px_20px_rgba(247,197,43,0.25)]">
        {/* Inner Golden Pill Bar */}
        <div className="relative w-full bg-gradient-to-b from-[#F7CE46] to-[#F5BE1E] rounded-[24px] h-[60px] px-2 flex items-center justify-between shadow-inner">
          {/* 1. Home (Screen 7) */}
          <button
            onClick={() => navigate('home')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-transform active:scale-95 ${
              currentView === 'home' ? 'scale-105' : 'opacity-90 hover:opacity-100'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12 3.2L3 10.5V20a1 1 0 001 1h5.5v-6h5v6H20a1 1 0 001-1v-9.5L12 3.2z" />
            </svg>
            <span
              className={`text-[10.5px] mt-0.5 leading-none ${
                currentView === 'home' ? 'font-bold text-[#001E5A]' : 'font-medium text-white'
              }`}
            >
              Inicio
            </span>
          </button>

          {/* 2. Donar (Exact solid white Heart icon + "Donar" from JPEGs) */}
          <button
            onClick={() => navigate('donate')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-transform active:scale-95 ${
              currentView === 'donate' ? 'scale-105' : 'opacity-95 hover:opacity-100'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span
              className={`text-[10.5px] mt-0.5 leading-none ${
                currentView === 'donate' ? 'font-bold text-[#001E5A]' : 'font-medium text-white'
              }`}
            >
              Donar
            </span>
          </button>

          {/* 3. Protruding Center White Circle with Yellow 3-Arrow Recycling Emblem -> Swipe Deck (Screen 4) */}
          <div className="relative -mt-8 mx-1 flex flex-col items-center">
            <button
              onClick={() => navigate('swipe')}
              aria-label="Explorar tarjetas Troki"
              className={`w-[66px] h-[66px] rounded-full bg-white border-[4px] border-[#FCC015] shadow-lg flex items-center justify-center transition-transform duration-200 active:scale-95 ${
                currentView === 'swipe' ? 'ring-4 ring-[#0047FF]/30 scale-105' : 'hover:scale-105'
              }`}
            >
              <RecyclingBadgeIcon className="w-10 h-10" />
            </button>
          </div>

          {/* 4. Trokilines (Puntos Circulares Comunitarios) */}
          <button
            onClick={() => navigate('wallet')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-transform active:scale-95 ${
              currentView === 'wallet' ? 'scale-105' : 'opacity-90 hover:opacity-100'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <circle cx="12" cy="12" r="9.5" fill="white" />
              <circle cx="12" cy="12" r="7" fill="#F5BE1E" />
              <path d="M9.5 9.5h5M12 9.5v5.5M10.5 15h3" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span
              className={`text-[10.5px] mt-0.5 leading-none ${
                currentView === 'wallet' ? 'font-bold text-[#001E5A]' : 'font-medium text-white'
              }`}
            >
              Trokilines
            </span>
          </button>

          {/* 5. Perfil (Exact solid white circle with user cutout from JPEGs -> Screen 3) */}
          <button
            onClick={() => navigate('profile')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-transform active:scale-95 ${
              currentView === 'profile' ? 'scale-105' : 'opacity-95 hover:opacity-100'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3.6c1.93 0 3.5 1.57 3.5 3.5S13.93 12.6 12 12.6 8.5 11.03 8.5 9.1 10.07 5.6 12 5.6zm0 14.2c-2.67 0-5.01-1.35-6.34-3.41.03-2.1 4.23-3.26 6.34-3.26s6.31 1.16 6.34 3.26C17.01 18.45 14.67 19.8 12 19.8z" />
            </svg>
            <span
              className={`text-[10.5px] mt-0.5 leading-none ${
                currentView === 'profile' ? 'font-bold text-[#001E5A]' : 'font-medium text-white'
              }`}
            >
              Perfil
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
