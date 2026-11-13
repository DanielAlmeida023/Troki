import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoin } from '../components/BrandAssets';
import type { CategoryCode, ItemCondition } from '../types';

export const SwipeScreen: React.FC = () => {
  const { items, setSelectedItem, navigate, showToast } = useApp();
  const { availableTL } = useWallet();

  // Search & Filters according to RF-SRCH-001..006
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [affordableOnly, setAffordableOnly] = useState<boolean>(false);
  const [solidarityOnly, setSolidarityOnly] = useState<boolean>(false);
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [safePointFilter, setSafePointFilter] = useState<string>('ALL');
  const [showFilterModal, setShowFilterModal] = useState<boolean>(false);

  // Deck navigation
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesAffordable = !affordableOnly || item.priceTL <= availableTL;
    const matchesSolidarity = !solidarityOnly || item.isSolidarityDonation;
    const matchesCondition = conditionFilter === 'ALL' || item.condition === conditionFilter;
    const matchesSafePoint = safePointFilter === 'ALL' || item.preferredSafePoint === safePointFilter;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesAffordable &&
      matchesSolidarity &&
      matchesCondition &&
      matchesSafePoint
    );
  });

  const safeIndex = filteredItems.length > 0 ? currentIndex % filteredItems.length : 0;
  const currentItem = filteredItems[safeIndex] || null;

  // New Swipe Direction requested by user:
  // Swipe Left (< -65) -> Pasar al SIGUIENTE producto
  // Swipe Right (> 65) -> ABRIR tarjeta actual para pedirla
  const handleSwipeLeftNextCard = () => {
    if (filteredItems.length === 0) return;
    setDragX(0);
    setCurrentIndex((prev) => (prev + 1) % filteredItems.length);
  };

  const handleSwipeRightRequestCurrent = () => {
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
    if (dragX < -65) {
      handleSwipeLeftNextCard();
    } else if (dragX > 65) {
      handleSwipeRightRequestCurrent();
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
    if (dragX < -65) {
      handleSwipeLeftNextCard();
    } else if (dragX > 65) {
      handleSwipeRightRequestCurrent();
    } else {
      setDragX(0);
    }
    setTouchStartX(null);
  };

  const resetFilters = () => {
    setSelectedCategory('ALL');
    setAffordableOnly(false);
    setSolidarityOnly(false);
    setConditionFilter('ALL');
    setSafePointFilter('ALL');
    setSearchQuery('');
    setCurrentIndex(0);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-5 pb-6 flex flex-col select-none overflow-hidden">
      {/* Top Search Input */}
      <div className="w-full px-2">
        <div className="w-full h-[46px] rounded-full border border-gray-300 bg-white px-4 flex items-center gap-3 shadow-2xs">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 text-gray-400 shrink-0 fill-none stroke-current"
            strokeWidth="2"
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
            placeholder="Buscar por título, autor o especificaciones..."
            className="w-full bg-transparent text-[14px] text-gray-800 placeholder-gray-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Professional Multi-Criteria Filter Bar (SRS RF-SRCH-001..006) */}
      <div className="flex items-center gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
        {/* Filter Sliders Dialog Button */}
        <button
          type="button"
          onClick={() => setShowFilterModal(true)}
          className="w-[42px] h-[36px] rounded-xl bg-[#0047FF] text-white flex items-center justify-center shrink-0 shadow-2xs active:scale-95 transition"
          aria-label="Abrir filtros multicriterio"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-white fill-none" strokeWidth="2">
            <line x1="4" y1="7" x2="20" y2="7" />
            <circle cx="9" cy="7" r="2.5" fill="#0047FF" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <circle cx="15" cy="12" r="2.5" fill="#0047FF" />
            <line x1="4" y1="17" x2="20" y2="17" />
            <circle cx="10" cy="17" r="2.5" fill="#0047FF" />
          </svg>
        </button>

        {/* Quick Filter: Me alcanza con mi saldo (RF-SRCH-003) */}
        <button
          type="button"
          onClick={() => {
            setAffordableOnly(!affordableOnly);
            setCurrentIndex(0);
          }}
          className={`h-[36px] px-3.5 rounded-xl flex items-center gap-1.5 shrink-0 text-xs font-bold transition border ${
            affordableOnly
              ? 'bg-[#0047FF] text-white border-[#0047FF]'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <span>Me alcanza ({availableTL.toFixed(0)} TL)</span>
        </button>

        {/* Quick Filter: Donación Solidaria 0 TL (RF-SRCH-006) */}
        <button
          type="button"
          onClick={() => {
            setSolidarityOnly(!solidarityOnly);
            setCurrentIndex(0);
          }}
          className={`h-[36px] px-3.5 rounded-xl flex items-center gap-1.5 shrink-0 text-xs font-bold transition border ${
            solidarityOnly
              ? 'bg-[#FCC015] text-[#001E5A] border-[#FCC015]'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <span>Donación Solidaria (0 TL)</span>
        </button>

        {/* Category Filter Chips */}
        {['CALCULADORAS', 'BATAS', 'LIBROS', 'DIBUJO', 'MAQUETAS', 'ACCESORIOS'].map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(isActive ? 'ALL' : cat);
                setCurrentIndex(0);
              }}
              className={`h-[36px] px-3.5 rounded-xl shrink-0 text-xs font-bold transition border ${
                isActive
                  ? 'bg-[#0047FF] text-white border-[#0047FF]'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Stacked Card Deck */}
      <div className="relative flex-1 flex flex-col justify-center items-center mt-1 mb-1 px-3 min-h-0">
        {currentItem ? (
          <div className="relative w-full max-w-[340px] flex-1 max-h-[465px] flex flex-col">
            {/* Back Card 2 */}
            <div className="absolute top-[-10px] right-[-10px] w-[94%] h-full rounded-[26px] bg-[#ECEEEF] pointer-events-none" />

            {/* Back Card 1 */}
            <div className="absolute top-[-5px] right-[-5px] w-[97%] h-full rounded-[26px] bg-[#D5E8FF] pointer-events-none" />

            {/* Foreground Card */}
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
              className="relative z-10 w-full h-full rounded-[26px] bg-[#CBD2D9] p-4 flex flex-col justify-between shadow-md cursor-grab active:cursor-grabbing"
            >
              {/* Card Index Badge at Top Right */}
              <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[10.5px] font-bold backdrop-blur-xs z-30 pointer-events-none">
                {safeIndex + 1} de {filteredItems.length}
              </div>

              <div>
                {/* Product Photo inside Card */}
                <div
                  onClick={handleSwipeRightRequestCurrent}
                  className="w-full bg-white rounded-[20px] p-2.5 mb-2 shadow-2xs flex items-center justify-center cursor-pointer"
                >
                  <div className="w-full aspect-[1.4/1] max-h-[175px] rounded-[14px] overflow-hidden bg-slate-100 flex items-center justify-center">
                    <img
                      src={currentItem.imageUrl}
                      alt={currentItem.title}
                      className="w-full h-full object-cover select-none pointer-events-none"
                      draggable={false}
                    />
                  </div>
                </div>

                {/* Title & Metadata */}
                <h2 className="text-[20px] font-bold text-[#1E242B] leading-tight line-clamp-1">
                  {currentItem.title}
                </h2>
                <p className="text-[11px] text-[#555555] mt-0.5">
                  Punto: {currentItem.preferredSafePoint} · {currentItem.condition.toLowerCase()} · {currentItem.category.toLowerCase()}
                </p>

                {/* Price */}
                <div className="flex items-center gap-2 my-1.5">
                  <TrokiCoin size={26} />
                  <span className="text-[#006699] font-bold text-[22px] leading-none tracking-tight">
                    {currentItem.priceTL.toFixed(2).replace('.', ',')}
                  </span>
                  {currentItem.isSolidarityDonation && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FCC015] text-[#001E5A] text-[9.5px] font-bold">
                      Cachimbos
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-[#4A4A4A] text-[13px] leading-snug line-clamp-2 mt-0.5">
                  {currentItem.description}
                </p>
              </div>

              {/* Footer Controls: Left = Siguiente, Right = Lo necesito with clear, ample spacing */}
              <div className="pt-3 pb-0.5 flex items-center justify-between gap-4 w-full">
                <button
                  type="button"
                  onClick={handleSwipeLeftNextCard}
                  className="flex-1 h-11 rounded-2xl bg-white hover:bg-slate-50 active:scale-95 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition border border-slate-200"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 stroke-current fill-none stroke-[2.4]"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 19l-7-7 7-7" />
                  </svg>
                  <span>Siguiente</span>
                </button>

                <button
                  type="button"
                  onClick={handleSwipeRightRequestCurrent}
                  className="flex-1 h-11 rounded-2xl bg-[#0047FF] hover:bg-[#0039CC] active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <span>Lo necesito</span>
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 stroke-current fill-none stroke-[2.4]"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 px-6 bg-white rounded-3xl border border-gray-200 w-full max-w-[325px]">
            <p className="text-sm font-bold text-gray-800 mb-1">
              No se encontraron artículos con esos filtros
            </p>
            <p className="text-xs text-gray-500 mb-4">
              Intenta restablecer los filtros o publicar un artículo nuevo.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2 rounded-full bg-[#0047FF] text-white text-xs font-bold"
            >
              Restablecer Filtros
            </button>
          </div>
        )}
      </div>

      {/* Advanced Multi-Criteria Filter Modal (RF-SRCH-002) */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                Filtros Multicriterio (Catálogo PUCP)
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 text-sm font-bold"
              >
                ×
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Categoría
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="ALL">Todas las categorías</option>
                  <option value="CALCULADORAS">Calculadoras</option>
                  <option value="BATAS">Batas</option>
                  <option value="LIBROS">Libros</option>
                  <option value="DIBUJO">Dibujo técnico</option>
                  <option value="MAQUETAS">Electrónica / Maquetas</option>
                  <option value="ACCESORIOS">Accesorios</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Estado Físico
                </label>
                <select
                  value={conditionFilter}
                  onChange={(e) => setConditionFilter(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="ALL">Cualquier estado</option>
                  <option value="EXCELENTE">Excelente (100% como nuevo)</option>
                  <option value="BUENO">Bueno (mínimas marcas)</option>
                  <option value="FUNCIONAL">Funcional (desgaste estético)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Punto Seguro PUCP
                </label>
                <select
                  value={safePointFilter}
                  onChange={(e) => setSafePointFilter(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="ALL">Cualquier punto seguro</option>
                  <option value="CIA">CIA - Complejo Innovación Académica</option>
                  <option value="TINKUY">Tinkuy - Patio de Comidas</option>
                  <option value="BIBLIOTECA_CENTRAL">Biblioteca Central</option>
                  <option value="MAC_GREGOR">Complejo Mac Gregor</option>
                  <option value="PABELLON_Z">Pabellón Z (EEGGCC)</option>
                  <option value="COMEDOR_CENTRAL">Comedor Central</option>
                </select>
              </div>

              <div className="pt-1 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={affordableOnly}
                    onChange={(e) => setAffordableOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0047FF]"
                  />
                  <span className="text-xs text-gray-700">
                    Solo lo que me alcanza con mi saldo ({availableTL.toFixed(0)} TL)
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={solidarityOnly}
                    onChange={(e) => setSolidarityOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0047FF]"
                  />
                  <span className="text-xs text-gray-700">
                    Solo Donaciones Solidarias (0 TL)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 h-10 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 h-10 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
