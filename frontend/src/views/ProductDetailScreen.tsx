import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { ItemImage } from '../components/common/ItemImage';
import { Leaf, Send, Bookmark, Heart, ShieldCheck, X, Trash2 } from 'lucide-react';
import { formatCategory, formatCondition, formatSafePoint } from '../utils/formatters';

const LCA_FACTORS: Record<string, { weightGrams: number; co2eKg: number; waterLiters: number }> = {
  BATAS: { weightGrams: 500, co2eKg: 15.5, waterLiters: 2700 },
  CALCULADORAS: { weightGrams: 250, co2eKg: 8.2, waterLiters: 450 },
  LIBROS: { weightGrams: 800, co2eKg: 2.7, waterLiters: 1200 },
  DIBUJO: { weightGrams: 600, co2eKg: 4.1, waterLiters: 800 },
  MAQUETAS: { weightGrams: 1200, co2eKg: 9.8, waterLiters: 1500 },
  ACCESORIOS: { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 },
};

export const ProductDetailScreen: React.FC = () => {
  const {
    selectedItem,
    items,
    navigate,
    goBack,
    toggleSaveItem,
    savedItemIds,
    refreshCatalog,
    showToast,
  } = useApp();
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const item = selectedItem || items[0];

  const { user } = useAuth();
  const isOwner = Boolean(user?.id && item?.sellerId && user.id === item.sellerId);
  const [itemStatus, setItemStatus] = useState<string>(item?.status || 'ACTIVE');

  const handleTogglePauseOwner = async () => {
    if (!item) return;
    try {
      if (itemStatus === 'PAUSED') {
        await api.resumeItem(item.id);
        setItemStatus('ACTIVE');
        showToast('Publicación reanudada exitosamente', 'success');
      } else {
        await api.pauseItem(item.id);
        setItemStatus('PAUSED');
        showToast('Publicación pausada exitosamente', 'info');
      }
      await refreshCatalog();
    } catch (err: any) {
      showToast(err?.message || 'Error al cambiar estado', 'error');
    }
  };

  const handleDeleteItem = async () => {
    if (!item) return;
    setIsDeleting(true);
    try {
      await api.deleteItem(item.id);
      showToast('Publicación eliminada correctamente', 'success');
      await refreshCatalog();
      navigate('profile');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo eliminar la publicación', 'error');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (!item) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
          <svg viewBox="0 0 24 24" className="w-8 h-8 stroke-current fill-none stroke-[2]">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <p className="text-base font-bold text-gray-800 mb-1">Artículo no disponible</p>
        <p className="text-xs text-gray-500 mb-6">Selecciona un artículo publicado por un usuario real en el catálogo.</p>
        <button
          onClick={() => navigate('swipe')}
          className="px-6 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold active:scale-95 transition shadow-sm"
        >
          Ir al Catálogo
        </button>
      </div>
    );
  }

  const isSaved = savedItemIds.includes(item.id);

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col">
      {/* Unified Standard ScreenHeader with single accessible back button */}
      <ScreenHeader title="Detalle del Artículo" onBack={goBack} />

      {/* Top Rounded Product Photo with no duplicate back button */}
      <div className="w-full aspect-[1.3/1] max-h-[260px] rounded-[18px] overflow-hidden bg-slate-100 shadow-sm mb-4 relative group">
        <ItemImage
          src={item.imageUrl}
          alt={item.title}
          category={item.category}
          iconSize={48}
        />
      </div>

      {/* Product Title & Seller Metadata matching Screen 5 */}
      <h1 className="text-[26px] font-normal text-[#1E242B] leading-tight">{item.title}</h1>
      <p className="text-[15px] text-[#555555] mt-0.5">ofrecido por {item.sellerName}</p>
      <p className="text-[12px] text-[#666666] mt-0.5 font-medium">
        {formatCategory(item.category)} · {formatCondition(item.condition)} · Punto: {formatSafePoint(item.preferredSafePoint)}
      </p>

      {/* Official Troki Coin Emblem + Price matching Screen 5 */}
      <div className="flex items-center gap-2.5 my-2.5">
        <TrokiCoin size={36} />
        <span className="text-[#006699] font-bold text-[28px] leading-none tracking-tight">
          {item.priceTL.toFixed(2).replace('.', ',')}
        </span>
      </div>

      {/* Description matching Screen 5 */}
      <p className="text-[#4A4A4A] text-[18px] leading-[1.35] mb-4">{item.description}</p>

      {/* ACV Environmental Impact Card (RF-VAL-008) */}
      {(() => {
        const lca = LCA_FACTORS[item.category] ?? { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 };
        return (
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3 mb-6 space-y-1">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Impacto Ecológico Estimado al Reusar (ACV PUCP)</span>
            </p>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">CO₂ Evitado</p>
                <p className="text-xs font-black text-emerald-700">{lca.co2eKg} kg</p>
              </div>
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">Agua Ahorrada</p>
                <p className="text-xs font-black text-blue-700">{lca.waterLiters.toLocaleString()} L</p>
              </div>
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">Residuo Evitado</p>
                <p className="text-xs font-black text-amber-700">{lca.weightGrams} g</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stacked Action Buttons matching Screen 5 */}
      <div className="mt-auto space-y-3.5 pb-2">
        {/* Button 1: "Lo necesito" or "Tu publicación" if owner */}
        {isOwner ? (
          <div className="w-full py-3.5 px-4 rounded-[18px] bg-slate-100 border border-slate-200 text-center space-y-2">
            <p className="text-xs font-bold text-slate-700">Artículo publicado por ti</p>
            <p className="text-[11px] text-slate-500">
              {itemStatus === 'PAUSED'
                ? 'Esta publicación está actualmente pausada y oculta en el catálogo.'
                : 'Disponible en el catálogo para que otros estudiantes lo soliciten.'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleTogglePauseOwner}
                className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-xs active:scale-95 ${
                  itemStatus === 'PAUSED'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-700 hover:bg-slate-800 text-white'
                }`}
              >
                {itemStatus === 'PAUSED' ? '▶ Reanudar publicación' : '⏸ Pausar publicación'}
              </button>
              {!item.hasOrders && (
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition shadow-xs active:scale-95 flex items-center justify-center gap-1.5"
                  title="Eliminar publicación si no ha sido solicitada"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (item.priceTL > 0) {
                setShowConfirmModal(true);
              } else {
                navigate('coordination');
              }
            }}
            className="w-full h-[54px] rounded-[18px] bg-[#F9DC68] hover:bg-[#F7D24C] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-sm"
          >
            <span className="w-7" />
            <span className="text-white font-bold text-[19px] tracking-tight">Lo necesito</span>
            <Send className="w-6 h-6 stroke-[2.2] text-white shrink-0" />
          </button>
        )}

        {/* Button 2: "Guardar" + Plus Icon (#8AB4F8) */}
        <button
          type="button"
          onClick={() => {
            toggleSaveItem(item.id);
            navigate('saved_items');
          }}
          className="w-full h-[54px] rounded-[18px] bg-[#8AB4F8] hover:bg-[#76A7F7] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-sm"
        >
          <span className="w-7" />
          <span className="text-white font-bold text-[19px] tracking-tight">
            {isSaved ? 'Ver guardados' : 'Guardar'}
          </span>
          <Bookmark className="w-6 h-6 stroke-[2.2] text-white shrink-0" />
        </button>
      </div>

      {/* Preventive Confirmation Modal (P2-06 / M5) */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 text-[#0047FF] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-extrabold text-slate-900">
                ¿Confirmar solicitud de este material?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Se reservarán temporalmente <strong className="text-[#0047FF]">{item.priceTL.toFixed(2)} Trokilines</strong> en custodia protegida de 72 horas.
              </p>
              <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-200 text-left text-[11px] text-amber-900 leading-snug">
                Tu saldo no se descontará definitivamente hasta que confirmes la entrega presencial en el Punto Seguro del campus.
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  navigate('coordination');
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold transition shadow-sm"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Item Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-extrabold text-slate-900">
                ¿Eliminar esta publicación?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                ¿Estás seguro de que deseas retirar permanentemente <strong className="text-slate-800 font-bold">"{item.title}"</strong>?
              </p>
              <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-200 text-left text-[11px] text-amber-900 leading-snug">
                Esta acción solo es posible si el artículo nunca ha sido solicitado por otro estudiante. Si ya tiene compromisos de entrega creados, permanecerá protegido.
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteItem}
                className="flex-1 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
              >
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
