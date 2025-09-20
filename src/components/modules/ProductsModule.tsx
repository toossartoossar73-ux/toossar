import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { List, Plus } from 'lucide-react';
import AllProductsPage from './AllProductsPage';
import ProductAddScreen from '../forms/ProductAddScreen';

const ProductsModule: React.FC = () => {
  const [view, setView] = useState<'list' | 'add'>('list');

  return (
    <div className="p-4">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-1">Gestion des Produits</h2>
          <p className="text-gray-600">Ajoutez et consultez vos produits</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setView('list')} className={`px-3 py-1 rounded border inline-flex items-center ${view==='list' ? 'bg-white shadow' : 'bg-gray-100 hover:bg-gray-200'}`}><List className="w-4 h-4 mr-1"/>Tous les produits</button>
          <button onClick={() => setView('add')} className={`px-3 py-1 rounded border inline-flex items-center ${view==='add' ? 'bg-white shadow' : 'bg-gray-100 hover:bg-gray-200'}`}><Plus className="w-4 h-4 mr-1"/>Ajouter un produit</button>
        </div>
      </motion.div>

      {view === 'add' ? (
        <ProductAddScreen onBack={() => setView('list')} />
      ) : (
        <AllProductsPage onAddNew={() => setView('add')} />
      )}
    </div>
  );
};

export default ProductsModule;
