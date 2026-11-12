import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { WalletState } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

interface WalletContextType extends WalletState {
  isLoadingWallet: boolean;
  refreshWallet: () => Promise<void>;
  claimSeedBonus: () => Promise<boolean>;
}

const EMPTY_WALLET: WalletState = {
  availableTL: 0,
  lockedTL: 0,
  totalTL: 0,
  seedClaimed: false,
  transactions: [],
};

const WalletContext = createContext<WalletContextType>({
  ...EMPTY_WALLET,
  isLoadingWallet: false,
  refreshWallet: async () => {},
  claimSeedBonus: async () => false,
});

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletState>(EMPTY_WALLET);
  const [isLoadingWallet, setIsLoadingWallet] = useState<boolean>(false);

  const refreshWallet = useCallback(async () => {
    if (!user) {
      setWallet(EMPTY_WALLET);
      return;
    }
    setIsLoadingWallet(true);
    try {
      const data = await api.fetchWallet();
      setWallet(data);
    } catch {
      // Keep last known state if transient network error
    } finally {
      setIsLoadingWallet(false);
    }
  }, [user]);

  useEffect(() => {
    refreshWallet();
  }, [refreshWallet]);

  const claimSeedBonus = async (): Promise<boolean> => {
    try {
      await api.claimSeedBonus();
      await refreshWallet();
      return true;
    } catch {
      return false;
    }
  };

  return (
    <WalletContext.Provider
      value={{
        ...wallet,
        isLoadingWallet,
        refreshWallet,
        claimSeedBonus,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => useContext(WalletContext);
