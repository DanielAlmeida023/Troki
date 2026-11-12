import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { LogOut, Plus, Award, Leaf, ShieldCheck, ChevronRight } from 'lucide-react';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { items, setSelectedItem, navigate } = useApp();
  const { availableTL } = useWallet();

  // Active items published by this user
  const activeUserItems = items.filter((i) => i.sellerId === 'user-pucp-01' || i.sellerName.includes('ALMEIDA'));
  
  // Historical items exchanged (demo past exchanges)
  const pastExchangedItems = [
    {
      id: 'past-1',
      title: 'Guía de Laboratorio de Química 1',
      imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=400&q=80',
      date: 'Octubre 2026',
      co2Saved: '1.2 kg',
    },
    {
      id: 'past-2',
      title: 'Juego de Escuadras Técnicas 45° y 60°',
      imageUrl: 'https://images.unsplash.com/photo-1588345921523-c2dcdb7f1dcd?auto=format&fit=crop&w=400&q=80',
      date: 'Septiembre 2026',
      co2Saved: '0.8 kg',
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('login');
  };

  return (
    <div className="flex-1 bg-white pb-28 select-none">
      
      {/* Top Blue Header matching Screen 3 */}
      <div className="bg-[#1565C0] text-white pt-8 pb-8 px-6 rounded-b-[36px] shadow-lg relative overflow-hidden">
        
        {/* Subtle decorative circles */}
        <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/10 blur-sm pointer-events-none"></div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-[11px] font-bold tracking-wider uppercase text-blue-200">
              Estudiante PUCP Verificado
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors text-white"
            aria-label="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* User Identity matching Screen 3 layout */}
        <h1 className="text-xl font-black tracking-tight uppercase leading-snug">
          {user?.fullName || 'ALMEIDA SALVADOR, DANIEL'}
        </h1>
        <p className="text-xs font-semibold text-blue-100 tracking-wide mt-0.5">
          {user?.email || 'd.almeida@pucp.edu.pe'}
        </p>

        {/* Quick Stats Pill */}
        <div className="mt-5 bg-white/10 backdrop-blur-md rounded-2xl p-3 flex items-center justify-between border border-white/20">
          <div className="flex items-center gap-2">
            <TrokiCoinIcon size={20} />
            <span className="text-xs font-bold text-white">Saldo: {availableTL} TL</span>
          </div>
          <button
            onClick={() => navigate('impact')}
            className="flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline"
          >
            <Leaf className="w-3.5 h-3.5" />
            <span>Ver Impacto ACV</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="px-5 pt-6 space-y-6">
        
        {/* Section 1 matching Screen 3: "Objetos que buscan ser intercambiados" */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-black text-[#1565C0] border-b-2 border-[#1565C0] pb-1 uppercase tracking-tight">
              Objetos que buscan ser intercambiados
            </h2>
            <button
              onClick={() => navigate('donate')}
              className="text-xs font-bold text-[#FFB800] hover:text-[#FFA000] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Publicar
            </button>
          </div>

          {activeUserItems.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center text-slate-500">
              <p className="text-xs font-medium mb-3">Aún no tienes artículos publicados.</p>
              <button
                onClick={() => navigate('donate')}
                className="bg-[#FFB800] text-slate-900 font-extrabold text-xs px-4 py-2 rounded-xl"
              >
                Publicar mi primer artículo
              </button>
            </div>
          ) : (
            /* 3-Column Grid matching Screen 3 */
            <div className="grid grid-cols-3 gap-2.5">
              {activeUserItems.concat(activeUserItems).slice(0, 6).map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  onClick={() => {
                    setSelectedItem(item);
                    navigate('product_detail');
                  }}
                  className="rounded-2xl overflow-hidden aspect-square bg-slate-100 shadow-sm relative group cursor-pointer border border-slate-200 active:scale-95 transition-transform"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex flex-col justify-end p-1.5 text-white">
                    <p className="text-[10px] font-bold truncate leading-tight">{item.title}</p>
                    <p className="text-[9px] text-amber-300 font-extrabold">{item.priceTL} TL</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2 matching Screen 3: "Historial de objetos intercambiados" */}
        <div>
          <h2 className="text-sm font-black text-[#1565C0] border-b-2 border-[#1565C0] pb-1 uppercase tracking-tight mb-3">
            Historial de objetos intercambiados
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {pastExchangedItems.map((past) => (
              <div
                key={past.id}
                className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200/80 flex flex-col justify-between"
              >
                <div className="w-full h-24 rounded-xl overflow-hidden mb-2 bg-slate-200">
                  <img
                    src={past.imageUrl}
                    alt={past.title}
                    className="w-full h-full object-cover filter grayscale-[25%]"
                  />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{past.title}</h4>
                  <p className="text-[10px] text-slate-400 font-medium">{past.date}</p>
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md w-fit">
                    <Leaf className="w-3 h-3" />
                    <span>-{past.co2Saved} CO₂</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
