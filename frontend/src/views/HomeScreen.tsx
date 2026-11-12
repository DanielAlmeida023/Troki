import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  TrokiCoin,
  HeroBasketIllustration,
  CategoryCircleIcon,
} from '../components/BrandAssets';
import type { CategoryCode } from '../types';

const HOME_CATEGORIES: Array<{ code: CategoryCode; label: string }> = [
  { code: 'CALCULADORAS', label: 'Calculadoras' },
  { code: 'BATAS', label: 'Batas' },
  { code: 'MAQUETAS', label: 'Electronica' },
  { code: 'LIBROS', label: 'Libros' },
  { code: 'DIBUJO', label: 'Dibujo' },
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
    <div className="flex-1 bg-white px-5 pt-6 pb-8 flex flex-col select-none">
      {/* Top Search Bar + Filter Button matching Screen 7 */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-[44px] rounded-[12px] bg-[#EFEFEE] px-3.5 flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-[#6B8E4E] fill-none stroke-current shrink-0"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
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

      {/* Hero Card matching Screen 7 */}
      <div
        onClick={() => navigate('swipe')}
        className="mt-4 w-full rounded-[22px] bg-[#4D8AF0] px-6 py-5 flex items-center justify-between cursor-pointer shadow-xs"
      >
        <div>
          <h1 className="text-[#072448] font-bold text-[29px] leading-[1.14] tracking-tight">
            Estudia,
            <br />
            recicla
          </h1>
          <p className="mt-2 text-[14.5px]">
            <span className="text-white font-normal">Haz un </span>
            <span className="text-[#072448] font-medium">troki</span>
          </p>
        </div>

        <HeroBasketIllustration className="w-[130px] h-[112px] shrink-0" />
      </div>

      {/* Carousel Dots matching Screen 7 */}
      <div className="flex items-center justify-center gap-2.5 mt-3">
        <span className="w-2 h-2 rounded-full bg-[#EBEBEB]" />
        <span className="w-2 h-2 rounded-full bg-[#CCCCCC]" />
        <span className="w-2 h-2 rounded-full bg-[#EBEBEB]" />
      </div>

      {/* Category Section matching Screen 7 */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[20px] font-bold text-[#111111]">Category</h2>
          <button
            type="button"
            onClick={() => setShowAllCategories(!showAllCategories)}
            className="text-[12.5px] font-semibold text-[#666666] hover:text-[#0047FF]"
          >
            {showAllCategories ? 'Ver menos <' : 'See All >'}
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
                className="flex flex-col items-center gap-2 focus:outline-none"
              >
                <CategoryCircleIcon category={cat.code} active={isActive} />
                <span
                  className={`text-[12px] tracking-tight ${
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

      {/* Best Deal Product Grid matching Screen 7 */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[20px] font-bold text-[#111111]">Best Deal</h2>
          <button
            type="button"
            onClick={() => navigate('needs')}
            className="text-[12px] font-bold text-[#0047FF] underline"
          >
            Pizarrón de Necesidades →
          </button>
        </div>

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
                {/* Top-Right Heart Icon matching Screen 7 */}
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

                {/* Product Image */}
                <div className="w-full aspect-square rounded-[14px] overflow-hidden bg-white my-2 shadow-2xs">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                </div>

                {/* Title & Category Subtitle matching Screen 7 */}
                <div className="mt-1">
                  <h3 className="text-[15px] font-semibold text-[#111111] leading-snug line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="text-[11.5px] text-[#4E6E3A] font-medium">
                    {item.category.charAt(0) + item.category.slice(1).toLowerCase()}
                  </p>
                </div>

                {/* Bottom Price + Blue Plus Button matching Screen 7 */}
                <div className="flex items-center justify-between mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <TrokiCoin size={22} />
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
      </div>
    </div>
  );
};
