import React from 'react';
import { Home, Layers, Wallet, User, Heart } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ScreenView } from '../../types';

export const BottomNav: React.FC = () => {
  const { currentView, navigate } = useApp();

  // Hide bottom nav on splash and login screens
  if (currentView === 'splash' || currentView === 'login') {
    return null;
  }

  const navItems: Array<{
    id: ScreenView;
    label: string;
    icon: React.ComponentType<{ className?: string; size?: number }>;
  }> = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'swipe', label: 'Explorar', icon: Layers },
    // Center element will be Donar/Publicar button
    { id: 'wallet', label: 'Billetera', icon: Wallet },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none pb-2 sm:pb-4 px-3 max-w-md mx-auto">
      {/* Outer curved yellow pill container */}
      <div className="relative pointer-events-auto w-full bg-gradient-to-r from-[#FFB800] via-[#FFA000] to-[#FFB800] rounded-[36px] shadow-2xl px-3 py-2 flex items-center justify-between border-t-2 border-amber-300/60">
        
        {/* Left Item: Home (Pantalla 7) */}
        <button
          onClick={() => navigate('home')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-200 active:scale-95 ${
            currentView === 'home' ? 'text-[#0C2340] font-extrabold scale-105' : 'text-white/85 font-medium'
          }`}
          aria-label="Ir al Inicio"
        >
          <Home className={`w-6 h-6 ${currentView === 'home' ? 'stroke-[2.8px]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Inicio</span>
        </button>

        {/* Second Item: Explorar / Swipe (Pantalla 4) */}
        <button
          onClick={() => navigate('swipe')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-200 active:scale-95 ${
            currentView === 'swipe' ? 'text-[#0C2340] font-extrabold scale-105' : 'text-white/85 font-medium'
          }`}
          aria-label="Descubrir artículos"
        >
          <Layers className={`w-6 h-6 ${currentView === 'swipe' ? 'stroke-[2.8px]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Descubrir</span>
        </button>

        {/* Elevated Center Recycling Button (Troki Action: Donar / Publicar) */}
        <div className="relative -mt-9 mx-1 flex flex-col items-center">
          <button
            onClick={() => navigate('donate')}
            className="w-16 h-16 rounded-full bg-white shadow-xl border-4 border-[#FFB800] flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-90 group focus:outline-none"
            aria-label="Donar o publicar artículo"
          >
            {/* Recycling Troki Mark */}
            <div className="w-10 h-10 flex items-center justify-center rounded-full bg-amber-50 group-hover:rotate-45 transition-transform duration-500">
              <svg width="28" height="28" viewBox="0 0 100 100" fill="none">
                {/* 3 Recycling Arrows */}
                <path
                  d="M 50 14 L 62 26 L 44 26 C 36 26 30 32 30 40 L 30 46 L 22 46 L 22 40 C 22 28 32 18 44 18 L 62 18 Z"
                  fill="#FFB800"
                />
                <path
                  d="M 80 50 L 68 62 L 68 44 C 68 36 62 30 54 30 L 48 30 L 48 22 L 54 22 C 66 22 76 32 76 44 L 76 62 Z"
                  fill="#FFB800"
                />
                <path
                  d="M 28 72 L 40 60 L 40 78 C 40 86 46 92 54 92 L 60 92 L 60 100 L 54 100 C 42 100 32 90 32 78 L 32 60 Z"
                  fill="#FFB800"
                />
              </svg>
            </div>
          </button>
          <span className="text-[10px] font-bold text-[#0C2340] mt-0.5 drop-shadow-sm">Donar</span>
        </div>

        {/* Fourth Item: Billetera de Trokilines */}
        <button
          onClick={() => navigate('wallet')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-200 active:scale-95 ${
            currentView === 'wallet' ? 'text-[#0C2340] font-extrabold scale-105' : 'text-white/85 font-medium'
          }`}
          aria-label="Ver Billetera"
        >
          <Wallet className={`w-6 h-6 ${currentView === 'wallet' ? 'stroke-[2.8px]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Billetera</span>
        </button>

        {/* Fifth Item: Perfil (Pantalla 3) */}
        <button
          onClick={() => navigate('profile')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-200 active:scale-95 ${
            currentView === 'profile' ? 'text-[#0C2340] font-extrabold scale-105' : 'text-white/85 font-medium'
          }`}
          aria-label="Ver Perfil"
        >
          <User className={`w-6 h-6 ${currentView === 'profile' ? 'stroke-[2.8px]' : 'stroke-2'}`} />
          <span className="text-[10px] mt-0.5 tracking-tight">Perfil</span>
        </button>

      </div>
    </div>
  );
};
