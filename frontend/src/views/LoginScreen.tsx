import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { AnimatedBoat } from '../components/animations/AnimatedBoat';

export const LoginScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const { loginWithGooglePUCP } = useAuth();
  const [loading, setLoading] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [showEmailInput, setShowEmailInput] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const emailToUse = customEmail.trim() || 'd.almeida@pucp.edu.pe';
      if (customEmail && !emailToUse.endsWith('@pucp.edu.pe') && !emailToUse.endsWith('@pucp.pe')) {
        showToast('El correo debe pertenecer al dominio @pucp.edu.pe', 'warning');
        setLoading(false);
        return;
      }

      await loginWithGooglePUCP(emailToUse);
      showToast('¡Bienvenido a Troki PUCP!', 'success');
      navigate('home');
    } catch (e) {
      showToast('Error al autenticar con Google', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-[#1565C0] min-h-[780px] relative overflow-hidden select-none">
      
      {/* Top Section with Vibrant Royal Blue & Organic Yellow Blobs */}
      <div className="relative pt-10 px-8 z-20">
        
        {/* Floating Organic Golden Blobs */}
        <div className="absolute -top-6 -left-6 w-20 h-20 rounded-full bg-[#FFB800] opacity-90 blur-[1px]"></div>
        <div className="absolute top-10 left-4 w-7 h-7 rounded-full bg-[#FFD54F] opacity-95"></div>
        <div className="absolute -top-8 -right-6 w-24 h-28 rounded-full bg-[#FFB800] opacity-90"></div>
        <div className="absolute top-16 right-6 w-8 h-8 rounded-full bg-[#FFD54F] opacity-95"></div>

        {/* Big Bold Headline matching Screen 2 */}
        <div className="mt-4 text-center">
          <h1 className="text-[44px] leading-[1.05] font-black text-white tracking-tight drop-shadow-md">
            Da una<br />
            segunda<br />
            vida
          </h1>
        </div>
      </div>

      {/* Center Interactive Animated Boat with Rolling Waves */}
      <div className="relative z-10 -my-4">
        <AnimatedBoat />
      </div>

      {/* Bottom Curved White Container matching Screen 2 */}
      <div className="relative z-30 bg-white rounded-t-[40px] px-8 pt-8 pb-12 shadow-2xl flex flex-col items-center text-center">
        
        <p className="text-slate-700 text-[14px] leading-snug font-medium max-w-[280px] mb-6">
          Inicia sesión con tu correo <span className="font-bold text-[#1565C0]">@pucp.edu.pe</span> para la verificación de estudiante.
        </p>

        {/* Optional Custom Email Input toggle for testing */}
        {showEmailInput && (
          <div className="w-full mb-4 animate-fade-in">
            <input
              type="email"
              placeholder="ejemplo@pucp.edu.pe"
              value={customEmail}
              onChange={(e) => setCustomEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 text-sm focus:border-[#1565C0] focus:outline-none text-slate-800"
            />
          </div>
        )}

        {/* Google Sign-In Button matching Screen 2 */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full max-w-[300px] bg-slate-50 hover:bg-slate-100 active:scale-95 transition-all duration-200 border border-slate-200/80 rounded-full py-3.5 px-6 flex items-center justify-center gap-3 shadow-md hover:shadow-lg focus:outline-none"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-[#1565C0] border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <>
              {/* Official Google G Logo */}
              <svg width="22" height="22" viewBox="0 0 24 24" className="shrink-0">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span className="text-[15px] font-bold text-slate-800">
                Continuar con Google
              </span>
            </>
          )}
        </button>

        <button
          onClick={() => setShowEmailInput(!showEmailInput)}
          className="mt-4 text-[11px] text-slate-400 hover:text-slate-600 underline"
        >
          {showEmailInput ? 'Ocultar correo manual' : 'Cambiar correo de prueba'}
        </button>
      </div>
    </div>
  );
};
