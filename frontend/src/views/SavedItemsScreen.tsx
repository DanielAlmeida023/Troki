import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { ItemImage } from '../components/common/ItemImage';
import { Plus, X, Bookmark, Sparkles } from 'lucide-react';
import { getCsrfToken } from '../services/api';
import { formatCategory } from '../utils/formatters';

export const SavedItemsScreen: React.FC = () => {
  const { savedItems, isLoadingItems, setSelectedItem, navigate, goBack, toggleSaveItem } = useApp();
  const { user } = useAuth();

  // Sync favorites with real PostgreSQL endpoint when authenticated (F-14)
  useEffect(() => {
    if (!user) return;
    fetch('/api/v1/items/favorites', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.itemIds && Array.isArray(data.itemIds)) {
          // Sync with local state if needed
          localStorage.setItem('troki_saved_ids_v2', JSON.stringify(data.itemIds));
        }
      })
      .catch(() => {});
  }, [user]);

  const handleRemoveFavorite = async (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    toggleSaveItem(itemId);
    if (user) {
      try {
        const csrf = getCsrfToken();
        const headers: Record<string, string> = {};
        if (csrf) headers['x-csrf-token'] = csrf;
        await fetch(`/api/v1/items/${itemId}/favorite`, {
          method: 'DELETE',
          headers,
          credentials: 'include',
        });
      } catch {}
    }
  };

  const displayItems = savedItems;
  const totalTL = displayItems.reduce((acc, item) => acc + item.priceTL, 0);

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-12 flex flex-col">
      {/* Top Bar with ScreenHeader */}
      <ScreenHeader
        title="Objetos Guardados"
        subtitle="Tu lista de materiales universitarios de interés"
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate('swipe')}
            aria-label="Agregar más objetos"
            className="w-11 h-11 rounded-full bg-[#4D8AF0] hover:bg-[#3B7BEB] text-white flex items-center justify-center shadow-sm active:scale-95 transition"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        }
      />

      {/* Skeletons when loading */}
      {isLoadingItems ? (
        <div className="space-y-4 flex-1 mt-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="w-full rounded-[20px] p-4 bg-slate-100 flex items-center gap-4 animate-pulse border border-slate-200"
            >
              <div className="w-[84px] h-[84px] rounded-[16px] bg-slate-300 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-5 bg-slate-300 rounded w-3/4" />
                <div className="h-3 bg-slate-300 rounded w-1/3" />
                <div className="h-4 bg-slate-300 rounded w-1/4 mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : displayItems.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-3 text-[#0047FF]">
            <Bookmark className="w-8 h-8" />
          </div>
          <p className="text-base font-bold text-gray-800">Aún no tienes objetos guardados</p>
          <p className="text-xs text-gray-500 mt-1 max-w-[260px]">
            Explora las tarjetas de materiales y pulsa &ldquo;Guardar&rdquo; para tenerlos a mano.
          </p>
          <button
            type="button"
            onClick={() => navigate('swipe')}
            className="mt-5 min-h-[44px] px-6 py-2.5 rounded-full bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold shadow-sm active:scale-95 transition"
          >
            Explorar artículos
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-4 flex-1">
            {displayItems.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedItem(item);
                  navigate('product_detail');
                }}
                className={`w-full rounded-[20px] p-4 flex items-center gap-4 cursor-pointer transition ${
                  idx === 0 ? 'bg-[#CACACA]' : 'bg-[#EFEFEF]'
                }`}
              >
                {/* Left Square Photo inside White Rounded Box */}
                <div className="w-[84px] h-[84px] rounded-[16px] bg-white p-1 shrink-0 shadow-sm overflow-hidden">
                  <ItemImage
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    iconSize={28}
                  />
                </div>

                {/* Right Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[19px] font-bold text-[#111111] leading-snug line-clamp-1">
                      {item.title}
                    </h2>
                    <button
                      type="button"
                      onClick={(e) => handleRemoveFavorite(e, item.id)}
                      className="w-11 h-11 -mr-2 -mt-2 flex items-center justify-center text-slate-400 hover:text-red-600 rounded-xl hover:bg-white/60 active:scale-95 transition shrink-0"
                      title="Quitar de guardados"
                      aria-label="Quitar de guardados"
                    >
                      <X className="w-5 h-5 stroke-[2.2]" />
                    </button>
                  </div>
                  <p className="text-[12px] text-[#4E6E3A] font-medium">
                    {formatCategory(item.category)}
                  </p>

                  <div className="flex items-center gap-2 mt-2.5">
                    <TrokiCoin size={24} />
                    <span className="text-[16px] font-medium text-[#111111]">
                      {item.priceTL === 0 ? '0.00 TL (Donación)' : item.priceTL.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Divider & Total Row */}
          <div className="mt-8 pt-2">
            <div className="w-full h-[6px] rounded-full bg-[#EBEBEB] mb-5" />
            <div className="flex items-center justify-between px-1">
              <span className="text-[20px] font-bold text-[#111111]">Total Estimado</span>
              <div className="flex items-center gap-2">
                <TrokiCoin size={26} />
                <span className="text-[20px] font-bold text-[#111111]">{totalTL.toFixed(2)} TL</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
