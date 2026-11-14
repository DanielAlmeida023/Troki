import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { ItemImage } from '../components/common/ItemImage';
import { X, Clock, MapPin, UserCheck, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { formatCategory, formatCondition, formatSafePoint } from '../utils/formatters';

const ATTIRE_UPPERS = ['POLO', 'CASACA', 'POLERA', 'CAMISA', 'CHOMPA'] as const;
const ATTIRE_COLORS = ['AZUL', 'NEGRO', 'BLANCO', 'GRIS', 'ROJO', 'VERDE', 'AMARILLO'] as const;
const ATTIRE_ACCESSORIES = ['MOCHILA', 'GORRA', 'LENTES', 'AUDIFONOS', 'NINGUNO'] as const;

const ATTIRE_UPPERS_LABELS: Record<string, string> = {
  POLO: 'Polo',
  CASACA: 'Casaca',
  POLERA: 'Polera',
  CAMISA: 'Camisa',
  CHOMPA: 'Chompa',
};

const ATTIRE_COLORS_LABELS: Record<string, string> = {
  AZUL: 'Azul',
  NEGRO: 'Negro',
  BLANCO: 'Blanco',
  GRIS: 'Gris',
  ROJO: 'Rojo',
  VERDE: 'Verde',
  AMARILLO: 'Amarillo',
};

const ATTIRE_ACCESSORIES_LABELS: Record<string, string> = {
  MOCHILA: 'Mochila',
  GORRA: 'Gorra',
  LENTES: 'Lentes',
  AUDIFONOS: 'Audífonos',
  NINGUNO: 'Ninguno',
};

interface ScheduleSlot {
  label: string;
  date: Date;
}

function generateAvailableTimeSlots(): ScheduleSlot[] {
  const slots: ScheduleSlot[] = [];
  const now = new Date();

  // Official safe campus delivery hours (09:00 to 19:00)
  const hoursToCheck = [
    { h: 9, m: 0 },
    { h: 11, m: 0 },
    { h: 13, m: 0 },
    { h: 14, m: 30 },
    { h: 16, m: 0 },
    { h: 17, m: 30 },
    { h: 18, m: 30 },
  ];

  // 1. Filter out hours that have already passed for today (P2-04 / RF-MEET-001)
  // Must be at least 30 minutes in the future
  for (const slot of hoursToCheck) {
    const slotDate = new Date(now);
    slotDate.setHours(slot.h, slot.m, 0, 0);
    if (slotDate.getTime() > now.getTime() + 30 * 60 * 1000) {
      const timeStr = `${String(slot.h).padStart(2, '0')}:${String(slot.m).padStart(2, '0')} hrs`;
      slots.push({
        label: `Hoy · ${timeStr}`,
        date: slotDate,
      });
    }
  }

  // 2. Add Tomorrow's slots
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  for (const slot of hoursToCheck) {
    const slotDate = new Date(tomorrow);
    slotDate.setHours(slot.h, slot.m, 0, 0);
    const timeStr = `${String(slot.h).padStart(2, '0')}:${String(slot.m).padStart(2, '0')} hrs`;
    slots.push({
      label: `Mañana · ${timeStr}`,
      date: slotDate,
    });
  }

  // 3. Fallback: Day after tomorrow if today has no slots
  if (slots.length < 5) {
    const dayAfter = new Date(now);
    dayAfter.setDate(dayAfter.getDate() + 2);
    for (const slot of hoursToCheck.slice(0, 4)) {
      const slotDate = new Date(dayAfter);
      slotDate.setHours(slot.h, slot.m, 0, 0);
      const timeStr = `${String(slot.h).padStart(2, '0')}:${String(slot.m).padStart(2, '0')} hrs`;
      slots.push({
        label: `Pasado Mañana · ${timeStr}`,
        date: slotDate,
      });
    }
  }

  return slots;
}

export const CoordinationScreen: React.FC = () => {
  const {
    selectedItem,
    items,
    safePoints,
    createRealMeetingAndEscrow,
    navigate,
    goBack,
    showToast,
  } = useApp();
  const { user } = useAuth();

  const item = selectedItem || items[0];

  const availableSlots = useMemo(() => generateAvailableTimeSlots(), []);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const selectedSlot = availableSlots[selectedSlotIndex] || availableSlots[0];

  // User requirement: Do NOT preload any safe point. The user must explicitly select one.
  const [selectedSafePointCode, setSelectedSafePointCode] = useState<string | null>(null);
  const [attireUpper, setAttireUpper] = useState<string>('POLO');
  const [attireColor, setAttireColor] = useState<string>('AZUL');
  const [attireAccessory, setAttireAccessory] = useState<string>('MOCHILA');

  const [openPicker, setOpenPicker] = useState<'SAFE_POINT' | 'TIME' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeRoleTab, setActiveRoleTab] = useState<'RECEIVER' | 'SENDER'>('RECEIVER');

  if (!item) {
    return (
      <div className="flex-1 bg-white flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm text-gray-600 mb-4">No has seleccionado ningún artículo</p>
        <button
          onClick={() => navigate('swipe')}
          className="px-5 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold"
        >
          Ir al Catálogo
        </button>
      </div>
    );
  }

  const activeSafePoint = selectedSafePointCode
    ? safePoints.find((sp) => sp.code === selectedSafePointCode) || {
        id: selectedSafePointCode,
        code: selectedSafePointCode,
        name: selectedSafePointCode,
      }
    : null;

  const handleConfirmRequest = async () => {
    if (!user) {
      showToast('Inicia sesión con tu correo @pucp.edu.pe para solicitar', 'warning');
      navigate('login');
      return;
    }
    if (user.id === item.sellerId) {
      showToast('No puedes solicitar un artículo publicado por ti mismo.', 'warning');
      return;
    }
    if (!activeSafePoint) {
      showToast('Debes seleccionar un Punto Seguro PUCP para la entrega', 'warning');
      setOpenPicker('SAFE_POINT');
      return;
    }
    setIsSubmitting(true);
    try {
      // Use strictly valid selected future schedule (P2-04)
      const scheduledIso = selectedSlot ? selectedSlot.date.toISOString() : new Date(Date.now() + 2 * 3600000).toISOString();

      await createRealMeetingAndEscrow({
        item,
        safePointId: activeSafePoint.code,
        safePointName: activeSafePoint.name,
        scheduledAt: scheduledIso,
        buyerAttire: {
          upper: attireUpper,
          color: attireColor,
          accessory: attireAccessory,
        },
      });
      showToast('¡Punto de encuentro y compromiso de entrega de 72h confirmados!', 'success');
      navigate('verification');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo crear la solicitud', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col relative">
      {/* Unified Standard ScreenHeader with single accessible back button */}
      <ScreenHeader title="Punto de Encuentro" onBack={goBack} />

      {/* Top Rounded Product Photo matching Screen 6 */}
      <div className="w-full aspect-[1.35/1] max-h-[220px] rounded-[18px] overflow-hidden bg-slate-100 shadow-sm mb-4 relative">
        <ItemImage
          src={item.imageUrl}
          alt={item.title}
          category={item.category}
          iconSize={48}
        />
      </div>

      {/* Product Title & Seller Metadata matching Screen 6 */}
      <h1 className="text-[26px] font-normal text-[#1E242B] leading-tight">{item.title}</h1>
      <p className="text-[15px] text-[#555555] mt-0.5">ofrecido por {item.sellerName}</p>
      <p className="text-[12px] text-[#666666] mt-0.5 font-medium">
        {formatCategory(item.category)} · {formatCondition(item.condition)} · Punto: {formatSafePoint(item.preferredSafePoint)}
      </p>

      {/* Official Troki Coin Emblem + Price matching Screen 6 */}
      <div className="flex items-center gap-2.5 my-2.5">
        <TrokiCoin size={36} />
        <span className="text-[#006699] font-bold text-[28px] leading-none tracking-tight">
          {item.priceTL.toFixed(2).replace('.', ',')}
        </span>
      </div>

      {/* Description matching Screen 6 */}
      <p className="text-[#4A4A4A] text-[17px] leading-[1.35] mb-4">{item.description}</p>

      {/* Role-Differentiated Timeline Card (F-34 / R5) */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 mb-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#0047FF]" />
            <h3 className="text-xs font-bold text-slate-900">
              Pasos del Intercambio en Campus
            </h3>
          </div>
          <div className="flex rounded-lg bg-slate-200/70 p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setActiveRoleTab('RECEIVER')}
              className={`px-2.5 py-1 rounded-md transition ${
                activeRoleTab === 'RECEIVER'
                  ? 'bg-white text-[#0047FF] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quién Recibe
            </button>
            <button
              type="button"
              onClick={() => setActiveRoleTab('SENDER')}
              className={`px-2.5 py-1 rounded-md transition ${
                activeRoleTab === 'SENDER'
                  ? 'bg-white text-[#0047FF] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quién Entrega
            </button>
          </div>
        </div>

        {activeRoleTab === 'RECEIVER' ? (
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-[#0047FF] font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
              <p><strong className="text-slate-900">Solicitud:</strong> Se reservan tus Trokilines en custodia segura de 72h.</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-[#0047FF] font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
              <p><strong className="text-slate-900">Encuentro:</strong> Acudes al punto seguro con tu vestimenta ({attireUpper} {attireColor}).</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-[#0047FF] font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
              <p><strong className="text-slate-900">Validación:</strong> Revisas el artículo y escaneas el QR del donador para completar la entrega.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
              <p><strong className="text-slate-900">Acuerdo:</strong> Aceptas la solicitud del estudiante y confirmas tu asistencia.</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
              <p><strong className="text-slate-900">Campus:</strong> Llevas el artículo al Punto Seguro PUCP seleccionado.</p>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
              <p><strong className="text-slate-900">Acreditación:</strong> Muestras tu código QR y recibes tus Trokilines de inmediato.</p>
            </div>
          </div>
        )}
      </div>

      {/* Stacked Coordination Selector Buttons matching Screen 6 */}
      <div className="mt-auto space-y-3.5 pb-2">
        {/* Button 1: "Recoger en" + Wide White Chevron Down (#F9DC68) */}
        <button
          type="button"
          onClick={() => setOpenPicker(openPicker === 'SAFE_POINT' ? null : 'SAFE_POINT')}
          className="w-full h-[54px] rounded-[18px] bg-[#F9DC68] hover:bg-[#F7D24C] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-sm"
        >
          <span className="w-8" />
          <span className="text-white font-bold text-[19px] tracking-tight truncate">
            {selectedSafePointCode ? `Recoger en (${selectedSafePointCode})` : 'Recoger en'}
          </span>
          <svg
            viewBox="0 0 36 20"
            className="w-9 h-5 stroke-white fill-none shrink-0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="3,3 18,16 33,3" />
          </svg>
        </button>

        {/* Button 2: "Hora" + Plus Icon (#8AB4F8) */}
        <button
          type="button"
          onClick={() => setOpenPicker(openPicker === 'TIME' ? null : 'TIME')}
          className="w-full h-[54px] rounded-[18px] bg-[#8AB4F8] hover:bg-[#76A7F7] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-sm"
        >
          <span className="w-7" />
          <span className="text-white font-bold text-[19px] tracking-tight truncate">
            Hora ({selectedSlot?.label || 'Seleccionar'})
          </span>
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

      {/* Redesigned Modal (P1-05): Item thumbnail, title, price and status clearly visible without obstructive overlay */}
      {openPicker && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90dvh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#001E5A]">
                {openPicker === 'SAFE_POINT'
                  ? 'Seleccionar Punto Seguro PUCP'
                  : 'Horario y Vestimenta'}
              </h3>
              <button
                type="button"
                onClick={() => setOpenPicker(null)}
                aria-label="Cerrar ventana de selección"
                className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>

            {/* Product Summary Header Card: Prevents information occlusion (P1-05) */}
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200/80 shrink-0">
              <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                <ItemImage
                  src={item.imageUrl}
                  alt={item.title}
                  category={item.category}
                  iconSize={20}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-slate-900 truncate">{item.title}</h4>
                <p className="text-[11px] text-slate-500">De {item.sellerName}</p>
                <span className="inline-block mt-0.5 text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                  Disponible para entrega
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-sm font-black text-[#0047FF]">
                  {item.priceTL.toFixed(2).replace('.', ',')} TL
                </span>
              </div>
            </div>

            {openPicker === 'SAFE_POINT' ? (
              <div className="space-y-2 max-h-[260px] overflow-y-auto">
                {(safePoints.length > 0
                  ? safePoints
                  : [
                      { code: 'CIA', name: 'Complejo de Innovación Académica (CIA) - Lobby' },
                      { code: 'TINKUY', name: 'Tinkuy - Patio de Comidas Central' },
                      { code: 'BIBLIOTECA_CENTRAL', name: 'Biblioteca Central - Hall de Ingreso' },
                      { code: 'MAC_GREGOR', name: 'Complejo Mac Gregor - Explanada Principal' },
                      { code: 'PABELLON_Z', name: 'Pabellón Z (EEGGCC) - Entrada Principal' },
                      { code: 'COMEDOR_CENTRAL', name: 'Comedor Central - Explanada' },
                    ]
                ).map((sp) => (
                  <button
                    key={sp.code}
                    type="button"
                    onClick={() => {
                      setSelectedSafePointCode(sp.code);
                      setOpenPicker('TIME');
                    }}
                    className={`w-full text-left p-3 rounded-xl border text-xs font-semibold min-h-[44px] transition ${
                      selectedSafePointCode === sp.code
                        ? 'border-[#0047FF] bg-blue-50 text-[#0047FF]'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-bold">{sp.code}</div>
                    <div className="text-[11px] text-gray-500">{sp.name}</div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[260px]">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Turno en Campus (Horarios vigentes para hoy y próximos días)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {availableSlots.map((slot, idx) => (
                      <button
                        key={slot.label}
                        type="button"
                        onClick={() => setSelectedSlotIndex(idx)}
                        className={`p-2 rounded-xl border text-xs font-semibold min-h-[44px] flex items-center justify-center transition ${
                          selectedSlotIndex === idx
                            ? 'border-[#0047FF] bg-blue-50 text-[#0047FF]'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1">Prenda</label>
                    <select
                      value={attireUpper}
                      onChange={(e) => setAttireUpper(e.target.value)}
                      className="w-full h-10 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_UPPERS.map((u) => (
                        <option key={u} value={u}>
                          {ATTIRE_UPPERS_LABELS[u] || u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1">Color</label>
                    <select
                      value={attireColor}
                      onChange={(e) => setAttireColor(e.target.value)}
                      className="w-full h-10 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_COLORS.map((c) => (
                        <option key={c} value={c}>
                          {ATTIRE_COLORS_LABELS[c] || c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1">
                      Accesorio
                    </label>
                    <select
                      value={attireAccessory}
                      onChange={(e) => setAttireAccessory(e.target.value)}
                      className="w-full h-10 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_ACCESSORIES.map((a) => (
                        <option key={a} value={a}>
                          {ATTIRE_ACCESSORIES_LABELS[a] || a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isSubmitting || !selectedSafePointCode}
              onClick={handleConfirmRequest}
              className="w-full h-12 rounded-2xl bg-[#0047FF] hover:bg-[#0039CC] text-white font-bold text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {isSubmitting
                ? 'Confirmando entrega segura...'
                : !selectedSafePointCode
                ? 'Selecciona un Punto Seguro para continuar'
                : `Confirmar Pedido (${item.priceTL} TL)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
