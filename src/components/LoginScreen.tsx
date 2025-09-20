import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Users, Mail } from 'lucide-react';
import logo from '../../toossar pos.png';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const LoginScreen: React.FC = () => {
  const [selectedUser, setSelectedUser] = useState('Administrateur');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const users = [
    'Administrateur',
    'Manager',
    'Vendeur',
    'Caissier'
  ];

  const handleLogin = async () => {
    if (!password) {
      toast.error('Veuillez saisir le mot de passe');
      return;
    }

    setIsLoading(true);
    try {
      const success = await login(selectedUser, password);
      
      if (success) {
        toast.success(`Connexion réussie en tant que ${selectedUser}`);
      } else {
        toast.error('Mot de passe incorrect. Utilisez "admin" pour la démonstration.');
      }
    } catch (error) {
      toast.error('Erreur de connexion');
    }
    setIsLoading(false);
  };

  const handleCancel = () => {
    setPassword('');
    setSelectedUser('Administrateur');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 flex">
      {/* Left Side - Company Info */}
      <div className="flex-1 flex flex-col justify-center items-center p-8 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-md"
        >
          {/* Logo */}
          <div className="mb-6">
            {/* 3D Cube Scene */}
            <div className="scene mx-auto mb-[3cm] relative">
              {/* soft shadow under cube */}
              <div className="cube-shadow" aria-hidden></div>
              <div className="cube">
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

            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              Toossar <span className="text-red-500">Pos</span>
            </h1>
          </div>

          {/* Company Description */}
          <div className="space-y-4 text-gray-600">
            <h2 className="text-xl font-semibold">Système de Point de Vente</h2>
            <p className="text-sm">Développé Par : Hadj guerroud Mustapha</p>
            <p className="text-lg font-medium text-blue-700">
              Votre Meilleur Solution de Gestion Commerciale
            </p>
          </div>

          {/* Contact Info */}
          <div className="mt-8 flex items-center justify-center space-x-2 text-blue-600">
            <Mail className="w-5 h-5" />
            <div className="text-sm">
              <div>0770303791</div>
              <div>0675028233</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md border"
        >
          {/* User Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
              <Users className="w-8 h-8 text-gray-600" />
            </div>
          </div>

          {/* User Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Utilisateur
            </label>
            <div className="relative">
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md bg-blue-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                {users.map((user) => (
                  <option key={user} value={user}>
                    {user}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Password */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Saisissez votre mot de passe"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLogin}
              disabled={isLoading}
              className="w-full bg-blue-900 text-white py-3 px-4 rounded-md font-medium flex items-center justify-center space-x-2 hover:bg-blue-800 transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Connexion...</span>
                </>
              ) : (
                <>
                  <span>Connexion</span>
                  <Check className="w-5 h-5" />
                </>
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleCancel}
              className="w-full bg-white text-red-600 py-3 px-4 rounded-md font-medium flex items-center justify-center space-x-2 border border-red-200 hover:bg-red-50 transition-colors"
            >
              <X className="w-5 h-5" />
              <span>Annuler</span>
            </motion.button>
          </div>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-green-50 rounded-md text-sm text-gray-700 border border-green-200">
            <p className="font-medium mb-2 text-green-800">🔑 Identifiants de démonstration:</p>
            <div className="space-y-1 text-xs">
              <p><strong>Utilisateur:</strong> Sélectionnez n'importe quel rôle</p>
              <p><strong>Mot de passe:</strong> admin</p>
              <p className="text-green-600 mt-2">✅ Fonctionne pour tous les rôles d'utilisateur</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginScreen;
