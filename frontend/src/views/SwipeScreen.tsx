import React, { useState, useRef } from 'react';
import { Search, SlidersHorizontal, CheckSquare, Square, ArrowRight, ArrowLeft, Heart, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { Item } from '../types';

export const SwipeScreen: React.FC = () => {
  const { items, setSelectedItem, navigate, toggleSaveItem, savedItemIds, showToast } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filterWaitlist, setFilterWaitlist] = useState(true);
  const [filterCalculator, setFilterCalculator] = useState(true);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const availableItems = items.slice(currentIndex);
  const currentItem: Item | undefined = availableItems[0];
  const nextItem: Item | undefined = availableItems[1];

  // Touch Handlers for Swipe
  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    setIsDragging(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    touchStartRef.current = { x: clientX, y: clientY };
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const deltaX = clientX - touchStartRef.current.x;
    const deltaY = clientY - touchStartRef.current.y;
    setDragOffset({ x: deltaX, y: deltaY });
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    // Threshold for gesture activation
    const threshold = 90;

    // SWIPE RIGHT: Ver siguiente producto
    if (dragOffset.x > threshold) {
      triggerSwipeRight();
    }
    // SWIPE LEFT: Pedir este producto (lleva a Pantalla 5 / Pantalla 6)
    else if (dragOffset.x < -threshold) {
      triggerSwipeLeft();
    } else {
      // Snap back
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const triggerSwipeRight = () => {
    if (!currentItem) return;
    showToast('Pasando al siguiente artículo...', 'info');
    setDragOffset({ x: 400, y: 0 });
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1 < items.length ? prev + 1 : 0));
      setDragOffset({ x: 0, y: 0 });
    }, 250);
  };

  const triggerSwipeLeft = () => {
    if (!currentItem) return;
    setSelectedItem(currentItem);
    showToast('¡Seleccionaste este artículo!', 'success');
    setDragOffset({ x: -400, y: 0 });
    setTimeout(() => {
      // Direct to Product Detail (Pantalla 5) as designed
      navigate('product_detail');
      setDragOffset({ x: 0, y: 0 });
    }, 200);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Search & Filter Bar matching Screen 4 */}
      <div>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 flex items-center gap-3 bg-slate-100 rounded-2xl px-4 py-3 border border-slate-200/60">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Buscar por curso, facultad, material..."
              className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
            />
          </div>
          <button
            onClick={() => showToast('Filtros avanzados activos')}
            className="w-11 h-11 rounded-2xl bg-[#1565C0] text-white flex items-center justify-center shadow-md active:scale-95"
            aria-label="Filtros"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Pills matching Screen 4: [ ] Lista de espera, [ ] Calculadora */}
        <div className="flex items-center gap-2 mb-4 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilterWaitlist(!filterWaitlist)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterWaitlist
                ? 'bg-[#4B88E8] text-white shadow-sm'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {filterWaitlist ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            <span>Lista de espera</span>
          </button>

          <button
            onClick={() => setFilterCalculator(!filterCalculator)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterCalculator
                ? 'bg-[#4B88E8] text-white shadow-sm'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            {filterCalculator ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            <span>Calculadora</span>
          </button>
        </div>
      </div>

      {/* Stacked Card Deck Area matching Screen 4 */}
      <div className="relative flex-1 min-h-[460px] flex items-center justify-center my-2">
        
        {/* Background Stack Card (Preview of next product) */}
        {nextItem && (
          <div className="absolute w-[92%] h-[430px] rounded-[36px] bg-slate-200/90 border border-slate-300 transform scale-95 translate-y-3 shadow-md pointer-events-none opacity-60"></div>
        )}

        {/* Foreground Interactive Swipe Card */}
        {currentItem ? (
          <div
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              transform: `translate(${dragOffset.x}px, ${dragOffset.y * 0.3}px) rotate(${dragOffset.x * 0.05}deg)`,
              transition: isDragging ? 'none' : 'transform 0.35s ease-out',
            }}
            className="w-full max-w-[340px] rounded-[36px] bg-[#D4DFEC] p-5 shadow-2xl border-2 border-slate-300/80 cursor-grab active:cursor-grabbing relative flex flex-col justify-between"
          >
            {/* Gesture Feedback Badges */}
            {dragOffset.x > 40 && (
              <div className="absolute top-6 left-6 z-30 bg-emerald-600 text-white font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider shadow-lg transform -rotate-12 border border-white">
                SIGUIENTE ➔
              </div>
            )}
            {dragOffset.x < -40 && (
              <div className="absolute top-6 right-6 z-30 bg-[#1565C0] text-white font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider shadow-lg transform rotate-12 border border-white">
                ⬅ LO NECESITO
              </div>
            )}

            {/* Inner White Box for Image matching Screen 4 */}
            <div className="w-full h-52 bg-white rounded-[26px] p-3 flex items-center justify-center shadow-xs overflow-hidden mb-4 relative">
              <img
                src={currentItem.imageUrl}
                alt={currentItem.title}
                className="w-full h-full object-cover rounded-[18px]"
                draggable={false}
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSaveItem(currentItem.id);
                }}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-md active:scale-75"
              >
                <Heart
                  className={`w-5 h-5 ${
                    savedItemIds.includes(currentItem.id)
                      ? 'fill-[#FFB800] text-[#FFB800]'
                      : 'text-slate-400'
                  }`}
                />
              </button>
            </div>

            {/* Typography matching Screen 4 */}
            <div className="flex-1">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight line-clamp-1">
                {currentItem.title}
              </h2>
              <p className="text-xs text-slate-600 font-semibold mt-1">
                {currentItem.tags?.join(', ') || 'Con lista de espera, verificado PUCP'}
              </p>

              {/* Price in Blue with Troki Coin Icon matching Screen 4 */}
              <div className="flex items-center gap-2 my-2 text-[#0062BD] font-black text-2xl">
                <TrokiCoinIcon size={26} />
                <span>{currentItem.priceTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
              </div>

              {/* Description matching Screen 4 */}
              <p className="text-xs text-slate-700 leading-relaxed font-medium line-clamp-3">
                {currentItem.description}
              </p>
            </div>

            {/* Bottom Swipe Guidance Hint */}
            <div className="mt-4 pt-3 border-t border-slate-300/70 flex justify-between items-center text-[11px] font-bold text-slate-600">
              <span className="flex items-center gap-1 text-[#1565C0]">
                <ArrowLeft className="w-3.5 h-3.5 animate-pulse" /> Desliza izq: Pedir
              </span>
              <span className="flex items-center gap-1 text-slate-500">
                Desliza der: Siguiente <ArrowRight className="w-3.5 h-3.5 animate-pulse" />
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center p-8 bg-slate-100 rounded-3xl border border-slate-200">
            <Sparkles className="w-12 h-12 text-[#FFB800] mx-auto mb-2" />
            <h3 className="text-lg font-bold text-slate-800">¡Has visto todos los artículos!</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">¿Quieres volver a empezar desde el primero?</p>
            <button
              onClick={() => setCurrentIndex(0)}
              className="bg-[#1565C0] text-white text-xs font-bold px-6 py-2.5 rounded-full shadow-md"
            >
              Reiniciar Mazo
            </button>
          </div>
        )}
      </div>

      {/* Accessible Action Buttons for Desktop / Non-gesture users */}
      <div className="flex gap-3 justify-center mt-2">
        <button
          onClick={triggerSwipeLeft}
          className="flex-1 bg-gradient-to-r from-[#4B88E8] to-[#1565C0] text-white py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>¡Lo necesito!</span>
        </button>
        <button
          onClick={triggerSwipeRight}
          className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-95"
        >
          <span>Siguiente</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};
