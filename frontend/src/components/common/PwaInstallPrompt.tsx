import React, { useState, useEffect } from 'react';
import { Download, Share, PlusSquare, X, Smartphone, CheckCircle } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISSED_KEY = 'troki_pwa_install_prompt_dismissed';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * PwaInstallPrompt Component — Adaptive PWA Installation Experience (R4 / F-31)
 * - Detects non-standalone browser mode on mobile devices
 * - Captures beforeinstallprompt event for Chrome / Android direct installation
 * - Visual step-by-step guide for iOS Safari
 * - Non-invasive, dismissible bottom banner with >=44px touch targets
 */
export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(true);
  const [isIos, setIsIos] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [showIosGuide, setShowIosGuide] = useState<boolean>(false);
  const [installedSuccess, setInstalledSuccess] = useState<boolean>(false);

  useEffect(() => {
    // 1. Check if already running in standalone mode (installed PWA)
    const checkStandalone = () => {
      const isStandaloneMode =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://');
      return Boolean(isStandaloneMode);
    };

    const standalone = checkStandalone();
    setIsStandalone(standalone);

    if (standalone) {
      return;
    }

    // 2. Detect platform & device
    const ua = window.navigator.userAgent || '';
    const iosDevice = /iphone|ipad|ipod/i.test(ua);
    const mobileDevice = /android|iphone|ipad|ipod|mobile/i.test(ua);

    setIsIos(iosDevice);
    setIsMobile(mobileDevice);

    // 3. Check dismissal expiry
    const dismissedAt = localStorage.getItem(DISMISSED_KEY);
    if (dismissedAt) {
      const timeSinceDismiss = Date.now() - Number(dismissedAt);
      if (timeSinceDismiss < DISMISS_DURATION_MS) {
        return; // Still within dismissal cooldown
      }
    }

    // 4. Capture beforeinstallprompt (Chromium / Android)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // 5. For iOS or generic mobile where beforeinstallprompt doesn't fire
    // Wait a brief delay after initial page load so it's non-invasive
    const timer = setTimeout(() => {
      if (!checkStandalone() && mobileDevice) {
        setIsVisible(true);
      }
    }, 3500);

    // 6. Listen for appinstalled
    const handleAppInstalled = () => {
      setIsStandalone(true);
      setIsVisible(false);
      setInstalledSuccess(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      clearTimeout(timer);
    };
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    setShowIosGuide(false);
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsVisible(false);
          setInstalledSuccess(true);
        }
      } catch (err) {
        console.warn('[PWA Install] Error invoking prompt:', err);
      } finally {
        setDeferredPrompt(null);
      }
    } else if (isIos) {
      setShowIosGuide(true);
    } else {
      // General instructions for browser menu
      setShowIosGuide(true);
    }
  };

  if (isStandalone || !isVisible) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Instalación de la aplicación Troki PUCP"
      className="fixed bottom-20 left-4 right-4 z-40 max-w-lg mx-auto animate-slide-up"
    >
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-[24px] p-4 sm:p-5 shadow-2xl border border-slate-700/80 flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0047FF] to-[#002277] flex items-center justify-center shrink-0 shadow-md">
              <Smartphone className="w-6 h-6 text-[#FCC015]" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white leading-tight">
                Instala Troki en tu Celular
              </h4>
              <p className="text-[11px] sm:text-xs text-slate-300">
                Acceso rápido, modo sin conexión y notificaciones en campus PUCP.
              </p>
            </div>
          </div>

          {/* Dismiss Button >= 44x44px */}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso de instalación"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step-by-Step Guide for iOS Safari or Browsers without direct prompt */}
        {showIosGuide && (
          <div className="bg-slate-800/90 rounded-2xl p-3.5 border border-slate-700 space-y-2.5 text-xs text-slate-200 animate-fade-in">
            <p className="font-semibold text-amber-300 flex items-center gap-1.5">
              <span>{isIos ? 'Pasos para Safari en iOS:' : 'Pasos para instalar:'}</span>
            </p>
            <ol className="space-y-2 pl-1 list-none">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0047FF] text-white flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Toca el botón <strong className="text-white">Compartir</strong>{' '}
                  <Share className="w-3.5 h-3.5 inline mx-1 text-blue-400" /> en la barra de tu navegador.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0047FF] text-white flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Desplázate hacia abajo y selecciona{' '}
                  <strong className="text-white">"Agregar a pantalla de inicio"</strong>{' '}
                  <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-amber-400" />.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#0047FF] text-white flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Pulsa <strong className="text-white">"Agregar"</strong> en la esquina superior derecha.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 h-11 min-h-[44px] rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Ahora no
          </button>

          {!showIosGuide && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex-1 h-11 min-h-[44px] rounded-2xl bg-[#0047FF] hover:bg-[#0038CC] text-white text-xs font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-[#FCC015]" />
              {deferredPrompt ? 'Instalar App' : 'Ver cómo instalar'}
            </button>
          )}

          {showIosGuide && (
            <button
              type="button"
              onClick={handleDismiss}
              className="flex-1 h-11 min-h-[44px] rounded-2xl bg-[#0047FF] hover:bg-[#0038CC] text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              ¡Entendido!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
