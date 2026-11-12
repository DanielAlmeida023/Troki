import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';

export const ProfileScreen: React.FC = () => {
  const {
    items,
    myEscrows,
    navigate,
    goBack,
    setSelectedItem,
    openEscrowCoordination,
    refreshCatalog,
    showToast,
  } = useApp();
  const { user, logout } = useAuth();

  const [reportModalEscrowId, setReportModalEscrowId] = useState<string | null>(null);
  const [reportTargetUserId, setReportTargetUserId] = useState<string>('');
  const [reportReason, setReportReason] = useState<string>('ITEM_NOT_AS_DESCRIBED');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Strict zero-mock: Only genuine items published by the authenticated user
  const displayExchangeableItems = items.filter((i) => user && i.sellerId === user.id);
  const allMyEscrows = [...myEscrows.asBuyer, ...myEscrows.asSeller];

  const handlePauseItem = async (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    try {
      await api.pauseItem(itemId);
      showToast('Publicación pausada en el catálogo', 'info');
      await refreshCatalog();
    } catch (err: any) {
      showToast(err?.message || 'No se pudo pausar el artículo', 'error');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetUserId) return;
    setIsSubmittingReport(true);
    try {
      await api.submitReport({
        reportedUserId: reportTargetUserId,
        escrowId: reportModalEscrowId || undefined,
        reason: reportReason,
        description: reportDescription || 'Reporte enviado desde perfil estudiantil PUCP.',
      });
      showToast('Reporte registrado en el módulo de Gobernanza', 'success');
      setReportModalEscrowId(null);
      setReportDescription('');
    } catch (err: any) {
      showToast(err?.message || 'Error al registrar reporte', 'error');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('login');
  };

  return (
    <div className="flex-1 bg-[#F9F9F9] min-h-full flex flex-col select-none">
      {/* Top Royal Blue Rounded Banner matching Screen 3 */}
      <div className="bg-[#0047FF] rounded-b-[28px] px-7 pt-7 pb-8 shadow-md">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={goBack}
            className="flex items-center gap-1.5 text-white/90 hover:text-white active:scale-95 transition text-xs font-semibold -ml-1"
            aria-label="Volver"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 stroke-current fill-none stroke-[2.5]"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span>Volver</span>
          </button>
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
            Perfil Estudiantil PUCP
          </span>
        </div>

        <h1 className="text-white font-extrabold text-[22px] leading-tight tracking-tight uppercase">
          {user?.fullName || '1ER APELLIDO 2DO APELLIDO, 1ER NOMBRE'}
        </h1>
        <p className="text-white text-[13px] font-semibold underline underline-offset-2 mt-1 tracking-wide uppercase">
          @{user?.email || 'CORREO CON EL QUE INGRESO'}
        </p>

        {/* System Navigation Pills for Additional Backend Modules */}
        <div className="flex flex-wrap gap-2 mt-5">
          <button
            onClick={() => navigate('saved_items')}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition"
          >
            Objetos guardados
          </button>
          <button
            onClick={() => navigate('needs')}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition"
          >
            Pizarrón de Necesidades
          </button>
          <button
            onClick={() => navigate('impact')}
            className="px-3 py-1.5 rounded-full bg-[#FCC015] text-[#001E5A] text-[11px] font-bold transition"
          >
            Impacto ACV & Certificado
          </button>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-full bg-red-500/80 hover:bg-red-500 text-white text-[11px] font-semibold transition"
          >
            Salir
          </button>
        </div>
      </div>

      {/* Body Content matching Screen 3 */}
      <div className="px-7 pt-7 pb-8 space-y-7 flex-1">
        {/* Section 1: Objetos que buscan ser intercambiados */}
        <div>
          <div className="inline-block mb-4">
            <h2 className="text-[#0047FF] font-bold text-[15.5px] leading-snug">
              Objetos que buscan ser intercambiados
            </h2>
            <div className="h-[2.5px] bg-[#0047FF] w-[92%] mt-0.5 rounded-full" />
          </div>

          {displayExchangeableItems.length === 0 ? (
            <div className="rounded-[18px] bg-white border border-dashed border-gray-300 p-6 text-center shadow-xs">
              <p className="text-xs font-bold text-gray-700">No tienes artículos publicados</p>
              <p className="text-[11px] text-gray-500 mt-1 mb-3">
                Publica materiales que ya no uses y gana Trokilines para adquirir lo que necesitas.
              </p>
              <button
                type="button"
                onClick={() => navigate('donate')}
                className="px-4 py-1.5 rounded-full bg-[#0047FF] text-white text-xs font-bold shadow-xs active:scale-95 transition"
              >
                + Donar / Publicar
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3.5">
              {displayExchangeableItems.map((item) => {
                const isMine = user && item.sellerId === user.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedItem(item);
                      navigate('product_detail');
                    }}
                    className="group relative aspect-[3/4] rounded-[16px] overflow-hidden bg-white shadow-sm border border-gray-200/70 cursor-pointer"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-2">
                      <p className="text-white text-[10px] font-semibold leading-tight line-clamp-1">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <TrokiCoin size={12} />
                        <span className="text-[#FCC015] text-[10px] font-bold">{item.priceTL}</span>
                      </div>
                    </div>
                    {isMine && (
                      <button
                        type="button"
                        onClick={(e) => handlePauseItem(e, item.id)}
                        title="Pausar publicación"
                        className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-semibold"
                      >
                        Pausar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Section 2: Historial de objetos intercambiados & Custodias Activas */}
        <div>
          <div className="inline-block mb-4">
            <h2 className="text-[#0047FF] font-bold text-[15.5px] leading-snug">
              Historial de objetos intercambiados
            </h2>
            <div className="h-[2.5px] bg-[#0047FF] w-[92%] mt-0.5 rounded-full" />
          </div>

          {allMyEscrows.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5">
              {allMyEscrows.map((escrow) => {
                const matchedItem = items.find((i) => i.id === escrow.itemId);
                const counterpartId =
                  user?.id === escrow.buyerId ? escrow.sellerId : escrow.buyerId;
                return (
                  <div
                    key={escrow.id}
                    onClick={() => openEscrowCoordination(escrow)}
                    className="relative aspect-[3/4] rounded-[16px] overflow-hidden bg-white shadow-sm border border-gray-200/80 cursor-pointer flex flex-col justify-between"
                  >
                    {matchedItem?.imageUrl ? (
                      <img
                        src={matchedItem.imageUrl}
                        alt={matchedItem.title}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-[#0047FF] to-[#001E5A]" />
                    )}
                    <div className="relative z-10 p-2.5 flex justify-between items-start">
                      <span className="px-2 py-0.5 rounded-full bg-[#0047FF] text-white text-[9px] font-bold uppercase shadow">
                        {escrow.status}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportModalEscrowId(escrow.id);
                          setReportTargetUserId(counterpartId);
                        }}
                        className="px-2 py-0.5 rounded-full bg-white/90 text-red-600 text-[9px] font-bold shadow"
                      >
                        Reportar
                      </button>
                    </div>
                    <div className="relative z-10 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 pt-6">
                      <p className="text-white text-xs font-bold line-clamp-1">
                        {matchedItem?.title || 'Custodia Troki PUCP'}
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-1">
                          <TrokiCoin size={14} />
                          <span className="text-[#FCC015] text-xs font-bold">
                            {escrow.amountTL}
                          </span>
                        </div>
                        <span className="text-white/90 text-[10px] underline">Ver QR / Cita</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3.5">
              {items.slice(0, 4).map((item) => (
                <div
                  key={`hist-${item.id}`}
                  onClick={() => {
                    setSelectedItem(item);
                    navigate('product_detail');
                  }}
                  className="aspect-[3/4] rounded-[16px] overflow-hidden bg-white shadow-sm border border-gray-200/70 cursor-pointer relative"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Real Governance Dispute Report Modal */}
      {reportModalEscrowId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] bg-white rounded-3xl p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900 mb-1">
              Reportar Incidencia (Gobernanza)
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Tu reporte para la entrega #{reportModalEscrowId.slice(0, 8)} será evaluado para mantener segura la comunidad.
            </p>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Motivo</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="ITEM_NOT_AS_DESCRIBED">Artículo no coincide con descripción</option>
                  <option value="NO_SHOW">Inasistencia al Punto Seguro (Ghosting)</option>
                  <option value="DAMAGED_ITEM">Artículo no operativo / dañado</option>
                  <option value="INAPPROPRIATE_BEHAVIOR">Conducta inapropiada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Detalle</label>
                <textarea
                  required
                  rows={3}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Describe brevemente lo ocurrido en el punto seguro..."
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportModalEscrowId(null)}
                  className="flex-1 h-10 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="flex-1 h-10 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
                >
                  {isSubmittingReport ? 'Enviando...' : 'Enviar Reporte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
