import React, { useState } from 'react';
import { ArrowLeft, Gift, ShieldAlert, ArrowUpRight, ArrowDownLeft, Clock, Sparkles, HelpCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import confetti from 'canvas-confetti';

export const WalletScreen: React.FC = () => {
  const { goBack, navigate, showToast } = useApp();
  const { availableTL, lockedTL, totalTL, transactions, claimSeedBonus } = useWallet();
  const [claiming, setClaiming] = useState(false);

  const handleClaimBonus = async () => {
    setClaiming(true);
    const success = await claimSeedBonus();
    if (success) {
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
      showToast('¡Has recibido 20 Trokilines (TL) de bono de bienvenida!', 'success');
    } else {
      showToast('Ya has reclamado tu bono de bienvenida anteriormente.', 'info');
    }
    setClaiming(false);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90"
            aria-label="Volver"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">
            Billetera de Trokilines
          </h1>
          <button
            onClick={() => showToast('1 Trokiline (TL) equivale a 1 unidad de valor académico en el campus')}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 active:scale-90"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Digital Student Card (Golden Amber / Navy Gradient) */}
        <div className="rounded-[32px] bg-gradient-to-tr from-[#0C2340] via-[#1565C0] to-[#0D47A1] p-6 text-white shadow-xl relative overflow-hidden mb-5 border-2 border-amber-300/30">
          
          {/* Card Decorative Rings */}
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full border-4 border-white/10 pointer-events-none"></div>
          <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full border-4 border-amber-400/20 pointer-events-none"></div>

          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black tracking-widest uppercase bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-full shadow-xs">
                PUCP CARD
              </span>
              <span className="text-xs font-semibold text-blue-200">20203492</span>
            </div>
            <TrokiCoinIcon size={28} />
          </div>

          <div>
            <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              Saldo Total Trokilines
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-black tracking-tight drop-shadow-sm">
                {totalTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-amber-400 font-extrabold text-lg">TL</span>
            </div>
          </div>

          {/* Breakdown: Disponible vs En Custodia */}
          <div className="mt-6 pt-4 border-t border-white/15 grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-200">Disponible</span>
              <p className="text-lg font-black text-emerald-300">
                {availableTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })} TL
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-200">En Custodia Escrow</span>
              <p className="text-lg font-black text-amber-300">
                {lockedTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })} TL
              </p>
            </div>
          </div>
        </div>

        {/* Claim Welcome Bonus Button */}
        <button
          onClick={handleClaimBonus}
          disabled={claiming}
          className="w-full bg-gradient-to-r from-[#FFB800] to-[#FFA000] hover:from-[#FFA000] hover:to-[#FF8F00] text-slate-900 font-black text-sm py-3.5 px-5 rounded-[22px] flex items-center justify-between shadow-md active:scale-98 transition-all mb-6"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center">
              <Gift className="w-4 h-4 text-slate-900" />
            </div>
            <div className="text-left">
              <p className="text-xs font-extrabold leading-tight">Bono de Bienvenida PUCP</p>
              <p className="text-[10px] font-medium text-slate-800">Recibe 20 TL para tu primer intercambio</p>
            </div>
          </div>
          <span className="bg-slate-900 text-amber-300 text-xs px-3 py-1 rounded-full font-black">
            +20 TL
          </span>
        </button>

        {/* Transaction Ledger History */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">
              Movimientos del Ledger
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              {transactions.length} registros
            </span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[290px] no-scrollbar">
            {transactions.map((tx) => {
              const isPositive = tx.amountTL > 0;
              return (
                <div
                  key={tx.id}
                  className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between hover:bg-slate-100/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {isPositive ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 leading-snug line-clamp-1">
                        {tx.description}
                      </p>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {tx.timestamp}
                      </span>
                    </div>
                  </div>

                  <span className={`text-sm font-black shrink-0 ml-2 ${
                    isPositive ? 'text-emerald-600' : 'text-slate-800'
                  }`}>
                    {isPositive ? '+' : ''}{tx.amountTL} TL
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Escrow Help Notice */}
      <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-2 text-[11px] text-slate-500 font-medium">
        <ShieldAlert className="w-4 h-4 text-[#1565C0] shrink-0" />
        <span>Tus fondos en custodia se liberan solo al verificar el código QR en el Punto Seguro.</span>
      </div>

    </div>
  );
};
