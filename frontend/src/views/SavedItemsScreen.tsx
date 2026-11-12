import React from 'react';
import { ArrowLeft, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { Item } from '../types';

export const SavedItemsScreen: React.FC = () => {
  const { savedItems, toggleSaveItem, setSelectedItem, navigate, goBack } = useApp();

  const totalTL = savedItems.reduce((acc, item) => acc + item.priceTL, 0);

  const handleOpenItem = (item: Item) => {
    setSelectedItem(item);
    navigate('product_detail');
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Bar matching Screen 8 */}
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
            Objetos guardados
          </h1>
          <button
            onClick={() => navigate('home')}
            className="w-9 h-9 rounded-full bg-[#1565C0] text-white flex items-center justify-center shadow-xs active:scale-90"
            aria-label="Agregar más"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Saved Items List matching Screen 8 */}
        {savedItems.length === 0 ? (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-8 text-center my-8">
            <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700 mb-1">No tienes objetos guardados</h3>
            <p className="text-xs text-slate-400 mb-5">
              Explora el catálogo o usa el mazo para guardar artículos de tu interés.
            </p>
            <button
              onClick={() => navigate('home')}
              className="bg-[#1565C0] text-white text-xs font-bold px-6 py-3 rounded-full shadow-md active:scale-95"
            >
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div className="space-y-3 mt-2 overflow-y-auto max-h-[500px] no-scrollbar">
            {savedItems.map((item) => (
              <div
                key={item.id}
                onClick={() => handleOpenItem(item)}
                className="bg-[#E2E8F0]/70 hover:bg-[#E2E8F0] rounded-[24px] p-3.5 flex items-center gap-4 transition-all shadow-xs cursor-pointer active:scale-[0.99] group"
              >
                {/* White Image Box matching Screen 8 */}
                <div className="w-16 h-16 rounded-2xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden shadow-xs">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-black text-slate-900 truncate">
                    {item.title}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 capitalize">
                    {item.category.toLowerCase()}
                  </p>
                  
                  {/* Price with Troki Logo matching Screen 8 */}
                  <div className="flex items-center gap-1.5 mt-1 font-black text-slate-900 text-sm">
                    <TrokiCoinIcon size={16} />
                    <span>{item.priceTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveItem(item.id);
                  }}
                  className="w-8 h-8 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-500 flex items-center justify-center transition-colors shrink-0"
                  aria-label="Quitar de guardados"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Summary & Total matching Screen 8 */}
      {savedItems.length > 0 && (
        <div className="pt-4 border-t-2 border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xl font-black text-slate-900">Total</span>
            <div className="flex items-center gap-2 text-2xl font-black text-slate-900">
              <TrokiCoinIcon size={24} />
              <span>{totalTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
              <span className="text-xs font-bold text-slate-400">TL</span>
            </div>
          </div>

          <button
            onClick={() => {
              if (savedItems.length > 0) {
                setSelectedItem(savedItems[0]);
                navigate('coordination');
              }
            }}
            className="w-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-extrabold text-sm py-4 rounded-[22px] flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform"
          >
            <span>Coordinar Solicitud</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

    </div>
  );
};
