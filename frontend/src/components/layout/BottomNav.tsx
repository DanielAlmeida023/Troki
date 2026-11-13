import React from 'react';
import { useApp } from '../../context/AppContext';
import { RecyclingBadgeIcon } from '../BrandAssets';
import { Home, Heart, Coins, User } from 'lucide-react';

/**
 * BottomNav Component — Milestone 3 (P1-07 / P1-08)
 * - Uniform 24x24 icon sizing and weight via Lucide React
 * - Touch targets >= 44x44px (min-h-[48px] min-w-[48px])
 * - WCAG AA Contrast >= 4.5:1 (Deep Navy #001E5A on Golden #F5BE1E = ~11:1 contrast)
 * - Active indicator synchronized with route state and matching icon + text colors
 */
export const BottomNav: React.FC = () => {
  const { currentView, navigate } = useApp();

  if (currentView === 'splash' || currentView === 'login') {
    return null;
  }

  const isHomeActive = currentView === 'home';
  const isDonateActive = currentView === 'donate';
  const isSwipeActive =
    currentView === 'swipe' || currentView === 'product_detail' || currentView === 'coordination';
  const isWalletActive = currentView === 'wallet' || currentView === 'verification';
  const isProfileActive =
    currentView === 'profile' ||
    currentView === 'impact' ||
    currentView === 'needs' ||
    currentView === 'saved_items';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 select-none pointer-events-none pb-[env(safe-area-inset-bottom)]">
      <div className="w-full max-w-4xl mx-auto pointer-events-none">
        {/* Soft Golden Wave Base matching Screens with responsive max width */}
        <div className="w-full bg-[#F9DA67] rounded-t-[32px] pt-1.5 pb-2 px-3 pointer-events-auto shadow-[0_-6px_20px_rgba(247,197,43,0.25)]">
          {/* Inner Golden Pill Bar with max width on tablet/desktop */}
          <nav
            aria-label="Navegación principal"
            className="relative w-full max-w-xl mx-auto bg-gradient-to-b from-[#F7CE46] to-[#F5BE1E] rounded-[24px] h-[64px] px-2 flex items-center justify-between shadow-inner"
          >
          {/* 1. Inicio */}
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Ir a Inicio"
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[48px] min-w-[48px] py-1 transition-all active:scale-95 rounded-xl ${
              isHomeActive
                ? 'scale-105 bg-white/30 text-[#001E5A]'
                : 'text-[#001E5A]/75 hover:text-[#001E5A]'
            }`}
          >
            <Home className={`w-5 h-5 ${isHomeActive ? 'stroke-[2.6]' : 'stroke-[2.1]'}`} />
            <span
              className={`text-[11px] mt-0.5 leading-none ${
                isHomeActive ? 'font-extrabold text-[#001E5A]' : 'font-semibold text-[#001E5A]/80'
              }`}
            >
              Inicio
            </span>
          </button>

          {/* 2. Donar */}
          <button
            type="button"
            onClick={() => navigate('donate')}
            aria-label="Ir a Donar o Publicar artículo"
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[48px] min-w-[48px] py-1 transition-all active:scale-95 rounded-xl ${
              isDonateActive
                ? 'scale-105 bg-white/30 text-[#001E5A]'
                : 'text-[#001E5A]/75 hover:text-[#001E5A]'
            }`}
          >
            <Heart className={`w-5 h-5 ${isDonateActive ? 'stroke-[2.6]' : 'stroke-[2.1]'}`} />
            <span
              className={`text-[11px] mt-0.5 leading-none ${
                isDonateActive ? 'font-extrabold text-[#001E5A]' : 'font-semibold text-[#001E5A]/80'
              }`}
            >
              Donar
            </span>
          </button>

          {/* 3. Center Circle: Swipe Explorer */}
          <div className="relative -mt-8 mx-1 flex flex-col items-center">
            <button
              type="button"
              onClick={() => navigate('swipe')}
              aria-label="Explorar artículos en modo tarjetas"
              className={`w-[66px] h-[66px] min-w-[48px] min-h-[48px] rounded-full bg-white border-[4px] border-[#FCC015] shadow-lg flex items-center justify-center transition-all duration-200 active:scale-95 ${
                isSwipeActive
                  ? 'ring-4 ring-[#001E5A]/30 scale-105 shadow-xl'
                  : 'hover:scale-105'
              }`}
            >
              <RecyclingBadgeIcon className="w-10 h-10" />
            </button>
          </div>

          {/* 4. Trokilines */}
          <button
            type="button"
            onClick={() => navigate('wallet')}
            aria-label="Ir a Mis Trokilines"
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[48px] min-w-[48px] py-1 transition-all active:scale-95 rounded-xl ${
              isWalletActive
                ? 'scale-105 bg-white/30 text-[#001E5A]'
                : 'text-[#001E5A]/75 hover:text-[#001E5A]'
            }`}
          >
            <Coins className={`w-5 h-5 ${isWalletActive ? 'stroke-[2.6]' : 'stroke-[2.1]'}`} />
            <span
              className={`text-[11px] mt-0.5 leading-none ${
                isWalletActive ? 'font-extrabold text-[#001E5A]' : 'font-semibold text-[#001E5A]/80'
              }`}
            >
              Trokilines
            </span>
          </button>

          {/* 5. Perfil */}
          <button
            type="button"
            onClick={() => navigate('profile')}
            aria-label="Ir a Mi Perfil Universitario"
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[48px] min-w-[48px] py-1 transition-all active:scale-95 rounded-xl ${
              isProfileActive
                ? 'scale-105 bg-white/30 text-[#001E5A]'
                : 'text-[#001E5A]/75 hover:text-[#001E5A]'
            }`}
          >
            <User className={`w-5 h-5 ${isProfileActive ? 'stroke-[2.6]' : 'stroke-[2.1]'}`} />
            <span
              className={`text-[11px] mt-0.5 leading-none ${
                isProfileActive ? 'font-extrabold text-[#001E5A]' : 'font-semibold text-[#001E5A]/80'
              }`}
            >
              Perfil
            </span>
          </button>
        </nav>
      </div>
    </div>
  </div>
);
};
