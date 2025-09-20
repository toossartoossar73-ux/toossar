import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProductCatalogProvider } from './context/ProductCatalogContext';
import { YearSessionProvider, useYearSession } from './context/YearSessionContext';
import YearSessionModal from './components/modals/YearSessionModal';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import SalesModule from './components/modules/SalesModule';
import PurchasesModule from './components/modules/PurchasesModule';
import CustomersModule from './components/modules/CustomersModule';
import SuppliersModule from './components/modules/SuppliersModule';
import ProductsModule from './components/modules/ProductsModule';
import StockModule from './components/modules/StockModule';
import OrdersModule from './components/modules/OrdersModule';
import InvoicingModule from './components/modules/InvoicingModule';
import PaymentsModule from './components/modules/PaymentsModule';
import DebtsModule from './components/modules/DebtsModule';
import CashModule from './components/modules/CashModule';
import ReportsModule from './components/modules/ReportsModule';
import AlertsModule from './components/modules/AlertsModule';
import ExpiryModule from './components/modules/ExpiryModule';
import UsersModule from './components/modules/UsersModule';
import SettingsModule from './components/modules/SettingsModule';
import InventoryModule from './components/modules/InventoryModule';
import StatisticsModule from './components/modules/StatisticsModule';
import POSScreen from './components/pos/POSScreen';
import { I18nProvider, useI18n } from './context/I18nContext';

function AppContent() {
  const { session } = useYearSession();
  const { user, isAuthenticated } = useAuth();
  const { lang } = useI18n();
  const [activeModule, setActiveModule] = useState('dashboard');

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  // If user is a Caissier, show only the POS screen
  if (user?.role === 'Caissier') {
    return <POSScreen setActiveModule={setActiveModule} />;
  }
  
  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <Dashboard setActiveModule={setActiveModule} />;
      case 'pos':
        return <POSScreen setActiveModule={setActiveModule} />;
      case 'sales':
        return <SalesModule />;
      case 'purchases':
        return <PurchasesModule />;
      case 'customers':
        return <CustomersModule />;
      case 'suppliers':
        return <SuppliersModule />;
      case 'products':
        return <ProductsModule />;
      case 'stock':
        return <StockModule />;
      case 'inventory':
        return <InventoryModule />;
      case 'orders':
        return <OrdersModule />;
      case 'invoicing':
        return <InvoicingModule setActiveModule={setActiveModule} />;
      case 'payments':
        return <PaymentsModule />;
      case 'debts':
        return <DebtsModule />;
      case 'cash':
        return <CashModule />;
      case 'reports':
        return <ReportsModule />;
      case 'alerts':
        return <AlertsModule />;
      case 'expiry':
        return <ExpiryModule />;
      case 'users':
        return <UsersModule />;
      case 'statistics':
        return <StatisticsModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <Dashboard />;
    }
  };

  // Render POS screen in full-screen if active
  if (activeModule === 'pos') {
    return <POSScreen setActiveModule={setActiveModule} />;
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-800">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <I18nProvider>
        <AuthProvider>
          {/* Provide product catalog globally */}
          <ProductCatalogProvider>
            <YearSessionProvider>
              <AppContent />
              <Toaster
                position="top-right"
                toastOptions={{
                  className: 'rounded-md shadow-lg text-sm',
                  style: { background: '#111827', color: '#F9FAFB' },
                  success: { iconTheme: { primary: '#10B981', secondary: 'white' } },
                  error: { iconTheme: { primary: '#EF4444', secondary: 'white' } },
                }}
              />
            </YearSessionProvider>
          </ProductCatalogProvider>
        </AuthProvider>
      </I18nProvider>
    </Router>
  );
}

export default App;
