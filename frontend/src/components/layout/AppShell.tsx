import React from 'react';
import { BottomNav } from './BottomNav';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast, currentView } = useApp();
  const hideBottomNav = currentView === 'splash' || currentView === 'login';

  return (
    <div className="min-h-screen bg-slate-100 sm:bg-gradient-to-br sm:from-slate-900 sm:via-[#071739] sm:to-slate-950 flex flex-col justify-center items-center sm:py-6 selection:bg-[#FCC015] selection:text-[#001E5A]">
      {/* Mobile-first Phone Frame */}
      <div className="w-full sm:max-w-[414px] h-[100dvh] sm:h-[870px] sm:max-h-[915px] bg-white sm:rounded-[44px] sm:shadow-[0_25px_70px_-15px_rgba(0,0,0,0.55)] sm:border-[7px] sm:border-slate-800/80 relative flex flex-col overflow-hidden">
        {toast && (
          <div className="absolute top-4 left-4 right-4 z-50 transition-all duration-300">
            <div
              className={`px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-white text-xs font-semibold ${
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

        <div
          className={`flex-1 overflow-y-auto no-scrollbar relative flex flex-col ${
            hideBottomNav ? '' : 'pb-[112px]'
          }`}
        >
          {children}
        </div>

        <BottomNav />
      </div>
    </div>
  );
};
