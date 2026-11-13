import React from 'react';

/**
 * Skeleton Loader Components — Anti-CLS (Cumulative Layout Shift)
 * Complies with RNF-PERF-003 / F-33
 */

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  rounded = 'lg',
  ...props
}) => {
  const roundedClass = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    full: 'rounded-full',
  }[rounded];

  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-slate-200/90 ${roundedClass} ${className}`}
      {...props}
    />
  );
};

export const SkeletonText: React.FC<{
  lines?: number;
  className?: string;
  lineHeight?: string;
}> = ({ lines = 3, className = '', lineHeight = 'h-4' }) => {
  const widths = ['w-full', 'w-5/6', 'w-4/6', 'w-3/4'];
  return (
    <div className={`space-y-2.5 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={`${lineHeight} ${widths[idx % widths.length]}`}
          rounded="md"
        />
      ))}
    </div>
  );
};

export const SkeletonAvatar: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-18 h-18',
  };
  return (
    <Skeleton
      rounded="full"
      className={`${sizeMap[size]} shrink-0 ${className}`}
    />
  );
};

export const SkeletonButton: React.FC<{
  className?: string;
  fullWidth?: boolean;
}> = ({ className = '', fullWidth = true }) => {
  return (
    <Skeleton
      rounded="2xl"
      className={`min-h-[44px] h-[48px] ${fullWidth ? 'w-full' : 'w-32'} ${className}`}
    />
  );
};

export const SkeletonCard: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`bg-white rounded-[24px] border border-slate-100 p-3.5 shadow-sm flex flex-col gap-3 ${className}`}
    >
      {/* Thumbnail area */}
      <Skeleton rounded="2xl" className="w-full aspect-square" />

      {/* Category Pill */}
      <Skeleton rounded="full" className="w-20 h-5" />

      {/* Title */}
      <div className="space-y-1.5">
        <Skeleton rounded="md" className="w-full h-4" />
        <Skeleton rounded="md" className="w-3/4 h-3.5" />
      </div>

      {/* Price & Safe Point Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <Skeleton rounded="full" className="w-6 h-6" />
          <Skeleton rounded="md" className="w-12 h-5" />
        </div>
        <Skeleton rounded="md" className="w-16 h-4" />
      </div>
    </div>
  );
};

export const SkeletonListItem: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3.5 p-3.5 bg-white rounded-2xl border border-slate-100 shadow-sm ${className}`}
    >
      <Skeleton rounded="xl" className="w-12 h-12 shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton rounded="md" className="w-3/4 h-4" />
        <Skeleton rounded="md" className="w-1/2 h-3" />
      </div>
      <Skeleton rounded="full" className="w-14 h-6 shrink-0" />
    </div>
  );
};
