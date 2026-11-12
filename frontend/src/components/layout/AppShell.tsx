import React from 'react';
import { BottomNav } from './BottomNav';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast, currentView } = useApp();
  const hideBottomNav = currentView === 'splash' || currentView === 'login';

  return (
    <div className="min-h-screen bg-[#0B1528] flex justify-center items-center sm:py-4">
      <div className="w-full sm:max-w-[414px] min-h-screen sm:min-h-[860px] sm:max-h-[915px] bg-white sm:rounded-[40px] shadow-2xl relative flex flex-col overflow-hidden">
        {toast && (
          <div className="absolute top-5 left-4 right-4 z-50 transition-all duration-300">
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
