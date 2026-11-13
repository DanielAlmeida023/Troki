import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  showBack?: boolean;
  rightAction?: React.ReactNode;
  className?: string;
}

/**
 * Standard ScreenHeader component for Troki PUCP.
 * Features:
 * - Minimum 44x44px touch target on back button (WCAG 2.5.5 / P1-08)
 * - Clean title with ellipsis truncation to prevent text clipping (P1-04)
 * - Optional subtitle and rightAction slot
 * - Accessible aria-label
 */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  showBack = true,
  rightAction,
  className = '',
}) => {
  const { goBack } = useApp();
  const handleBack = onBack || goBack;

  return (
    <header
      className={`w-full flex items-center justify-between py-2 mb-3 min-h-[48px] select-none ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {showBack && (
          <button
            type="button"
            onClick={handleBack}
            aria-label="Volver a la pantalla anterior"
            className="w-11 h-11 -ml-1 rounded-xl flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
        )}
        {title && (
          <div className="min-w-0 flex-1 pr-2">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[11px] text-slate-500 truncate -mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        )}
      </div>
      {rightAction && <div className="shrink-0 ml-2">{rightAction}</div>}
    </header>
  );
};
