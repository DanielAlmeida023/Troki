import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loginWithGooglePUCP: (customEmail?: string) => Promise<void>;
  logout: () => void;
}

const DEFAULT_USER: UserProfile = {
  id: 'usr_pucp_2026',
  email: 'd.almeida@pucp.edu.pe',
  fullName: 'ALMEIDA SALVADOR, DANIEL',
  studentCode: '20203492',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  role: 'ESTUDIANTE_REGULAR',
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  loginWithGooglePUCP: async () => {},
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('troki_auth_user');
    return saved ? JSON.parse(saved) : DEFAULT_USER;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('troki_auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('troki_auth_user');
    }
  }, [user]);

  const loginWithGooglePUCP = async (customEmail?: string) => {
    const email = customEmail || 'd.almeida@pucp.edu.pe';
    const newUser: UserProfile = {
      id: `usr_${Date.now()}`,
      email,
      fullName: 'ALMEIDA SALVADOR, DANIEL',
      studentCode: '20203492',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      role: 'ESTUDIANTE_REGULAR',
    };
    setUser(newUser);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loginWithGooglePUCP,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
