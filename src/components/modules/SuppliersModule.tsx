import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Edit, Trash2, Download, Package, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { Supplier, Purchase } from '../../types';
import { exportToCSV } from '../../lib/export';
import Modal from '../common/Modal';
import SupplierForm from '../forms/SupplierForm';
import ConfirmationModal from '../common/ConfirmationModal';
import AccountStatementModal from '../modals/AccountStatementModal';
import { fetchSuppliers as apiFetchSuppliers, createSupplier as apiCreateSupplier, updateSupplier as apiUpdateSupplier, deleteSupplier as apiDeleteSupplier, ApiSupplier } from '../../lib/api';

const SuppliersModule: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases] = useState<Purchase[]>([]);

  // Load from API
  useEffect(() => {
    (async () => {
      try {
        const apiList = await apiFetchSuppliers();
        const mapped: Supplier[] = apiList.map((s: ApiSupplier) => ({
          id: s.id,
          name: s.name,
          email: s.email || '',
          phone: s.phone || '',
          address: s.address || '',
          category: s.category || '',
          totalPurchases: Number(s.total_purchases || 0),
          debt: Number(s.debt || 0),
          credit: Number(s.credit || 0),
          lastOrder: s.last_order || new Date().toISOString(),
          status: (s.status as any) || 'active',
          paymentTerms: Number(s.payment_terms || 0),
          products: Number(s.products || 0),
        }));
        setSuppliers(mapped);
      } catch (e) {
        console.error(e);
        toast.error('Échec du chargement des fournisseurs');
      }
    })();
  }, []);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  const handleOpenFormModal = (supplier: Supplier | null) => {
    setSelectedSupplier(supplier);
    setIsFormModalOpen(true);
  };

  const handleOpenDeleteModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsDeleteModalOpen(true);
  };

  const handleOpenStatementModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setIsStatementModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsFormModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsStatementModalOpen(false);
    setSelectedSupplier(null);
  };

  const handleSaveSupplier = async (supplierData: Supplier) => {
    try {
      if (selectedSupplier) {
        const updated = await apiUpdateSupplier(supplierData.id, {
          name: supplierData.name,
          email: supplierData.email,
          phone: supplierData.phone,
          address: supplierData.address,
          category: supplierData.category,
          total_purchases: supplierData.totalPurchases,
          debt: supplierData.debt,
          credit: supplierData.credit,
          last_order: supplierData.lastOrder,
          status: supplierData.status,
          payment_terms: supplierData.paymentTerms,
          products: supplierData.products,
        });
        setSuppliers(prev => prev.map(s => s.id === supplierData.id ? {
          id: updated.id,
          name: updated.name,
          email: updated.email || '',
          phone: updated.phone || '',
          address: updated.address || '',
          category: updated.category || '',
          totalPurchases: Number(updated.total_purchases || 0),
          debt: Number(updated.debt || 0),
          credit: Number(updated.credit || 0),
          lastOrder: updated.last_order || new Date().toISOString(),
          status: (updated.status as any) || 'active',
          paymentTerms: Number(updated.payment_terms || 0),
          products: Number(updated.products || 0),
        } : s));
        toast.success('Fournisseur mis à jour avec succès!');
      } else {
        const created = await apiCreateSupplier({
          name: supplierData.name,
          email: supplierData.email,
          phone: supplierData.phone,
          address: supplierData.address,
          category: supplierData.category,
          total_purchases: supplierData.totalPurchases,
          debt: supplierData.debt,
          credit: supplierData.credit,
          last_order: supplierData.lastOrder,
          status: supplierData.status,
          payment_terms: supplierData.paymentTerms,
          products: supplierData.products,
        });
        setSuppliers(prev => [{
          id: created.id,
          name: created.name,
          email: created.email || '',
          phone: created.phone || '',
          address: created.address || '',
          category: created.category || '',
          totalPurchases: Number(created.total_purchases || 0),
          debt: Number(created.debt || 0),
          credit: Number(created.credit || 0),
          lastOrder: created.last_order || new Date().toISOString(),
          status: (created.status as any) || 'active',
          paymentTerms: Number(created.payment_terms || 0),
          products: Number(created.products || 0),
        }, ...prev]);
        toast.success('Fournisseur ajouté avec succès!');
      }
      handleCloseModals();
    } catch (e) {
      console.error(e);
      toast.error('Échec de l\'enregistrement du fournisseur');
    }
  };

  const handleDeleteSupplier = async () => {
    if (selectedSupplier) {
      try {
        await apiDeleteSupplier(selectedSupplier.id);
        setSuppliers(prev => prev.filter(s => s.id !== selectedSupplier.id));
        toast.success('Fournisseur supprimé avec succès!');
      } catch (e) {
        console.error(e);
        toast.error('Échec de la suppression du fournisseur');
      }
    }
    handleCloseModals();
  };

  const handleExport = () => {
    exportToCSV(suppliers, 'fournisseurs.csv');
    toast.success('Données exportées avec succès!');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'preferred': return 'bg-purple-100 text-purple-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'blocked': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'preferred': return 'Privilégié';
      case 'warning': return 'Attention';
      case 'blocked': return 'Bloqué';
      default: return 'Inconnu';
    }
  };

  return (
    <>
      <Modal
        isOpen={isFormModalOpen}
        onClose={handleCloseModals}
        title={selectedSupplier ? 'Modifier le Fournisseur' : 'Ajouter un Nouveau Fournisseur'}
      >
        <SupplierForm 
          onClose={handleCloseModals} 
          onSave={handleSaveSupplier}
          supplierToEdit={selectedSupplier}
        />
      </Modal>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteSupplier}
        title="Confirmer la Suppression"
        message={`Êtes-vous sûr de vouloir supprimer le fournisseur "${selectedSupplier?.name}" ? Cette action est irréversible.`}
      />
      
      <AccountStatementModal
        isOpen={isStatementModalOpen}
        onClose={handleCloseModals}
        party={selectedSupplier}
        transactions={purchases.filter(p => p.supplierId === selectedSupplier?.id)}
      />

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Fournisseurs</h2>
          <p className="text-gray-600">Gérez vos fournisseurs, commandes et relations commerciales</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleOpenFormModal(null)} className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-orange-700">
                <Plus className="w-4 h-4" />
                <span>Nouveau Fournisseur</span>
              </motion.button>
              <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700">
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
              <button onClick={() => toast('Fonctionnalité en cours de développement.')} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700">
                <Package className="w-4 h-4" />
                <span>Bon de Commande</span>
              </button>
            </div>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Rechercher un fournisseur..." className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"/>
              </div>
              <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Filter className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Catégorie</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notre Dette</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {suppliers.map((supplier, index) => (
                  <motion.tr key={supplier.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * index }} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap"><div><div className="text-sm font-medium text-gray-900">{supplier.name}</div><div className="text-sm text-gray-500">{supplier.id}</div></div></td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">{supplier.category}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">{supplier.debt.toLocaleString()} DA</td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(supplier.status)}`}>{getStatusText(supplier.status)}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex space-x-2">
                        <button onClick={() => handleOpenStatementModal(supplier)} className="text-green-600 hover:text-green-800" title="Relevé de Compte"><CreditCard className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenFormModal(supplier)} className="text-yellow-600 hover:text-yellow-800" title="Modifier"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenDeleteModal(supplier)} className="text-red-600 hover:text-red-800" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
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

export default SuppliersModule;
