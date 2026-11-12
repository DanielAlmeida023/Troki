import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { UserProfile } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  loginWithGoogleIdToken: (idToken: string, challengeCsrfToken: string) => Promise<UserProfile>;
  loginInstitutional: (params: {
    email: string;
    fullName: string;
    isFreshman?: boolean;
  }) => Promise<UserProfile>;
  refreshSession: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoadingAuth: true,
  loginWithGoogleIdToken: async () => {
    throw new Error('AuthProvider not initialized');
  },
  loginInstitutional: async () => {
    throw new Error('AuthProvider not initialized');
  },
  refreshSession: async () => null,
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      const sessionUser = await api.getSessionUser();
      setUser(sessionUser);
      return sessionUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginWithGoogleIdToken = async (idToken: string, challengeCsrfToken: string) => {
    const loggedIn = await api.completeGoogleCallback(idToken, challengeCsrfToken);
    setUser(loggedIn);
    return loggedIn;
  };

  const loginInstitutional = async (params: {
    email: string;
    fullName: string;
    isFreshman?: boolean;
  }) => {
    const loggedIn = await api.loginInstitutionalPucp(params);
    setUser(loggedIn);
    return loggedIn;
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoadingAuth,
        loginWithGoogleIdToken,
        loginInstitutional,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
