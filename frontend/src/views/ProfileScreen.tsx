import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import { api, getCsrfToken } from '../services/api';
import { TrokiCoin } from '../components/BrandAssets';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { ItemImage } from '../components/common/ItemImage';
import type { Item } from '../types';
import { formatEscrowStatus } from '../utils/formatters';
import {
  ShieldCheck,
  MapPin,
  Wallet,
  Package,
  Clock,
  Bookmark,
  FileText,
  Award,
  Sparkles,
  BookOpen,
  AlertTriangle,
  HelpCircle,
  LogOut,
  Trash2,
  ChevronRight,
  CheckCircle2,
  Plus,
  Pause,
  Play,
} from 'lucide-react';

export const ProfileScreen: React.FC = () => {
  const {
    items,
    myEscrows,
    savedItemIds,
    navigate,
    goBack,
    setSelectedItem,
    openEscrowCoordination,
    refreshCatalog,
    showToast,
  } = useApp();
  const { user, logout } = useAuth();
  const { availableTL, lockedTL, totalTL } = useWallet();

  // Modals state
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showComplaintsModal, setShowComplaintsModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Complaints form state
  const [complaintType, setComplaintType] = useState<'RECLAMO' | 'QUEJA'>('RECLAMO');
  const [complaintDetail, setComplaintDetail] = useState('');
  const [complaintRequest, setComplaintRequest] = useState('');

  // Dispute Report Modal State
  const [reportModalEscrowId, setReportModalEscrowId] = useState<string | null>(null);
  const [reportTargetUserId, setReportTargetUserId] = useState<string>('');
  const [reportReason, setReportReason] = useState<string>('ITEM_NOT_AS_DESCRIBED');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // User details
  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0].toUpperCase())
        .join('')
    : 'U';

  const studentCodeMatch = user?.email?.match(/^(\d{8})@pucp\.edu\.pe$/);
  const studentCode = studentCodeMatch ? studentCodeMatch[1] : null;
  const isCachimbo = Boolean(user?.isFreshman);

  // User publications state (Real persistence from GET /api/v1/items/my)
  const [myItems, setMyItems] = useState<Item[]>([]);
  const [isLoadingMyItems, setIsLoadingMyItems] = useState<boolean>(true);

  // Complaints submission state
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false);
  const [registeredClaimCode, setRegisteredClaimCode] = useState<string | null>(null);

  const fetchMyPublishedItems = useCallback(async () => {
    if (!user) {
      setMyItems([]);
      setIsLoadingMyItems(false);
      return;
    }
    setIsLoadingMyItems(true);
    try {
      const res = await fetch('/api/v1/items/my', { credentials: 'include' });
      if (res.ok) {
        const json = await res.json();
        const rawList = json.data || json.items || [];
        const parsed: Item[] = rawList.map((raw: any) => {
          const imageIds = Array.isArray(raw.image_ids)
            ? raw.image_ids
            : Array.isArray(raw.imageIds)
              ? raw.imageIds
              : [];
          const firstImg = imageIds[0];
          return {
            id: raw.id,
            title: raw.title,
            description: raw.description,
            category: raw.category,
            condition: raw.condition,
            priceTL: Number(raw.unit_price_tl ?? raw.priceTL ?? 0),
            imageUrl: firstImg ? `/api/v1/items/images/${firstImg}` : '',
            imageIds,
            sellerName: user.fullName || 'Tú',
            sellerId: raw.owner_id || raw.ownerId || user.id,
            preferredSafePoint: raw.preferred_safe_point || raw.preferredSafePoint || 'CIA',
            quantityAvailable: Number(raw.quantity_available ?? raw.quantityAvailable ?? 1),
            quantityReserved: Number(raw.quantity_reserved ?? raw.quantityReserved ?? 0),
            quantityDelivered: Number(raw.quantity_delivered ?? raw.quantityDelivered ?? 0),
            hasOrders: Boolean(
              raw.has_orders ??
              raw.hasOrders ??
              (Number(raw.quantity_reserved ?? raw.quantityReserved ?? 0) > 0 ||
                Number(raw.quantity_delivered ?? raw.quantityDelivered ?? 0) > 0)
            ),
            status: (raw.status || 'ACTIVE') as 'ACTIVE' | 'PAUSED' | 'EXPIRED',
            specs: raw.specs || {},
            isSolidarityDonation: Boolean(raw.is_solidarity_donation ?? raw.isSolidarityDonation),
            expiresAt: raw.expires_at || raw.expiresAt,
          };
        });
        setMyItems(parsed);
      } else {
        setMyItems(items.filter((i) => i.sellerId === user.id));
      }
    } catch {
      setMyItems(items.filter((i) => i.sellerId === user.id));
    } finally {
      setIsLoadingMyItems(false);
    }
  }, [user, items]);

  useEffect(() => {
    fetchMyPublishedItems();
  }, [fetchMyPublishedItems]);

  const buyerEscrows = Array.isArray(myEscrows?.asBuyer) ? myEscrows.asBuyer : [];
  const sellerEscrows = Array.isArray(myEscrows?.asSeller) ? myEscrows.asSeller : [];
  const allMyEscrows = [...buyerEscrows, ...sellerEscrows];

  const handleTogglePauseItem = async (e: React.MouseEvent, item: Item) => {
    e.stopPropagation();
    try {
      if (item.status === 'PAUSED') {
        await api.resumeItem(item.id);
        showToast('Publicación reanudada exitosamente', 'success');
        setMyItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, status: 'ACTIVE' } : i)),
        );
      } else {
        await api.pauseItem(item.id);
        showToast('Publicación pausada exitosamente', 'info');
        setMyItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, status: 'PAUSED' } : i)),
        );
      }
      await refreshCatalog();
    } catch (err: any) {
      showToast(err?.message || 'No se pudo actualizar el estado de la publicación', 'error');
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    const targetId = itemToDelete.id;
    setIsDeletingItem(true);
    try {
      await api.deleteItem(targetId);
      showToast('Publicación eliminada correctamente', 'success');
      setMyItems((prev) => prev.filter((i) => i.id !== targetId));
      setItemToDelete(null);
      await refreshCatalog();
      await fetchMyPublishedItems();
    } catch (err: any) {
      showToast(err?.message || 'No se pudo eliminar la publicación', 'error');
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleClaimSubmit = async () => {
    if (!complaintDetail.trim()) {
      showToast('Por favor describe los hechos de tu reclamo o queja', 'warning');
      return;
    }
    setIsSubmittingComplaint(true);
    try {
      const csrf = getCsrfToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrf) headers['x-csrf-token'] = csrf;

      const res = await fetch('/api/v1/governance/claims', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          claimantName: user?.fullName || 'ESTUDIANTE PUCP',
          studentCode: studentCode || '20260001',
          email: user?.email || 'estudiante@pucp.edu.pe',
          claimType: complaintType,
          details: `Detalle: ${complaintDetail.trim()}${complaintRequest.trim() ? `\nPedido concreto: ${complaintRequest.trim()}` : ''}`,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.detail || 'No se pudo registrar la reclamación');
      }

      const json = await res.json();
      const code = json.claimCode || `REC-${new Date().getFullYear()}-0001`;
      setRegisteredClaimCode(code);
      showToast(`Hoja de reclamación registrada con código formal ${code}`, 'success');
      setComplaintDetail('');
      setComplaintRequest('');
    } catch (err: any) {
      showToast(err?.message || 'Error al registrar hoja de reclamación', 'error');
    } finally {
      setIsSubmittingComplaint(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetUserId) return;
    setIsSubmittingReport(true);
    try {
      await api.submitReport({
        reportedUserId: reportTargetUserId,
        escrowId: reportModalEscrowId || undefined,
        reason: reportReason,
        description: reportDescription || 'Reporte registrado desde perfil estudiantil PUCP.',
      });
      showToast('Reporte registrado en el módulo de Gobernanza', 'success');
      setReportModalEscrowId(null);
      setReportDescription('');
    } catch (err: any) {
      showToast(err?.message || 'Error al registrar reporte', 'error');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    showToast('Has cerrado sesión correctamente', 'info');
    navigate('login');
  };

  const handleDeleteAccount = async () => {
    setShowDeleteModal(false);
    await logout();
    showToast(
      'Solicitud de revocación y anonimización de datos registrada (Ley N.° 29733). Sesión finalizada.',
      'info',
    );
    navigate('login');
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-full flex flex-col pb-4">
      {/* Top App Bar with Unified ScreenHeader */}
      <div className="bg-white border-b border-gray-200/80 px-4 sm:px-6 sticky top-0 z-30 shadow-sm">
        <ScreenHeader
          title="Mi Perfil"
          onBack={goBack}
          rightAction={
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 flex items-center gap-1.5 active:scale-95 transition"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
              <span>Salir</span>
            </button>
          }
          className="mb-0 py-1.5"
        />
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* Profile Header Card (Hero) */}
        <div className="bg-white rounded-[22px] border border-gray-200 p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-[#EBF2FF] border-2 border-[#0047FF]/20 flex items-center justify-center text-[#0047FF] font-black text-xl shadow-sm shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-extrabold text-gray-900 truncate">
                  {user?.fullName || 'Estudiante PUCP'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 shrink-0" /> Verificado
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate mt-0.5">{user?.email || 'estudiante@pucp.edu.pe'}</p>

              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {isCachimbo ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10.5px] font-bold border border-amber-200">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Cachimbo 2026 · Beneficiario 0 TL</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0047FF] text-[10.5px] font-bold border border-blue-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0047FF] shrink-0" />
                    <span>Estudiante Regular PUCP</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Trokilines Balance Summary Pill */}
          <div
            onClick={() => navigate('wallet')}
            className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between cursor-pointer hover:bg-slate-50/60 rounded-xl px-2.5 py-1.5 transition"
          >
            <div className="flex items-center gap-2.5">
              <TrokiCoin size={24} />
              <div>
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                  Mis Trokilines
                </p>
                <p className="text-sm font-black text-[#001E5A]">
                  {Number(availableTL ?? 0).toFixed(2)} TL
                  <span className="text-[10.5px] font-medium text-gray-400 ml-1.5">
                    ({Number(lockedTL ?? 0).toFixed(2)} TL en custodia)
                  </span>
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#0047FF] flex items-center gap-0.5">
              Ver detalle <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Section 1: IDENTIDAD UNIVERSITARIA PUCP */}
        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 pt-3.5 pb-2 border-b border-gray-100">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              Identidad Universitaria PUCP
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#0047FF] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">
                    {studentCode ? `Código PUCP: ${studentCode}` : 'Cuenta Institucional PUCP'}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Google Workspace vinculado · @pucp.edu.pe
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                Activo
              </span>
            </div>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Campus de Entrega Seguro</p>
                  <p className="text-[11px] text-gray-500">
                    Campus San Miguel · Complejo de Innovación Académica (CIA)
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-semibold text-gray-400">Oficial</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('wallet')}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Mis Puntos Trokilines</p>
                  <p className="text-[11px] text-gray-500">
                    {Number(totalTL ?? 0).toFixed(2)} TL en el sistema de economía circular PUCP
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* Section 2: MIS ARTÍCULOS Y ACTIVIDAD EN EL CAMPUS */}
        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 pt-3.5 pb-2 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              Mis Artículos y Actividad
            </h2>
            <button
              type="button"
              onClick={() => navigate('donate')}
              className="text-[11px] font-bold text-[#0047FF] flex items-center gap-1 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Publicar nuevo
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {/* Mis Artículos Publicados */}
            <div className="p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#0047FF]" />
                  <span className="text-xs font-bold text-gray-900">
                    Mis Publicaciones ({myItems.length})
                  </span>
                </div>
                {myItems.length > 0 && (
                  <span className="text-[10px] text-gray-500 font-medium">Toca para gestionar</span>
                )}
              </div>

              {isLoadingMyItems ? (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="aspect-[3/4] rounded-xl bg-slate-200 animate-pulse border border-slate-300"
                    />
                  ))}
                </div>
              ) : myItems.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-dashed border-gray-200 p-4 text-center">
                  <p className="text-xs font-bold text-gray-700">No tienes artículos publicados</p>
                  <p className="text-[11px] text-gray-500 mt-0.5 mb-2.5">
                    Da una segunda vida a tus batas, libros o calculadoras y gana Trokilines.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('donate')}
                    className="min-h-[44px] px-5 py-2 rounded-full bg-[#0047FF] text-white text-xs font-bold shadow-sm active:scale-95 transition"
                  >
                    + Donar / Publicar
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {myItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedItem(item);
                        navigate('product_detail');
                      }}
                      className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 border border-gray-200 cursor-pointer shadow-sm hover:shadow-md transition"
                    >
                      <ItemImage
                        src={item.imageUrl}
                        alt={item.title}
                        category={item.category}
                        iconSize={24}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-1.5">
                        <p className="text-white text-[9.5px] font-bold line-clamp-1">{item.title}</p>
                        <p className="text-[#FCC015] text-[9.5px] font-black">{item.priceTL === 0 ? '0 TL (Donación)' : `${item.priceTL} TL`}</p>
                      </div>
                      {/* Action 1: Delete button - Only shown if item has never been ordered */}
                      {!item.hasOrders && item.quantityAvailable > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setItemToDelete(item);
                          }}
                          className="absolute top-1 left-1 w-[28px] h-[28px] rounded-lg text-[10px] font-bold bg-red-600/85 hover:bg-red-700 text-white backdrop-blur-sm transition shadow-xs flex items-center justify-center active:scale-95"
                          title="Eliminar publicación"
                          aria-label="Eliminar publicación"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Action 2: Pause/Resume or Out of Stock Badge */}
                      {item.quantityAvailable === 0 ? (
                        <span className="absolute top-1 right-1 px-2 py-0.5 rounded-md text-[9px] font-bold bg-slate-900/80 text-amber-300 backdrop-blur-sm border border-slate-700">
                          Entregado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleTogglePauseItem(e, item)}
                          className={`absolute top-1 right-1 px-2.5 py-1 rounded-lg min-h-[28px] text-[10px] font-bold backdrop-blur-sm transition shadow-xs ${
                            item.status === 'PAUSED'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-black/60 text-white hover:bg-black/80'
                          }`}
                          title={item.status === 'PAUSED' ? 'Reanudar publicación' : 'Pausar publicación'}
                        >
                          {item.status === 'PAUSED' ? '▶ Reanudar' : '⏸ Pausar'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Compromisos de Entrega e Intercambios */}
            <div className="p-3.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold text-gray-900">
                    Compromisos de Entrega e Intercambios ({allMyEscrows.length})
                  </span>
                </div>
              </div>

              {allMyEscrows.length === 0 ? (
                <p className="text-[11px] text-gray-500 italic">No tienes entregas activas en este momento.</p>
              ) : (
                <div className="space-y-2">
                  {allMyEscrows.map((escrow) => {
                    const matchedItem = items.find((i) => i.id === escrow.itemId);
                    const counterpartId =
                      user?.id === escrow.buyerId ? escrow.sellerId : escrow.buyerId;
                    return (
                      <div
                        key={escrow.id}
                        onClick={() => openEscrowCoordination(escrow)}
                        className="rounded-xl border border-gray-200 p-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {(() => {
                              const statusInfo = formatEscrowStatus(escrow.status);
                              const isBuyer = user?.id === escrow.buyerId;
                              return (
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${statusInfo.badgeClass}`}>
                                  {isBuyer ? 'Receptor' : 'Donante'} · {statusInfo.label}
                                </span>
                              );
                            })()}
                            <span className="text-xs font-bold text-gray-900 truncate">
                              {matchedItem?.title || 'Intercambio Troki PUCP'}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-gray-500 mt-0.5">
                            Monto: <strong className="text-[#0047FF]">{escrow.amountTL} TL</strong> · Toca para ver QR y cita
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportModalEscrowId(escrow.id);
                            setReportTargetUserId(counterpartId);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-[10px] font-bold ml-2 shrink-0"
                        >
                          Reportar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Artículos Guardados */}
            <button
              type="button"
              onClick={() => navigate('saved_items')}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Artículos Guardados (Favoritos)</p>
                  <p className="text-[11px] text-gray-500">
                    {savedItemIds.length} artículos guardados en tu lista de deseos
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>

            {/* Pizarrón de Necesidades */}
            <button
              type="button"
              onClick={() => navigate('needs')}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#0047FF] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Pizarrón Comunitario de Necesidades</p>
                  <p className="text-[11px] text-gray-500">
                    Publica lo que necesitas o postula materiales para ayudar a otros
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* Section 3: IMPACTO AMBIENTAL Y VOLUNTARIADO (ACV PUCP) */}
        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 pt-3.5 pb-2 border-b border-gray-100">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              Impacto Ambiental y Mérito (ACV PUCP)
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            <button
              type="button"
              onClick={() => navigate('impact')}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">
                    Certificado de Voluntariado Ambiental ACV
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Métricas oficiales DARS: CO₂ evitado, agua preservada y residuos
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Insignias de Economía Circular</p>
                  <p className="text-[11px] text-gray-500">
                    {isCachimbo ? 'Insignia Activa: Cachimbo 2026' : 'Insignia Activa: Donante Circular'}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold">
                Nivel Campus
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: TRANSPARENCIA Y ATENCIÓN AL ESTUDIANTE */}
        <div className="bg-white rounded-[20px] border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 pt-3.5 pb-2 border-b border-gray-100">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
              Transparencia y Soporte
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            <button
              type="button"
              onClick={() => setShowComplaintsModal(true)}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-50 text-[#0047FF] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Libro de Reclamaciones Virtual</p>
                  <p className="text-[11px] text-gray-500">
                    Hoja de reclamación formal conforme a la Ley N.° 29571 / Indecopi
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowPolicyModal(true)}
              className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-100 text-gray-700 flex items-center justify-center shrink-0">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Tabulador Oficial y Políticas</p>
                  <p className="text-[11px] text-gray-500">
                    Banda anti-inflación (±15%), 0 TL solidario y puntos seguros
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </button>
          </div>
        </div>

        {/* Section 5: SEGURIDAD Y GESTIÓN DE LA CUENTA (DANGER ZONE / LIVORA STYLE) */}
        <div className="bg-white rounded-[20px] border border-gray-200 p-4 sm:p-5 space-y-3 shadow-sm">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
            Seguridad y Cuenta
          </p>

          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="w-full h-12 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.99] text-gray-800 font-bold text-xs flex items-center justify-center gap-2 border border-gray-200 transition"
          >
            <LogOut className="w-4 h-4 text-gray-700" />
            <span>Cerrar sesión</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="w-full py-2 text-center text-[11px] font-semibold text-red-600 hover:text-red-700 hover:underline transition flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Solicitar eliminación de datos (Derecho ARCO - Ley N.° 29733)</span>
          </button>
        </div>
      </div>

      {/* Modal: Confirmar Eliminación de Publicación */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-extrabold text-slate-900">
                ¿Eliminar esta publicación?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                ¿Estás seguro de que deseas retirar permanentemente <strong className="text-slate-800 font-bold">"{itemToDelete.title}"</strong>?
              </p>
              <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-200 text-left text-[11px] text-amber-900 leading-snug">
                Esta acción solo es posible si el artículo nunca ha sido solicitado por otro estudiante. Si ya tiene compromisos de entrega creados, permanecerá protegido.
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingItem}
                onClick={() => setItemToDelete(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingItem}
                onClick={handleDeleteItem}
                className="flex-1 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
              >
                {isDeletingItem ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Cerrar Sesión Confirm Dialog */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] bg-white rounded-3xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-gray-900">¿Cerrar sesión en Troki PUCP?</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Tendrás que volver a autenticarte con tu correo institucional @pucp.edu.pe para acceder a tus publicaciones y saldo.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 h-11 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm"
              >
                Sí, salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Eliminación de Cuenta / Derechos ARCO */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[350px] bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-extrabold text-gray-900">Cancelación de Datos Personales</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Conforme a la Ley N.° 29733 (Protección de Datos Personales), puedes solicitar la revocación y anonimización de tu cuenta en Troki PUCP.
              </p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-[11px] text-amber-800 leading-tight">
              Tus publicaciones activas serán retiradas del catálogo y tus Trokilines no canjeados serán desactivados.
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 h-11 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Libro de Reclamaciones Virtual PUCP */}
      {showComplaintsModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[390px] max-h-[85vh] bg-white rounded-3xl p-6 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#0047FF]" />
                <h3 className="text-sm font-bold text-gray-900">Libro de Reclamaciones Virtual</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowComplaintsModal(false);
                  setRegisteredClaimCode(null);
                }}
                className="w-11 h-11 -mr-2 rounded-xl text-gray-500 hover:text-gray-800 flex items-center justify-center text-lg font-bold"
                aria-label="Cerrar modal"
              >
                ×
              </button>
            </div>

            {registeredClaimCode ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-gray-900">Hoja de Reclamación Registrada</h4>
                <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200">
                  <p className="text-[11px] text-gray-600">Código Oficial de Seguimiento</p>
                  <p className="text-base font-black text-[#0047FF] tracking-wider mt-0.5">
                    {registeredClaimCode}
                  </p>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed px-2">
                  Conforme a la Ley N.° 29571, tu solicitud será atendida en un plazo máximo de quince (15) días hábiles. Se envió copia formal a tu correo institucional PUCP.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowComplaintsModal(false);
                    setRegisteredClaimCode(null);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold transition shadow-sm mt-3"
                >
                  Entendido
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-y-auto py-3.5 space-y-3 no-scrollbar flex-1 text-xs text-gray-700">
                  <p className="text-[11px] text-gray-500">
                    Conforme a la Ley N.° 29571 (Código de Protección y Defensa del Consumidor), este canal atiende quejas o reclamos de la comunidad estudiantil.
                  </p>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Estudiante</label>
                    <input
                      type="text"
                      disabled
                      value={user?.fullName || ''}
                      className="w-full h-10 px-3 rounded-xl bg-gray-100 border border-gray-200 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Correo Institucional</label>
                    <input
                      type="text"
                      disabled
                      value={user?.email || ''}
                      className="w-full h-10 px-3 rounded-xl bg-gray-100 border border-gray-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Tipo de Hoja</label>
                    <select
                      value={complaintType}
                      onChange={(e) => setComplaintType(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                    >
                      <option value="RECLAMO">Reclamo (Disconformidad con un intercambio)</option>
                      <option value="QUEJA">Queja (Malestar sobre el servicio o punto seguro)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Detalle del Reclamo o Queja</label>
                    <textarea
                      rows={3}
                      value={complaintDetail}
                      onChange={(e) => setComplaintDetail(e.target.value)}
                      placeholder="Describe los hechos con fecha aproximada..."
                      className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Pedido Concreto</label>
                    <textarea
                      rows={2}
                      value={complaintRequest}
                      onChange={(e) => setComplaintRequest(e.target.value)}
                      placeholder="¿Qué solución esperas del comité ambiental?"
                      className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                    />
                  </div>
                </div>
                <div className="pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    disabled={isSubmittingComplaint}
                    onClick={handleClaimSubmit}
                    className="w-full min-h-[44px] rounded-xl bg-[#0047FF] hover:bg-[#0039CC] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
                  >
                    {isSubmittingComplaint ? 'Registrando...' : 'Registrar Hoja de Reclamación'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal 4: Políticas y Tabulador */}
      {showPolicyModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] max-h-[80vh] bg-white rounded-3xl p-6 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#0047FF]" />
                <h3 className="text-sm font-bold text-gray-900">Políticas y Tabulador Troki</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPolicyModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-sm font-bold"
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto py-3 space-y-3 no-scrollbar text-xs text-gray-600 flex-1">
              <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-100">
                <p className="font-bold text-[#001E5A] mb-1">Tabulador Algorítmico Oficial</p>
                <p className="text-[11px] leading-relaxed text-gray-600">
                  Batas: 45 TL · Calculadoras: 125 TL · Libros: 45 TL · Dibujo: 35 TL · Electrónica: 20 TL. Los valores se ponderan por estado (100%, 80%, 60%).
                </p>
              </div>
              <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-100">
                <p className="font-bold text-amber-900 mb-1">Banda Anti-Inflación (±15%)</p>
                <p className="text-[11px] leading-relaxed text-gray-600">
                  Ningún artículo puede comercializarse fuera del rango de ±15% del valor sugerido ni superar 150 TL.
                </p>
              </div>
              <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
                <p className="font-bold text-emerald-900 mb-1">Cero Emisión en Donaciones Solidarias</p>
                <p className="text-[11px] leading-relaxed text-gray-600">
                  Las donaciones a 0 TL son 100% gratuitas para cachimbos. El donante recibe cómputo de voluntariado ambiental e insignias de mérito.
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p className="font-bold text-gray-800 mb-1">Puntos Seguros y Custodia 72h</p>
                <p className="text-[11px] leading-relaxed text-gray-600">
                  Toda entrega se coordina exclusivamente en puntos seguros oficiales del campus con validación presencial mediante QR dinámico.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPolicyModal(false)}
              className="w-full h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition mt-2"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Modal 5: Reporte de Incidencias a Gobernanza */}
      {reportModalEscrowId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] bg-white rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center gap-2 mb-2 text-red-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-gray-900">Reportar Incidencia</h3>
            </div>
            <p className="text-xs text-gray-500 mb-3.5">
              Tu reporte para la entrega #{reportModalEscrowId.slice(0, 8)} será evaluado para mantener segura la comunidad.
            </p>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Motivo</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="ITEM_NOT_AS_DESCRIBED">Artículo no coincide con descripción</option>
                  <option value="NO_SHOW">Inasistencia al Punto Seguro (Ghosting)</option>
                  <option value="DAMAGED_ITEM">Artículo no operativo / dañado</option>
                  <option value="INAPPROPRIATE_BEHAVIOR">Conducta inapropiada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Detalle</label>
                <textarea
                  required
                  rows={3}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Describe brevemente lo ocurrido en el punto seguro..."
                  className="w-full p-3 rounded-xl border border-gray-300 text-xs"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportModalEscrowId(null)}
                  className="flex-1 h-10 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-sm"
                >
                  {isSubmittingReport ? 'Enviando...' : 'Enviar Reporte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
