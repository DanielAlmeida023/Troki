import React from 'react';
import { BottomNav } from './BottomNav';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useApp();

  return (
    <div className="min-h-screen bg-slate-900 flex justify-center items-center sm:p-4">
      {/* Mobile Device Mockup Frame */}
      <div className="w-full sm:max-w-md min-h-screen sm:min-h-[844px] sm:max-h-[920px] bg-white sm:rounded-[44px] shadow-2xl relative flex flex-col overflow-hidden sm:border-[8px] sm:border-slate-800">
        
        {/* Mobile Status Bar Simulation */}
        <div className="w-full h-8 px-6 pt-2 flex justify-between items-center text-xs font-semibold text-slate-700 select-none z-40 bg-transparent">
          <span>09:41</span>
          {/* Dynamic Island / Notch Camera Simulation */}
          <div className="w-24 h-4 bg-slate-900 rounded-full hidden sm:block"></div>
          <div className="flex items-center space-x-1.5 text-slate-700">
            <span className="text-[10px]">5G</span>
            <div className="w-5 h-2.5 border border-slate-700 rounded-sm p-0.5 flex items-center">
              <div className="w-3 h-full bg-slate-700 rounded-xs"></div>
            </div>
          </div>
        </div>

        {/* Global Toast Notification */}
        {toast && (
          <div className="absolute top-10 left-4 right-4 z-50 animate-bounce transition-all">
            <div className={`p-3 rounded-2xl shadow-xl flex items-center gap-3 text-white text-xs font-semibold ${
              toast.type === 'error' ? 'bg-red-600' :
              toast.type === 'warning' ? 'bg-amber-600' :
              toast.type === 'info' ? 'bg-blue-600' : 'bg-emerald-600'
            }`}>
              {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> :
               toast.type === 'info' ? <Info className="w-4 h-4 shrink-0" /> :
               <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span className="flex-1">{toast.message}</span>
            </div>
          </div>
        )}

        {/* Screen Content Scroll Area */}
        <div className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col pb-24">
          {children}
        </div>

        {/* Floating Curved Bottom Navigation Bar */}
        <BottomNav />
      </div>
    </div>
  );
};
