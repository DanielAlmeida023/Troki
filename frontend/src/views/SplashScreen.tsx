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
    }, 1800);
    return () => clearTimeout(timer);
  }, [isLoadingAuth, isAuthenticated, navigate]);

  return (
    <div
      onClick={() => !isLoadingAuth && navigate(isAuthenticated ? 'home' : 'login')}
      className="flex-1 min-h-screen sm:min-h-[860px] bg-white flex flex-col items-center justify-center cursor-pointer select-none px-8"
    >
      <div className="transition-all duration-700 transform scale-100 hover:scale-105 flex flex-col items-center">
        <OfficialLogo className="w-[235px] h-auto" />
      </div>
    </div>
  );
};
