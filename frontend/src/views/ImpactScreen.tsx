import React from 'react';
import { ArrowLeft, Leaf, Droplet, Trash2, Award, Share2, ShieldCheck, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';

export const ImpactScreen: React.FC = () => {
  const { goBack, navigate, showToast } = useApp();
  const { user } = useAuth();

  const handleShareCertificate = () => {
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch {}
    showToast('¡Certificado copiado al portapapeles listo para compartir!', 'success');
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90"
            aria-label="Volver"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">
            Impacto Ambiental (ACV)
          </h1>
          <button
            onClick={handleShareCertificate}
            className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center active:scale-90"
            aria-label="Compartir certificado"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Eco Badge Card */}
        <div className="bg-gradient-to-br from-emerald-600 to-[#1565C0] text-white rounded-[32px] p-6 shadow-xl relative overflow-hidden mb-5">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-amber-300" />
              <span className="text-[11px] font-black tracking-widest uppercase text-emerald-200">
                Nivel 2 • Brote Guardián PUCP
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight leading-tight">
              {user?.fullName || 'ALMEIDA DANIEL'}
            </h2>
            <p className="text-xs text-emerald-100 mt-1">
              Economía Circular Activa • Campus San Miguel
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-white/20 flex items-center justify-between text-xs">
            <span className="text-emerald-100 font-medium">Intercambios exitosos:</span>
            <span className="text-base font-black text-amber-300">4 artículos</span>
          </div>
        </div>

        {/* Environmental Metrics (ACV / LCA) */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* CO2 Metric */}
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
              <Leaf className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-emerald-800">12.8 kg</span>
            <span className="text-[10px] font-bold text-emerald-600 mt-0.5">CO₂e Evitado</span>
          </div>

          {/* Water Metric */}
          <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-3.5 flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mb-2">
              <Droplet className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-blue-800">1,450 L</span>
            <span className="text-[10px] font-bold text-blue-600 mt-0.5">Agua Ahorrada</span>
          </div>

          {/* Waste Metric */}
          <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-2">
              <Trash2 className="w-5 h-5" />
            </div>
            <span className="text-lg font-black text-amber-800">4.2 kg</span>
            <span className="text-[10px] font-bold text-amber-600 mt-0.5">Residuo Cero</span>
          </div>
        </div>

        {/* Eco Certificate Card */}
        <div className="border-2 border-slate-200 rounded-[28px] p-5 bg-slate-50 relative overflow-hidden shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-[#1565C0] text-white flex items-center justify-center font-black">
              PUCP
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Certificado de Huella Positiva
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">Validado con metodología ISO 14040/44</p>
            </div>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed font-medium mb-4">
            Se certifica que los intercambios realizados a través de Troki han evitado la extracción de nuevas materias primas y reducido la huella de carbono de la comunidad universitaria.
          </p>

          <button
            onClick={handleShareCertificate}
            className="w-full bg-white hover:bg-slate-100 text-[#1565C0] border border-[#1565C0] font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-transform"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartir Certificado en LinkedIn / Redes</span>
          </button>
        </div>

      </div>

      <button
        onClick={() => navigate('home')}
        className="w-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-black text-sm py-4 rounded-[22px] shadow-lg active:scale-95 transition-transform mt-4"
      >
        Continuar Explorando
      </button>

    </div>
  );
};
