import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import {
  TrokiCoin,
  CircularEconomyHeroIllustration,
  CategoryCircleIcon,
} from '../components/BrandAssets';
import type { CategoryCode } from '../types';

const HOME_CATEGORIES: Array<{ code: CategoryCode; label: string }> = [
  { code: 'CALCULADORAS', label: 'Calculadoras' },
  { code: 'BATAS', label: 'Batas' },
  { code: 'LIBROS', label: 'Libros' },
  { code: 'DIBUJO', label: 'Dibujo' },
  { code: 'MAQUETAS', label: 'Electrónica' },
  { code: 'ACCESORIOS', label: 'Accesorios' },
];

export const HomeScreen: React.FC = () => {
  const {
    items,
    setSelectedItem,
    navigate,
    savedItemIds,
    toggleSaveItem,
  } = useApp();
  const { availableTL } = useWallet();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAllCategories, setShowAllCategories] = useState(false);

  const visibleCategories = showAllCategories ? HOME_CATEGORIES : HOME_CATEGORIES.slice(0, 4);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 bg-white px-5 pt-5 pb-8 flex flex-col select-none">
      {/* Top Branded App Header with Official Logo, Title & Campus / Balance */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Troki PUCP" className="h-8 w-auto object-contain shrink-0" />
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-extrabold text-[#0047FF] text-[17px] tracking-tight">Troki</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#FCC015]/25 text-[#001E5A] uppercase">PUCP</span>
            </div>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">Campus San Miguel</p>
          </div>
        </div>

        {/* Live Trokilines Wallet Pill */}
        <button
          type="button"
          onClick={() => navigate('wallet')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFEFEE] hover:bg-[#E2E8F0] active:scale-95 transition shadow-2xs"
          title="Ver mi Billetera de Trokilines"
        >
          <TrokiCoin size={18} />
          <span className="text-xs font-bold text-[#001E5A]">{availableTL.toFixed(2)} TL</span>
        </button>
      </div>

      {/* Top Search Bar + Filter Button */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-[44px] rounded-[12px] bg-[#EFEFEE] px-3.5 flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-[#0047FF] fill-none stroke-current shrink-0"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar libros, calculadoras, batas, etc"
            className="w-full bg-transparent text-[14px] text-[#333333] placeholder-[#666666] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('swipe')}
          className="w-[48px] h-[44px] rounded-[12px] bg-[#4D8AF0] hover:bg-[#3B7CE8] active:scale-95 transition flex items-center justify-center shrink-0"
          aria-label="Filtrar y explorar en tarjetas"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-white fill-none" strokeWidth="1.8">
            <line x1="4" y1="8" x2="20" y2="8" />
            <circle cx="9" cy="8" r="2" fill="#4D8AF0" />
            <line x1="4" y1="15" x2="20" y2="15" />
            <circle cx="15" cy="15" r="2" fill="#4D8AF0" />
          </svg>
        </button>
      </div>

      {/* Hero Card: "Da una segunda vida" + "Haz un troki" */}
      <div
        onClick={() => navigate('swipe')}
        className="mt-4 w-full rounded-[22px] bg-[#4D8AF0] px-6 py-5 flex items-center justify-between cursor-pointer shadow-xs hover:bg-[#437EDD] transition-colors"
      >
        <div>
          <h1 className="text-[#072448] font-bold text-[28px] leading-[1.12] tracking-tight">
            Da una
            <br />
            segunda vida
          </h1>
          <p className="mt-2 text-[14.5px]">
            <span className="text-white font-medium">Haz un </span>
            <span className="text-[#FCC015] font-extrabold uppercase">troki</span>
          </p>
        </div>

        <CircularEconomyHeroIllustration className="w-[115px] h-[115px] shrink-0" />
      </div>

      {/* Carousel Dots */}
      <div className="flex items-center justify-center gap-2 mt-3">
        <span className="w-2 h-2 rounded-full bg-[#0047FF]" />
        <span className="w-2 h-2 rounded-full bg-[#D1D5DB]" />
        <span className="w-2 h-2 rounded-full bg-[#D1D5DB]" />
      </div>

      {/* Category Section */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[19px] font-bold text-[#111111]">Categorías</h2>
          <button
            type="button"
            onClick={() => setShowAllCategories(!showAllCategories)}
            className="text-[12.5px] font-semibold text-[#0047FF] hover:underline"
          >
            {showAllCategories ? 'Ver menos <' : 'Ver todas >'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {visibleCategories.map((cat) => {
            const isActive = selectedCategory === cat.code;
            return (
              <button
                key={cat.code}
                type="button"
                onClick={() => setSelectedCategory(isActive ? 'ALL' : cat.code)}
                className="flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <CategoryCircleIcon category={cat.code} active={isActive} />
                <span
                  className={`text-[11.5px] tracking-tight truncate max-w-full text-center ${
                    isActive ? 'font-bold text-[#0047FF]' : 'font-semibold text-[#111111]'
                  }`}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Catalog Grid / Best Deal */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[19px] font-bold text-[#111111]">Artículos Disponibles</h2>
          <button
            type="button"
            onClick={() => navigate('needs')}
            className="text-[12px] font-bold text-[#0047FF] underline"
          >
            Pizarrón de Necesidades →
          </button>
        </div>

        {filteredItems.length === 0 ? (
          <div className="rounded-[22px] bg-[#F5F8FF] border border-[#D5E8FF] p-6 text-center my-4">
            <p className="text-sm font-bold text-[#001E5A] mb-1">
              No hay publicaciones activas en este filtro
            </p>
            <p className="text-xs text-gray-600 mb-4">
              Sé el primero en dar una segunda vida a tus materiales universitarios.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => navigate('donate')}
                className="px-4 py-2 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
              >
                + Publicar Objeto
              </button>
              <button
                type="button"
                onClick={() => navigate('needs')}
                className="px-4 py-2 rounded-xl bg-[#FCC015] text-[#001E5A] text-xs font-bold"
              >
                Publicar Necesidad
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const isSaved = savedItemIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedItem(item);
                    navigate('product_detail');
                  }}
                  className="rounded-[20px] bg-[#EBECEB] p-3.5 flex flex-col justify-between relative cursor-pointer hover:shadow-md transition"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveItem(item.id);
                    }}
                    aria-label="Guardar artículo"
                    className="self-end p-0.5"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className={`w-5 h-5 ${
                        isSaved ? 'fill-[#FCC015]' : 'fill-[#C4C6C4]'
                      } transition-colors`}
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </button>

                  <div className="w-full aspect-square rounded-[14px] overflow-hidden bg-white my-2 shadow-2xs">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                  </div>

                  <div className="mt-1">
                    <h3 className="text-[14px] font-semibold text-[#111111] leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-[#4E6E3A] font-medium">
                      {item.category.charAt(0) + item.category.slice(1).toLowerCase()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center gap-1.5">
                      <TrokiCoin size={20} />
                      <span className="text-[13px] font-semibold text-[#111111]">
                        {item.priceTL.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedItem(item);
                        navigate('coordination');
                      }}
                      aria-label="Solicitar artículo"
                      className="w-7 h-7 rounded-full bg-[#0052CC] hover:bg-[#0047FF] text-white flex items-center justify-center shadow-xs"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4 h-4 stroke-white fill-none"
                        strokeWidth="2.8"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
