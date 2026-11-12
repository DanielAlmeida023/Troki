import React, { useState, useEffect } from 'react';
import { ArrowLeft, ChevronDown, Plus, Check, Clock, MapPin, Shirt, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { TrokiCoinIcon } from '../components/common/TrokiIcons';
import { fetchSafePoints } from '../services/api';
import { SafePoint } from '../types';
import confetti from 'canvas-confetti';

export const CoordinationScreen: React.FC = () => {
  const { selectedItem, goBack, navigate, createMeeting, showToast } = useApp();
  const { availableTL, lockEscrow } = useWallet();

  const [safePoints, setSafePoints] = useState<SafePoint[]>([]);
  const [selectedSafePoint, setSelectedSafePoint] = useState<SafePoint | null>(null);
  const [showSafePointDrawer, setShowSafePointDrawer] = useState(false);

  const [selectedTime, setSelectedTime] = useState<string>('12:00 PM - 1:00 PM');
  const [showTimeDrawer, setShowTimeDrawer] = useState(false);

  const [selectedColor, setSelectedColor] = useState<string>('AZUL');
  const [selectedUpper, setSelectedUpper] = useState<string>('POLO');

  useEffect(() => {
    fetchSafePoints().then((points) => {
      setSafePoints(points);
      if (points.length > 0) setSelectedSafePoint(points[0]);
    });
  }, []);

  if (!selectedItem) {
    return (
      <div className="flex-1 bg-white p-6 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-bold text-slate-600 mb-4">No hay artículo seleccionado.</p>
        <button onClick={goBack} className="bg-[#1565C0] text-white text-xs font-bold px-6 py-2.5 rounded-full">
          Volver
        </button>
      </div>
    );
  }

  const timeSlots = [
    '10:00 AM - 11:00 AM',
    '11:00 AM - 12:00 PM',
    '12:00 PM - 1:00 PM',
    '01:00 PM - 2:00 PM',
    '02:00 PM - 3:00 PM',
    '03:00 PM - 4:00 PM',
    '04:00 PM - 5:00 PM',
  ];

  const colors = [
    { name: 'AZUL', hex: '#1E40AF', label: 'Azul' },
    { name: 'NEGRO', hex: '#0F172A', label: 'Negro' },
    { name: 'BLANCO', hex: '#FFFFFF', border: true, label: 'Blanco' },
    { name: 'ROJO', hex: '#DC2626', label: 'Rojo' },
    { name: 'VERDE', hex: '#16A34A', label: 'Verde' },
  ];

  const uppers = ['POLO', 'POLERA', 'CASACA', 'CAMISA'];

  const handleConfirmMeeting = () => {
    if (!selectedSafePoint) {
      showToast('Por favor selecciona un punto seguro de encuentro', 'warning');
      return;
    }

    if (availableTL < selectedItem.priceTL) {
      showToast(
        `Saldo insuficiente (${availableTL} TL). El artículo requiere ${selectedItem.priceTL} TL.`,
        'error'
      );
      navigate('wallet');
      return;
    }

    const locked = lockEscrow(selectedItem.priceTL, selectedItem.title);
    if (!locked) {
      showToast('No se pudo bloquear el saldo de custodia', 'error');
      return;
    }

    // Create the meeting schedule
    createMeeting({
      item: selectedItem,
      safePointId: selectedSafePoint.id,
      safePointName: selectedSafePoint.name,
      scheduledAt: selectedTime,
      buyerAttire: { upper: selectedUpper, color: selectedColor },
    });

    // Launch Confetti Celebration
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch {
      // Ignored if canvas unsupported
    }

    showToast('¡Reunión coordinada! Fondos en custodia 72h.', 'success');
    navigate('verification');
  };

  return (
    <div className="flex-1 bg-white px-5 pt-3 pb-28 select-none flex flex-col justify-between">
      
      {/* Top Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-90"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Coordinar Entrega Segura
        </span>
        <div className="w-10"></div>
      </div>

      {/* Product Information matching Screen 6 */}
      <div className="w-full h-44 rounded-[26px] overflow-hidden bg-slate-100 shadow-sm mb-3 relative">
        <img
          src={selectedItem.imageUrl}
          alt={selectedItem.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4 text-white">
          <h2 className="text-lg font-black leading-tight">{selectedItem.title}</h2>
          <p className="text-[11px] font-semibold text-slate-200">
            ofrecido por {selectedItem.sellerName}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-1">
        <span className="text-xs font-bold text-slate-500">Monto en custodia:</span>
        <div className="flex items-center gap-1.5 text-[#0062BD] font-black text-xl">
          <TrokiCoinIcon size={22} />
          <span>{selectedItem.priceTL.toLocaleString('es-PE', { minimumFractionDigits: 2 })} TL</span>
        </div>
      </div>

      {/* Two Large Action Selectors matching Screen 6 */}
      <div className="flex flex-col gap-3 mb-4">
        
        {/* Yellow Button: "Recoger en" with Chevron */}
        <button
          onClick={() => setShowSafePointDrawer(true)}
          className="w-full bg-[#FFD54F] hover:bg-[#FFCA28] text-white font-black text-lg py-4 px-6 rounded-[22px] flex items-center justify-between shadow-md active:scale-95 transition-all"
        >
          <div className="flex items-center gap-2 text-left">
            <MapPin className="w-5 h-5 fill-white shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-white/90 font-medium">Lugar de entrega</span>
              <span className="text-sm font-extrabold truncate max-w-[210px]">
                {selectedSafePoint ? selectedSafePoint.name : 'Recoger en'}
              </span>
            </div>
          </div>
          <ChevronDown className="w-6 h-6 stroke-[3px]" />
        </button>

        {/* Sky Blue Button: "Hora" with Plus */}
        <button
          onClick={() => setShowTimeDrawer(true)}
          className="w-full bg-[#82B1FF] hover:bg-[#448AFF] text-white font-black text-lg py-4 px-6 rounded-[22px] flex items-center justify-between shadow-md active:scale-95 transition-all"
        >
          <div className="flex items-center gap-2 text-left">
            <Clock className="w-5 h-5 stroke-[2.5px] shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-white/90 font-medium">Horario acordado</span>
              <span className="text-sm font-extrabold">{selectedTime}</span>
            </div>
          </div>
          <Plus className="w-6 h-6 stroke-[3px]" />
        </button>
      </div>

      {/* Visual Identity / Attire Selection (Zero Free-Text Protection) */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-4">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Shirt className="w-4 h-4 text-[#1565C0]" />
          <span>Tu vestimenta para reconocerte en el campus:</span>
        </h4>

        {/* Prenda Picker */}
        <div className="grid grid-cols-4 gap-1.5 mb-3">
          {uppers.map((up) => (
            <button
              key={up}
              onClick={() => setSelectedUpper(up)}
              className={`py-1.5 text-[11px] font-bold rounded-lg border text-center transition-all ${
                selectedUpper === up
                  ? 'bg-[#1565C0] text-white border-[#1565C0] shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {up}
            </button>
          ))}
        </div>

        {/* Color Picker */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Color:</span>
          <div className="flex gap-2">
            {colors.map((c) => (
              <button
                key={c.name}
                onClick={() => setSelectedColor(c.name)}
                style={{ backgroundColor: c.hex }}
                className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${
                  c.border ? 'border border-slate-300' : ''
                } ${selectedColor === c.name ? 'ring-2 ring-offset-2 ring-[#FFB800] scale-110' : 'hover:scale-105'}`}
                aria-label={c.label}
              >
                {selectedColor === c.name && (
                  <Check className={`w-3.5 h-3.5 ${c.name === 'BLANCO' ? 'text-black' : 'text-white'}`} />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Escrow Guarantee Badge */}
      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mb-3 bg-amber-50 p-2.5 rounded-xl border border-amber-200/60">
        <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Garantía de custodia 72h. Si no te entregan el bien, tus Trokilines regresan intactos.</span>
      </div>

      {/* Confirm Button */}
      <button
        onClick={handleConfirmMeeting}
        className="w-full bg-[#1565C0] hover:bg-[#0D47A1] text-white font-extrabold text-sm py-4 rounded-[22px] shadow-xl active:scale-95 transition-transform"
      >
        Confirmar y Generar Token QR
      </button>

      {/* Modal / Drawer for Safe Points */}
      {showSafePointDrawer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-[32px] p-6 max-h-[70vh] flex flex-col animate-slide-up shadow-2xl">
            <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4"></div>
            <h3 className="text-base font-black text-slate-900 mb-2">Selecciona un Punto Seguro PUCP</h3>
            <p className="text-xs text-slate-500 mb-4">Ubicaciones oficiales monitoreadas con tótems de verificación.</p>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
              {safePoints.map((sp) => (
                <button
                  key={sp.id}
                  onClick={() => {
                    setSelectedSafePoint(sp);
                    setShowSafePointDrawer(false);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                    selectedSafePoint?.id === sp.id
                      ? 'border-[#1565C0] bg-blue-50/70 font-bold text-[#1565C0]'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold">{sp.name}</p>
                    <span className="text-[10px] text-slate-400 font-medium">{sp.zone}</span>
                  </div>
                  {selectedSafePoint?.id === sp.id && <Check className="w-4 h-4 text-[#1565C0]" />}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowSafePointDrawer(false)}
              className="mt-4 w-full py-3 bg-slate-100 rounded-2xl font-bold text-xs text-slate-700"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal / Drawer for Time Slots */}
      {showTimeDrawer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-[32px] p-6 max-h-[60vh] flex flex-col animate-slide-up shadow-2xl">
            <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4"></div>
            <h3 className="text-base font-black text-slate-900 mb-2">Selecciona una Franja Horaria</h3>
            <p className="text-xs text-slate-500 mb-4">Horario diurno recomendado en el campus PUCP.</p>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
              {timeSlots.map((ts) => (
                <button
                  key={ts}
                  onClick={() => {
                    setSelectedTime(ts);
                    setShowTimeDrawer(false);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                    selectedTime === ts
                      ? 'border-[#82B1FF] bg-blue-50/70 font-bold text-[#1565C0]'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <span className="text-xs">{ts}</span>
                  {selectedTime === ts && <Check className="w-4 h-4 text-[#1565C0]" />}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowTimeDrawer(false)}
              className="mt-4 w-full py-3 bg-slate-100 rounded-2xl font-bold text-xs text-slate-700"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
