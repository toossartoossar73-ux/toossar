import React from 'react';
import { motion } from 'framer-motion';
import {
  ShoppingCart, Package, Users, Truck, BarChart3, 
  CreditCard, Settings, User, FileText, AlertTriangle,
  TrendingUp, Warehouse, Calculator, Receipt,
  UserCheck, Archive, DollarSign, Clock, MonitorSmartphone, ClipboardList,
  PieChart
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import logo from '../../toossar pos.png';

interface SidebarProps {
  activeModule: string;
  setActiveModule: (module: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeModule, setActiveModule }) => {
  const { t } = useI18n();
  const modules = [
    { id: 'dashboard', name: t('nav.dashboard'), icon: BarChart3, color: 'bg-blue-500' },
    { id: 'pos', name: t('nav.pos'), icon: MonitorSmartphone, color: 'bg-green-500' },
    { id: 'sales', name: t('nav.sales'), icon: ShoppingCart, color: 'bg-green-500' },
    { id: 'purchases', name: t('nav.purchases'), icon: Package, color: 'bg-purple-500' },
    { id: 'customers', name: t('nav.customers'), icon: Users, color: 'bg-blue-500' },
    { id: 'suppliers', name: t('nav.suppliers'), icon: Truck, color: 'bg-orange-500' },
    { id: 'products', name: t('nav.products'), icon: Archive, color: 'bg-indigo-500' },
    { id: 'stock', name: t('nav.stock'), icon: Warehouse, color: 'bg-yellow-500' },
    { id: 'inventory', name: t('nav.inventory'), icon: ClipboardList, color: 'bg-amber-600' },
    { id: 'orders', name: t('nav.orders'), icon: FileText, color: 'bg-teal-500' },
    { id: 'invoicing', name: t('nav.invoicing'), icon: Receipt, color: 'bg-red-500' },
    { id: 'payments', name: t('nav.payments'), icon: CreditCard, color: 'bg-pink-500' },
    { id: 'debts', name: t('nav.debts'), icon: DollarSign, color: 'bg-amber-500' },
    { id: 'cash', name: t('nav.cash'), icon: Calculator, color: 'bg-emerald-500' },
    { id: 'reports', name: t('nav.reports'), icon: TrendingUp, color: 'bg-cyan-500' },
    { id: 'alerts', name: t('nav.alerts'), icon: AlertTriangle, color: 'bg-red-600' },
    { id: 'expiry', name: t('nav.expiry'), icon: Clock, color: 'bg-gray-500' },
    { id: 'users', name: t('nav.users'), icon: UserCheck, color: 'bg-violet-500' },
    { id: 'statistics', name: t('nav.statistics'), icon: PieChart, color: 'bg-indigo-600' },
    { id: 'settings', name: t('nav.settings'), icon: Settings, color: 'bg-gray-600' },
  ];

  return (
    <motion.div
      initial={{ x: -250 }}
      animate={{ x: 0 }}
      className="w-64 bg-white shadow-lg h-full overflow-y-auto"
    >
      <div className="p-4 border-b flex items-center space-x-3">
        {/* Small rotating cube instead of TP badge */}
        <div className="scene scene--sm relative">
          <div className="cube cube--sm">
            <div className="cube__face cube__face--front">
              <img src={logo} alt="Toossar Pos" />
            </div>
            <div className="cube__face cube__face--back">
              <img src={logo} alt="Toossar Pos" />
            </div>
            <div className="cube__face cube__face--right">
              <img src={logo} alt="Toossar Pos" />
            </div>
            <div className="cube__face cube__face--left">
              <img src={logo} alt="Toossar Pos" />
            </div>
            <div className="cube__face cube__face--top">
              <img src={logo} alt="Toossar Pos" />
            </div>
            <div className="cube__face cube__face--bottom">
              <img src={logo} alt="Toossar Pos" />
            </div>
          </div>
        </div>
        <div>
          <h2 className="font-bold text-gray-800">Toossar Pos</h2>
          <p className="text-xs text-gray-500">{t('nav.pos')}</p>
        </div>
      </div>

      <nav className="p-2">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <motion.button
              key={module.id}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveModule(module.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg mb-1 transition-colors ${
                activeModule === module.id
                  ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-500'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                activeModule === module.id ? module.color : 'bg-gray-200'
              }`}>
                <Icon className={`w-4 h-4 ${
                  activeModule === module.id ? 'text-white' : 'text-gray-600'
                }`} />
              </div>
              <span className="text-sm font-medium">{module.name}</span>
            </motion.button>
          );
        })}
      </nav>
    </motion.div>
  );
};

export default Sidebar;
