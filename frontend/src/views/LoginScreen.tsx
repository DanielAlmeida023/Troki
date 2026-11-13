import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api, GOOGLE_CLIENT_ID } from '../services/api';
import {
  YellowCornerBlobs,
  FourPointSparkle,
  SailboatAndWavesScene,
} from '../components/BrandAssets';

declare global {
  interface Window {
    google?: any;
  }
}

export const LoginScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const { loginWithGoogleIdToken } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [challenge, setChallenge] = useState<{ nonce: string; csrfToken: string } | null>(null);
  const googleBtnContainerRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Auth Challenge on mount and keep it fresh
  useEffect(() => {
    let active = true;

    const fetchChallenge = async () => {
      try {
        const ch = await api.createAuthChallenge();
        if (active) setChallenge(ch);
      } catch (err) {
        console.error('Error al generar auth challenge:', err);
      }
    };

    fetchChallenge();
    // Refresh challenge every 8 minutes (expires in 10)
    const interval = setInterval(fetchChallenge, 8 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // 2. Load Google Identity Services script
  useEffect(() => {
    if (window.google?.accounts?.id) {
      setGisReady(true);
      return;
    }
    const existing = document.getElementById('google-gsi-script');
    if (existing) {
      existing.addEventListener('load', () => setGisReady(true));
      return;
    }
    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setGisReady(true);
    document.head.appendChild(script);
  }, []);

  // 3. Initialize Google GIS and render the Google button
  useEffect(() => {
    if (!gisReady || !challenge || !window.google?.accounts?.id || !googleBtnContainerRef.current) {
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: challenge.nonce,
        hd: 'pucp.edu.pe',
        auto_select: false,
        itp_support: true,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            setIsSubmitting(false);
            return;
          }
          try {
            setIsSubmitting(true);
            const user = await loginWithGoogleIdToken(response.credential, challenge.csrfToken);
            showToast(`¡Bienvenido(a) a Troki PUCP, ${user.fullName}!`, 'success');
            navigate('home');
          } catch (err: any) {
            showToast(err?.message || 'No se pudo iniciar sesión con tu cuenta PUCP.', 'error');
            setIsSubmitting(false);
          }
        },
      });

      // Clear previous and render the official Google Sign-In button
      googleBtnContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: Math.min(320, window.innerWidth - 64),
        logo_alignment: 'left',
      });
    } catch (err) {
      console.error('Error al inicializar Google GIS:', err);
    }
  }, [gisReady, challenge, loginWithGoogleIdToken, navigate, showToast]);

  return (
    <div className="flex-1 min-h-screen sm:min-h-[860px] flex flex-col bg-white relative overflow-hidden select-none">
      {/* Top Royal Blue Section matching Screen 2 */}
      <div className="relative bg-[#0047FF] pt-14 flex flex-col items-center">
        <YellowCornerBlobs />

        {/* Headline in Baloo 2 ExtraBold */}
        <div className="relative z-20 mt-2 px-6 text-center">
          <h1 className="font-display font-extrabold text-white text-[54px] leading-[1.02] tracking-tight drop-shadow-sm">
            Da una
            <br />
            segunda
            <br />
            vida
          </h1>
        </div>

        {/* 4-Point Sparkle Pairs */}
        <div className="relative w-full h-[76px] z-20 pointer-events-none">
          <div className="absolute left-[14px] top-[-34px] animate-sparkle">
            <FourPointSparkle size={74} />
          </div>
          <div
            className="absolute left-[60px] top-[14px] animate-sparkle"
            style={{ animationDelay: '0.8s' }}
          >
            <FourPointSparkle size={52} />
          </div>

          <div
            className="absolute right-[14px] top-[-34px] animate-sparkle"
            style={{ animationDelay: '0.4s' }}
          >
            <FourPointSparkle size={74} />
          </div>
          <div
            className="absolute right-[60px] top-[14px] animate-sparkle"
            style={{ animationDelay: '1.2s' }}
          >
            <FourPointSparkle size={52} />
          </div>
        </div>

        {/* Animated Sailboat on Waves */}
        <SailboatAndWavesScene />
      </div>

      {/* Bottom White Section matching Screen 2 */}
      <div className="flex-1 bg-white px-8 sm:px-10 pt-5 pb-10 flex flex-col justify-between z-30">
        <p className="text-[#111827] text-[17.5px] leading-[1.42] text-justify font-normal tracking-[-0.01em]">
          Inicia sesión con tu cuenta institucional @pucp.edu.pe para acceder a la red de economía circular de tu campus.
        </p>

        <div className="my-auto pt-6 pb-4 flex justify-center">
          {isSubmitting ? (
            <div className="w-full max-w-[320px] h-[52px] rounded-full bg-[#F7F7F7] border border-gray-200 flex items-center justify-center gap-3 shadow-sm">
              <div className="w-5 h-5 border-2 border-[#0047FF] border-t-transparent rounded-full animate-spin" />
              <span className="text-[#111827] font-bold text-[16px]">Iniciando sesión...</span>
            </div>
          ) : (
            <div
              ref={googleBtnContainerRef}
              className="w-full max-w-[320px] min-h-[52px] flex items-center justify-center"
            >
              {/* Fallback placeholder while Google GIS script loads */}
              <div className="w-full h-[52px] rounded-full bg-[#F7F7F7] border border-gray-200/80 flex items-center justify-center gap-4 px-6 shadow-xs">
                <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.1 7.4 23 12 23z"
                  />
                </svg>
                <span className="text-[#111827] font-bold text-[16.5px] tracking-tight">
                  Continuar con Google
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
