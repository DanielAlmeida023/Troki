import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { Plus, CheckCircle2, Gift, Sparkles, X } from 'lucide-react';
import type { CategoryCode, ItemCondition, NeedOfferRecord, NeedPost } from '../types';
import { formatCategory, formatCondition, formatSafePoint } from '../utils/formatters';

export const NeedsBoardScreen: React.FC = () => {
  const { needs, refreshNeeds, refreshEscrows, navigate, goBack, showToast } = useApp();
  const { user } = useAuth();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>('BATAS');
  const [preferredSafePoint, setPreferredSafePoint] = useState('CIA');
  const [specValue, setSpecValue] = useState('M');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Offer & View Offers state
  const [activeNeedForOffer, setActiveNeedForOffer] = useState<NeedPost | null>(null);
  const [offerCondition, setOfferCondition] = useState<ItemCondition>('BUENO');
  const [offersForNeed, setOffersForNeed] = useState<NeedOfferRecord[]>([]);
  const [viewingOffersNeed, setViewingOffersNeed] = useState<NeedPost | null>(null);

  const buildNeedSpecs = (cat: CategoryCode, val: string): Record<string, any> => {
    if (cat === 'BATAS') return { size: (['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(val) ? val : 'M') };
    if (cat === 'CALCULADORAS') return { model: val || 'Casio fx-991LA X' };
    if (cat === 'LIBROS') return { format: val === 'ANILLADO' ? 'ANILLADO' : 'FISICO' };
    return { format: val || 'Estándar PUCP' };
  };

  const handleCreateNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe para publicar una necesidad', 'warning');
      navigate('login');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.createNeed({
        title: title.trim(),
        description: description.trim(),
        category,
        specs: buildNeedSpecs(category, specValue),
        preferredSafePoint,
        quantityNeeded: 1,
      });
      await refreshNeeds();
      setShowCreateModal(false);
      setTitle('');
      setDescription('');
      showToast('¡Tu pedido ha sido publicado en el pizarrón!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Error al publicar necesidad', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitOffer = async (need: NeedPost, isSolidarity: boolean) => {
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe para ofertar', 'warning');
      navigate('login');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.submitNeedOffer(need.id, {
        condition: offerCondition,
        specs: need.specs,
        isSolidarityDonation: isSolidarity,
        quantityOffered: 1,
      });
      setActiveNeedForOffer(null);
      showToast('¡Oferta enviada con éxito al estudiante!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Error al enviar oferta', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoadOffers = async (need: NeedPost) => {
    try {
      const list = await api.listNeedOffers(need.id);
      setOffersForNeed(list);
      setViewingOffersNeed(need);
    } catch (err: any) {
      showToast(err?.message || 'Solo el autor o postulantes pueden ver las ofertas', 'info');
    }
  };

  const handleAcceptOffer = async (need: NeedPost, offerId: string) => {
    setIsSubmitting(true);
    try {
      await api.acceptNeedOffer(need.id, offerId, 1);
      await Promise.all([refreshNeeds(), refreshEscrows()]);
      setViewingOffersNeed(null);
      showToast('Oferta aceptada y Custodia 72h constituida', 'success');
      navigate('wallet');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo aceptar la oferta', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col select-none">
      <ScreenHeader
        title="Pizarrón de Necesidades"
        subtitle="Pedidos reales de estudiantes PUCP"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[44px] px-4 rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold shadow-sm shrink-0 active:scale-95 transition flex items-center gap-1.5"
            aria-label="Publicar pedido"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Pedir</span>
          </button>
        }
        className="mb-4"
      />

      <div className="space-y-4 flex-1">
        {needs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500 my-auto">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-3 text-gray-400">
              <svg viewBox="0 0 24 24" className="w-8 h-8 stroke-current fill-none stroke-[2]">
                <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="text-base font-bold text-gray-800">No hay pedidos de necesidades aún</p>
            <p className="text-xs text-gray-500 mt-1 max-w-[260px]">
              ¿Buscas un libro, bata o calculadora? Sé el primero en publicar una necesidad en el campus.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="mt-5 px-6 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold shadow-sm active:scale-95 transition"
            >
              Publicar primer pedido
            </button>
          </div>
        ) : (
          needs.map((need) => {
          const isMine = user && need.ownerId === user.id;
          return (
            <div
              key={need.id}
              className="rounded-[20px] bg-[#EFEFEF] p-4 flex flex-col gap-2.5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-[#4D8AF0] text-white text-[10px] font-bold">
                  {formatCategory(need.category)} · {formatSafePoint(need.preferredSafePoint)}
                </span>
                <span className="text-[11px] font-semibold text-[#555555]">
                  Por {need.creatorName}
                </span>
              </div>

              <h2 className="text-[17px] font-bold text-[#111111] leading-snug">{need.title}</h2>
              <p className="text-xs text-[#4A4A4A] leading-relaxed">{need.description}</p>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-[#4E6E3A] font-semibold">
                  {need.specs && Object.keys(need.specs).length > 0
                    ? `Detalles: ${Object.entries(need.specs).map(([k, v]) => `${k}: ${v}`).join(', ')}`
                    : 'Uso Académico PUCP'}
                </span>

                {isMine ? (
                  <button
                    type="button"
                    onClick={() => handleLoadOffers(need)}
                    className="px-4 h-9 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
                  >
                    Ver Ofertas Recibidas
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveNeedForOffer(need)}
                    className="px-4 h-9 rounded-xl bg-[#F9DC68] hover:bg-[#F7D24C] text-[#001E5A] text-xs font-bold"
                  >
                    Lo tengo / Ofertar
                  </button>
                )}
              </div>
            </div>
          );
        }))}
      </div>

      {/* Create Need Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[370px] bg-white rounded-3xl p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#001E5A] mb-3">
              Publicar Necesidad Académica
            </h3>
            <form onSubmit={handleCreateNeed} className="space-y-3">
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Busco Bata de Laboratorio Talla M"
                className="w-full h-10 px-3 rounded-xl bg-[#EFEFEE] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategoryCode)}
                  className="h-10 px-2 rounded-xl bg-[#EFEFEE] text-xs font-semibold"
                >
                  <option value="BATAS">Batas</option>
                  <option value="CALCULADORAS">Calculadoras</option>
                  <option value="LIBROS">Libros</option>
                  <option value="DIBUJO">Dibujo</option>
                  <option value="MAQUETAS">Electrónica</option>
                  <option value="ACCESORIOS">Accesorios</option>
                </select>
                <select
                  value={preferredSafePoint}
                  onChange={(e) => setPreferredSafePoint(e.target.value)}
                  className="h-10 px-2 rounded-xl bg-[#EFEFEE] text-xs font-semibold"
                >
                  <option value="CIA">CIA</option>
                  <option value="TINKUY">Tinkuy</option>
                  <option value="BIBLIOTECA_CENTRAL">Biblioteca Central</option>
                  <option value="MAC_GREGOR">Mac Gregor</option>
                  <option value="PABELLON_Z">Pabellón Z</option>
                  <option value="COMEDOR_CENTRAL">Comedor Central</option>
                </select>
              </div>
              <input
                type="text"
                value={specValue}
                onChange={(e) => setSpecValue(e.target.value)}
                placeholder="Talla (S/M/L) o Modelo requerido"
                className="w-full h-10 px-3 rounded-xl bg-[#EFEFEE] text-xs"
              />
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalla para qué curso o laboratorio lo necesitas..."
                className="w-full p-3 rounded-xl bg-[#EFEFEE] text-xs"
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 h-10 rounded-xl bg-gray-100 text-xs font-bold text-gray-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
                >
                  {isSubmitting ? 'Publicando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Offer Modal (P2-05: Real Condition Selection) */}
      {activeNeedForOffer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-sm font-bold text-[#001E5A]">
                Postular Material a Pedido
              </h3>
              <button
                type="button"
                onClick={() => setActiveNeedForOffer(null)}
                aria-label="Cerrar ventana"
                className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50/70 p-3 rounded-2xl border border-blue-100">
              <h4 className="text-xs font-bold text-slate-900 truncate">{activeNeedForOffer.title}</h4>
              <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{activeNeedForOffer.description}</p>
            </div>

            {/* Condition Selection (P2-05) */}
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-2">
                Estado real de tu artículo:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { code: 'EXCELENTE', label: 'Excelente', desc: 'Como nuevo' },
                    { code: 'BUENO', label: 'Bueno', desc: 'Uso leve' },
                    { code: 'FUNCIONAL', label: 'Funcional', desc: 'Operativo' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setOfferCondition(c.code)}
                    className={`min-h-[52px] p-2 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                      offerCondition === c.code
                        ? 'border-[#0047FF] bg-blue-50 text-[#0047FF] font-bold shadow-xs'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs">{c.label}</span>
                    <span className="text-[9.5px] text-slate-500">{c.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmitOffer(activeNeedForOffer, false)}
                className="w-full min-h-[46px] rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
              >
                <TrokiCoin size={18} />
                <span>Ofertar con Trokilines (Ponderado por Estado)</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmitOffer(activeNeedForOffer, true)}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
              >
                <Gift className="w-4 h-4" />
                <span>Donar Solidariamente (0 TL · Prioridad Cachimbo)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View & Accept Offers Modal */}
      {viewingOffersNeed && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[370px] bg-white rounded-3xl p-6 shadow-2xl space-y-3">
            <h3 className="text-base font-bold text-[#001E5A]">
              Ofertas para: {viewingOffersNeed.title}
            </h3>
            {offersForNeed.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">Aún no hay ofertas registradas.</p>
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto">
                {offersForNeed.map((off) => (
                  <div
                    key={off.id}
                    className="p-3 rounded-xl bg-[#EFEFEF] flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-gray-900">{off.sellerName}</p>
                      <p className="text-[11px] text-gray-600">
                        Estado: {formatCondition(off.condition)} · {off.unit_price_tl} TL
                      </p>
                    </div>
                    {off.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleAcceptOffer(viewingOffersNeed, off.id)}
                        className="px-3 h-8 rounded-lg bg-[#0047FF] text-white text-xs font-bold"
                      >
                        Aceptar
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setViewingOffersNeed(null)}
              className="w-full h-10 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
