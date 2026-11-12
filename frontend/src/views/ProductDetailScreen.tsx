import React from 'react';
import { useApp } from '../context/AppContext';
import { TrokiCoin } from '../components/BrandAssets';

export const ProductDetailScreen: React.FC = () => {
  const { selectedItem, items, navigate, toggleSaveItem, savedItemIds } = useApp();
  const item = selectedItem || items[0];

  if (!item) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm text-gray-600 mb-4">Selecciona un artículo del catálogo</p>
        <button
          onClick={() => navigate('home')}
          className="px-5 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold"
        >
          Ir al Inicio
        </button>
      </div>
    );
  }

  const isSaved = savedItemIds.includes(item.id);

  return (
    <div className="flex-1 bg-white px-9 pt-8 pb-6 flex flex-col select-none">
      {/* Top Rounded Product Photo matching Screen 5 */}
      <div className="w-full aspect-[1.08/1] rounded-[18px] overflow-hidden bg-[#0088CC] shadow-xs mb-5">
        <img
          src={item.imageUrl}
          alt={item.title}
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>

      {/* Product Title & Seller Metadata matching Screen 5 */}
      <h1 className="text-[26px] font-normal text-[#1E242B] leading-tight">{item.title}</h1>
      <p className="text-[15px] text-[#555555] mt-0.5">ofrecido por {item.sellerName}</p>
      <p className="text-[11.5px] text-[#777777] mt-0.5">
        Con lista de espera, {item.category.toLowerCase()}, {item.condition.toLowerCase()}
      </p>

      {/* Official Troki Coin Emblem + Price matching Screen 5 */}
      <div className="flex items-center gap-2.5 my-2.5">
        <TrokiCoin size={36} />
        <span className="text-[#006699] font-bold text-[28px] leading-none tracking-tight">
          {item.priceTL.toFixed(2).replace('.', ',')}
        </span>
      </div>

      {/* Description matching Screen 5 */}
      <p className="text-[#4A4A4A] text-[18px] leading-[1.35] mb-6">{item.description}</p>

      {/* Stacked Action Buttons matching Screen 5 */}
      <div className="mt-auto space-y-3.5 pb-2">
        {/* Button 1: "Lo necesito" + Paper Plane Icon (#F9DC68) */}
        <button
          type="button"
          onClick={() => navigate('coordination')}
          className="w-full h-[54px] rounded-[18px] bg-[#F9DC68] hover:bg-[#F7D24C] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-xs"
        >
          <span className="w-7" />
          <span className="text-white font-bold text-[19px] tracking-tight">Lo necesito</span>
          {/* Exact Paper Plane SVG from Screen 5 */}
          <svg viewBox="0 0 32 32" className="w-8 h-8 fill-white shrink-0">
            <path d="M2 8L30 8L17 28L14.5 16.5L2 8ZM16.2 15.2L26.5 9.8L6.8 9.8L16.2 15.2Z" />
          </svg>
        </button>

        {/* Button 2: "Guardar" + Plus Icon (#8AB4F8) */}
        <button
          type="button"
          onClick={() => {
            toggleSaveItem(item.id);
            navigate('saved_items');
          }}
          className="w-full h-[54px] rounded-[18px] bg-[#8AB4F8] hover:bg-[#76A7F7] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-xs"
        >
          <span className="w-7" />
          <span className="text-white font-bold text-[19px] tracking-tight">
            {isSaved ? 'Ver guardados' : 'Guardar'}
          </span>
          {/* Exact Plus SVG from Screen 5 */}
          <svg
            viewBox="0 0 24 24"
            className="w-7 h-7 stroke-white fill-none shrink-0"
            strokeWidth="2.8"
          >
            <line x1="12" y1="4" x2="12" y2="20" />
            <line x1="4" y1="12" x2="20" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );
};
