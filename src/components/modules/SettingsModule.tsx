import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Building, Receipt, Percent, Printer, Database, Save, RefreshCw, CheckCircle } from 'lucide-react';
import { ApiSetting, fetchSettings, bulkUpdateSettings, initializeSettings } from '../../lib/api';
import toast from 'react-hot-toast';

interface SettingsFormData {
  [key: string]: string;
}

const SettingsModule: React.FC = () => {
  const [settings, setSettings] = useState<ApiSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<SettingsFormData>({});
  const [hasChanges, setHasChanges] = useState(false);

  const categories = [
    { id: 'company', name: "Informations de l'entreprise", icon: Building, color: 'bg-blue-500' },
    { id: 'billing', name: 'Paramètres de Facturation', icon: Receipt, color: 'bg-green-500' },
    { id: 'tax', name: 'Gestion des Taxes', icon: Percent, color: 'bg-red-500' },
    { id: 'printing', name: 'Préférences d\'Impression', icon: Printer, color: 'bg-purple-500' },
    { id: 'system', name: 'Paramètres Système', icon: Database, color: 'bg-gray-500' },
    { id: 'inventory', name: 'Gestion du Stock', icon: Database, color: 'bg-yellow-500' },
    { id: 'customers', name: 'Paramètres Clients', icon: Database, color: 'bg-indigo-500' },
    { id: 'products', name: 'Paramètres Produits', icon: Database, color: 'bg-teal-500' },
  ];

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await fetchSettings();
      setSettings(data);
      
      // Initialize form data
      const initialFormData: SettingsFormData = {};
      data.forEach(setting => {
        initialFormData[setting.id] = setting.value;
      });
      setFormData(initialFormData);
      setHasChanges(false);
    } catch (error) {
      console.error('Error loading settings:', error);
      toast.error('Échec du chargement des paramètres');
    } finally {
      setLoading(false);
    }
  };

  const initializeDefaultSettings = async () => {
    try {
      setLoading(true);
      await initializeSettings();
      await loadSettings();
      toast.success('Paramètres par défaut initialisés avec succès');
    } catch (error) {
      console.error('Error initializing settings:', error);
      toast.error('Échec de l\'initialisation des paramètres');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (settingId: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [settingId]: value
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Prepare updates
      const updates = Object.entries(formData).map(([id, value]) => ({ id, value }));
      
      const result = await bulkUpdateSettings(updates);
      
      if (result.success) {
        toast.success(`${result.updated} paramètres sauvegardés avec succès`);
        setHasChanges(false);
        
        // Reload settings to get updated timestamps
        await loadSettings();
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Échec de la sauvegarde des paramètres');
    } finally {
      setSaving(false);
    }
  };

  const renderInputField = (setting: ApiSetting) => {
    const value = formData[setting.id] || setting.value;
    
    switch (setting.value_type) {
      case 'boolean':
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(setting.id, e.target.value)}
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={!setting.is_editable}
          >
            <option value="true">Oui</option>
            <option value="false">Non</option>
          </select>
        );
      
      case 'number':
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleInputChange(setting.id, e.target.value)}
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={!setting.is_editable}
          />
        );
      
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleInputChange(setting.id, e.target.value)}
            className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={!setting.is_editable}
          />
        );
    }
  };

  const getCategorySettings = (categoryId: string) => {
    return settings.filter(setting => setting.category === categoryId);
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des paramètres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Paramètres</h2>
            <p className="text-gray-600">Configurez le système pour qu'il corresponde à vos besoins</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={initializeDefaultSettings}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-gray-700"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Initialiser</span>
            </button>
            <button
              onClick={loadSettings}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Actualiser</span>
            </button>
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className={`px-6 py-2 rounded-lg flex items-center space-x-2 transition-colors ${
                hasChanges && !saving
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Sauvegarde...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Sauvegarder</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>

      {hasChanges && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4"
        >
          <div className="flex items-center">
            <CheckCircle className="w-5 h-5 text-yellow-600 mr-2" />
            <span className="text-yellow-800">Vous avez des modifications non sauvegardées. N'oubliez pas de sauvegarder !</span>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {categories.map((category, index) => {
          const categorySettings = getCategorySettings(category.id);
          
          if (categorySettings.length === 0) return null;
          
          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white p-6 rounded-lg shadow-sm border"
            >
              <div className="flex items-center space-x-4 mb-6">
                <div className={`p-3 rounded-lg ${category.color}`}>
                  <category.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{category.name}</h3>
                  <p className="text-sm text-gray-500">{categorySettings.length} paramètres</p>
                </div>
              </div>
              
              <div className="space-y-4">
                {categorySettings.map((setting) => (
                  <div key={setting.id}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {setting.description}
                    </label>
                    {renderInputField(setting)}
                    {!setting.is_editable && (
                      <p className="text-xs text-gray-500 mt-1">Ce paramètre n'est pas modifiable</p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default SettingsModule;
