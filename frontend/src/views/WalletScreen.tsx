import React, { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';

export const WalletScreen: React.FC = () => {
  const {
    availableTL,
    lockedTL,
    totalTL,
    seedClaimed,
    transactions,
    isLoadingWallet,
    refreshWallet,
    claimSeedBonus,
  } = useWallet();
  const { myEscrows, openEscrowCoordination, refreshEscrows, navigate, goBack, showToast } = useApp();
  const { user } = useAuth();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleClaimBonus = async () => {
    const ok = await claimSeedBonus();
    if (ok) {
      showToast('Bono Semilla de 50 TL acreditado en el Ledger SHA-256', 'success');
    } else {
      showToast('El Bono Semilla ya fue acreditado en tu billetera', 'info');
    }
  };

  const handleCancelEscrow = async (escrowId: string) => {
    setCancellingId(escrowId);
    try {
      await api.cancelEscrow(escrowId, 'Cancelado desde Billetera por el usuario');
      await Promise.all([refreshWallet(), refreshEscrows()]);
      showToast('Custodia cancelada y Trokilines reembolsados', 'info');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo cancelar la custodia', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const activeEscrows = [...myEscrows.asBuyer, ...myEscrows.asSeller].filter(
    (e) => e.status === 'LOCKED_72H' || e.status === 'CHECKED_IN',
  );

  return (
    <div className="flex-1 bg-white px-6 pt-6 pb-8 flex flex-col select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="w-8 h-8 flex items-center justify-center text-[#111111] active:scale-95 -ml-1"
            aria-label="Volver"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 stroke-current fill-none"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div>
            <h1 className="text-[22px] font-bold text-[#111111] tracking-tight">
              Billetera Trokilines
            </h1>
            <p className="text-xs text-[#666666]">
              Libro mayor inmutable SHA-256 · {user?.email || 'Estudiante PUCP'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            refreshWallet();
            refreshEscrows();
          }}
          className="px-3 py-1.5 rounded-full bg-[#EFEFEE] text-xs font-semibold text-[#0047FF]"
        >
          {isLoadingWallet ? 'Sincronizando...' : 'Actualizar'}
        </button>
      </div>

      {/* Main Balance Hero Card matching Troki Royal Blue / Cornflower Style */}
      <div className="rounded-[24px] bg-[#0047FF] p-6 text-white shadow-md relative overflow-hidden">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
          Saldo Disponible
        </p>
        <div className="flex items-center gap-3 mt-2">
          <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-xs">
            <TrokiCoin size={34} />
          </div>
          <span className="font-display font-extrabold text-[42px] leading-none">
            {availableTL.toFixed(2)}
          </span>
          <span className="text-sm font-bold text-[#FCC015] self-end mb-1.5">TL</span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/20">
          <div>
            <p className="text-[11px] text-white/75">Retenido en Custodia (72h)</p>
            <p className="text-base font-bold text-[#FCC015]">{lockedTL.toFixed(2)} TL</p>
          </div>
          <div>
            <p className="text-[11px] text-white/75">Patrimonio Total</p>
            <p className="text-base font-bold text-white">{totalTL.toFixed(2)} TL</p>
          </div>
        </div>

        {!seedClaimed && (
          <button
            type="button"
            onClick={handleClaimBonus}
            className="mt-4 w-full h-11 rounded-xl bg-[#FCC015] text-[#001E5A] font-bold text-xs shadow-xs"
          >
            Reclamar Bono Semilla Inicial (+50 TL)
          </button>
        )}
      </div>

      {/* Active 72h Escrows Section */}
      {activeEscrows.length > 0 && (
        <div className="mt-6">
          <h2 className="text-[16px] font-bold text-[#0047FF] mb-3">
            Custodias Activas (Escrow 72h)
          </h2>
          <div className="space-y-3">
            {activeEscrows.map((esc) => {
              const isBuyer = user?.id === esc.buyerId;
              return (
                <div
                  key={esc.id}
                  className="rounded-[18px] bg-[#EFEFEF] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0047FF] text-white text-[10px] font-bold">
                      {isBuyer ? 'COMPRADOR / RECEPTOR' : 'DONADOR / EMISOR'} · {esc.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <TrokiCoin size={18} />
                      <span className="text-sm font-bold text-[#006699]">{esc.amountTL} TL</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600">
                    Vence: {new Date(esc.expiresAt).toLocaleString()}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEscrowCoordination(esc)}
                      className="flex-1 h-9 rounded-xl bg-[#4D8AF0] text-white text-xs font-bold"
                    >
                      Coordinar / QR Presencial
                    </button>
                    <button
                      type="button"
                      disabled={cancellingId === esc.id}
                      onClick={() => handleCancelEscrow(esc.id)}
                      className="px-3 h-9 rounded-xl bg-white text-red-600 border border-red-200 text-xs font-bold"
                    >
                      {cancellingId === esc.id ? '...' : 'Cancelar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SHA-256 Ledger History */}
      <div className="mt-6 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[16px] font-bold text-[#111111]">
            Movimientos del Ledger Criptográfico
          </h2>
          <button
            type="button"
            onClick={() => navigate('saved_items')}
            className="text-xs font-semibold text-[#0047FF] underline"
          >
            Objetos guardados
          </button>
        </div>

        {transactions.length === 0 ? (
          <div className="rounded-[20px] bg-[#EFEFEF] p-6 text-center text-xs text-gray-600">
            Inicia sesión o realiza un intercambio para ver tus asientos contables SHA-256.
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => {
              const isPositive =
                tx.type === 'SEED_BONUS' ||
                tx.type === 'TRANSFER_CREDIT' ||
                tx.type === 'SOLIDARITY_REWARD' ||
                tx.type === 'ESCROW_REFUND';
              return (
                <div
                  key={tx.id}
                  className="rounded-[18px] bg-[#EFEFEF] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <TrokiCoin size={24} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111111] truncate">{tx.description}</p>
                      <p className="text-[10px] text-gray-500">
                        {new Date(tx.timestamp).toLocaleString()}
                      </p>
                      {tx.currentHash && (
                        <p className="text-[9px] font-mono text-gray-400 truncate">
                          SHA256: {tx.currentHash.slice(0, 20)}...
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        isPositive ? 'text-emerald-700' : 'text-[#006699]'
                      }`}
                    >
                      {isPositive ? '+' : '-'}
                      {Math.abs(tx.amountTL).toFixed(2)} TL
                    </span>
                    <p className="text-[10px] text-gray-500">Saldo: {tx.balanceAfter} TL</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
