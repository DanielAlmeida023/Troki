import React, { useEffect, useRef } from 'react';
import { AlertTriangle, AlertCircle, HelpCircle, HeartHandshake, X } from 'lucide-react';
import { TrokiCoin } from '../BrandAssets';

/**
 * ConfirmDialog Component — Preventive Confirmations (P2-06 / RNF-USA-004)
 * - Minimum touch target >= 44x44px for accessibility
 * - Accessible dialog attributes (role, aria-modal, keyboard Escape)
 * - Clear language for student decisions (spending Trokilines, cancellations)
 */

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info' | 'solidarity';
  trokilineAmount?: number;
  trokilineMessage?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'info',
  trokilineAmount,
  trokilineMessage,
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const variantConfig = {
    danger: {
      icon: <AlertTriangle className="w-7 h-7 text-red-600" />,
      iconBg: 'bg-red-50 border-red-100',
      confirmBtn: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
    },
    warning: {
      icon: <AlertCircle className="w-7 h-7 text-amber-600" />,
      iconBg: 'bg-amber-50 border-amber-100',
      confirmBtn: 'bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold shadow-sm',
    },
    solidarity: {
      icon: <HeartHandshake className="w-7 h-7 text-emerald-600" />,
      iconBg: 'bg-emerald-50 border-emerald-100',
      confirmBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm',
    },
    info: {
      icon: <HelpCircle className="w-7 h-7 text-[#0047FF]" />,
      iconBg: 'bg-blue-50 border-blue-100',
      confirmBtn: 'bg-[#0047FF] hover:bg-[#0038CC] text-white shadow-sm',
    },
  }[variant];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-sm bg-white rounded-[28px] p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative animate-scale-up"
      >
        {/* Dismiss Button */}
        {!isLoading && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar diálogo"
            className="absolute top-4 right-4 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Variant Icon */}
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center border mb-4 ${variantConfig.iconBg}`}
        >
          {variantConfig.icon}
        </div>

        {/* Title */}
        <h3
          id="confirm-dialog-title"
          className="text-lg font-bold text-slate-900 leading-snug mb-2"
        >
          {title}
        </h3>

        {/* Description */}
        <p
          id="confirm-dialog-description"
          className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4"
        >
          {description}
        </p>

        {/* Trokilines Visual Badge */}
        {trokilineAmount !== undefined && (
          <div className="w-full bg-amber-50 border border-amber-200/80 rounded-2xl p-3 mb-5 flex items-center justify-center gap-2.5">
            <TrokiCoin size={24} />
            <div className="text-left">
              <span className="block text-xs font-bold text-amber-900">
                {trokilineAmount} TL {trokilineAmount === 0 ? '(Solidario)' : 'Trokilines'}
              </span>
              <span className="block text-[11px] text-amber-800">
                {trokilineMessage || 'Reserva protegida hasta completar la entrega'}
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons with min-h-[44px] touch target */}
        <div className="w-full flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="w-full sm:flex-1 h-11 min-h-[44px] rounded-2xl border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onConfirm()}
            className={`w-full sm:flex-1 h-11 min-h-[44px] rounded-2xl text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 ${variantConfig.confirmBtn}`}
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
