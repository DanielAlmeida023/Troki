import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import {
  TrokiCoin,
  CircularEconomyHeroIllustration,
  CategoryCircleIcon,
} from '../components/BrandAssets';
import { Search, SlidersHorizontal, Heart, Plus, Gift, Sparkles } from 'lucide-react';
import { ItemImage } from '../components/common/ItemImage';
import { api } from '../services/api';
import type { Item, CategoryCode } from '../types';
import { formatCategory } from '../utils/formatters';

const PAGE_SIZE = 10;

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
  const { user } = useAuth();
  const { availableTL } = useWallet();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [onlySolidarity, setOnlySolidarity] = useState<boolean>(false);

  const [page, setPage] = useState(1);
  const [pageItems, setPageItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoadingItems, setIsLoadingItems] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useEffect(() => {
    let cancelled = false;
    setIsLoadingItems(true);
    setError(false);
    const timer = setTimeout(() => {
      api.fetchCatalogPage({page, pageSize: PAGE_SIZE, q: searchQuery, category: selectedCategory, onlySolidarity})
        .then(result => {
          if (cancelled) return;
          const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
          if (page > lastPage) { setPage(lastPage); return; }
          setPageItems(result.data);
          setTotal(result.total);
        })
        .catch(() => { if (!cancelled) setError(true); })
        .finally(() => { if (!cancelled) setIsLoadingItems(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [page, searchQuery, selectedCategory, onlySolidarity, user?.id, items, retry]);

  const changePage = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const visibleCategories = showAllCategories ? HOME_CATEGORIES : HOME_CATEGORIES.slice(0, 4);


  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3.5 pb-3 flex flex-col select-none">
      {/* Top Branded App Header with Official Logo, Title & Campus / Balance */}
      <div className="flex items-center justify-between mb-3">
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
          className="min-h-[44px] min-w-[44px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFEFEE] hover:bg-[#E2E8F0] active:scale-95 transition shadow-sm"
          title="Mis Trokilines"
          aria-label="Ver mis Trokilines disponibles"
        >
          <TrokiCoin size={20} />
          <span className="text-xs font-bold text-[#001E5A]">{availableTL.toFixed(2)} TL</span>
        </button>
      </div>

      {/* Top Search Bar + Filter Button */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-[46px] rounded-[14px] bg-[#EFEFEE] px-3.5 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[#0047FF] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            placeholder="Buscar libros, calculadoras, batas, etc"
            className="w-full bg-transparent text-[14px] text-[#333333] placeholder-[#666666] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => navigate('swipe')}
          className="w-[48px] h-[46px] rounded-[14px] bg-[#4D8AF0] hover:bg-[#3B7CE8] active:scale-95 transition flex items-center justify-center shrink-0"
          aria-label="Explorar en tarjetas interactivas"
        >
          <SlidersHorizontal className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Hero Card: "Da una segunda vida" + "Haz un troki" */}
      <div
        onClick={() => navigate('swipe')}
        className="mt-4 w-full rounded-[22px] bg-[#4D8AF0] px-6 py-5 flex items-center justify-between cursor-pointer shadow-sm hover:bg-[#437EDD] transition-colors"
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

      {/* Category Section */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[19px] font-bold text-[#111111]">Categorías</h2>
          <button
            type="button"
            onClick={() => setShowAllCategories(!showAllCategories)}
            className="text-[12.5px] font-semibold text-[#0047FF] hover:underline min-h-[44px] min-w-[44px] flex items-center justify-end"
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
                onClick={() => { setSelectedCategory(isActive ? 'ALL' : cat.code); setPage(1); }}
                className="flex flex-col items-center gap-1.5 focus:outline-none min-h-[44px]"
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

      {/* Solidarity Filter Pill (F-13) */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => { setOnlySolidarity(false); setPage(1); }}
          className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
            !onlySolidarity
              ? 'bg-[#0047FF] text-white shadow-sm'
              : 'bg-[#EFEFEE] text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Todos los artículos</span>
        </button>

        <button
          type="button"
          onClick={() => { setOnlySolidarity(true); setPage(1); }}
          className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
            onlySolidarity
              ? 'bg-amber-500 text-white shadow-sm'
              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          <Gift className="w-3.5 h-3.5 text-amber-600" />
          <span>Donaciones Solidarias (0 TL)</span>
        </button>
      </div>

      {/* Catalog Grid / Best Deal */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[19px] font-bold text-[#111111]">
            {onlySolidarity ? 'Donaciones Solidarias (0 TL)' : 'Artículos Disponibles'}
          </h2>
          <button
            type="button"
            onClick={() => navigate('needs')}
            className="text-[12px] font-bold text-[#0047FF] underline min-h-[44px] flex items-center"
          >
            Pizarrón de Necesidades →
          </button>
        </div>

        <div ref={resultsRef} className="scroll-mt-4" />
        {error ? <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          No se pudieron cargar las publicaciones.
          <button type="button" onClick={() => setRetry(value => value + 1)} className="block min-h-[44px] font-bold underline">Reintentar</button>
        </div> : isLoadingItems ? (
          /* Animated Skeletons (Anti-CLS) */
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-[20px] bg-[#EBECEB] p-3.5 flex flex-col justify-between animate-pulse"
              >
                <div className="w-full aspect-square rounded-[14px] bg-slate-300 my-2" />
                <div className="space-y-2 mt-1">
                  <div className="h-4 bg-slate-300 rounded w-4/5" />
                  <div className="h-3 bg-slate-300 rounded w-1/2" />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="h-4 bg-slate-300 rounded w-12" />
                  <div className="w-11 h-11 bg-slate-300 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : pageItems.length === 0 ? (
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
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
              >
                + Publicar Objeto
              </button>
              <button
                type="button"
                onClick={() => navigate('needs')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FCC015] text-[#001E5A] text-xs font-bold"
              >
                Publicar Necesidad
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {pageItems.map((item) => {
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
                    aria-label={isSaved ? 'Quitar de guardados' : 'Guardar artículo'}
                    className="self-end w-11 h-11 flex items-center justify-center -mr-2 -mt-2 rounded-full hover:bg-black/5 active:scale-95 transition"
                  >
                    <Heart
                      className={`w-5 h-5 transition-colors ${
                        isSaved ? 'fill-[#FCC015] text-[#FCC015]' : 'text-slate-400'
                      }`}
                    />
                  </button>

                  <div className="w-full aspect-square rounded-[14px] overflow-hidden bg-white my-1 shadow-sm">
                    <ItemImage
                      src={item.imageUrl}
                      alt={item.title}
                      category={item.category}
                      iconSize={36}
                    />
                  </div>

                  <div className="mt-1">
                    <h3 className="text-[14px] font-semibold text-[#111111] leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-[#4E6E3A] font-medium">
                      {formatCategory(item.category)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center gap-1.5">
                      <TrokiCoin size={20} />
                      <span className="text-[13px] font-semibold text-[#111111]">
                        {item.priceTL === 0 ? '0.00 TL (Donación)' : `${item.priceTL.toFixed(2)} TL`}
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
                      className="w-11 h-11 rounded-full bg-[#0052CC] hover:bg-[#0047FF] text-white flex items-center justify-center shadow-sm active:scale-95 transition shrink-0"
                    >
                      <Plus className="w-5 h-5 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!isLoadingItems && !error && total > 0 && <nav aria-label="Paginación de publicaciones" className="mt-5 space-y-3">
          <p role="status" className="text-center text-xs text-slate-500">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} de {total} publicaciones</p>
          <div className="flex items-center justify-between gap-2">
            <button type="button" disabled={page === 1} onClick={() => changePage(page - 1)} className="min-h-[44px] px-4 rounded-xl bg-slate-100 text-[#0047FF] text-xs font-bold disabled:opacity-40">Anterior</button>
            <span className="text-xs font-semibold text-slate-600">Página {page} de {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => changePage(page + 1)} className="min-h-[44px] px-4 rounded-xl bg-[#0047FF] text-white text-xs font-bold disabled:opacity-40">Siguiente</button>
          </div>
        </nav>}
      </div>
    </div>
  );
};
