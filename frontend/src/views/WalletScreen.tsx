import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import {
  RotateCcw,
  Sparkles,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  AlertTriangle,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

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
  const { myEscrows, items, openEscrowCoordination, refreshEscrows, refreshCatalog, navigate, goBack, showToast } = useApp();
  const { user } = useAuth();

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [publicationTitles, setPublicationTitles] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    setPublicationTitles({});
    const references = new Set(transactions.map(tx => tx.referenceId));
    const itemIds = [...new Set([...myEscrows.asBuyer, ...myEscrows.asSeller]
      .filter(escrow => references.has(escrow.id) && escrow.itemId)
      .map(escrow => escrow.itemId!))];
    void Promise.all(itemIds.map(async id => {
      const cached = items.find(item => item.id === id);
      if (cached) return [id, cached.title] as const;
      try { return [id, (await api.getItemById(id)).title] as const; }
      catch { return [id, 'Publicación no disponible'] as const; }
    })).then(titles => { if (!cancelled) setPublicationTitles(Object.fromEntries(titles)); });
    return () => { cancelled = true; };
  }, [transactions, myEscrows, items, user?.id]);

  const handleClaimBonus = async () => {
    const ok = await claimSeedBonus();
    if (ok) {
      showToast('¡Bono de bienvenida de 50 TL acreditado!', 'success');
    } else {
      showToast('El Bono de bienvenida ya fue acreditado en tus Trokilines', 'info');
    }
  };

  const executeCancelEscrow = async (escrowId: string) => {
    setConfirmCancelId(null);
    setCancellingId(escrowId);
    try {
      await api.cancelEscrow(escrowId, 'Cancelado por el estudiante');
      await Promise.all([refreshWallet(), refreshEscrows(), refreshCatalog()]);
      showToast('Compromiso cancelado y Trokilines devueltos', 'info');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo cancelar el compromiso', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const buyerEscrows = Array.isArray(myEscrows?.asBuyer) ? myEscrows.asBuyer : [];
  const sellerEscrows = Array.isArray(myEscrows?.asSeller) ? myEscrows.asSeller : [];
  const activeEscrows = [...buyerEscrows, ...sellerEscrows].filter(
    (e) =>
      e &&
      (e.status === 'LOCKED_72H' ||
        e.status === 'MEETING_SCHEDULED' ||
        e.status === 'CHECKED_IN_ONE' ||
        e.status === 'CHECKED_IN_BOTH' ||
        e.status === 'CHECKED_IN' ||
        e.status === 'IN_DELIVERY'),
  );

  const formatEscrowStatus = (status: string) => {
    switch (status) {
      case 'MEETING_SCHEDULED':
        return 'Cita en Punto Seguro';
      case 'CHECKED_IN_ONE':
        return '1 de 2 en Punto Seguro';
      case 'CHECKED_IN_BOTH':
        return 'Ambos en Punto Seguro (Listo para QR)';
      case 'CHECKED_IN':
        return 'Validado en Punto Seguro';
      case 'LOCKED_72H':
        return 'En custodia (72h)';
      default:
        return status;
    }
  };

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-12 flex flex-col select-none">
      <ScreenHeader
        title="Mis Trokilines"
        subtitle={user?.email || 'Estudiante PUCP'}
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => {
              refreshWallet();
              refreshEscrows();
            }}
            className="min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0047FF] transition flex items-center gap-1.5"
            aria-label="Actualizar saldo"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLoadingWallet ? 'animate-spin' : ''}`} />
            <span>{isLoadingWallet ? 'Cargando...' : 'Actualizar'}</span>
          </button>
        }
        className="mb-4"
      />

      {/* Main Balance Hero Card */}
      <div className="rounded-[24px] bg-[#0047FF] p-6 text-white shadow-md relative overflow-hidden">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
          Trokilines Disponibles
        </p>
        <div className="flex items-center gap-3 mt-2">
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-sm shrink-0">
            <TrokiCoin size={36} />
          </div>
          <span className="font-display font-extrabold text-[42px] leading-none">
            {Number(availableTL ?? 0).toFixed(2)}
          </span>
          <span className="text-sm font-bold text-[#FCC015] self-end mb-1.5">TL</span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-white/20">
          <div>
            <p className="text-[11px] text-white/75">En Intercambio / Garantía</p>
            <p className="text-base font-bold text-[#FCC015]">{Number(lockedTL ?? 0).toFixed(2)} TL</p>
          </div>
          <div>
            <p className="text-[11px] text-white/75">Total Acumulado</p>
            <p className="text-base font-bold text-white">{Number(totalTL ?? 0).toFixed(2)} TL</p>
          </div>
        </div>

        {!seedClaimed && (
          <button
            type="button"
            onClick={handleClaimBonus}
            className="mt-4 w-full min-h-[44px] rounded-xl bg-[#FCC015] hover:bg-[#E5AC10] text-[#001E5A] font-bold text-xs shadow-sm active:scale-95 transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Reclamar Bono de Bienvenida (+50 TL)</span>
          </button>
        )}
      </div>

      {/* Active Commitments Section */}
      {activeEscrows.length > 0 && (
        <div className="mt-6">
          <h2 className="text-[16px] font-bold text-[#0047FF] mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>Compromisos Activos de Entrega (72h)</span>
          </h2>
          <div className="space-y-3">
            {activeEscrows.map((esc) => {
              const isBuyer = user?.id === esc.buyerId;
              return (
                <div
                  key={esc.id}
                  className="rounded-[18px] bg-slate-50 border border-slate-200 p-4 flex flex-col gap-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-[#0047FF] text-white text-[10px] font-bold">
                      {isBuyer ? 'RECEPTOR' : 'DONANTE'} · {formatEscrowStatus(esc.status)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <TrokiCoin size={18} />
                      <span className="text-sm font-bold text-[#006699]">{esc.amountTL} TL</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Plazo límite: {new Date(esc.expiresAt).toLocaleString()}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openEscrowCoordination(esc)}
                      className="flex-1 min-h-[44px] rounded-xl bg-[#4D8AF0] hover:bg-[#3B7BEB] text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Coordinar / Ver QR</span>
                    </button>
                    <button
                      type="button"
                      disabled={cancellingId === esc.id}
                      onClick={() => setConfirmCancelId(esc.id)}
                      className="min-h-[44px] px-4 rounded-xl bg-white text-red-600 border border-red-200 hover:bg-red-50 text-xs font-bold transition"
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

      {/* Transaction History without technical jargon */}
      <div className="mt-6 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[16px] font-bold text-[#111111]">
            Historial de Movimientos
          </h2>
          <button
            type="button"
            onClick={() => navigate('saved_items')}
            className="text-xs font-semibold text-[#0047FF] hover:underline min-h-[44px] flex items-center"
          >
            Objetos guardados
          </button>
        </div>

        {isLoadingWallet ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-[18px] bg-slate-100 p-3.5 flex items-center gap-3 animate-pulse border border-slate-200"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-300 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-300 rounded w-2/3" />
                  <div className="h-3 bg-slate-300 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-[20px] bg-slate-50 border border-slate-200 p-6 text-center text-xs text-slate-500">
            Realiza tu primer intercambio en el campus para ver aquí tus movimientos de Trokilines.
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => {
              const isPositive = tx.amountTL > 0;
              const fromCustody = tx.type === 'ESCROW_SETTLEMENT' && tx.amountTL < 0;
              const escrow = [...buyerEscrows, ...sellerEscrows].find(entry => entry.id === tx.referenceId);
              const itemTitle = escrow?.itemId
                ? items.find(item => item.id === escrow.itemId)?.title || publicationTitles[escrow.itemId] || 'Cargando publicación…'
                : escrow?.needId ? 'Solicitud de material' : null;
              const commitmentId = escrow?.id || (/^ESCROW_|^SAFE_POINT_BONUS$/.test(tx.type) ? tx.referenceId : undefined);
              return (
                <div
                  key={tx.id}
                  className="rounded-[18px] bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3 hover:bg-slate-100/80 transition"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {isPositive ? (
                        <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5 text-blue-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 break-words">{tx.description}</p>
                      {itemTitle && <p className="text-xs font-semibold text-slate-600 mt-1 break-words">{itemTitle}</p>}
                      {fromCustody && <p className="text-[10px] text-slate-500 mt-1">Usa los TL ya retenidos; no vuelve a descontarlos del disponible.</p>}
                      <p className="text-[10px] text-slate-500">
                        {new Date(tx.timestamp).toLocaleString()}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {commitmentId ? 'Compromiso #' + commitmentId.slice(0, 8) : 'Operación #' + String(tx.id || '').slice(0, 8)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        isPositive ? 'text-emerald-700' : 'text-[#006699]'
                      }`}
                    >
                      {isPositive ? '+' : tx.amountTL < 0 ? '-' : ''}
                      {Math.abs(Number(tx.amountTL ?? 0)).toFixed(2)} TL
                    </span>
                    <p className="text-[10px] text-slate-500">Disponible: {Number(tx.balanceAfter ?? 0).toFixed(2)} TL</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preventive Cancellation Modal (P2-06 / M5) */}
      {confirmCancelId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-extrabold text-slate-900">
                ¿Deseas cancelar este compromiso?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Si cancelas con menos de 6 horas para la cita programada en el Punto Seguro, podría aplicar una penalidad de asistencia conforme a las normas de convivencia PUCP.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancelId(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                No cancelar
              </button>
              <button
                type="button"
                onClick={() => executeCancelEscrow(confirmCancelId)}
                className="flex-1 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm"
              >
                Sí, cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
