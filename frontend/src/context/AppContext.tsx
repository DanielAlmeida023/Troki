import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  ScreenView,
  Item,
  MeetingCoordination,
  NeedPost,
  SafePoint,
  EscrowRecord,
} from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useWallet } from './WalletContext';

interface ToastMessage {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextType {
  currentView: ScreenView;
  navigate: (view: ScreenView) => void;
  goBack: () => void;
  items: Item[];
  isLoadingItems: boolean;
  refreshCatalog: (filters?: {
    q?: string;
    category?: string;
    condition?: string;
    affordableForMe?: boolean;
  }) => Promise<void>;
  selectedItem: Item | null;
  setSelectedItem: (item: Item | null) => void;
  savedItemIds: string[];
  toggleSaveItem: (itemId: string) => void;
  savedItems: Item[];
  safePoints: SafePoint[];
  myEscrows: { asBuyer: EscrowRecord[]; asSeller: EscrowRecord[] };
  refreshEscrows: () => Promise<void>;
  activeMeeting: MeetingCoordination | null;
  setActiveMeeting: (meeting: MeetingCoordination | null) => void;
  openEscrowCoordination: (escrow: EscrowRecord) => Promise<void>;
  createRealMeetingAndEscrow: (params: {
    item: Item;
    safePointId: string;
    safePointName: string;
    scheduledAt: string;
    buyerAttire: { upper: string; color: string; accessory?: string };
  }) => Promise<MeetingCoordination>;
  needs: NeedPost[];
  refreshNeeds: (q?: string, category?: string) => Promise<void>;
  toast: ToastMessage | null;
  showToast: (message: string, type?: ToastMessage['type']) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { refreshWallet } = useWallet();

  const [currentView, setCurrentView] = useState<ScreenView>('splash');
  const [history, setHistory] = useState<ScreenView[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState<boolean>(true);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [savedItemIds, setSavedItemIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('troki_saved_ids_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [safePoints, setSafePoints] = useState<SafePoint[]>([]);
  const [myEscrows, setMyEscrows] = useState<{ asBuyer: EscrowRecord[]; asSeller: EscrowRecord[] }>({
    asBuyer: [],
    asSeller: [],
  });
  const [activeMeeting, setActiveMeeting] = useState<MeetingCoordination | null>(null);
  const [needs, setNeeds] = useState<NeedPost[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    localStorage.setItem('troki_saved_ids_v2', JSON.stringify(savedItemIds));
  }, [savedItemIds]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    setToast({ id: String(Date.now()), message, type });
    setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const refreshCatalog = useCallback(
    async (filters?: {
      q?: string;
      category?: string;
      condition?: string;
      affordableForMe?: boolean;
    }) => {
      setIsLoadingItems(true);
      try {
        const fetched = await api.fetchCatalogItems(filters);
        setItems(fetched);
        setSelectedItem((prev) => {
          if (prev) {
            const updated = fetched.find((i) => i.id === prev.id);
            return updated || prev;
          }
          return fetched[0] || null;
        });
      } catch (err: any) {
        showToast(err?.message || 'Error al cargar catálogo', 'error');
      } finally {
        setIsLoadingItems(false);
      }
    },
    [showToast],
  );

  const refreshNeeds = useCallback(async (q?: string, category?: string) => {
    try {
      const fetched = await api.fetchNeeds(q, category);
      setNeeds(fetched);
    } catch {
      // Ignore error
    }
  }, []);

  const refreshEscrows = useCallback(async () => {
    if (!user) {
      setMyEscrows({ asBuyer: [], asSeller: [] });
      return;
    }
    try {
      const escrows = await api.getMyEscrows();
      setMyEscrows(escrows);
    } catch {
      // Ignore error
    }
  }, [user]);

  useEffect(() => {
    refreshCatalog();
    refreshNeeds();
    api
      .fetchSafePoints()
      .then((pts) => setSafePoints(pts))
      .catch(() => {});
  }, [refreshCatalog, refreshNeeds]);

  useEffect(() => {
    if (user) {
      refreshEscrows();
    }
  }, [user, refreshEscrows]);

  const navigate = (view: ScreenView) => {
    setHistory((prev) => [...prev, currentView]);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1]!;
      setHistory((h) => h.slice(0, -1));
      setCurrentView(prev);
    } else {
      setCurrentView('home');
    }
  };

  const toggleSaveItem = (itemId: string) => {
    setSavedItemIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      showToast(
        exists ? 'Eliminado de Objetos guardados' : 'Agregado a Objetos guardados',
        exists ? 'info' : 'success',
      );
      return next;
    });
  };

  const savedItems = items.filter((item) => savedItemIds.includes(item.id));

  const openEscrowCoordination = async (escrow: EscrowRecord) => {
    const matchedItem = items.find((i) => i.id === escrow.itemId);
    let itemTitle = matchedItem?.title || 'Artículo Académico PUCP';
    let itemImageUrl = matchedItem?.imageUrl || '';
    if (!matchedItem && escrow.itemId) {
      try {
        const fetchedItem = await api.getItemById(escrow.itemId);
        itemTitle = fetchedItem.title;
        itemImageUrl = fetchedItem.imageUrl;
      } catch {
        // Fallback
      }
    }

    try {
      const details = await api.getMeetingDetails(escrow.id);
      const m = details.meeting;
      const sp = details.safePoint;
      const meetingObj: MeetingCoordination = {
        id: m.id,
        escrowId: escrow.id,
        itemId: escrow.itemId || '',
        itemTitle,
        itemPriceTL: escrow.amountTL,
        itemImageUrl,
        safePointId: m.safePointId,
        safePointName: sp?.name || m.safePointId,
        scheduledAt: m.proposedDatetime,
        buyerAttire: m.buyerAttire,
        sellerAttire: m.sellerAttire,
        buyerStatus: m.buyerStatus || 'SCHEDULED',
        sellerStatus: m.sellerStatus || 'SCHEDULED',
        isConfirmed: m.status === 'CONFIRMED',
        expiresAt: escrow.expiresAt,
        buyerCheckinAt: escrow.buyerCheckinAt,
        sellerCheckinAt: escrow.sellerCheckinAt,
        buyerId: escrow.buyerId,
        sellerId: escrow.sellerId,
        escrowStatus: escrow.status,
      };
      setActiveMeeting(meetingObj);
      navigate('verification');
    } catch {
      const defaultSp = safePoints[0];
      const meetingObj: MeetingCoordination = {
        id: `pending-${escrow.id}`,
        escrowId: escrow.id,
        itemId: escrow.itemId || '',
        itemTitle,
        itemPriceTL: escrow.amountTL,
        itemImageUrl,
        safePointId: defaultSp?.code || 'CIA',
        safePointName: defaultSp?.name || 'Complejo de Innovación Académica (CIA)',
        scheduledAt: new Date(Date.now() + 2 * 3600000).toISOString(),
        buyerStatus: 'SCHEDULED',
        sellerStatus: 'SCHEDULED',
        isConfirmed: false,
        expiresAt: escrow.expiresAt,
        buyerCheckinAt: escrow.buyerCheckinAt,
        sellerCheckinAt: escrow.sellerCheckinAt,
        buyerId: escrow.buyerId,
        sellerId: escrow.sellerId,
        escrowStatus: escrow.status,
      };
      setActiveMeeting(meetingObj);
      navigate('verification');
    }
  };

  const createRealMeetingAndEscrow = async (params: {
    item: Item;
    safePointId: string;
    safePointName: string;
    scheduledAt: string;
    buyerAttire: { upper: string; color: string; accessory?: string };
  }): Promise<MeetingCoordination> => {
    const escrowRes = await api.requestItemEscrow(params.item);
    if (escrowRes.resultType === 'QUEUED_FIFO') {
      await refreshCatalog();
      throw new Error(
        `El artículo tiene una reserva en curso. Quedaste en la posición #${escrowRes.fifoEntry?.position ?? 1} de la lista de espera FIFO.`,
      );
    }
    const escrow = escrowRes.escrow!;
    const meetingRes = await api.proposeMeeting({
      escrowId: escrow.id,
      safePointId: params.safePointId,
      proposedDatetime: params.scheduledAt,
      attireUpper: params.buyerAttire.upper,
      attireColor: params.buyerAttire.color,
      attireAccessory: params.buyerAttire.accessory || 'MOCHILA',
    });

    await Promise.all([refreshWallet(), refreshCatalog(), refreshEscrows()]);

    const meeting: MeetingCoordination = {
      id: meetingRes.id || `meet-${escrow.id}`,
      escrowId: escrow.id,
      itemId: params.item.id,
      itemTitle: params.item.title,
      itemPriceTL: params.item.priceTL,
      itemImageUrl: params.item.imageUrl,
      safePointId: params.safePointId,
      safePointName: params.safePointName,
      scheduledAt: params.scheduledAt,
      buyerAttire: params.buyerAttire,
      buyerStatus: meetingRes.buyerStatus || 'SCHEDULED',
      sellerStatus: meetingRes.sellerStatus || 'SCHEDULED',
      isConfirmed: meetingRes.status === 'CONFIRMED',
      expiresAt: escrow.expiresAt,
      buyerCheckinAt: escrow.buyerCheckinAt,
      sellerCheckinAt: escrow.sellerCheckinAt,
      buyerId: escrow.buyerId,
      sellerId: escrow.sellerId,
      escrowStatus: escrow.status,
    };
    setActiveMeeting(meeting);
    return meeting;
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        navigate,
        goBack,
        items,
        isLoadingItems,
        refreshCatalog,
        selectedItem,
        setSelectedItem,
        savedItemIds,
        toggleSaveItem,
        savedItems,
        safePoints,
        myEscrows,
        refreshEscrows,
        activeMeeting,
        setActiveMeeting,
        openEscrowCoordination,
        createRealMeetingAndEscrow,
        needs,
        refreshNeeds,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp debe ser usado dentro de un AppProvider');
  }
  return context;
};
