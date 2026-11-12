import React, { useState } from 'react';
import { Search, SlidersHorizontal, Heart, Plus, ChevronRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { CategoryCode, Item } from '../types';

export const HomeScreen: React.FC = () => {
  const { items, setSelectedItem, navigate, toggleSaveItem, savedItemIds } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryCode | 'ALL'>('ALL');

  const categories: Array<{ code: CategoryCode; label: string; icon: string; bg: string }> = [
    { code: 'CALCULADORAS', label: 'Calculadoras', icon: '🧮', bg: 'bg-blue-500' },
    { code: 'BATAS', label: 'Batas', icon: '🥼', bg: 'bg-emerald-500' },
    { code: 'DIBUJO', label: 'Dibujo', icon: '📐', bg: 'bg-indigo-500' },
    { code: 'LIBROS', label: 'Libros', icon: '📚', bg: 'bg-amber-500' },
    { code: 'MAQUETAS', label: 'Maquetas', icon: '✂️', bg: 'bg-rose-500' },
    { code: 'ACCESORIOS', label: 'Accesorios', icon: '🎒', bg: 'bg-cyan-500' },
  ];

  const filteredItems = items.filter((item) => {
    const matchCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCategory && matchSearch;
  });

  const handleOpenDetail = (item: Item) => {
    setSelectedItem(item);
    navigate('product_detail');
  };

  return (
    <div className="flex-1 bg-white px-5 pt-4 pb-28 select-none">
      
      {/* Top Search Bar & Filter Button matching Screen 7 */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 flex items-center gap-3 bg-slate-100 rounded-2xl px-4 py-3 border border-slate-200/60 focus-within:border-blue-500 focus-within:bg-white transition-all">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Buscar libros, batas, calculadoras..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
          />
        </div>
        <button
          onClick={() => setSelectedCategory('ALL')}
          className="w-12 h-12 rounded-2xl bg-[#4B88E8] text-white flex items-center justify-center shadow-md active:scale-90 transition-transform"
          aria-label="Filtros"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      </div>

      {/* Hero Banner matching Screen 7 */}
      <div className="relative rounded-[28px] bg-gradient-to-br from-[#4B88E8] to-[#1565C0] p-6 text-white shadow-xl overflow-hidden mb-6">
        <div className="relative z-10 max-w-[200px]">
          <h2 className="text-3xl font-black leading-tight tracking-tight drop-shadow-sm">
            Estudia,<br />
            recicla
          </h2>
          <p className="text-blue-100 text-sm font-semibold mt-1">
            Haz un <span className="underline decoration-amber-400 font-extrabold text-white">troki</span>
          </p>
        </div>

        {/* Decorative Basket / Eco Graphics */}
        <div className="absolute right-3 bottom-2 w-32 h-32 flex items-center justify-center">
          <div className="text-7xl filter drop-shadow-lg animate-float-bubble">🧺</div>
        </div>

        {/* Subtle decorative glow */}
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl"></div>
      </div>

      {/* Carousel Dots */}
      <div className="flex justify-center gap-1.5 mb-6">
        <span className="w-6 h-2 rounded-full bg-[#1565C0] transition-all"></span>
        <span className="w-2 h-2 rounded-full bg-slate-300"></span>
        <span className="w-2 h-2 rounded-full bg-slate-300"></span>
      </div>

      {/* Category Section matching Screen 7 */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">Categorías</h3>
          <button
            onClick={() => setSelectedCategory('ALL')}
            className="text-xs font-bold text-slate-500 hover:text-blue-600 flex items-center gap-0.5"
          >
            Ver todas <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Horizontal Category Circles */}
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.code;
            return (
              <button
                key={cat.code}
                onClick={() => setSelectedCategory(isSelected ? 'ALL' : cat.code)}
                className="flex flex-col items-center shrink-0 group active:scale-95 transition-transform"
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl shadow-md transition-all ${
                    isSelected
                      ? 'ring-4 ring-[#FFB800] ring-offset-2 scale-105'
                      : 'hover:scale-105'
                  } ${cat.bg}`}
                >
                  {cat.icon}
                </div>
                <span className={`text-[11px] mt-2 font-bold max-w-[68px] text-center truncate ${
                  isSelected ? 'text-[#1565C0]' : 'text-slate-700'
                }`}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* "Best Deal" / Academic Items Grid matching Screen 7 */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Ofertas académicas</span>
            <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
              Puntos PUCP
            </span>
          </h3>
          <button
            onClick={() => navigate('saved_items')}
            className="text-xs font-bold text-[#1565C0] hover:underline"
          >
            Guardados ({savedItemIds.length})
          </button>
        </div>

        {filteredItems.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-3xl p-8 text-center text-slate-500 my-4">
            <p className="text-sm font-semibold">No se encontraron artículos en esta categoría.</p>
            <button
              onClick={() => setSelectedCategory('ALL')}
              className="mt-3 text-xs font-bold text-blue-600 underline"
            >
              Mostrar todas las categorías
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredItems.map((item) => {
              const isSaved = savedItemIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => handleOpenDetail(item)}
                  className="bg-slate-100 hover:bg-slate-200/80 rounded-[28px] p-3.5 relative flex flex-col justify-between transition-all duration-200 shadow-sm hover:shadow-md cursor-pointer group active:scale-[0.98]"
                >
                  {/* Top Heart Icon matching Screen 7 */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveItem(item.id);
                    }}
                    className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/80 backdrop-blur-xs flex items-center justify-center shadow-xs transition-transform active:scale-80"
                    aria-label="Guardar en favoritos"
                  >
                    <Heart
                      className={`w-4 h-4 transition-colors ${
                        isSaved ? 'fill-[#FFB800] text-[#FFB800]' : 'text-slate-400'
                      }`}
                    />
                  </button>

                  {/* Thumbnail Picture */}
                  <div className="w-full h-32 rounded-2xl overflow-hidden bg-white mb-3 shadow-inner">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>

                  {/* Content */}
                  <div>
                    <h4 className="text-[14px] font-bold text-slate-900 line-clamp-1 leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-[11px] font-medium text-slate-500 capitalize">
                      {item.category.toLowerCase()}
                    </p>
                  </div>

                  {/* Price and Blue Plus Button matching Screen 7 */}
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60">
                    <div className="flex items-center gap-1.5 font-black text-slate-900 text-sm">
                      <TrokiCoinIcon size={18} />
                      <span>{item.priceTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetail(item);
                      }}
                      className="w-7 h-7 rounded-full bg-[#1565C0] hover:bg-[#0D47A1] text-white flex items-center justify-center shadow-sm transition-transform active:scale-90"
                      aria-label="Ver detalles"
                    >
                      <Plus className="w-4 h-4" />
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
