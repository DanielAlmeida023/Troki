import React, { createContext, useContext, useState, useEffect } from 'react';
import { WalletState, WalletTransaction } from '../types';

interface WalletContextType extends WalletState {
  claimSeedBonus: () => Promise<boolean>;
  lockEscrow: (amount: number, description: string) => boolean;
  releaseEscrow: (amount: number, description: string) => void;
  refundEscrow: (amount: number, description: string) => void;
  earnReward: (amount: number, description: string) => void;
}

const INITIAL_WALLET: WalletState = {
  availableTL: 45,
  lockedTL: 0,
  totalTL: 45,
  transactions: [
    {
      id: 'tx-01',
      type: 'SEED_BONUS',
      amountTL: 20,
      description: 'Bono de Bienvenida PUCP Sostenible',
      timestamp: '2026-11-10 10:00',
    },
    {
      id: 'tx-02',
      type: 'DONATION_REWARD',
      amountTL: 25,
      description: 'Recompensa por donación de bata de laboratorio',
      timestamp: '2026-11-11 15:30',
    },
  ],
};

const WalletContext = createContext<WalletContextType>({
  ...INITIAL_WALLET,
  claimSeedBonus: async () => false,
  lockEscrow: () => false,
  releaseEscrow: () => {},
  refundEscrow: () => {},
  earnReward: () => {},
});

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wallet, setWallet] = useState<WalletState>(() => {
    const saved = localStorage.getItem('troki_wallet_state');
    return saved ? JSON.parse(saved) : INITIAL_WALLET;
  });

  useEffect(() => {
    localStorage.setItem('troki_wallet_state', JSON.stringify(wallet));
  }, [wallet]);

  const claimSeedBonus = async (): Promise<boolean> => {
    // Check if already claimed
    if (wallet.transactions.some((t) => t.type === 'SEED_BONUS' && t.amountTL >= 20)) {
      return false;
    }
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      type: 'SEED_BONUS',
      amountTL: 20,
      description: 'Bono Semilla de Activación Estudiantil',
      timestamp: new Date().toLocaleString(),
    };
    setWallet((prev) => ({
      ...prev,
      availableTL: prev.availableTL + 20,
      totalTL: prev.totalTL + 20,
      transactions: [newTx, ...prev.transactions],
    }));
    return true;
  };

  const lockEscrow = (amount: number, description: string): boolean => {
    if (wallet.availableTL < amount) {
      return false;
    }
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      type: 'ESCROW_LOCK',
      amountTL: -amount,
      description: `Custodia 72h: ${description}`,
      timestamp: new Date().toLocaleString(),
    };
    setWallet((prev) => ({
      ...prev,
      availableTL: prev.availableTL - amount,
      lockedTL: prev.lockedTL + amount,
      transactions: [newTx, ...prev.transactions],
    }));
    return true;
  };

  const releaseEscrow = (amount: number, description: string) => {
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      type: 'ESCROW_RELEASE',
      amountTL: amount,
      description: `Canje completado: ${description}`,
      timestamp: new Date().toLocaleString(),
    };
    setWallet((prev) => ({
      ...prev,
      lockedTL: Math.max(0, prev.lockedTL - amount),
      totalTL: prev.totalTL,
      transactions: [newTx, ...prev.transactions],
    }));
  };

  const refundEscrow = (amount: number, description: string) => {
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      type: 'REFUND',
      amountTL: amount,
      description: `Devolución: ${description}`,
      timestamp: new Date().toLocaleString(),
    };
    setWallet((prev) => ({
      ...prev,
      availableTL: prev.availableTL + amount,
      lockedTL: Math.max(0, prev.lockedTL - amount),
      transactions: [newTx, ...prev.transactions],
    }));
  };

  const earnReward = (amount: number, description: string) => {
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      type: 'DONATION_REWARD',
      amountTL: amount,
      description,
      timestamp: new Date().toLocaleString(),
    };
    setWallet((prev) => ({
      ...prev,
      availableTL: prev.availableTL + amount,
      totalTL: prev.totalTL + amount,
      transactions: [newTx, ...prev.transactions],
    }));
  };

  return (
    <WalletContext.Provider
      value={{
        ...wallet,
        claimSeedBonus,
        lockEscrow,
        releaseEscrow,
        refundEscrow,
        earnReward,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => useContext(WalletContext);
