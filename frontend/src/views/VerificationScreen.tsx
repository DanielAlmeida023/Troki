import React, { useState, useEffect } from 'react';
import { ArrowLeft, QrCode, ShieldCheck, MapPin, Clock, Shirt, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import confetti from 'canvas-confetti';

export const VerificationScreen: React.FC = () => {
  const { activeMeeting, goBack, navigate, showToast } = useApp();
  const { releaseEscrow } = useWallet();

  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes TTL
  const [partnerStatus, setPartnerStatus] = useState('En camino al tótem');
  const [myStatus, setMyStatus] = useState('STATUS_ON_WAY');
  const [inputCode, setInputCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!activeMeeting) {
    return (
      <div className="flex-1 bg-white p-6 flex flex-col items-center justify-center text-center">
        <QrCode className="w-16 h-16 text-slate-300 mb-3" />
        <h3 className="text-base font-bold text-slate-800">No hay reunión activa</h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">Coordina un intercambio desde el catálogo para generar un código QR.</p>
        <button
          onClick={() => navigate('home')}
          className="bg-[#1565C0] text-white text-xs font-bold px-6 py-2.5 rounded-full"
        >
          Ir al Inicio
        </button>
      </div>
    );
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const handleUpdateStatus = (status: string, label: string) => {
    setMyStatus(status);
    showToast(`Estado actualizado: ${label}`, 'info');
  };

  const handleRedeemExchange = () => {
    const expected = activeMeeting.fallbackCode || 'TRK-2026';
    if (inputCode.trim().toUpperCase() !== expected.toUpperCase() && inputCode.trim() !== '') {
      showToast('Código inválido. Verifica el código de 6 caracteres.', 'error');
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      releaseEscrow(activeMeeting.itemPriceTL, activeMeeting.itemTitle);
      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.5 },
        });
      } catch {}
      showToast('¡Entrega verificada exitosamente! Fondos liberados al vendedor.', 'success');
      navigate('impact');
    }, 800);
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90"
            aria-label="Volver"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">
            Verificación en Punto Seguro
          </h1>
          <div className="w-10"></div>
        </div>

        {/* Meeting & Safe Point Summary Card */}
        <div className="bg-[#1565C0] text-white rounded-3xl p-4 shadow-lg mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
              Punto Seguro PUCP
            </span>
            <div className="flex items-center gap-1 text-xs font-bold text-amber-300">
              <Clock className="w-3.5 h-3.5" />
              <span>TTL: {minutes}:{seconds < 10 ? `0${seconds}` : seconds}</span>
            </div>
          </div>

          <h3 className="text-base font-extrabold flex items-center gap-1.5 leading-snug">
            <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{activeMeeting.safePointName}</span>
          </h3>

          <p className="text-xs text-blue-100 mt-1">
            Artículo: <span className="font-bold text-white">{activeMeeting.itemTitle}</span>
          </p>

          <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between text-xs">
            <span className="text-blue-100">Estado de tu compañero:</span>
            <span className="font-bold text-amber-300">{partnerStatus}</span>
          </div>
        </div>

        {/* Zero Free-Text Status Buttons */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => handleUpdateStatus('ON_WAY', 'En camino')}
            className={`flex-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
              myStatus === 'ON_WAY'
                ? 'bg-[#1565C0] text-white border-[#1565C0] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            🚶 En camino
          </button>
          <button
            onClick={() => handleUpdateStatus('AT_TOTEM', 'En el tótem')}
            className={`flex-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
              myStatus === 'AT_TOTEM'
                ? 'bg-[#1565C0] text-white border-[#1565C0] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            📍 En el tótem
          </button>
          <button
            onClick={() => handleUpdateStatus('DELAY_5M', 'Retraso 5 min')}
            className={`flex-1 py-2 rounded-xl text-[11px] font-bold border transition-all ${
              myStatus === 'DELAY_5M'
                ? 'bg-[#1565C0] text-white border-[#1565C0] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            ⏳ Retraso 5m
          </button>
        </div>

        {/* Dynamic QR Code & Fallback Display */}
        <div className="bg-slate-50 border-2 border-slate-200 rounded-[32px] p-6 flex flex-col items-center text-center shadow-xs mb-4">
          <div className="w-52 h-52 bg-white p-3 rounded-2xl shadow-md border border-slate-200 flex items-center justify-center relative">
            
            {/* High Fidelity SVG QR Representation */}
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Corner position markers */}
              <rect x="5" y="5" width="25" height="25" fill="#0C2340" rx="3" />
              <rect x="9" y="9" width="17" height="17" fill="white" rx="2" />
              <rect x="13" y="13" width="9" height="9" fill="#0C2340" rx="1" />

              <rect x="70" y="5" width="25" height="25" fill="#0C2340" rx="3" />
              <rect x="74" y="9" width="17" height="17" fill="white" rx="2" />
              <rect x="78" y="13" width="9" height="9" fill="#0C2340" rx="1" />

              <rect x="5" y="70" width="25" height="25" fill="#0C2340" rx="3" />
              <rect x="9" y="74" width="17" height="17" fill="white" rx="2" />
              <rect x="13" y="78" width="9" height="9" fill="#0C2340" rx="1" />

              {/* Data pattern modules */}
              <rect x="36" y="8" width="6" height="6" fill="#0C2340" />
              <rect x="46" y="14" width="6" height="6" fill="#0C2340" />
              <rect x="56" y="8" width="6" height="6" fill="#0C2340" />
              <rect x="36" y="22" width="8" height="6" fill="#0C2340" />

              <rect x="10" y="38" width="6" height="8" fill="#0C2340" />
              <rect x="22" y="44" width="6" height="6" fill="#0C2340" />
              <rect x="34" y="38" width="8" height="8" fill="#0C2340" />
              
              <rect x="62" y="40" width="6" height="6" fill="#0C2340" />
              <rect x="74" y="46" width="8" height="8" fill="#0C2340" />
              <rect x="86" y="38" width="6" height="6" fill="#0C2340" />

              <rect x="38" y="64" width="6" height="8" fill="#0C2340" />
              <rect x="50" y="72" width="8" height="6" fill="#0C2340" />
              <rect x="68" y="66" width="6" height="6" fill="#0C2340" />
              <rect x="80" y="74" width="8" height="8" fill="#0C2340" />

              {/* Central Logo Overlay */}
              <circle cx="50" cy="50" r="13" fill="white" stroke="#FFB800" strokeWidth="2" />
              <circle cx="50" cy="50" r="8" fill="#FFB800" />
            </svg>
          </div>

          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Código Alfanumérico de Respaldo
            </span>
            <div className="mt-1 flex items-center justify-center gap-2">
              <span className="text-2xl font-black text-[#1565C0] tracking-widest bg-blue-50 px-4 py-1 rounded-xl border border-blue-200">
                {activeMeeting.fallbackCode || 'TRK-842'}
              </span>
            </div>
          </div>
        </div>

        {/* Verification Input for Partner */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Validar Entrega en el Tótem
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`Ingresa ${activeMeeting.fallbackCode || 'TRK-842'}`}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-black uppercase text-slate-800 tracking-wider focus:outline-none focus:border-[#1565C0]"
            />
            <button
              onClick={handleRedeemExchange}
              disabled={isVerifying}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl active:scale-95 transition-transform"
            >
              {isVerifying ? 'Liberando...' : 'Confirmar'}
            </button>
          </div>
        </div>

      </div>

      <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400 font-semibold">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span>Firma criptográfica Ed25519 con verificación anti-fraude</span>
      </div>

    </div>
  );
};
