import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Eye, Edit, Trash2, Download, Users, CreditCard, AlertTriangle, Phone, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { Customer, Sale } from '../../types';
// import { generateCustomers, generateSales, generateProducts } from '../../lib/faker';
import { exportToCSV } from '../../lib/export';
import Modal from '../common/Modal';
import CustomerForm from '../forms/CustomerForm';
import ConfirmationModal from '../common/ConfirmationModal';
import AccountStatementModal from '../modals/AccountStatementModal';
import { fetchCustomers as apiFetchCustomers, createCustomer as apiCreateCustomer, updateCustomer as apiUpdateCustomer, deleteCustomer as apiDeleteCustomer, ApiCustomer } from '../../lib/api';

const CustomersModule: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales] = useState<Sale[]>([]);

  // Load from API
  useEffect(() => {
    (async () => {
      try {
        const apiList = await apiFetchCustomers();
        // map ApiCustomer -> Customer type
        const mapped: Customer[] = apiList.map(c => ({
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
          lastPurchase: c.last_purchase || new Date().toISOString(),
        }));
        setCustomers(mapped);
      } catch (e) {
        console.error(e);
        toast.error('Échec du chargement des clients');
      }
    })();
  }, []);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const handleOpenFormModal = (customer: Customer | null) => {
    setSelectedCustomer(customer);
    setIsFormModalOpen(true);
  };

  const handleOpenDeleteModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDeleteModalOpen(true);
  };
  
  const handleOpenStatementModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsStatementModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsFormModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsStatementModalOpen(false);
    setSelectedCustomer(null);
  };

  const handleSaveCustomer = async (customerData: Customer) => {
    try {
      if (selectedCustomer) {
        const updated = await apiUpdateCustomer(customerData.id, {
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone,
          address: customerData.address,
          payment_terms: customerData.paymentTerms,
          status: customerData.status,
        });
        setCustomers(prev => prev.map(c => c.id === customerData.id ? {
          id: updated.id,
          name: updated.name,
          email: updated.email || '',
          phone: updated.phone || '',
          address: updated.address || '',
          debt: Number(updated.debt || 0),
          credit: Number(updated.credit || 0),
          paymentTerms: Number(updated.payment_terms || 0),
          status: (updated.status as any) || 'active',
          totalPurchases: Number(updated.total_purchases || 0),
          lastPurchase: updated.last_purchase || new Date().toISOString(),
        } : c));
        toast.success('Client mis à jour avec succès!');
      } else {
        const created = await apiCreateCustomer({
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone,
          address: customerData.address,
          payment_terms: customerData.paymentTerms,
          status: customerData.status,
        });
        setCustomers(prev => [{
          id: created.id,
          name: created.name,
          email: created.email || '',
          phone: created.phone || '',
          address: created.address || '',
          debt: Number(created.debt || 0),
          credit: Number(created.credit || 0),
          paymentTerms: Number(created.payment_terms || 0),
          status: (created.status as any) || 'active',
          totalPurchases: Number(created.total_purchases || 0),
          lastPurchase: created.last_purchase || new Date().toISOString(),
        }, ...prev]);
        toast.success('Client ajouté avec succès!');
      }
      handleCloseModals();
    } catch (e) {
      console.error(e);
      toast.error('Échec de l\'enregistrement du client');
    }
  };

  const handleDeleteCustomer = async () => {
    if (selectedCustomer) {
      try {
        await apiDeleteCustomer(selectedCustomer.id);
        setCustomers(prev => prev.filter(c => c.id !== selectedCustomer.id));
        toast.success('Client supprimé avec succès!');
      } catch (e) {
        console.error(e);
        toast.error('Échec de la suppression du client');
      }
    }
    handleCloseModals();
  };
  
  const handleExport = () => {
    exportToCSV(customers, 'clients.csv');
    toast.success('Données exportées avec succès!');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'vip': return 'bg-purple-100 text-purple-800';
      case 'blocked': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'warning': return 'Attention';
      case 'vip': return 'VIP';
      case 'blocked': return 'Bloqué';
      default: return 'Inconnu';
    }
  };

  const totalCustomers = customers.length;
  const totalDebt = customers.reduce((sum, customer) => sum + customer.debt, 0);
  const totalCredit = customers.reduce((sum, customer) => sum + customer.credit, 0);
  const vipCustomers = customers.filter(c => c.status === 'vip').length;

  return (
    <>
      <Modal
        isOpen={isFormModalOpen}
        onClose={handleCloseModals}
        title={selectedCustomer ? 'Modifier le Client' : 'Ajouter un Nouveau Client'}
      >
        <CustomerForm 
          onClose={handleCloseModals} 
          onSave={handleSaveCustomer}
          customerToEdit={selectedCustomer}
        />
      </Modal>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteCustomer}
        title="Confirmer la Suppression"
        message={`Êtes-vous sûr de vouloir supprimer le client "${selectedCustomer?.name}" ? Cette action est irréversible.`}
      />
      
      <AccountStatementModal
        isOpen={isStatementModalOpen}
        onClose={handleCloseModals}
        party={selectedCustomer}
        transactions={sales.filter(s => s.customer.id === selectedCustomer?.id)}
      />

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Clients</h2>
          <p className="text-gray-600">Gérez votre portefeuille clients, dettes et créances</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleOpenFormModal(null)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700">
                <Plus className="w-4 h-4" />
                <span>Nouveau Client</span>
              </motion.button>
              <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700">
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
            </div>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Rechercher un client..." className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"/>
              </div>
              <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Filter className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Total Clients</h3><p className="text-2xl font-bold text-gray-900">{totalCustomers}</p></div><div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><Users className="w-5 h-5 text-blue-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Total Dettes</h3><p className="text-2xl font-bold text-red-600">{totalDebt.toLocaleString()} DA</p></div><div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-red-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Total Créances</h3><p className="text-2xl font-bold text-green-600">{totalCredit.toLocaleString()} DA</p></div><div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><CreditCard className="w-5 h-5 text-green-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Clients VIP</h3><p className="text-2xl font-bold text-purple-600">{vipCustomers}</p></div><div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><Users className="w-5 h-5 text-purple-600" /></div></div></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dette</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {customers.map((customer, index) => (
                  <motion.tr key={customer.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * index }} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap"><div><div className="text-sm font-medium text-gray-900">{customer.name}</div><div className="text-sm text-gray-500">{customer.id}</div></div></td>
                    <td className="px-6 py-4 whitespace-nowrap"><div className="space-y-1"><div className="flex items-center space-x-1 text-sm text-gray-900"><Phone className="w-3 h-3" /><span>{customer.phone}</span></div><div className="flex items-center space-x-1 text-sm text-gray-500"><Mail className="w-3 h-3" /><span>{customer.email}</span></div></div></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">{customer.debt.toLocaleString()} DA</td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(customer.status)}`}>{getStatusText(customer.status)}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex space-x-2">
                        <button onClick={() => handleOpenStatementModal(customer)} className="text-green-600 hover:text-green-800" title="Relevé de Compte"><CreditCard className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenFormModal(customer)} className="text-yellow-600 hover:text-yellow-800" title="Modifier"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenDeleteModal(customer)} className="text-red-600 hover:text-red-800" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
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

export default CustomersModule;
