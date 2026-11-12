import React, { createContext, useContext, useState, useEffect } from 'react';
import { ScreenView, Item, MeetingCoordination, NeedPost } from '../types';
import { INITIAL_ITEMS, INITIAL_NEEDS } from '../services/mockData';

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
  addItem: (item: Item) => void;
  selectedItem: Item | null;
  setSelectedItem: (item: Item | null) => void;
  savedItemIds: string[];
  toggleSaveItem: (itemId: string) => void;
  savedItems: Item[];
  activeMeeting: MeetingCoordination | null;
  setActiveMeeting: (meeting: MeetingCoordination | null) => void;
  createMeeting: (params: {
    item: Item;
    safePointId: string;
    safePointName: string;
    scheduledAt: string;
    buyerAttire: { upper: string; color: string };
  }) => MeetingCoordination;
  needs: NeedPost[];
  addNeed: (need: NeedPost) => void;
  toast: ToastMessage | null;
  showToast: (message: string, type?: ToastMessage['type']) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<ScreenView>('splash');
  const [history, setHistory] = useState<ScreenView[]>([]);
  const [items, setItems] = useState<Item[]>(() => {
    const saved = localStorage.getItem('troki_items');
    return saved ? JSON.parse(saved) : INITIAL_ITEMS;
  });
  const [selectedItem, setSelectedItem] = useState<Item | null>(INITIAL_ITEMS[0]);
  const [savedItemIds, setSavedItemIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('troki_saved_ids');
    return saved ? JSON.parse(saved) : ['item-1', 'item-3'];
  });
  const [activeMeeting, setActiveMeeting] = useState<MeetingCoordination | null>(() => {
    const saved = localStorage.getItem('troki_active_meeting');
    return saved ? JSON.parse(saved) : null;
  });
  const [needs, setNeeds] = useState<NeedPost[]>(() => {
    const saved = localStorage.getItem('troki_needs');
    return saved ? JSON.parse(saved) : INITIAL_NEEDS;
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    localStorage.setItem('troki_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('troki_saved_ids', JSON.stringify(savedItemIds));
  }, [savedItemIds]);

  useEffect(() => {
    if (activeMeeting) {
      localStorage.setItem('troki_active_meeting', JSON.stringify(activeMeeting));
    } else {
      localStorage.removeItem('troki_active_meeting');
    }
  }, [activeMeeting]);

  useEffect(() => {
    localStorage.setItem('troki_needs', JSON.stringify(needs));
  }, [needs]);

  const navigate = (view: ScreenView) => {
    setHistory((prev) => [...prev, currentView]);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    if (history.length > 0) {
      const prev = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setCurrentView(prev);
    } else {
      setCurrentView('home');
    }
  };

  const addItem = (item: Item) => {
    setItems((prev) => [item, ...prev]);
  };

  const toggleSaveItem = (itemId: string) => {
    setSavedItemIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      showToast(exists ? 'Eliminado de guardados' : '¡Guardado en tus favoritos!', exists ? 'info' : 'success');
      return next;
    });
  };

  const savedItems = items.filter((item) => savedItemIds.includes(item.id));

  const showToast = (message: string, type: ToastMessage['type'] = 'success') => {
    setToast({ id: String(Date.now()), message, type });
    setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  const createMeeting = (params: {
    item: Item;
    safePointId: string;
    safePointName: string;
    scheduledAt: string;
    buyerAttire: { upper: string; color: string };
  }): MeetingCoordination => {
    const randNum = Math.floor(100 + Math.random() * 900);
    const meeting: MeetingCoordination = {
      id: `meet-${Date.now()}`,
      escrowId: `escrow-${Date.now()}`,
      itemId: params.item.id,
      itemTitle: params.item.title,
      itemPriceTL: params.item.priceTL,
      itemImageUrl: params.item.imageUrl,
      safePointId: params.safePointId,
      safePointName: params.safePointName,
      scheduledAt: params.scheduledAt,
      buyerAttire: params.buyerAttire,
      sellerAttire: { upper: 'POLO', color: 'AZUL' },
      buyerStatus: 'INITIAL',
      sellerStatus: 'INITIAL',
      isConfirmed: true,
      qrToken: `troki_ed25519_sig_${Date.now()}_${params.item.id}`,
      fallbackCode: `TRK-${randNum}`,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    };
    setActiveMeeting(meeting);
    return meeting;
  };

  const addNeed = (need: NeedPost) => {
    setNeeds((prev) => [need, ...prev]);
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        navigate,
        goBack,
        items,
        addItem,
        selectedItem,
        setSelectedItem,
        savedItemIds,
        toggleSaveItem,
        savedItems,
        activeMeeting,
        setActiveMeeting,
        createMeeting,
        needs,
        addNeed,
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
