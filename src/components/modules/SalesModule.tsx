import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Eye, Edit, Trash2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { Sale, Customer, Product } from '../../types';
import Modal from '../common/Modal';
import ConfirmationModal from '../common/ConfirmationModal';
import SaleForm from '../forms/SaleForm';
import SaleDetailModal from '../modals/SaleDetailModal';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { createSale, fetchCustomers, fetchSales, type ApiSaleItem } from '../../lib/api';

const SalesModule: React.FC = () => {
  const { products } = useProductCatalog();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  // Load customers and sales from API
  useEffect(() => {
    (async () => {
      try {
        const apiCustomers = await fetchCustomers();
        setCustomers(apiCustomers.map(c => ({
          id: c.id,
          name: c.name,
          email: c.email || '',
          phone: c.phone || '',
          address: c.address || '',
          debt: Number(c.debt || 0),
          credit: Number(c.credit || 0),
          paymentTerms: Number(c.payment_terms || 0),
          status: (c.status as any) || 'active',
          totalPurchases: Number(c.total_purchases || 0),
          lastPurchase: c.last_purchase || '',
        })));
      } catch (e) { console.error(e); }

      try {
        const apiSales = await fetchSales();
        setSales(apiSales.map(s => ({
          id: s.id,
          date: s.date || new Date().toISOString(),
          customer: {
            id: (s as any).customer_id || '',
            name: (s as any).customer_name || 'Client',
            email: '', phone: '', address: '', debt: 0, credit: 0,
            paymentTerms: 0, status: 'active', totalPurchases: 0, lastPurchase: ''
          } as Customer,
          items: [],
          total: Number(s.total || 0),
          paid: Number(s.paid || 0),
          status: s.status as any,
          discount: 0,
          tax: 0,
        })));
      } catch (e) { console.error(e); }
    })();
  }, []);

  const handleOpenFormModal = (sale: Sale | null) => {
    setSelectedSale(sale);
    setIsFormModalOpen(true);
  };

  const handleOpenDeleteModal = (sale: Sale) => {
    setSelectedSale(sale);
    setIsDeleteModalOpen(true);
  };
  
  const handleOpenDetailModal = (sale: Sale) => {
    setSelectedSale(sale);
    setIsDetailModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsFormModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsDetailModalOpen(false);
    setSelectedSale(null);
  };

  const handleSaveSale = async (saleData: Sale) => {
    try {
      // map UI Sale -> API payload
      const items: ApiSaleItem[] = (saleData.items || []).map(it => ({
        product_id: it.id,
        quantity: it.quantity,
        unit_price: it.salePrice,
        discount: 0,
      }));
      const payload = {
        customer_id: saleData.customer?.id || null,
        total: Number(saleData.total || 0),
        paid: Number(saleData.paid || 0),
        status: saleData.status,
        discount: Number(saleData.discount || 0),
        tax: Number(saleData.tax || 0),
        items,
      } as const;
      const saved = await createSale(payload as any);

      const savedSale: Sale = {
        ...saleData,
        id: saved.id,
        date: new Date().toISOString(),
      };

      setSales(prev => [savedSale, ...prev]);
      toast.success('Vente enregistrée avec succès!');
      handleCloseModals();
    } catch (e) {
      console.error(e);
      toast.error("Échec de l'enregistrement. Vérifiez le backend.");
    }
  };

  const handleDeleteSale = () => {
    if (selectedSale) {
      setSales(sales.filter(s => s.id !== selectedSale.id));
      toast.success('Vente supprimée avec succès!');
    }
    handleCloseModals();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'partial': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid': return 'Payé';
      case 'partial': return 'Partiel';
      case 'pending': return 'En attente';
      default: return 'Inconnu';
    }
  };

  return (
    <>
      <Modal
        isOpen={isFormModalOpen}
        onClose={handleCloseModals}
        title={selectedSale ? 'Modifier la Vente' : 'Ajouter une Nouvelle Vente'}
      >
        <SaleForm 
          onClose={handleCloseModals} 
          onSave={handleSaveSale}
          saleToEdit={selectedSale}
          customers={customers}
          products={products as Product[]}
        />
      </Modal>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteSale}
        title="Confirmer la Suppression"
        message={`Êtes-vous sûr de vouloir supprimer la vente "${selectedSale?.id}" ? Cette action est irréversible.`}
      />

      <SaleDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleCloseModals}
        sale={selectedSale}
      />

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Ventes</h2>
          <p className="text-gray-600">Gérez vos ventes, retours et facturations</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleOpenFormModal(null)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700">
                <Plus className="w-4 h-4" />
                <span>Nouvelle Vente</span>
              </motion.button>
              <button className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700">
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
            </div>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Rechercher une vente..." className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"/>
              </div>
              <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Filter className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Référence</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payé</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sales.map((sale, index) => (
                  <motion.tr key={sale.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * index }} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{sale.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(sale.date).toLocaleDateString('fr-FR')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.customer?.name || 'Client'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.total.toLocaleString()} DA</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{sale.paid.toLocaleString()} DA</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(sale.status)}`}>{getStatusText(sale.status)}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex space-x-2">
                        <button onClick={() => handleOpenDetailModal(sale)} className="text-blue-600 hover:text-blue-800"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenFormModal(sale)} className="text-yellow-600 hover:text-yellow-800"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenDeleteModal(sale)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default SalesModule;
