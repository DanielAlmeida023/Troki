import React, { useState } from 'react';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, X, Sparkles, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoin } from '../components/BrandAssets';
import { ItemImage } from '../components/common/ItemImage';
import { formatCategory, formatCondition, formatSafePoint } from '../utils/formatters';

export const SwipeScreen: React.FC = () => {
  const { items, setSelectedItem, navigate, showToast } = useApp();
  const { user } = useAuth();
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
    // Exclude own items from discovery swipe
    if (user && item.sellerId === user.id) return false;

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

  // Swipe Direction:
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

  // Optimized Gesture Handling via Pointer Events & Pointer Capture
  // Prevents cards from getting stuck mid-drag when cursor leaves the element or window
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setTouchStartX(e.clientX);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touchStartX === null) return;
    setDragX(e.clientX - touchStartX);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touchStartX === null) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    if (dragX < -65) {
      handleSwipeLeftNextCard();
    } else if (dragX > 65) {
      handleSwipeRightRequestCurrent();
    } else {
      setDragX(0);
    }
    setTouchStartX(null);
  };

  const onPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    setDragX(0);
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
    <div className="flex-1 bg-white px-4 pt-3 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] flex flex-col select-none overflow-hidden h-full">
      {/* Top Search Input */}
      <div className="w-full">
        <div className="w-full min-h-[44px] h-11 rounded-full border border-gray-300 bg-white px-3.5 flex items-center gap-2.5 shadow-sm focus-within:border-[#0047FF]">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentIndex(0);
            }}
            placeholder="Buscar por título, autor o especificaciones..."
            className="w-full bg-transparent text-[13px] text-gray-800 placeholder-gray-400 focus:outline-none min-h-[40px]"
          />
        </div>
      </div>

      {/* Multi-Criteria Filter Bar */}
      <div className="flex items-center gap-2 mt-2.5 overflow-x-auto no-scrollbar pb-1">
        {/* Filter Sliders Dialog Button */}
        <button
          type="button"
          onClick={() => setShowFilterModal(true)}
          className="min-w-[42px] min-h-[42px] w-[42px] h-[42px] rounded-xl bg-[#0047FF] text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition"
          aria-label="Abrir filtros multicriterio"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        {/* Quick Filter: Me alcanza con mis Trokilines */}
        <button
          type="button"
          onClick={() => {
            setAffordableOnly(!affordableOnly);
            setCurrentIndex(0);
          }}
          className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 shrink-0 text-xs font-bold transition border ${
            affordableOnly
              ? 'bg-[#0047FF] text-white border-[#0047FF]'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <span>Me alcanza ({availableTL.toFixed(0)} TL)</span>
        </button>

        {/* Quick Filter: Donación Solidaria 0 TL */}
        <button
          type="button"
          onClick={() => {
            setSolidarityOnly(!solidarityOnly);
            setCurrentIndex(0);
          }}
          className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 shrink-0 text-xs font-bold transition border ${
            solidarityOnly
              ? 'bg-[#FCC015] text-[#001E5A] border-[#FCC015]'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Donación Solidaria (0 TL)</span>
        </button>

        {/* Category Filter Chips (Sanitized) */}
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
              className={`min-h-[42px] px-3.5 rounded-xl shrink-0 text-xs font-bold transition border ${
                isActive
                  ? 'bg-[#0047FF] text-white border-[#0047FF]'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              <span>{formatCategory(cat)}</span>
            </button>
          );
        })}
      </div>

      {/* Stacked Card Deck */}
      <div className="relative flex-1 flex flex-col justify-center items-center my-auto px-2 min-h-0 pt-2 pb-1">
        {currentItem ? (
          <div className="relative w-full max-w-[370px] flex-1 max-h-[520px] flex flex-col">
            {/* Back Card 2 */}
            <div className="absolute top-[-8px] right-[-8px] w-[95%] h-full rounded-[26px] bg-[#ECEEEF] pointer-events-none" />

            {/* Back Card 1 */}
            <div className="absolute top-[-4px] right-[-4px] w-[97%] h-full rounded-[26px] bg-[#D5E8FF] pointer-events-none" />

            {/* Foreground Card with Robust Pointer Events & Pointer Capture */}
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              style={{
                transform: `translateX(${dragX}px) rotate(${dragX * 0.035}deg)`,
                transition: touchStartX === null ? 'transform 0.25s ease-out' : 'none',
              }}
              className="relative z-10 w-full h-full rounded-[26px] bg-[#CBD2D9] p-4 flex flex-col justify-between shadow-md cursor-grab active:cursor-grabbing touch-none select-none"
            >
              {/* Card Index Badge at Top Right */}
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10.5px] font-bold backdrop-blur-sm z-30 pointer-events-none">
                {safeIndex + 1} de {filteredItems.length}
              </div>

              <div>
                {/* Product Photo inside Card */}
                <div
                  onClick={handleSwipeRightRequestCurrent}
                  className="w-full bg-white rounded-[20px] p-2.5 mb-2 shadow-sm flex items-center justify-center cursor-pointer hover:opacity-95 transition"
                >
                  <div className="w-full aspect-[1.4/1] max-h-[175px] rounded-[14px] overflow-hidden bg-slate-100 flex items-center justify-center">
                    <ItemImage
                      src={currentItem.imageUrl}
                      alt={currentItem.title}
                      category={currentItem.category}
                      iconSize={40}
                    />
                  </div>
                </div>

                {/* Title & Metadata */}
                <h2 className="text-[20px] font-bold text-[#1E242B] leading-tight line-clamp-1">
                  {currentItem.title}
                </h2>
                <p className="text-[11px] text-[#555555] mt-0.5">
                  Punto: {formatSafePoint(currentItem.preferredSafePoint)} · {formatCondition(currentItem.condition)} · {formatCategory(currentItem.category)}
                </p>

                {/* Price in Trokilines */}
                <div className="flex items-center gap-2 my-1.5">
                  <TrokiCoin size={26} />
                  <span className="text-[#006699] font-bold text-[22px] leading-none tracking-tight">
                    {currentItem.priceTL.toFixed(2).replace('.', ',')}
                  </span>
                  {currentItem.isSolidarityDonation && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FCC015] text-[#001E5A] text-[10px] font-bold">
                      Cachimbos (0 TL)
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-[#4A4A4A] text-[13px] leading-snug line-clamp-2 mt-0.5">
                  {currentItem.description}
                </p>
              </div>

              {/* Footer Controls: Left = Siguiente, Right = Lo necesito */}
              <div className="pt-3 pb-0.5 flex items-center justify-between gap-4 w-full">
                <button
                  type="button"
                  onClick={handleSwipeLeftNextCard}
                  className="flex-1 min-h-[44px] h-11 rounded-2xl bg-white hover:bg-slate-50 active:scale-95 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition border border-slate-200"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.4]" />
                  <span>Siguiente</span>
                </button>

                <button
                  type="button"
                  onClick={handleSwipeRightRequestCurrent}
                  className="flex-1 min-h-[44px] h-11 rounded-2xl bg-[#0047FF] hover:bg-[#0039CC] active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <span>Lo necesito</span>
                  <ChevronRight className="w-4 h-4 stroke-[2.4]" />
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
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold inline-flex items-center gap-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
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
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition"
                aria-label="Cerrar modal"
              >
                <X className="w-5 h-5" />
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
                  className="w-full min-h-[44px] h-11 px-3 rounded-xl border border-gray-300 text-xs bg-white text-gray-800"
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
                  className="w-full min-h-[44px] h-11 px-3 rounded-xl border border-gray-300 text-xs bg-white text-gray-800"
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
                  className="w-full min-h-[44px] h-11 px-3 rounded-xl border border-gray-300 text-xs bg-white text-gray-800"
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
                <label className="min-h-[44px] flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={affordableOnly}
                    onChange={(e) => setAffordableOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0047FF]"
                  />
                  <span className="text-xs text-gray-700">
                    Solo lo que me alcanza con mis Trokilines ({availableTL.toFixed(0)} TL)
                  </span>
                </label>
                <label className="min-h-[44px] flex items-center gap-2 cursor-pointer select-none">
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
                className="flex-1 min-h-[44px] h-11 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 min-h-[44px] h-11 rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold transition"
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
