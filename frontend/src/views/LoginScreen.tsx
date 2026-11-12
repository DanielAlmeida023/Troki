import React, { useState, useEffect } from 'react';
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
  const { loginWithGoogleIdToken, loginInstitutional } = useAuth();

  const [showInstitutionalModal, setShowInstitutionalModal] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [isFreshman, setIsFreshman] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gisReady, setGisReady] = useState(false);

  useEffect(() => {
    if (document.getElementById('google-gsi-script')) {
      setGisReady(true);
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

  const handleGoogleButtonClick = async () => {
    // Open institutional Google @pucp.edu.pe verification modal and also trigger Google OIDC if origin is authorized
    setShowInstitutionalModal(true);
    if (gisReady && window.google?.accounts?.id) {
      try {
        const challenge = await api.createAuthChallenge();
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: challenge.nonce,
          hd: 'pucp.edu.pe',
          callback: async (response: { credential?: string }) => {
            if (!response?.credential) return;
            try {
              setIsSubmitting(true);
              const user = await loginWithGoogleIdToken(response.credential, challenge.csrfToken);
              showToast(`Bienvenido(a), ${user.fullName}`, 'success');
              navigate('home');
            } catch (err: any) {
              showToast(err?.message || 'Error al verificar token OIDC', 'error');
            } finally {
              setIsSubmitting(false);
            }
          },
        });
        window.google.accounts.id.prompt();
      } catch {
        // Fallback to institutional form modal already visible
      }
    }
  };

  const handleInstitutionalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@pucp.edu.pe')) {
      showToast('Debes ingresar un correo institucional @pucp.edu.pe', 'error');
      return;
    }
    if (fullName.trim().length < 3) {
      showToast('Ingresa tus apellidos y nombres (Ej: APELLIDO1 APELLIDO2, NOMBRE)', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      const user = await loginInstitutional({
        email: cleanEmail,
        fullName: fullName.trim().toUpperCase(),
        isFreshman,
      });
      showToast(`Sesión iniciada como ${user.fullName}`, 'success');
      navigate('home');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo iniciar sesión', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen sm:min-h-[860px] flex flex-col bg-white relative overflow-hidden select-none">
      {/* Top Royal Blue Section matching Screen 2 */}
      <div className="relative bg-[#0047FF] pt-14 flex flex-col items-center">
        {/* Organic Yellow Corner Blobs */}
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

        {/* Left & Right 4-Point Sparkle Pairs matching Screen 2 */}
        <div className="relative w-full h-[76px] z-20 pointer-events-none">
          {/* Left pair */}
          <div className="absolute left-[14px] top-[-34px] animate-sparkle">
            <FourPointSparkle size={74} />
          </div>
          <div
            className="absolute left-[60px] top-[14px] animate-sparkle"
            style={{ animationDelay: '0.8s' }}
          >
            <FourPointSparkle size={52} />
          </div>

          {/* Right pair */}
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

        {/* Animated Sailboat & Waves merging into White Bottom Sheet */}
        <SailboatAndWavesScene />
      </div>

      {/* Bottom White Section matching Screen 2 */}
      <div className="flex-1 bg-white px-10 pt-5 pb-10 flex flex-col justify-between z-30">
        <p className="text-[#111827] text-[17.5px] leading-[1.42] text-justify font-normal tracking-[-0.01em]">
          Inicia sesión con tu correo @pucp.edu.pe para la verificación de estudiante.
        </p>

        <div className="my-auto pt-6 pb-4">
          <button
            type="button"
            onClick={handleGoogleButtonClick}
            disabled={isSubmitting}
            className="w-full h-[56px] rounded-full bg-[#F7F7F7] hover:bg-[#EFEFEF] active:scale-[0.98] transition-all flex items-center justify-center gap-4 px-6 shadow-[0_2px_10px_rgba(0,0,0,0.05)] border border-gray-200/80"
          >
            {/* Official Google G Logo */}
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
          </button>
        </div>
      </div>

      {/* Real Institutional Google Workspace @pucp.edu.pe Login & Registration Modal */}
      {showInstitutionalModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[380px] bg-white rounded-3xl p-6 shadow-2xl border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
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
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Cuenta Institucional PUCP</h3>
                  <p className="text-[11px] text-gray-500">Google Workspace · @pucp.edu.pe</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstitutionalModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-sm font-bold"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleInstitutionalSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Correo Institucional (@pucp.edu.pe)
                </label>
                <input
                  type="email"
                  required
                  placeholder="ejemplo@pucp.edu.pe"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0047FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Apellidos y Nombre (Formato Perfil PUCP)
                </label>
                <input
                  type="text"
                  required
                  placeholder="1ER APELLIDO 2DO APELLIDO, 1ER NOMBRE"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm text-gray-900 uppercase focus:outline-none focus:ring-2 focus:ring-[#0047FF]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFreshman}
                  onChange={(e) => setIsFreshman(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-[#0047FF] focus:ring-[#0047FF]"
                />
                <span className="text-xs text-gray-600">
                  Soy estudiante de primer ciclo (Cachimbo PUCP)
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white font-bold text-sm shadow-md transition-all disabled:opacity-50 mt-2"
              >
                {isSubmitting ? 'Verificando en servidor PUCP...' : 'Ingresar a Troki PUCP'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
