import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, FileText, CheckCircle, Truck, Clock, XCircle } from 'lucide-react';
// import { generateOrders } from '../../lib/faker';
import { Order } from '../../types';
import Modal from '../common/Modal';
import OrderForm from '../forms/OrderForm';
import toast from 'react-hot-toast';
import { listOrders, confirmOrder } from '../../lib/api';

const OrdersModule: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  React.useEffect(() => {
    (async () => {
      try {
        const apiOrders = await listOrders();
        // Map API -> UI Order
        setOrders(apiOrders.map(o => ({
          id: o.id,
          type: o.type as any,
          partyName: o.party_name,
          date: o.date || new Date().toISOString(),
          total: Number(o.total || 0),
          status: o.status as any,
        })));
      } catch (e) { console.error(e); }
    })();
  }, []);
  const [activeTab, setActiveTab] = useState<'Client' | 'Fournisseur'>('Client');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSaveOrder = (order: Order) => {
    setOrders(prev => [order, ...prev]);
    toast.success('Commande enregistrée!');
    setIsModalOpen(false);
  };

  const getStatusInfo = (status: Order['status']) => {
    switch (status) {
      case 'En attente': return { color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="w-3 h-3" /> };
      case 'En préparation': return { color: 'bg-blue-100 text-blue-800', icon: <FileText className="w-3 h-3" /> };
      case 'Expédiée': return { color: 'bg-purple-100 text-purple-800', icon: <Truck className="w-3 h-3" /> };
      case 'Livrée': return { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-3 h-3" /> };
      case 'Annulée': return { color: 'bg-red-100 text-red-800', icon: <XCircle className="w-3 h-3" /> };
    }
  };

  const filteredOrders = orders.filter(o => o.type === activeTab);

  return (
    <>
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nouvelle Commande">
        <OrderForm onClose={() => setIsModalOpen(false)} onSave={handleSaveOrder} />
      </Modal>

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Commandes</h2>
          <p className="text-gray-600">Suivez les commandes de vos clients et fournisseurs</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex space-x-2">
              <button onClick={() => setIsModalOpen(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-teal-700"><Plus className="w-4 h-4" /><span>Nouvelle Commande</span></button>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Rechercher une commande..." className="pl-10 pr-4 py-2 border rounded-lg focus:ring-teal-500"/></div>
              <button className="p-2 border rounded-lg hover:bg-gray-50"><Filter className="w-4 h-4 text-gray-600" /></button>
            </div>
          </div>
        </motion.div>

        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button onClick={() => setActiveTab('Client')} className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'Client' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Commandes Clients</button>
              <button onClick={() => setActiveTab('Fournisseur')} className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'Fournisseur' ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>Commandes Fournisseurs</button>
            </nav>
          </div>
        </div>

        <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">ID Commande</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{activeTab}</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOrders.map((order, index) => {
                const statusInfo = getStatusInfo(order.status);
                return (
                  <motion.tr key={order.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} className="hover:bg-gray-50">
                    <td className="p-3 text-sm font-medium text-gray-800">{order.id}</td>
                    <td className="p-3 text-sm text-gray-600">{order.partyName}</td>
                    <td className="p-3 text-sm text-gray-500">{new Date(order.date).toLocaleDateString('fr-FR')}</td>
                    <td className="p-3 text-sm font-medium text-gray-800">{order.total.toLocaleString('fr-FR')} DA</td>
                    <td className="p-3"><span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${statusInfo.color}`}>{statusInfo.icon}<span>{order.status}</span></span></td>
                    <td className="p-3 text-sm">
                      <button
                        className="px-2 py-1 text-xs rounded bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50"
                        disabled={order.status === 'Livrée'}
                        onClick={async () => {
                          try {
                            await confirmOrder(order.id);
                            toast.success('Commande confirmée → Vente créée');
                            setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: 'Livrée' } : o));
                          } catch (e) { console.error(e); toast.error('Échec de confirmation'); }
                        }}
                      >Confirmer</button>
                    </td>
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

export default OrdersModule;
