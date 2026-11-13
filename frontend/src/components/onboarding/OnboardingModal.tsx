import React, { useState, useEffect } from 'react';
import { Coins, ShieldCheck, HeartHandshake, ArrowRight, ArrowLeft, X, Sparkles } from 'lucide-react';
import { TrokiCoin } from '../BrandAssets';

const ONBOARDING_COMPLETED_KEY = 'troki_onboarding_completed_v1';

export interface OnboardingModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

/**
 * OnboardingModal Component — 3-Step Agile Freshman Tutorial (RNF-USA-001 / F-32)
 * Explains Trokilines, Puntos Seguros, and Donaciones Solidarias (0 TL)
 * Non-blocking, dismissible, persistent completion, touch targets >= 44x44px
 */
export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  forceOpen = false,
  onClose,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
      return;
    }
    const completed = localStorage.getItem(ONBOARDING_COMPLETED_KEY);
    if (!completed) {
      // Delay slightly for smooth post-mount appearance
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [forceOpen]);

  const handleDismiss = () => {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
    setIsOpen(false);
    if (onClose) onClose();
  };

  const steps = [
    {
      stepNumber: 1,
      badge: 'Economía Circular PUCP',
      title: 'Tus Trokilines (TL)',
      highlight: 'La moneda de intercambio del campus',
      description:
        'En Troki no usas dinero real. Gana Trokilines (TL) entregando libros, calculadoras, batas y materiales que ya no utilizas, y canjéalos por lo que necesitas para tu ciclo.',
      icon: (
        <div className="w-16 h-16 rounded-3xl bg-amber-100/90 border border-amber-200 flex items-center justify-center shadow-inner">
          <TrokiCoin size={44} />
        </div>
      ),
      bgGlow: 'from-amber-500/10 via-amber-400/5 to-transparent',
      accentColor: 'text-amber-600',
    },
    {
      stepNumber: 2,
      badge: 'Seguridad en Campus',
      title: 'Puntos Seguros',
      highlight: 'Entregas 100% coordinadas dentro de la PUCP',
      description:
        'Todos los intercambios se realizan en lugares seguros del campus: CIA, Biblioteca Central, Mac Gregor, Polideportivo y más. Verificas la entrega presencial mediante código QR y color de vestimenta.',
      icon: (
        <div className="w-16 h-16 rounded-3xl bg-blue-100/90 border border-blue-200 flex items-center justify-center shadow-inner">
          <ShieldCheck className="w-9 h-9 text-[#0047FF]" />
        </div>
      ),
      bgGlow: 'from-blue-500/10 via-blue-400/5 to-transparent',
      accentColor: 'text-[#0047FF]',
    },
    {
      stepNumber: 3,
      badge: 'Solidaridad e Impacto',
      title: 'Donaciones Solidarias (0 TL)',
      highlight: 'Apoyo mutuo sin costo para cachimbos y estudiantes',
      description:
        'Si deseas apoyar a compañeros que inician o lo necesitan, puedes donar a 0 TL. Cada artículo entregado genera impacto ambiental real medible (CO₂e evitado, agua y residuos ahorrados).',
      icon: (
        <div className="w-16 h-16 rounded-3xl bg-emerald-100/90 border border-emerald-200 flex items-center justify-center shadow-inner">
          <HeartHandshake className="w-9 h-9 text-emerald-600" />
        </div>
      ),
      bgGlow: 'from-emerald-500/10 via-emerald-400/5 to-transparent',
      accentColor: 'text-emerald-600',
    },
  ];

  if (!isOpen) return null;

  const activeStep = steps[currentStep]!;
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida a Troki PUCP"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleDismiss();
        }
      }}
    >
      <div className="w-full max-w-md bg-white rounded-[32px] p-6 sm:p-7 shadow-2xl border border-slate-100 flex flex-col relative overflow-hidden animate-scale-up">
        {/* Decorative Top Accent Glow */}
        <div
          className={`absolute -top-24 -left-24 w-64 h-64 rounded-full bg-gradient-to-br ${activeStep.bgGlow} pointer-events-none blur-2xl`}
        />

        {/* Top Controls: Step Indicator & Skip Button */}
        <div className="flex items-center justify-between mb-5 relative z-10">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentStep(idx)}
                aria-label={`Ir al paso ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentStep
                    ? 'w-8 bg-[#0047FF]'
                    : idx < currentStep
                      ? 'w-2 bg-[#FCC015]'
                      : 'w-2 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Saltar introducción"
            className="h-11 min-h-[44px] px-3 -mr-2 rounded-full flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <span>Saltar</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content Card */}
        <div className="flex flex-col items-center text-center relative z-10 my-2">
          {/* Icon */}
          <div className="mb-4 transform hover:scale-105 transition-transform duration-200">
            {activeStep.icon}
          </div>

          {/* Badge */}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold mb-2">
            <Sparkles className="w-3 h-3 text-[#FCC015]" />
            {activeStep.badge}
          </span>

          {/* Title */}
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
            {activeStep.title}
          </h3>

          {/* Subtitle / Highlight */}
          <p className="text-xs sm:text-sm font-bold text-[#0047FF] mt-1 mb-3">
            {activeStep.highlight}
          </p>

          {/* Description */}
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mb-4">
            {activeStep.description}
          </p>
        </div>

        {/* Bottom Actions with min-h-[44px] accessibility */}
        <div className="flex items-center gap-3 pt-3 border-t border-slate-100 relative z-10">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => prev - 1)}
              className="h-11 min-h-[44px] px-4 rounded-2xl border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Atrás</span>
            </button>
          ) : (
            <div className="w-0" />
          )}

          <button
            type="button"
            onClick={() => {
              if (isLastStep) {
                handleDismiss();
              } else {
                setCurrentStep((prev) => prev + 1);
              }
            }}
            className="flex-1 h-11 min-h-[44px] px-5 rounded-2xl bg-[#0047FF] hover:bg-[#0038CC] text-white text-xs sm:text-sm font-bold transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <span>{isLastStep ? '¡Empezar a Trokear!' : 'Siguiente'}</span>
            <ArrowRight className="w-4 h-4 text-[#FCC015]" />
          </button>
        </div>
      </div>
    </div>
  );
};
