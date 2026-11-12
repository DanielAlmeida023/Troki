import React from 'react';
import { ArrowLeft, Send, Plus, Check, Heart, ShieldCheck, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';

export const ProductDetailScreen: React.FC = () => {
  const { selectedItem, goBack, navigate, toggleSaveItem, savedItemIds, showToast } = useApp();

  if (!selectedItem) {
    return (
      <div className="flex-1 bg-white p-6 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-bold text-slate-600 mb-4">No se ha seleccionado ningún artículo.</p>
        <button
          onClick={goBack}
          className="bg-[#1565C0] text-white text-xs font-bold px-6 py-2.5 rounded-full"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  const isSaved = savedItemIds.includes(selectedItem.id);

  const handleRequestItem = () => {
    // Navigate to Coordination Screen (Pantalla 6)
    navigate('coordination');
  };

  const handleSaveItem = () => {
    toggleSaveItem(selectedItem.id);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Bar with Back Arrow */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90 transition-transform"
          aria-label="Volver"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          Detalle del Producto
        </span>
        <button
          onClick={handleSaveItem}
          className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90 transition-transform"
          aria-label="Favorito"
        >
          <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#FFB800] text-[#FFB800]' : 'text-slate-400'}`} />
        </button>
      </div>

      {/* Main Product Card Image matching Screen 5 */}
      <div className="w-full h-64 rounded-[32px] overflow-hidden bg-slate-100 shadow-md mb-4 relative">
        <img
          src={selectedItem.imageUrl}
          alt={selectedItem.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 bg-[#1565C0]/90 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Verificado PUCP</span>
        </div>
      </div>

      {/* Product Information matching Screen 5 */}
      <div className="flex-1">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
          {selectedItem.title}
        </h1>

        <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wide">
          ofrecido por <span className="text-slate-800">{selectedItem.sellerName}</span>
        </p>

        <p className="text-[11px] font-medium text-slate-400 mt-0.5">
          {selectedItem.tags?.join(', ') || 'Con lista de espera, calculadora, nueva'}
        </p>

        {/* Big Blue Trokilines Price matching Screen 5 */}
        <div className="flex items-center gap-2 my-3 text-[#0062BD] font-black text-3xl">
          <TrokiCoinIcon size={30} />
          <span>{selectedItem.priceTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
          <span className="text-xs font-bold text-slate-400 self-end mb-1">TL</span>
        </div>

        {/* Description matching Screen 5 */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-6">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#1565C0]" /> Entrega en Puntos Seguros PUCP
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            {selectedItem.description}
          </p>
        </div>
      </div>

      {/* Two Large Action Buttons matching Screen 5 */}
      <div className="flex flex-col gap-3">
        {/* Yellow Button: "Lo necesito" */}
        <button
          onClick={handleRequestItem}
          className="w-full bg-[#FFD54F] hover:bg-[#FFCA28] text-white font-black text-base py-4 rounded-[22px] flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-all"
        >
          <span>Lo necesito</span>
          <Send className="w-5 h-5 fill-white" />
        </button>

        {/* Sky Blue Button: "Guardar" */}
        <button
          onClick={handleSaveItem}
          className="w-full bg-[#82B1FF] hover:bg-[#448AFF] text-white font-black text-base py-4 rounded-[22px] flex items-center justify-center gap-3 shadow-md active:scale-95 transition-all"
        >
          <span>{isSaved ? 'Guardado en tu lista' : 'Guardar'}</span>
          {isSaved ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5 stroke-[3px]" />}
        </button>
      </div>

    </div>
  );
};
