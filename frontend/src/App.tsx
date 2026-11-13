import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Views
import { SplashScreen } from './views/SplashScreen';
import { LoginScreen } from './views/LoginScreen';
import { HomeScreen } from './views/HomeScreen';
import { SwipeScreen } from './views/SwipeScreen';
import { ProductDetailScreen } from './views/ProductDetailScreen';
import { CoordinationScreen } from './views/CoordinationScreen';
import { SavedItemsScreen } from './views/SavedItemsScreen';
import { ProfileScreen } from './views/ProfileScreen';
import { WalletScreen } from './views/WalletScreen';
import { DonateScreen } from './views/DonateScreen';
import { NeedsBoardScreen } from './views/NeedsBoardScreen';
import { VerificationScreen } from './views/VerificationScreen';
import { ImpactScreen } from './views/ImpactScreen';

const ScreenRouter: React.FC = () => {
  const { currentView } = useApp();

  switch (currentView) {
    case 'splash':
      return <SplashScreen />;
    case 'login':
      return <LoginScreen />;
    case 'home':
      return <HomeScreen />;
    case 'swipe':
      return <SwipeScreen />;
    case 'product_detail':
      return <ProductDetailScreen />;
    case 'coordination':
      return <CoordinationScreen />;
    case 'saved_items':
      return <SavedItemsScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'wallet':
      return <WalletScreen />;
    case 'donate':
      return <DonateScreen />;
    case 'needs':
      return <NeedsBoardScreen />;
    case 'verification':
      return <VerificationScreen />;
    case 'impact':
      return <ImpactScreen />;
    default:
      return <HomeScreen />;
  }
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <WalletProvider>
        <AppProvider>
          <AppShell>
            <ErrorBoundary>
              <ScreenRouter />
            </ErrorBoundary>
          </AppShell>
        </AppProvider>
      </WalletProvider>
    </AuthProvider>
  );
};

export default App;
