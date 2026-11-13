import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { TrokiCoin } from '../components/BrandAssets';

const ATTIRE_UPPERS = ['POLO', 'CASACA', 'POLERA', 'CAMISA', 'CHOMPA'] as const;
const ATTIRE_COLORS = ['AZUL', 'NEGRO', 'BLANCO', 'GRIS', 'ROJO', 'VERDE', 'AMARILLO'] as const;
const ATTIRE_ACCESSORIES = ['MOCHILA', 'GORRA', 'LENTES', 'AUDIFONOS', 'NINGUNO'] as const;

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

  // User requirement: Do NOT preload any safe point. The user must explicitly select one.
  const [selectedSafePointCode, setSelectedSafePointCode] = useState<string | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('Hoy · 14:00 hrs');
  const [attireUpper, setAttireUpper] = useState<string>('POLO');
  const [attireColor, setAttireColor] = useState<string>('AZUL');
  const [attireAccessory, setAttireAccessory] = useState<string>('MOCHILA');

  const [openPicker, setOpenPicker] = useState<'SAFE_POINT' | 'TIME' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      // Schedule 2 hours ahead in valid campus window (10:00 - 18:00 Lima)
      const scheduledDate = new Date(Date.now() + 2 * 3600000);
      scheduledDate.setUTCHours(19, 0, 0, 0); // 14:00 Lima time (UTC-5)
      if (scheduledDate.getTime() <= Date.now()) {
        scheduledDate.setUTCDate(scheduledDate.getUTCDate() + 1);
      }

      await createRealMeetingAndEscrow({
        item,
        safePointId: activeSafePoint.code,
        safePointName: activeSafePoint.name,
        scheduledAt: scheduledDate.toISOString(),
        buyerAttire: {
          upper: attireUpper,
          color: attireColor,
          accessory: attireAccessory,
        },
      });
      showToast('¡Punto de encuentro y custodia de 72h confirmados!', 'success');
      navigate('verification');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo crear la custodia', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-9 pt-6 pb-6 flex flex-col select-none relative">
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
          Punto de Encuentro
        </span>
      </div>

      {/* Top Rounded Product Photo matching Screen 6 */}
      <div className="w-full aspect-[1.08/1] rounded-[18px] overflow-hidden bg-[#0088CC] shadow-xs mb-5 relative">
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

      {/* Product Title & Seller Metadata matching Screen 6 */}
      <h1 className="text-[26px] font-normal text-[#1E242B] leading-tight">{item.title}</h1>
      <p className="text-[15px] text-[#555555] mt-0.5">ofrecido por {item.sellerName}</p>
      <p className="text-[11.5px] text-[#777777] mt-0.5">
        Con lista de espera, {item.category.toLowerCase()}, {item.condition.toLowerCase()}
      </p>

      {/* Official Troki Coin Emblem + Price matching Screen 6 */}
      <div className="flex items-center gap-2.5 my-2.5">
        <TrokiCoin size={36} />
        <span className="text-[#006699] font-bold text-[28px] leading-none tracking-tight">
          {item.priceTL.toFixed(2).replace('.', ',')}
        </span>
      </div>

      {/* Description matching Screen 6 */}
      <p className="text-[#4A4A4A] text-[18px] leading-[1.35] mb-4">{item.description}</p>

      {/* Stacked Coordination Selector Buttons matching Screen 6 */}
      <div className="mt-auto space-y-3.5 pb-2">
        {/* Button 1: "Recoger en" + Wide White Chevron Down (#F9DC68) */}
        <button
          type="button"
          onClick={() => setOpenPicker(openPicker === 'SAFE_POINT' ? null : 'SAFE_POINT')}
          className="w-full h-[54px] rounded-[18px] bg-[#F9DC68] hover:bg-[#F7D24C] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-xs"
        >
          <span className="w-8" />
          <span className="text-white font-bold text-[19px] tracking-tight truncate">
            {selectedSafePointCode ? `Recoger en (${selectedSafePointCode})` : 'Recoger en'}
          </span>
          {/* Exact Wide Chevron Down SVG from Screen 6 */}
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
          className="w-full h-[54px] rounded-[18px] bg-[#8AB4F8] hover:bg-[#76A7F7] active:scale-[0.99] transition flex items-center justify-between px-7 shadow-xs"
        >
          <span className="w-7" />
          <span className="text-white font-bold text-[19px] tracking-tight">
            Hora ({selectedTimeSlot})
          </span>
          {/* Exact Plus SVG from Screen 6 */}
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

      {/* Safe-Point & Time / Zero Free-Text Attire Sheet */}
      {openPicker && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[380px] bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#001E5A]">
                {openPicker === 'SAFE_POINT'
                  ? 'Seleccionar Punto Seguro PUCP'
                  : 'Horario y Vestimenta (Sin Chat Libre)'}
              </h3>
              <button
                type="button"
                onClick={() => setOpenPicker(null)}
                className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 text-sm font-bold"
              >
                ×
              </button>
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
                    className={`w-full text-left p-3 rounded-xl border text-xs font-semibold transition ${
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
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">
                    Turno en Campus (08:00 - 20:00)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'Hoy · 12:00 hrs',
                      'Hoy · 14:00 hrs',
                      'Hoy · 16:30 hrs',
                      'Mañana · 11:00 hrs',
                    ].map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedTimeSlot(slot)}
                        className={`p-2 rounded-xl border text-xs font-semibold ${
                          selectedTimeSlot === slot
                            ? 'border-[#0047FF] bg-blue-50 text-[#0047FF]'
                            : 'border-gray-200 text-gray-700'
                        }`}
                      >
                        {slot}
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
                      className="w-full h-9 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_UPPERS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-600 mb-1">Color</label>
                    <select
                      value={attireColor}
                      onChange={(e) => setAttireColor(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_COLORS.map((c) => (
                        <option key={c} value={c}>
                          {c}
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
                      className="w-full h-9 px-2 rounded-lg border border-gray-300 text-xs"
                    >
                      {ATTIRE_ACCESSORIES.map((a) => (
                        <option key={a} value={a}>
                          {a}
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
              className="w-full h-12 rounded-2xl bg-[#0047FF] hover:bg-[#0039CC] text-white font-bold text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed"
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
