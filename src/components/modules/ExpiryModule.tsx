import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useProductCatalog } from '../../context/ProductCatalogContext';

const asLocalDateOnly = (isoOrDateOnly?: string) => {
  if (!isoOrDateOnly) return null;
  // If format is YYYY-MM-DD, parse as local midnight
  const m = isoOrDateOnly.match(/^\d{4}-\d{2}-\d{2}$/);
  if (m) {
    const [y, mth, d] = isoOrDateOnly.split('-').map(n => parseInt(n, 10));
    return new Date(y, (mth - 1), d, 0, 0, 0, 0);
  }
  const d = new Date(isoOrDateOnly);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
};

const addDays = (date: Date, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const ExpiryModule: React.FC = () => {
  const { products } = useProductCatalog();
  const [activeTab, setActiveTab] = useState<'soon' | 'expired'>('soon');

  const today = startOfToday();
  const soonLimit = addDays(today, 30);

  const { expiringSoon, expired } = useMemo(() => {
    const rows: { productId: string; name: string; reference: string; stock: number; expiry: Date; variantName?: string }[] = [];

    for (const p of products) {
      // product-level expiry
      if (p.expiryDate) {
        const d = asLocalDateOnly(p.expiryDate);
        if (d) rows.push({ productId: p.id, name: p.name, reference: p.reference, stock: p.stock, expiry: d });
      }
      // variant-level expiry
      if (p.variants?.items?.length) {
        for (const it of p.variants.items) {
          if (it.expiryDate) {
            const d = asLocalDateOnly(it.expiryDate);
            if (d) rows.push({ productId: p.id, name: p.name, reference: it.reference || p.reference, stock: it.quantity, expiry: d, variantName: it.name });
          }
        }
      }
    }

    const expiringSoon = rows.filter(r => r.expiry > today && r.expiry <= soonLimit);
    const expired = rows.filter(r => r.expiry <= today);
    return { expiringSoon, expired };
  }, [products, today, soonLimit]);

  const dataToShow = activeTab === 'soon' ? expiringSoon : expired;

  return (
    <div className="p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Produits Expirés</h2>
        <p className="text-gray-600">Gérez les dates de péremption de vos produits pour minimiser les pertes</p>
      </motion.div>

      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button onClick={() => setActiveTab('soon')} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'soon' ? 'border-gray-800 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><AlertTriangle className="w-4 h-4 text-yellow-500"/><span>Expire Bientôt ({expiringSoon.length})</span></button>
            <button onClick={() => setActiveTab('expired')} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'expired' ? 'border-gray-800 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Clock className="w-4 h-4 text-red-500"/><span>Expirés ({expired.length})</span></button>
          </nav>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Produit</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Variante</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Référence</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Actuel</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Date d'Expiration</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {dataToShow.map((r, index) => (
              <motion.tr key={`${r.productId}-${r.variantName || 'base'}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className={`hover:bg-gray-50 ${activeTab === 'expired' ? 'bg-red-50' : ''}`}>
                <td className="p-3 font-medium text-gray-800">{r.name}</td>
                <td className="p-3 text-sm text-gray-500">{r.variantName || '—'}</td>
                <td className="p-3 text-sm text-gray-500">{r.reference}</td>
                <td className="p-3 font-bold text-gray-800">{r.stock}</td>
                <td className={`p-3 font-medium ${activeTab === 'expired' ? 'text-red-600' : 'text-yellow-700'}`}>{r.expiry.toLocaleDateString('fr-FR')}</td>
                <td className="p-3"><button className="text-red-600 p-1" title="Marquer comme éliminé"><CheckCircle className="w-4 h-4"/></button></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
};

export default ExpiryModule;
