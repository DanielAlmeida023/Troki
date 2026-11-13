import React, { useState } from 'react';
import { Shirt, Calculator, BookOpen, Compass, Package, LucideIcon } from 'lucide-react';
import type { CategoryCode } from '../../types';

interface ItemImageProps {
  src?: string;
  alt: string;
  category?: CategoryCode | string;
  className?: string;
  containerClassName?: string;
  iconSize?: number;
}

const CATEGORY_THEMES: Record<
  string,
  {
    icon: LucideIcon;
    label: string;
    bgClass: string;
    iconClass: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  BATAS: {
    icon: Shirt,
    label: 'Bata PUCP',
    bgClass: 'from-blue-50 to-indigo-100',
    iconClass: 'text-blue-600',
    badgeBg: 'bg-blue-100/80',
    badgeText: 'text-blue-800',
  },
  CALCULADORAS: {
    icon: Calculator,
    label: 'Calculadora',
    bgClass: 'from-emerald-50 to-teal-100',
    iconClass: 'text-emerald-600',
    badgeBg: 'bg-emerald-100/80',
    badgeText: 'text-emerald-800',
  },
  LIBROS: {
    icon: BookOpen,
    label: 'Libro / Guía',
    bgClass: 'from-amber-50 to-orange-100',
    iconClass: 'text-amber-600',
    badgeBg: 'bg-amber-100/80',
    badgeText: 'text-amber-800',
  },
  DIBUJO: {
    icon: Compass,
    label: 'Material Dibujo',
    bgClass: 'from-purple-50 to-pink-100',
    iconClass: 'text-purple-600',
    badgeBg: 'bg-purple-100/80',
    badgeText: 'text-purple-800',
  },
  OTROS: {
    icon: Package,
    label: 'Artículo PUCP',
    bgClass: 'from-slate-100 to-gray-200',
    iconClass: 'text-slate-600',
    badgeBg: 'bg-slate-200/80',
    badgeText: 'text-slate-800',
  },
};

export const ItemImage: React.FC<ItemImageProps> = ({
  src,
  alt,
  category = 'OTROS',
  className = 'w-full h-full object-cover',
  containerClassName = 'w-full h-full',
  iconSize = 38,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(src));

  const normalizedCategory = (category || 'OTROS').toUpperCase();
  const theme = CATEGORY_THEMES[normalizedCategory] || CATEGORY_THEMES.OTROS;
  const IconComponent = theme.icon;

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center select-none ${containerClassName}`}
    >
      {/* Fallback designed placeholder */}
      {showFallback ? (
        <div
          className={`w-full h-full bg-gradient-to-br ${theme.bgClass} flex flex-col items-center justify-center p-3 text-center transition-all`}
        >
          <div className="p-3 rounded-2xl bg-white/80 shadow-xs mb-1.5 flex items-center justify-center">
            <IconComponent size={iconSize} className={theme.iconClass} strokeWidth={1.8} />
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight ${theme.badgeBg} ${theme.badgeText}`}
          >
            {theme.label}
          </span>
        </div>
      ) : (
        <>
          {isLoading && (
            <div className="absolute inset-0 bg-slate-100 animate-pulse flex items-center justify-center">
              <IconComponent size={24} className="text-slate-300 animate-bounce" />
            </div>
          )}
          <img
            src={src}
            alt={alt}
            onError={() => {
              setHasError(true);
              setIsLoading(false);
            }}
            onLoad={() => setIsLoading(false)}
            className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
            draggable={false}
          />
        </>
      )}
    </div>
  );
};
