import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import { api } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ArrivalStatusPanel } from '../components/ArrivalStatusPanel';
import { ScreenHeader } from '../components/common/ScreenHeader';
import {
  MapPin,
  QrCode,
  Camera,
  Keyboard,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  X,
  ShieldCheck,
} from 'lucide-react';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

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
  const { user } = useAuth();
  const [details, setDetails] = useState<any>(null);
  const [name, setName] = useState('');
  const [meetingError, setMeetingError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const meetingRequest = useRef(0);

  const [qrSvg, setQrSvg] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrToken, setQrToken] = useState<string>(activeMeeting?.qrToken || '');
  const [fallbackCode, setFallbackCode] = useState<string>(activeMeeting?.fallbackCode || '');
  const [redeemInput, setRedeemInput] = useState<string>('');
  const [showQrValidation, setShowQrValidation] = useState(false);
  const [showManualCode, setShowManualCode] = useState(false);
  const [statusLoading, setStatusLoading] = useState<boolean>(false);
  const [userDistanceMeters, setUserDistanceMeters] = useState<number | null>(null);

  // Optical Camera Scanner Modal state
  const [showCameraScanner, setShowCameraScanner] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const qrValidationInFlight = useRef(false);

  const fallbackEscrow = myEscrows?.asBuyer?.[0] || myEscrows?.asSeller?.[0];
  const escrowId = String(activeMeeting?.escrowId || fallbackEscrow?.id || '');
  const isBuyer = user?.id ? user.id === activeMeeting?.buyerId : false;
  const confirmed = details?.isConfirmed === true;
  const checkinDone = Boolean(isBuyer ? details?.buyerCheckinAt : details?.sellerCheckinAt);
  const counterpartCheckinDone = Boolean(isBuyer ? details?.sellerCheckinAt : details?.buyerCheckinAt);

  const loadMeeting = async () => {
    if (!escrowId) return;
    const request = ++meetingRequest.current;
    try {
      const result = await api.getMeetingDetails(escrowId);
      if (request !== meetingRequest.current) return;
      setDetails({
        ...result.meeting,
        buyerCheckinAt: result.buyerCheckinAt,
        sellerCheckinAt: result.sellerCheckinAt,
      });
      setMeetingError('');
    } catch (err: any) {
      if (request === meetingRequest.current) setMeetingError(err?.message || 'No se pudo cargar el encuentro');
    }
  };

  useEffect(() => {
    setDetails(null);
    setShowQrValidation(false);
    setShowManualCode(false);
    setName('');
    if (escrowId) void loadMeeting();
    const counterpartyId = isBuyer ? activeMeeting?.sellerId : activeMeeting?.buyerId;
    let cancelled = false;
    if (counterpartyId) {
      void api.resolveOwnerNames([counterpartyId]).then((names) => {
        if (!cancelled && names[counterpartyId]) {
          setName(names[counterpartyId]);
        }
      });
    }
    return () => {
      cancelled = true;
      meetingRequest.current++;
    };
  }, [escrowId, user?.id, isBuyer]);
  const safePointCode = details?.safePointId || activeMeeting?.safePointId || 'CIA';

  const matchedSafePoint =
    safePoints.find((sp) => sp.code === safePointCode || sp.id === safePointCode) ||
    safePoints[0] || {
      id: 'CIA',
      code: 'CIA',
      name: 'Complejo de Innovación Académica (CIA) - Lobby',
      latitude: -12.0698,
      longitude: -77.0788,
      totemQrStaticSecret: 'TOTEM_SECRET_CIA_2026',
    };

  // Pure SVG QR rendering with canvas fallback — zero crash risk
  useEffect(() => {
    if (!qrToken) return;
    let isCurrent = true;
    try {
      QRCode.toString(qrToken, {
        type: 'svg',
        width: 200,
        margin: 1,
        color: { dark: '#001E5A', light: '#FFFFFF' },
      })
        .then((svg) => {
          if (isCurrent) setQrSvg(svg);
        })
        .catch(() => {});

      QRCode.toDataURL(qrToken, {
        width: 220,
        margin: 1,
        color: { dark: '#001E5A', light: '#FFFFFF' },
      })
        .then((url) => {
          if (isCurrent) setQrDataUrl(url);
        })
        .catch(() => {});
    } catch (e) {
      console.warn('Safe catch in QR generator:', e);
    }
    return () => {
      isCurrent = false;
    };
  }, [qrToken]);

  // Clean up camera stream on unmount or modal close
  const stopCameraStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    if (!showCameraScanner) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const start = async () => {
      try {
        if (!('BarcodeDetector' in window)) throw new Error('QR_READER_UNAVAILABLE');
        const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) { stream.getTracks().forEach(track => track.stop()); return; }
        mediaStreamRef.current = stream;
        const video = videoRef.current;
        if (!video) { stopCameraStream(); return; }
        video.srcObject = stream;
        await video.play();
        const scan = async () => {
          if (cancelled) return;
          let rawValue = '';
          try {
            const codes = await detector.detect(video);
            rawValue = codes[0]?.rawValue?.trim() || '';
          } catch { /* A frame may not be ready yet. Try the next one. */ }
          if (cancelled) return;
          if (rawValue) {
            stopCameraStream();
            setShowCameraScanner(false);
            await redeemQr(rawValue);
            return;
          }
          timer = setTimeout(scan, 400);
        };
        if (!cancelled) void scan();
      } catch (err: any) {
        if (cancelled) return;
        stopCameraStream();
        setShowCameraScanner(false);
        setShowManualCode(true);
        showToast(err?.message === 'QR_READER_UNAVAILABLE'
          ? 'Este navegador no tiene lector QR. Puedes ingresar el código de entrega.'
          : 'No se pudo abrir la cámara. Puedes ingresar el código de entrega.', 'info');
      }
    };
    void start();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopCameraStream();
    };
  }, [showCameraScanner, escrowId]);

  const handleStartCameraScan = () => {
    if (!qrValidationInFlight.current) setShowCameraScanner(true);
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setShowCameraScanner(false);
  };

  const handleUpdateArrivalStatus = async (
    newStatus: 'ON_MY_WAY' | 'ARRIVED' | 'DELAYED_5M',
  ) => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      if (!confirmed || !details?.id) return;
      meetingRequest.current++;
      const result = await api.updateMeetingStatus(details.id, newStatus);
      setDetails((previous: any) => ({
        ...previous,
        [isBuyer ? 'buyerStatus' : 'sellerStatus']: result.newStatus,
      }));
      showToast(
        `Estado actualizado en el Punto Seguro: ${
          newStatus === 'ON_MY_WAY'
            ? 'En camino'
            : newStatus === 'ARRIVED'
              ? 'Ya llegué'
              : 'Tardo 5 minutos'
        }`,
        'info',
      );
    } catch (err: any) {
      showToast(err?.message || 'Error al actualizar estado de llegada', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!escrowId || statusLoading) return;
    setStatusLoading(true);
    try {
      await api.cancelEscrow(escrowId, 'Cancelado por el estudiante');
      setConfirmCancel(false);
      await Promise.all([refreshWallet(), refreshEscrows(), refreshCatalog()]);
      showToast('Compromiso cancelado', 'info');
      navigate('wallet');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo cancelar el compromiso', 'error');
    } finally { setStatusLoading(false); }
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
      await Promise.all([loadMeeting(), refreshEscrows()]);
      showToast('Punto de encuentro confirmado por ambas partes', 'success');
    } catch (err: any) {
      showToast(err?.message || 'El encuentro ya fue confirmado o requiere contraparte', 'info');
    } finally {
      setStatusLoading(false);
    }
  };

  // Real Geolocation Check — Safe and explicit
  const handleTotemCheckin = async () => {
    if (!escrowId) {
      showToast('Primero selecciona o solicita un artículo en custodia', 'warning');
      return;
    }
    setStatusLoading(true);

    const performCheckinWithCoords = async (lat: number, lon: number) => {
      try {
        const dist = haversineMeters(lat, lon, matchedSafePoint.latitude, matchedSafePoint.longitude);
        setUserDistanceMeters(dist);

        if (dist > 50) {
          showToast(
            `Te encuentras a ~${dist}m de ${matchedSafePoint.name}. Debes estar a menos de 50m dentro del campus para validar.`,
            'warning',
          );
        }

        await api.totemCheckin({
          escrowId,
          safePointId: matchedSafePoint.code,
          totemQrPayload: matchedSafePoint.totemQrStaticSecret,
          userLatitude: lat,
          userLongitude: lon,
        });

        await Promise.all([refreshEscrows(), loadMeeting()]);
        showToast(`¡Llegada y ubicación confirmadas en ${matchedSafePoint.code}!`, 'success');
      } catch (err: any) {
        showToast(err?.message || 'Error en validación presencial', 'error');
      } finally {
        setStatusLoading(false);
      }
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          performCheckinWithCoords(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          // Explicitly notify user on deny or cancel — do NOT automatically perform checkin in the background!
          setStatusLoading(false);
          showToast(
            'Ubicación no obtenida. Activa el GPS de tu celular o acércate al tótem del Punto Seguro.',
            'warning',
          );
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 },
      );
    } else {
      setStatusLoading(false);
      showToast('Geolocalización no soportada en este navegador.', 'warning');
    }
  };

  const handleGenerateEd25519Qr = async () => {
    if (!escrowId) return;
    setStatusLoading(true);
    try {
      const res = await api.generateDynamicQr(escrowId);
      const token = res.qrToken || (res as any).token || '';
      const fallback = (res as any).fallbackCode || res.alphanumericFallback || '';
      setQrToken(token);
      setFallbackCode(fallback);
      if (fallback) {
        setRedeemInput(fallback);
      }
      showToast('Código QR de entrega generado (válido por 5 minutos)', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Confirma primero tu llegada en el Punto Seguro', 'warning');
    } finally {
      setStatusLoading(false);
    }
  };

  const redeemQr = async (value: string) => {
    const trimmed = value.trim();
    if (!escrowId || !trimmed || qrValidationInFlight.current) return;
    qrValidationInFlight.current = true;
    setStatusLoading(true);
    try {
      await api.redeemQrCode({
        escrowId,
        ...(trimmed.startsWith('TRK-')
          ? { alphanumericFallback: trimmed }
          : { qrToken: trimmed }),
      });
      await Promise.all([refreshWallet(), refreshEscrows(), refreshCatalog()]);
      showToast('¡Entrega verificada exitosamente! Trokilines liquidados e Impacto registrado.', 'success');
      navigate('impact');
    } catch (err: any) {
      showToast(err?.message || 'No se pudo validar el código de entrega', 'error');
    } finally {
      qrValidationInFlight.current = false;
      setStatusLoading(false);
    }
  };

  const handleRedeemQr = async (e: React.FormEvent) => {
    e.preventDefault();
    await redeemQr(redeemInput);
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
      showToast('Entrega cancelada sin penalidad. Trokilines reembolsados íntegramente.', 'info');
      navigate('wallet');
    } catch (err: any) {
      showToast(err?.message || 'Error al procesar el rechazo', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  const attireText = details?.buyerAttire
    ? typeof details.buyerAttire === 'string'
      ? details.buyerAttire
      : `${details.buyerAttire.upper || ''} ${details.buyerAttire.color || ''}`.trim()
    : 'Por definir en la cita';

  return (
    <div className="flex-1 bg-white px-4 sm:px-6 pt-3 pb-3 flex flex-col select-none">
      <ScreenHeader
        title="Verificación de Entrega"
        subtitle={`Punto Seguro: ${matchedSafePoint.name}`}
        onBack={goBack}
        rightAction={
          <button
            type="button"
            onClick={() => navigate('wallet')}
            className="min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0047FF] transition"
            aria-label="Ver mis compromisos"
          >
            Compromisos
          </button>
        }
        className="mb-4"
      />

      {!escrowId ? (
        <div className="rounded-[22px] bg-slate-50 border border-slate-200 p-6 text-center my-auto">
          <div className="w-14 h-14 rounded-full bg-blue-100 text-[#0047FF] flex items-center justify-center mx-auto mb-3">
            <QrCode className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-1">
            No tienes un compromiso de entrega activo
          </h2>
          <p className="text-xs text-slate-600 mb-5 max-w-sm mx-auto">
            Solicita un artículo desde el catálogo o acepta una necesidad para coordinar el encuentro presencial en campus.
          </p>
          <button
            type="button"
            onClick={() => navigate('swipe')}
            className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold shadow-sm active:scale-95 transition"
          >
            Explorar Artículos en Campus
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Article and counterpart */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center gap-3">
              {activeMeeting?.itemImageUrl ? (
                <img
                  src={activeMeeting.itemImageUrl}
                  alt={activeMeeting.itemTitle || 'Artículo'}
                  className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-8 h-8 text-[#0047FF]" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-[#0047FF] uppercase tracking-wider">
                  Compromiso #{escrowId.slice(0, 8)}
                </span>
                <h2 className="text-sm font-bold text-slate-900 break-words mt-1">
                  {activeMeeting?.itemTitle || 'Material Académico PUCP'}
                </h2>
                <div className="flex items-center gap-1.5 mt-2">
                  <TrokiCoin size={24} />
                  <span className="text-base font-bold text-[#006699]">
                    {activeMeeting?.itemPriceTL ?? fallbackEscrow?.amountTL ?? 0} TL
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isBuyer ? 'Donante / Emisor' : 'Receptor / Solicitante'}
                </p>
                <p className="text-xs font-bold text-slate-800 mt-0.5 break-words">
                  {name || 'Estudiante PUCP'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-[#0047FF]">
                {isBuyer ? 'ERES RECEPTOR' : 'ERES DONANTE'}
              </span>
            </div>
          </div>

          {/* Meeting details */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#001E5A]">Datos de la entrega</h3>
            <div className="space-y-2 text-xs">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Punto Seguro</p>
                <p className="text-slate-800 font-medium mt-0.5">{matchedSafePoint.name}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Fecha y hora</p>
                <p className="text-slate-800 font-medium mt-0.5">
                  {details?.scheduledAt
                    ? new Date(details.scheduledAt).toLocaleString('es-PE', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : 'Horario coordinado'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Vestimenta del solicitante</p>
                <p className="text-slate-800 font-medium mt-0.5">{attireText}</p>
              </div>
            </div>
            <p
              className={`rounded-xl px-3 py-2 text-xs font-bold ${
                confirmed
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-blue-50 text-[#0047FF] border border-blue-200'
              }`}
            >
              {confirmed ? '✓ Encuentro confirmado por ambas partes' : 'Pendiente de confirmación'}
            </p>
          </div>

          {!confirmed && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-4">
              <p className="text-xs font-semibold text-[#001E5A]">
                {meetingError ||
                  (!details
                    ? 'Cargando encuentro…'
                    : isBuyer
                      ? 'Esperando confirmación del donante.'
                      : 'Revisa los datos y confirma el encuentro.')}
              </p>
              <div className="flex items-stretch gap-3">
                {details && !isBuyer && details.proposerId !== user?.id && (
                  <button
                    type="button"
                    disabled={statusLoading}
                    onClick={handleAcceptMeeting}
                    className="min-h-[44px] min-w-0 flex-1 px-3 py-2 rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold disabled:opacity-50 transition"
                  >
                    Confirmar encuentro
                  </button>
                )}
                {isBuyer && (
                  <button
                    type="button"
                    disabled={statusLoading}
                    onClick={loadMeeting}
                    className="min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0047FF] transition flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Actualizar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={statusLoading}
                  onClick={() => setConfirmCancel(true)}
                  className="min-h-[44px] px-4 rounded-xl bg-white text-red-600 border border-red-200 hover:bg-red-50 text-xs font-bold transition disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {confirmed && (
            <>
              <ArrivalStatusPanel
                ownStatus={isBuyer ? details.buyerStatus : details.sellerStatus}
                counterpartStatus={isBuyer ? details.sellerStatus : details.buyerStatus}
                counterpartName={name || (isBuyer ? 'Publicador' : 'Solicitante')}
                counterpartCheckinDone={counterpartCheckinDone}
                loading={statusLoading}
                error={meetingError}
                onRefresh={loadMeeting}
                onSelect={handleUpdateArrivalStatus}
              />

          {/* Step 2: Confirmation + QR Generation */}
          <div className="rounded-2xl bg-[#0047FF] p-5 text-white text-center space-y-3 shadow-md">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FCC015] flex items-center justify-center gap-1.5">
              <MapPin className="w-4 h-4" />
              <span>2. Validación de Ubicación y Código QR</span>
            </p>

            {userDistanceMeters !== null && (
              <p className="text-xs font-semibold text-white/90 bg-white/10 py-1 px-3 rounded-lg inline-block">
                Distancia estimada: ~{userDistanceMeters} metros del punto seguro
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                disabled={statusLoading}
                onClick={handleTotemCheckin}
                className={`flex-1 min-h-[44px] rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 ${
                  checkinDone
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white text-[#001E5A] hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{checkinDone ? 'Llegada Validada' : 'Validar GPS en Punto'}</span>
              </button>

              <button
                type="button"
                disabled={statusLoading || !checkinDone || !counterpartCheckinDone}
                onClick={isBuyer ? () => setShowQrValidation(value => !value) : handleGenerateEd25519Qr}
                aria-expanded={isBuyer ? showQrValidation : undefined}
                aria-controls={isBuyer ? 'qr-validation-options' : undefined}
                className="disabled:opacity-50 disabled:cursor-not-allowed flex-1 min-h-[44px] rounded-xl bg-[#FCC015] hover:bg-[#E5AC10] text-[#001E5A] font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <QrCode className="w-4 h-4" />
                <span>{isBuyer ? 'Validar QR' : 'Generar QR'}</span>
              </button>
            </div>

                {!isBuyer && (qrSvg || qrDataUrl) && (
                  <div className="bg-white rounded-2xl p-4 mx-auto max-w-[240px] text-[#001E5A] mt-2 shadow-sm flex flex-col items-center">
                    {qrSvg ? (
                      <div
                        dangerouslySetInnerHTML={{ __html: qrSvg }}
                        className="w-44 h-44 mx-auto flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                      />
                    ) : (
                      <img
                        src={qrDataUrl}
                        alt="Código QR de verificación"
                        className="w-44 h-44 mx-auto object-contain"
                      />
                    )}
                    <p className="text-xs font-extrabold tracking-widest mt-2 bg-slate-100 px-3 py-1 rounded-lg text-[#001E5A]">
                      {fallbackCode || 'TRK-***'}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Válido por 5 minutos para el intercambio
                    </p>
                  </div>
                )}
            {(!checkinDone || !counterpartCheckinDone) && <p className="text-xs text-white/90">Ambos deben validar su ubicación para habilitar el QR.</p>}
            {isBuyer && showQrValidation && checkinDone && counterpartCheckinDone && (
              <form id="qr-validation-options" onSubmit={handleRedeemQr} className="border-t border-white/25 pt-4 space-y-4 text-left">
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" disabled={statusLoading} onClick={() => { setShowManualCode(false); void handleStartCameraScan(); }} className="min-h-[64px] min-w-0 px-2 py-3 rounded-xl border border-white/30 bg-white/10 text-white hover:bg-white/20 text-xs font-bold flex flex-col items-center justify-center gap-2 transition disabled:opacity-50">
                    <Camera className="w-5 h-5" />
                    <span>Escanear QR</span>
                  </button>
                  <button type="button" disabled={statusLoading} onClick={() => setShowManualCode(value => !value)} aria-expanded={showManualCode} aria-controls="delivery-code-entry" className={`min-h-[64px] min-w-0 px-2 py-3 rounded-xl border text-white hover:bg-white/20 text-xs font-bold flex flex-col items-center justify-center gap-2 transition disabled:opacity-50 ${showManualCode ? 'border-[#FCC015] bg-white/20' : 'border-white/30 bg-white/10'}`}>
                    <Keyboard className="w-5 h-5" />
                    <span>Ingresar código</span>
                  </button>
                </div>
                {showManualCode && (
                  <div id="delivery-code-entry" className="space-y-3">
                    <label htmlFor="delivery-code" className="block text-xs font-semibold text-white">Código de entrega</label>
                    <input id="delivery-code" type="text" value={redeemInput} onChange={(e) => setRedeemInput(e.target.value)} placeholder="Ingresa el código del publicador" className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white text-slate-900 border border-slate-200 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#FCC015]" />
                    <button type="submit" disabled={statusLoading || !redeemInput.trim()} className="w-full min-h-[44px] px-4 rounded-xl bg-[#FCC015] hover:bg-[#E5AC10] text-[#001E5A] text-xs font-bold transition disabled:opacity-50">Validar código</button>
                  </div>
                )}
              </form>
            )}
          </div>

          {isBuyer && (
            <div className="space-y-2">
              <button type="button" disabled={statusLoading} onClick={handleRejectDelivery} className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-red-50 border border-red-300 text-red-700 font-bold text-sm hover:bg-red-100 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-50">
                <AlertTriangle className="w-5 h-5 shrink-0" />Rechazar artículo
              </button>
              <p className="text-[11px] text-slate-500 text-center">Si el artículo no corresponde a lo ofrecido: devolución íntegra sin penalidad.</p>
            </div>
          )}

            </>
          )}
        </div>
      )}

      {confirmCancel && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="cancel-meeting-title" className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto"><AlertTriangle className="w-6 h-6" /></div>
            <div className="text-center">
              <h3 id="cancel-meeting-title" className="text-base font-extrabold text-slate-900">¿Deseas cancelar este compromiso?</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">Si cancelas con menos de 6 horas para la cita programada en el Punto Seguro, podría aplicar una penalidad de asistencia conforme a las normas de convivencia PUCP.</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" disabled={statusLoading} onClick={() => setConfirmCancel(false)} className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition disabled:opacity-50">No cancelar</button>
              <button type="button" disabled={statusLoading} onClick={handleCancel} className="flex-1 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm disabled:opacity-50">{statusLoading ? 'Cancelando…' : 'Sí, cancelar'}</button>
            </div>
          </div>
        </div>
      )}
      {/* Optical Camera Modal */}
      {showCameraScanner && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-4 flex items-center justify-between border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-[#0047FF]" />
                <h3 className="text-sm font-bold text-slate-900">Escanear Código QR</h3>
              </div>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-square bg-black flex items-center justify-center overflow-hidden">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="absolute inset-8 border-2 border-[#FCC015] rounded-2xl pointer-events-none animate-pulse" />
            </div>

            <div className="p-4 text-center space-y-2">
              <p className="text-xs text-slate-600">
                Apunta tu cámara al código QR mostrado en la pantalla de la contraparte.
              </p>
              <button
                type="button"
                onClick={() => { handleCloseCamera(); setShowManualCode(true); }}
                className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
              >
                Ingresar código manual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
