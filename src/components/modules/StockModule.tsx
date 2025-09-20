import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Minus, ArrowRightLeft, Search, Filter, Warehouse, TrendingUp, TrendingDown } from 'lucide-react';
import { StockMovement } from '../../types';
import Modal from '../common/Modal';
import StockMovementForm from '../forms/StockMovementForm';
import toast from 'react-hot-toast';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { useI18n } from '../../context/I18nContext';

const StockModule: React.FC = () => {
  const { products } = useProductCatalog();
  const { t } = useI18n();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [movementType, setMovementType] = useState<StockMovement['type']>('in');
  const [query, setQuery] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const handleOpenModal = (type: StockMovement['type']) => {
    setMovementType(type);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSaveMovement = async (movement: StockMovement) => {
    setMovements(prev => [movement, ...prev]);
    toast.success('Mouvement de stock enregistré!');
    // Reload products from API so quantities update across the app
    try { await reloadProducts(); } catch {}
    handleCloseModal();
  };

  const getTypeInfo = (type: StockMovement['type']) => {
    switch (type) {
      case 'in': return { text: 'Entrée', color: 'text-green-600', icon: <Plus className="w-4 h-4" /> };
      case 'out': return { text: 'Sortie', color: 'text-red-600', icon: <Minus className="w-4 h-4" /> };
      case 'transfer': return { text: 'Transfert', color: 'text-blue-600', icon: <ArrowRightLeft className="w-4 h-4" /> };
      case 'adjustment': return { text: 'Ajustement', color: 'text-yellow-600', icon: <Warehouse className="w-4 h-4" /> };
    }
  };

  const totalIn = movements.filter(m => m.type === 'in').reduce((sum, m) => sum + m.quantity, 0);
  const totalOut = movements.filter(m => m.type === 'out').reduce((sum, m) => sum + m.quantity, 0);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(p => {
      const matches = !q || p.name.toLowerCase().includes(q) || p.reference.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q);
      const low = Number(p.minStock || 0) && Number(p.stock || 0) <= Number(p.minStock || 0);
      return matches && (!lowOnly || low);
    });
  }, [products, query, lowOnly]);

  const stockValue = useMemo(() => products.reduce((s, p) => s + Number(p.salePrice || 0) * Number(p.stock || 0), 0), [products]);

  return (
    <>
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title="Nouveau Mouvement de Stock">
        <StockMovementForm
          onClose={handleCloseModal}
          onSave={handleSaveMovement}
          products={products}
          movementType={movementType}
        />
      </Modal>

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('stock.title')}</h2>
          <p className="text-gray-600">{t('stock.subtitle')}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex space-x-2">
              <button onClick={() => handleOpenModal('in')} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700"><Plus className="w-4 h-4" /><span>{t('stock.newIn')}</span></button>
              <button onClick={() => handleOpenModal('out')} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-red-700"><Minus className="w-4 h-4" /><span>{t('stock.newOut')}</span></button>
              <button onClick={() => handleOpenModal('transfer')} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"><ArrowRightLeft className="w-4 h-4" /><span>{t('stock.transfer')}</span></button>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input value={query} onChange={e=>setQuery(e.target.value)} type="text" placeholder={t('stock.searchMovements')} className="pl-10 pr-4 py-2 border rounded-lg focus:ring-yellow-500"/></div>
              <button className="p-2 border rounded-lg hover:bg-gray-50"><Filter className="w-4 h-4 text-gray-600" /></button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center justify-between"><h3 className="text-sm font-medium text-gray-500">{t('stock.kpi.value')}</h3><p className="text-2xl font-bold text-gray-900">{stockValue.toLocaleString('fr-FR')} DA</p><Warehouse className="w-8 h-8 text-yellow-500" /></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center justify-between"><h3 className="text-sm font-medium text-gray-500">{t('stock.kpi.in30')}</h3><p className="text-2xl font-bold text-green-600">{totalIn}</p><TrendingUp className="w-8 h-8 text-green-500" /></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center justify-between"><h3 className="text-sm font-medium text-gray-500">{t('stock.kpi.out30')}</h3><p className="text-2xl font-bold text-red-600">{totalOut}</p><TrendingDown className="w-8 h-8 text-red-500" /></div>
        </motion.div>

        {/* Inventory section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-800">{t('stock.inventory.title')}</h3>
            <label className="flex items-center space-x-2 text-sm text-gray-700">
              <input type="checkbox" checked={lowOnly} onChange={e=>setLowOnly(e.target.checked)} />
              <span>{t('stock.inventory.lowOnly')}</span>
            </label>
          </div>
          <div className="flex items-center mb-3">
            <div className="relative w-full max-w-md"><Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input value={query} onChange={e=>setQuery(e.target.value)} type="text" placeholder={t('stock.inventory.search')} className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-yellow-500"/></div>
          </div>
          <div className="overflow-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.inventory.product')}</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.inventory.category')}</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.inventory.stock')}</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.inventory.min')}</th>
                  <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.inventory.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td className="p-4 text-sm text-gray-500" colSpan={5}>{t('stock.inventory.empty')}</td>
                  </tr>
                ) : filteredProducts.map((p, idx) => {
                  const low = Number(p.minStock || 0) && Number(p.stock || 0) <= Number(p.minStock || 0);
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="p-3 text-sm font-medium text-gray-800">{p.name} <span className="text-xs text-gray-500">({p.reference})</span></td>
                      <td className="p-3 text-sm text-gray-600">{p.category || '-'}</td>
                      <td className={`p-3 text-sm font-bold ${low ? 'text-red-600' : 'text-gray-800'}`}>{p.stock}</td>
                      <td className="p-3 text-sm text-gray-600">{p.minStock || 0}</td>
                      <td className="p-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs ${low ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{low ? t('stock.inventory.status.low') : t('stock.inventory.status.ok')}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Movements history */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.date')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.product')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.type')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.qty')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.ref')}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{t('stock.table.notes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {movements.map((m, index) => {
                const typeInfo = getTypeInfo(m.type);
                return (
                  <motion.tr key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className="hover:bg-gray-50">
                    <td className="p-3 text-sm text-gray-500">{new Date(m.date).toLocaleString('fr-FR')}</td>
                    <td className="p-3 text-sm font-medium text-gray-800">{m.productName}</td>
                    <td className={`p-3 text-sm font-medium ${typeInfo?.color}`}><div className="flex items-center space-x-2">{typeInfo?.icon}<span>{typeInfo?.text}</span></div></td>
                    <td className={`p-3 text-sm font-bold ${typeInfo?.color}`}>{m.quantity}</td>
                    <td className="p-3 text-sm text-gray-500">{m.reference}</td>
                    <td className="p-3 text-sm text-gray-500 truncate max-w-xs">{m.notes}</td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      </div>
    </>
  );
};

export default StockModule;
