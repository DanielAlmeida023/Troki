import React from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TrokiCoin } from '../components/BrandAssets';
import { Leaf } from 'lucide-react';

const LCA_FACTORS: Record<string, { weightGrams: number; co2eKg: number; waterLiters: number }> = {
  BATAS: { weightGrams: 500, co2eKg: 15.5, waterLiters: 2700 },
  CALCULADORAS: { weightGrams: 250, co2eKg: 8.2, waterLiters: 450 },
  LIBROS: { weightGrams: 800, co2eKg: 2.7, waterLiters: 1200 },
  DIBUJO: { weightGrams: 600, co2eKg: 4.1, waterLiters: 800 },
  MAQUETAS: { weightGrams: 1200, co2eKg: 9.8, waterLiters: 1500 },
  ACCESORIOS: { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 },
};

export const ProductDetailScreen: React.FC = () => {
  const { selectedItem, items, navigate, goBack, toggleSaveItem, savedItemIds } = useApp();
  const item = selectedItem || items[0];

  if (!item) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
          <svg viewBox="0 0 24 24" className="w-8 h-8 stroke-current fill-none stroke-[2]">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <p className="text-base font-bold text-gray-800 mb-1">Artículo no disponible</p>
        <p className="text-xs text-gray-500 mb-6">Selecciona un artículo publicado por un usuario real en el catálogo.</p>
        <button
          onClick={() => navigate('swipe')}
          className="px-6 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold active:scale-95 transition shadow-sm"
        >
          Ir al Catálogo
        </button>
      </div>
    );
  }

  const { user } = useAuth();
  const isOwner = Boolean(user?.id && item.sellerId && user.id === item.sellerId);
  const isSaved = savedItemIds.includes(item.id);

  return (
    <div className="flex-1 bg-white px-9 pt-6 pb-6 flex flex-col select-none">
      {/* Top Navigation Bar with Back Button */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-1.5 text-gray-700 hover:text-black active:scale-95 transition py-1 -ml-1 pr-3 rounded-lg"
          aria-label="Volver a la pantalla anterior"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 stroke-current fill-none stroke-[2.5]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="text-sm font-semibold">Volver</span>
        </button>
        <span className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase">
          Detalle del Artículo
        </span>
      </div>

      {/* Top Rounded Product Photo matching Screen 5 with subtle overlay back button */}
      <div className="w-full aspect-[1.08/1] rounded-[18px] overflow-hidden bg-[#0088CC] shadow-xs mb-5 relative group">
        <img
          src={item.imageUrl}
          alt={item.title}
          className="w-full h-full object-cover"
          draggable={false}
        />
        <button
          type="button"
          onClick={goBack}
          aria-label="Volver"
          className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-xs text-white flex items-center justify-center transition active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5 stroke-white fill-none stroke-[2.5]" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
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
      <p className="text-[#4A4A4A] text-[18px] leading-[1.35] mb-4">{item.description}</p>

      {/* ACV Environmental Impact Card (RF-VAL-008) */}
      {(() => {
        const lca = LCA_FACTORS[item.category] ?? { weightGrams: 300, co2eKg: 3.2, waterLiters: 500 };
        return (
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3 mb-6 space-y-1">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Impacto Ecológico Estimado al Reusar (ACV PUCP)</span>
            </p>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">CO₂ Evitado</p>
                <p className="text-xs font-black text-emerald-700">{lca.co2eKg} kg</p>
              </div>
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">Agua Ahorrada</p>
                <p className="text-xs font-black text-blue-700">{lca.waterLiters.toLocaleString()} L</p>
              </div>
              <div className="bg-white/90 rounded-xl p-2 border border-emerald-100">
                <p className="text-[10px] text-gray-500 font-semibold">Residuo Evitado</p>
                <p className="text-xs font-black text-amber-700">{lca.weightGrams} g</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stacked Action Buttons matching Screen 5 */}
      <div className="mt-auto space-y-3.5 pb-2">
        {/* Button 1: "Lo necesito" or "Tu publicación" if owner */}
        {isOwner ? (
          <div className="w-full py-3.5 px-4 rounded-[18px] bg-slate-100 border border-slate-200 text-center">
            <p className="text-xs font-bold text-slate-700">Artículo publicado por ti</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Disponible en el catálogo para que otros estudiantes lo soliciten
            </p>
          </div>
        ) : (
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
        )}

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
