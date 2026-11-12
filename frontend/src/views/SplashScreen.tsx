import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TrokiFullLogo } from '../components/common/TrokiIcons';

export const SplashScreen: React.FC = () => {
  const { navigate } = useApp();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigate('home');
      } else {
        navigate('login');
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, navigate]);

  return (
    <div
      onClick={() => navigate(isAuthenticated ? 'home' : 'login')}
      className="flex-1 min-h-[780px] bg-white flex flex-col items-center justify-center p-6 cursor-pointer select-none animate-fade-in"
    >
      <div className="transform scale-110 transition-transform duration-700 hover:scale-115">
        <TrokiFullLogo size={200} />
      </div>

      <div className="absolute bottom-12 flex flex-col items-center text-center">
        <div className="flex gap-1.5 mb-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#1565C0] animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#FFB800] animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-2.5 h-2.5 rounded-full bg-[#1565C0] animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
        <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Economía Circular Universitaria
        </p>
      </div>
    </div>
  );
};
