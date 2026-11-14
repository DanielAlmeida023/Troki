import React, { useRef, useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

/**
 * AppShell Component — Milestone 3 (P1-03 / P1-09)
 * - Responsive desktop layout (eliminates artificial 430px phone simulator)
 * - Expands gracefully on tablet and desktop screens with centered max-width container
 * - Solves flex column scroll clipping and BottomNav overlap via dedicated scroll spacer
 * - Automatically resets view scroll position on navigation
 */
export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast, currentView } = useApp();
  const scrollRef = useRef<HTMLDivElement>(null);
  const hideBottomNav = currentView === 'splash' || currentView === 'login';
  const isFixedView = currentView === 'swipe';

  // Reset scroll container position to top whenever route/view changes
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [currentView]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center selection:bg-[#FCC015] selection:text-[#001E5A]">
      {/* Clean Responsive Content Container: Mobile edge-to-edge, graceful max-w-4xl on desktop */}
      <div className="w-full max-w-4xl min-h-[100dvh] h-[100dvh] bg-white sm:shadow-lg sm:border-x sm:border-slate-200/80 relative flex flex-col overflow-hidden">
        {toast && (
          <div className="absolute top-4 left-4 right-4 z-50 max-w-md mx-auto transition-all duration-300 pointer-events-none">
            <div
              className={`px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-white text-xs font-semibold pointer-events-auto ${
                toast.type === 'error'
                  ? 'bg-red-600'
                  : toast.type === 'warning'
                    ? 'bg-amber-600'
                    : toast.type === 'info'
                      ? 'bg-[#0047FF]'
                      : 'bg-emerald-600'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : toast.type === 'info' ? (
                <Info className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
            </div>
          </div>
        )}

        {/* Scrollport Container with Balanced BottomNav Clearance */}
        <main
          ref={scrollRef}
          tabIndex={-1}
          className={`flex-1 min-h-0 relative flex flex-col focus:outline-none ${
            isFixedView ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'
          }`}
        >
          <div className="flex-1 flex flex-col">
            {children}
          </div>

          {/* Balanced BottomNav Spacer: exact clearance for bottom bar without excess void */}
          {!hideBottomNav && !isFixedView && (
            <div
              className="shrink-0 pointer-events-none"
              style={{ height: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
              aria-hidden="true"
            />
          )}
        </main>

        <BottomNav />
      </div>
    </div>
  );
};
