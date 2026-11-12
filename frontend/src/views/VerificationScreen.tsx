import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { useWallet } from '../context/WalletContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';

export const VerificationScreen: React.FC = () => {
  const {
    activeMeeting,
    safePoints,
    myEscrows,
    refreshEscrows,
    refreshCatalog,
    navigate,
    goBack,
    showToast,
  } = useApp();
  const { refreshWallet } = useWallet();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrToken, setQrToken] = useState<string>(activeMeeting?.qrToken || '');
  const [fallbackCode, setFallbackCode] = useState<string>(activeMeeting?.fallbackCode || '');
  const [redeemInput, setRedeemInput] = useState<string>('');
  const [statusLoading, setStatusLoading] = useState<boolean>(false);
  const [checkinDone, setCheckinDone] = useState<boolean>(
    Boolean(activeMeeting?.buyerCheckinAt || activeMeeting?.sellerCheckinAt),
  );

  const fallbackEscrow = myEscrows.asBuyer[0] || myEscrows.asSeller[0];
  const escrowId = activeMeeting?.escrowId || fallbackEscrow?.id || '';
  const safePointCode = activeMeeting?.safePointId || 'CIA';

  const matchedSafePoint = safePoints.find((sp) => sp.code === safePointCode) ||
    safePoints[0] || {
      id: 'CIA',
      code: 'CIA',
      name: 'Complejo de Innovación Académica (CIA) - Lobby',
      latitude: -12.0698,
      longitude: -77.0788,
      totemQrStaticSecret: 'TOTEM_SECRET_CIA_2026',
    };

  useEffect(() => {
    if (!qrToken) return;
    QRCode.toDataURL(qrToken, {
      width: 220,
      margin: 1,
      color: { dark: '#001E5A', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [qrToken]);

  const handleUpdateArrivalStatus = async (
    newStatus: 'ON_MY_WAY' | 'ARRIVED' | 'DELAYED_5M',
  ) => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      await api.updateMeetingStatus(escrowId, newStatus);
      showToast(`Estado actualizado en el Punto Seguro: ${newStatus}`, 'info');
    } catch (err: any) {
      showToast(err?.message || 'Error al actualizar estado de llegada', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleAcceptMeeting = async () => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      await api.acceptMeeting({
        escrowId,
        attireUpper: 'CASACA',
        attireColor: 'NEGRO',
        attireAccessory: 'MOCHILA',
      });
      showToast('Punto de encuentro confirmado por ambas partes', 'success');
    } catch (err: any) {
      showToast(err?.message || 'El encuentro ya fue confirmado o requiere contraparte', 'info');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleTotemCheckin = async () => {
    if (!escrowId) {
      showToast('Primero selecciona o solicita un artículo en Custodia 72h', 'warning');
      return;
    }
    setStatusLoading(true);
    try {
      await api.totemCheckin({
        escrowId,
        safePointId: matchedSafePoint.code,
        totemQrPayload: matchedSafePoint.totemQrStaticSecret,
        userLatitude: matchedSafePoint.latitude,
        userLongitude: matchedSafePoint.longitude,
      });
      setCheckinDone(true);
      await refreshEscrows();
      showToast(`Check-in GPS + Tótem validado en ${matchedSafePoint.code}`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Error en check-in de tótem', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleGenerateEd25519Qr = async () => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      const res = await api.generateDynamicQr(escrowId);
      setQrToken(res.qrToken);
      setFallbackCode(res.alphanumericFallback);
      setRedeemInput(res.alphanumericFallback);
      showToast('Firma criptográfica Ed25519 generada (TTL 5 min)', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Realiza primero el Check-in en el Tótem PUCP', 'warning');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleRedeemQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      const trimmed = redeemInput.trim();
      await api.redeemQrCode({
        escrowId,
        ...(trimmed.startsWith('TRK-')
          ? { alphanumericFallback: trimmed }
          : { qrToken: trimmed || qrToken }),
      });
      await Promise.all([refreshWallet(), refreshEscrows(), refreshCatalog()]);
      showToast('Entrega verificada: Trokilines liquidados e Impacto ACV acreditado', 'success');
      navigate('impact');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo liquidar el código QR', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleRejectDelivery = async () => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      await api.rejectPresencialDelivery(
        escrowId,
        'Rechazo presencial en Punto Seguro sin penalidad',
      );
      await Promise.all([refreshWallet(), refreshEscrows(), refreshCatalog()]);
      showToast('Entrega rechazada sin penalidad y Trokilines devueltos', 'info');
      navigate('wallet');
    } catch (err: any) {
      showToast(err?.message || 'Error al rechazar entrega', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-white px-6 pt-6 pb-8 flex flex-col select-none">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            className="w-8 h-8 flex items-center justify-center text-[#111111] active:scale-95 -ml-1"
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
          <div>
            <h1 className="text-[20px] font-bold text-[#111111] tracking-tight">
              Verificación Presencial QR
            </h1>
            <p className="text-xs text-[#666666]">
              Punto Seguro PUCP: {matchedSafePoint.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('wallet')}
          className="px-3 py-1.5 rounded-full bg-[#EFEFEE] text-xs font-bold text-[#0047FF]"
        >
          Custodias
        </button>
      </div>

      {!escrowId ? (
        <div className="rounded-[22px] bg-[#EFEFEF] p-6 text-center my-auto">
          <p className="text-sm font-bold text-[#111111] mb-2">
            No tienes una custodia seleccionada
          </p>
          <p className="text-xs text-gray-600 mb-4">
            Solicita un artículo desde el catálogo para iniciar una custodia de 72h y generar tu QR Ed25519.
          </p>
          <button
            type="button"
            onClick={() => navigate('swipe')}
            className="px-5 py-2.5 rounded-full bg-[#0047FF] text-white text-xs font-bold"
          >
            Ir a Explorar Objetos
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary Card */}
          <div className="rounded-[20px] bg-[#EFEFEF] p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#0047FF]">
                Custodia #{escrowId.slice(0, 8)}
              </p>
              <h2 className="text-sm font-bold text-[#111111]">
                {activeMeeting?.itemTitle || 'Intercambio Académico PUCP'}
              </h2>
              {activeMeeting?.buyerAttire && (
                <p className="text-[11px] text-gray-600 mt-0.5">
                  Vestimenta: {activeMeeting.buyerAttire.upper} {activeMeeting.buyerAttire.color}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <TrokiCoin size={24} />
              <span className="text-base font-bold text-[#006699]">
                {activeMeeting?.itemPriceTL ?? fallbackEscrow?.amountTL ?? 0} TL
              </span>
            </div>
          </div>

          {/* Step 1: Real-Time Arrival Status & Meeting Confirmation */}
          <div className="rounded-[20px] bg-[#F5F8FF] border border-[#D5E8FF] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#001E5A]">
                1. Estado de Llegada al Punto Seguro
              </span>
              <button
                type="button"
                onClick={handleAcceptMeeting}
                className="text-[11px] font-bold text-[#0047FF] underline"
              >
                Confirmar Cita
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleUpdateArrivalStatus('ON_MY_WAY')}
                className="h-9 rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-gray-800 hover:border-[#0047FF]"
              >
                En camino
              </button>
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleUpdateArrivalStatus('DELAYED_5M')}
                className="h-9 rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-amber-700 hover:border-amber-500"
              >
                Tardo 5 min
              </button>
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleUpdateArrivalStatus('ARRIVED')}
                className="h-9 rounded-xl bg-[#4D8AF0] text-white text-[11px] font-bold"
              >
                Ya llegué
              </button>
            </div>
          </div>

          {/* Step 2: Totem Check-in + Ed25519 QR Generation */}
          <div className="rounded-[20px] bg-[#0047FF] p-5 text-white text-center space-y-3 shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FCC015]">
              2. Check-in en Tótem & QR Dinámico Ed25519
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={statusLoading}
                onClick={handleTotemCheckin}
                className={`flex-1 h-10 rounded-xl font-bold text-xs transition ${
                  checkinDone
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white text-[#001E5A] hover:bg-gray-100'
                }`}
              >
                {checkinDone ? 'Check-in Tótem Validado' : 'Validar Tótem PUCP (GPS)'}
              </button>
              <button
                type="button"
                disabled={statusLoading}
                onClick={handleGenerateEd25519Qr}
                className="flex-1 h-10 rounded-xl bg-[#FCC015] text-[#001E5A] font-bold text-xs"
              >
                Generar QR Ed25519
              </button>
            </div>

            {qrDataUrl && (
              <div className="bg-white rounded-2xl p-4 mx-auto max-w-[230px] text-[#001E5A] mt-2">
                <img
                  src={qrDataUrl}
                  alt="Código QR Ed25519"
                  className="w-44 h-44 mx-auto object-contain"
                />
                <p className="text-xs font-extrabold tracking-widest mt-2">{fallbackCode}</p>
                <p className="text-[10px] text-gray-500">Firma asimétrica Ed25519 · TTL 5 min</p>
              </div>
            )}
          </div>

          {/* Step 3: Redeem QR / Complete Exchange or Reject without Penalty */}
          <form
            onSubmit={handleRedeemQr}
            className="rounded-[20px] bg-[#EFEFEF] p-4 space-y-3"
          >
            <p className="text-xs font-bold text-[#111111]">
              3. Liquidar Entrega (Escaneo o Código Alfanumérico TRK)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={redeemInput}
                onChange={(e) => setRedeemInput(e.target.value)}
                placeholder="TRK-XXXXXX o Token Ed25519"
                className="flex-1 h-10 px-3 rounded-xl bg-white text-xs font-mono uppercase"
              />
              <button
                type="submit"
                disabled={statusLoading}
                className="px-4 h-10 rounded-xl bg-[#0047FF] text-white text-xs font-bold"
              >
                Validar Entrega
              </button>
            </div>
            <button
              type="button"
              disabled={statusLoading}
              onClick={handleRejectDelivery}
              className="w-full h-9 rounded-xl bg-white border border-gray-300 text-gray-700 text-xs font-semibold hover:text-red-600"
            >
              Rechazar artículo presencialmente (Devolución íntegra sin penalidad)
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
