import React from 'react';
import { useApp } from '../context/AppContext';
import { TrokiCoin } from '../components/BrandAssets';

export const SavedItemsScreen: React.FC = () => {
  const { savedItems, items, setSelectedItem, navigate, goBack, toggleSaveItem } = useApp();

  // Show user's saved items (or first 3 catalog items if none saved yet so user can inspect the exact Screen 8 flow)
  const displayItems = savedItems.length > 0 ? savedItems : items.slice(0, 3);
  const totalTL = displayItems.reduce((acc, item) => acc + item.priceTL, 0);

  return (
    <div className="flex-1 bg-white px-6 pt-7 pb-8 flex flex-col select-none">
      {/* Top Bar matching Screen 8 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={goBack}
            className="w-8 h-8 flex items-center justify-center text-[#111111] active:scale-95"
            aria-label="Volver"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6 stroke-current fill-none"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="text-[20px] font-bold text-[#111111] tracking-tight">
            Objetos guardados
          </h1>
        </div>

        {/* Right Blue Circle Plus Button matching Screen 8 */}
        <button
          type="button"
          onClick={() => navigate('swipe')}
          aria-label="Agregar más objetos"
          className="w-7 h-7 rounded-full bg-[#4D8AF0] text-white flex items-center justify-center shadow-2xs"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-white fill-none" strokeWidth="2.8">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {/* Saved Items List matching Screen 8 */}
      <div className="space-y-4 flex-1">
        {displayItems.map((item, idx) => (
          <div
            key={item.id}
            onClick={() => {
              setSelectedItem(item);
              navigate('product_detail');
            }}
            className={`w-full rounded-[20px] p-4 flex items-center gap-4 cursor-pointer transition ${
              idx === 0 ? 'bg-[#CACACA]' : 'bg-[#EFEFEF]'
            }`}
          >
            {/* Left Square Photo inside White Rounded Box matching Screen 8 */}
            <div className="w-[84px] h-[84px] rounded-[16px] bg-white p-1.5 shrink-0 shadow-2xs overflow-hidden">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-full object-cover rounded-[12px]"
                draggable={false}
              />
            </div>

            {/* Right Details matching Screen 8 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[20px] font-bold text-[#111111] leading-snug line-clamp-1">
                  {item.title}
                </h2>
                {savedItems.some((s) => s.id === item.id) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveItem(item.id);
                    }}
                    className="text-xs text-gray-500 hover:text-red-600 font-bold px-1"
                    title="Quitar de guardados"
                  >
                    ×
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[#4E6E3A] font-medium">
                {item.category.charAt(0) + item.category.slice(1).toLowerCase()}
              </p>

              <div className="flex items-center gap-2 mt-2.5">
                <TrokiCoin size={24} />
                <span className="text-[16px] font-medium text-[#111111]">
                  {item.priceTL.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Divider & Total Row matching Screen 8 */}
      <div className="mt-8 pt-2">
        <div className="w-full h-[6px] rounded-full bg-[#EBEBEB] mb-5" />
        <div className="flex items-center justify-between px-1">
          <span className="text-[20px] font-bold text-[#111111]">Total</span>
          <div className="flex items-center gap-2">
            <TrokiCoin size={26} />
            <span className="text-[20px] font-bold text-[#111111]">{totalTL.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
