import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TrokiCoin } from '../components/BrandAssets';
import type { CategoryCode } from '../types';

const CATEGORY_LABELS: Record<CategoryCode, string> = {
  CALCULADORAS: 'Calculadora',
  BATAS: 'Bata',
  LIBROS: 'Libro',
  DIBUJO: 'Dibujo',
  MAQUETAS: 'Electrónica',
  ACCESORIOS: 'Accesorio',
};

export const SwipeScreen: React.FC = () => {
  const { items, setSelectedItem, navigate, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [waitlistFilter, setWaitlistFilter] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const safeIndex = filteredItems.length > 0 ? currentIndex % filteredItems.length : 0;
  const currentItem = filteredItems[safeIndex] || null;

  // User instruction:
  // "deslizando a la derecha salgan otros productos (1 por 1 en tarjetas)
  //  y deslizando a la izquierda salga para ya pedir el producto de la tarjeta actual"
  const handleSwipeRightNextCard = () => {
    if (filteredItems.length === 0) return;
    setDragX(0);
    setCurrentIndex((prev) => (prev + 1) % filteredItems.length);
  };

  const handleSwipeLeftRequestCurrent = () => {
    if (!currentItem) return;
    setDragX(0);
    setSelectedItem(currentItem);
    showToast(`Seleccionado: ${currentItem.title}`, 'info');
    navigate('product_detail');
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0]!.clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    setDragX(e.touches[0]!.clientX - touchStartX);
  };

  const onTouchEnd = () => {
    if (dragX > 65) {
      handleSwipeRightNextCard();
    } else if (dragX < -65) {
      handleSwipeLeftRequestCurrent();
    } else {
      setDragX(0);
    }
    setTouchStartX(null);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    setTouchStartX(e.clientX);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (touchStartX === null) return;
    setDragX(e.clientX - touchStartX);
  };

  const onMouseUp = () => {
    if (touchStartX === null) return;
    if (dragX > 65) {
      handleSwipeRightNextCard();
    } else if (dragX < -65) {
      handleSwipeLeftRequestCurrent();
    } else {
      setDragX(0);
    }
    setTouchStartX(null);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-5 pb-6 flex flex-col select-none overflow-hidden">
      {/* Top Search Input Pill matching Screen 4 */}
      <div className="w-full px-3">
        <div className="w-full h-[46px] rounded-full border border-gray-300 bg-white px-4 flex items-center gap-3 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 text-gray-500 shrink-0 fill-none stroke-current"
            strokeWidth="1.8"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentIndex(0);
            }}
            placeholder="Calculadora, Bata, Libro, etc"
            className="w-full bg-transparent text-[14px] text-gray-800 placeholder-gray-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Row matching Screen 4 */}
      <div className="flex items-center gap-2.5 mt-3 overflow-x-auto no-scrollbar pb-1">
        {/* Circular Royal Blue Sliders Button */}
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            setWaitlistFilter(false);
            setSearchQuery('');
          }}
          className="w-[44px] h-[44px] rounded-full bg-[#0047FF] text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition"
          aria-label="Reiniciar filtros"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-white fill-none" strokeWidth="2">
            <line x1="4" y1="7" x2="20" y2="7" />
            <circle cx="9" cy="7" r="2" fill="#0047FF" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <circle cx="15" cy="12" r="2" fill="#0047FF" />
            <line x1="4" y1="17" x2="20" y2="17" />
            <circle cx="10" cy="17" r="2" fill="#0047FF" />
          </svg>
        </button>

        {/* Rectangular Blue Filter Chips with Checkbox Square matching Screen 4 */}
        <button
          type="button"
          onClick={() => setWaitlistFilter(!waitlistFilter)}
          className={`h-[34px] px-3.5 flex items-center gap-2.5 shrink-0 text-white text-[12.5px] font-bold transition ${
            waitlistFilter ? 'bg-[#0047FF]' : 'bg-[#4B8BF5]'
          }`}
        >
          <span
            className={`w-3.5 h-3.5 border-2 border-white inline-block ${
              waitlistFilter ? 'bg-white' : 'bg-transparent'
            }`}
          />
          <span>Lista de espera</span>
        </button>

        {(['CALCULADORAS', 'BATAS', 'LIBROS', 'DIBUJO', 'MAQUETAS', 'ACCESORIOS'] as CategoryCode[]).map(
          (cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(isActive ? 'ALL' : cat);
                  setCurrentIndex(0);
                }}
                className={`h-[34px] px-3.5 flex items-center gap-2.5 shrink-0 text-white text-[12.5px] font-bold transition ${
                  isActive ? 'bg-[#0047FF]' : 'bg-[#4B8BF5]'
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 border-2 border-white inline-block ${
                    isActive ? 'bg-white' : 'bg-transparent'
                  }`}
                />
                <span>{CATEGORY_LABELS[cat]}</span>
              </button>
            );
          },
        )}
      </div>

      {/* Stacked Card Deck matching Screen 4 */}
      <div className="relative flex-1 flex flex-col justify-center items-center mt-4 mb-2 px-3">
        {currentItem ? (
          <div className="relative w-full max-w-[325px] h-[545px]">
            {/* Back Card 2 (Light Gray Peeking Top-Right) */}
            <div className="absolute top-[-18px] right-[-18px] w-[92%] h-[420px] rounded-[26px] bg-[#ECEEEF] pointer-events-none" />

            {/* Back Card 1 (Soft Sky Blue Peeking Top-Right) */}
            <div className="absolute top-[-10px] right-[-12px] w-[95%] h-[430px] rounded-[26px] bg-[#D5E8FF] pointer-events-none" />

            {/* Active Foreground Card matching Screen 4 (#CBD2D9) */}
            <div
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              style={{
                transform: `translateX(${dragX}px) rotate(${dragX * 0.035}deg)`,
                transition: touchStartX === null ? 'transform 0.25s ease-out' : 'none',
              }}
              className="relative z-10 w-full h-full rounded-[26px] bg-[#CBD2D9] p-5 flex flex-col shadow-md cursor-grab active:cursor-grabbing"
            >
              {/* White Rounded Photo Frame inside Card */}
              <div
                onClick={handleSwipeLeftRequestCurrent}
                className="w-full bg-white rounded-[22px] p-4 mb-3.5 shadow-xs flex items-center justify-center cursor-pointer"
              >
                <div className="w-full aspect-[1.08/1] rounded-[14px] overflow-hidden bg-[#0088CC]">
                  <img
                    src={currentItem.imageUrl}
                    alt={currentItem.title}
                    className="w-full h-full object-cover select-none pointer-events-none"
                    draggable={false}
                  />
                </div>
              </div>

              {/* Product Title & Subtitle matching Screen 4 */}
              <h2 className="text-[25px] font-normal text-[#1E242B] leading-tight line-clamp-1">
                {currentItem.title}
              </h2>
              <p className="text-[11.5px] text-[#687078] mt-0.5">
                Con lista de espera, {CATEGORY_LABELS[currentItem.category].toLowerCase()},{' '}
                {currentItem.condition.toLowerCase()}
              </p>

              {/* Official Troki Coin Emblem + Price matching Screen 4 */}
              <div className="flex items-center gap-2.5 my-2">
                <TrokiCoin size={36} />
                <span className="text-[#006699] font-bold text-[28px] leading-none tracking-tight">
                  {currentItem.priceTL.toFixed(2).replace('.', ',')}
                </span>
              </div>

              {/* Description Text matching Screen 4 */}
              <p className="text-[#4A4A4A] text-[17px] leading-[1.35] line-clamp-3 mt-1">
                {currentItem.description}
              </p>

              {/* Interactive Gesture Controls Footer inside Card */}
              <div className="mt-auto pt-2 flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                <button
                  type="button"
                  onClick={handleSwipeLeftRequestCurrent}
                  className="px-3 py-1.5 rounded-full bg-white/80 hover:bg-white text-[#0047FF] font-bold shadow-2xs transition"
                >
                  ← Desliza izq: Pedir ahora
                </button>
                <span className="text-[10px] text-[#475569]">
                  {safeIndex + 1}/{filteredItems.length}
                </span>
                <button
                  type="button"
                  onClick={handleSwipeRightNextCard}
                  className="px-3 py-1.5 rounded-full bg-white/80 hover:bg-white text-[#1E293B] font-bold shadow-2xs transition"
                >
                  Desliza der: Siguiente →
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 px-6">
            <p className="text-base font-bold text-gray-700">
              No se encontraron artículos con ese filtro
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold"
            >
              Ver todos los artículos
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
