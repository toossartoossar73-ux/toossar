import React from 'react';
import { motion } from 'framer-motion';
import { LogOut, Bell, User, Settings, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useYearSession } from '../context/YearSessionContext';
import YearSessionModal from './modals/YearSessionModal';
import { useI18n } from '../context/I18nContext';

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  const { session, clearSession } = useYearSession();
  const [isYearModalOpen, setIsYearModalOpen] = React.useState(false);
  const { t, lang, setLang } = useI18n();

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-white shadow-sm border-b px-6 py-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {t('header.title')}
          </h1>
          <p className="text-sm text-gray-500">
            {t('header.subtitle')}
          </p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Session Year */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1 rounded-lg bg-gray-50 border">
            <Calendar className="w-4 h-4 text-gray-600" />
            <span className="text-sm text-gray-700">{session ? session.name : t('header.session.none')}</span>
            <button onClick={() => setIsYearModalOpen(true)} className="text-xs text-blue-700 underline">{t('header.session.change')}</button>
            {session && (
              <button onClick={clearSession} className="text-xs text-red-600 underline">{t('header.session.clear')}</button>
            )}
          </div>

          {/* Language Switcher */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1 rounded-lg bg-gray-50 border">
            <span className="text-xs text-gray-600">{t('header.lang')}:</span>
            <button
              onClick={() => setLang('fr')}
              className={`text-xs px-2 py-0.5 rounded ${lang === 'fr' ? 'bg-blue-600 text-white' : 'bg-white border'}`}
            >FR</button>
            <button
              onClick={() => setLang('ar')}
              className={`text-xs px-2 py-0.5 rounded ${lang === 'ar' ? 'bg-blue-600 text-white' : 'bg-white border'}`}
            >AR</button>
          </div>

          {/* Notifications */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative p-2 text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
              3
            </span>
          </motion.button>

          {/* User Info */}
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-800">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
          </div>

          {/* Settings */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="p-2 text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100"
          >
            <Settings className="w-5 h-5" />
          </motion.button>

          {/* Logout */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={logout}
            className="p-2 text-red-600 hover:text-red-800 rounded-lg hover:bg-red-50"
          >
            <LogOut className="w-5 h-5" />
          </motion.button>
        </div>

        <YearSessionModal isOpen={isYearModalOpen} onClose={() => setIsYearModalOpen(false)} />
      </div>
    </motion.header>
  );
};

export default Header;
