import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { OfficialLogo } from '../components/BrandAssets';

export const SplashScreen: React.FC = () => {
  const { navigate } = useApp();
  const { isAuthenticated, isLoadingAuth } = useAuth();

  useEffect(() => {
    if (isLoadingAuth) return;
    const timer = setTimeout(() => {
      navigate(isAuthenticated ? 'home' : 'login');
    }, 1500);
    return () => clearTimeout(timer);
  }, [isLoadingAuth, isAuthenticated, navigate]);

  return (
    <div
      onClick={() => !isLoadingAuth && navigate(isAuthenticated ? 'home' : 'login')}
      className="flex-1 min-h-screen sm:min-h-[860px] bg-white flex flex-col items-center justify-center select-none px-8"
    >
      <div className="flex flex-col items-center gap-6">
        <OfficialLogo className="w-[230px] h-auto" />
        
        {/* Subtle & Professional Loading Indicator */}
        <div className="flex items-center gap-2 mt-4">
          <div className="w-2 h-2 rounded-full bg-[#0047FF] animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-[#FCC015] animate-pulse [animation-delay:0.2s]" />
          <div className="w-2 h-2 rounded-full bg-[#0047FF] animate-pulse [animation-delay:0.4s]" />
        </div>
        <span className="text-[11px] font-medium text-gray-400 tracking-wider uppercase">
          Economía Circular PUCP
        </span>
      </div>
    </div>
  );
};
