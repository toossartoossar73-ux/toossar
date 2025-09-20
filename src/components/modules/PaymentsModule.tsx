import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, CreditCard, Users, Truck, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { Payment } from '../../types';
import { fetchPayments } from '../../lib/api';

const PaymentsModule: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<'Client' | 'Fournisseur'>('Client');

  useEffect(() => {
    (async () => {
      try {
        const api = await fetchPayments();
        setPayments(api.map(p => ({
          id: p.id,
          date: p.date,
          partyName: p.party_name,
          partyType: p.party_type as any,
          amount: Number(p.amount || 0),
          method: p.method as any,
          reference: p.reference || '',
        })));
      } catch (e) {
        console.error(e);
        toast.error('Échec du chargement des paiements');
      }
    })();
  }, []);

  const getMethodColor = (method: Payment['method']) => {
    if (method === 'Espèce') return 'bg-green-100 text-green-800';
    if (method === 'Chèque') return 'bg-blue-100 text-blue-800';
    if (method === 'Virement Bancaire') return 'bg-purple-100 text-purple-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const filteredPayments = payments.filter(p => p.partyType === activeTab);
  const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Règlements</h2>
        <p className="text-gray-600">Suivez les paiements de vos clients et à vos fournisseurs</p>
      </motion.div>
      
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button onClick={() => setActiveTab('Client')} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'Client' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Users className="w-4 h-4"/><span>Règlements Clients</span></button>
            <button onClick={() => setActiveTab('Fournisseur')} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'Fournisseur' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Truck className="w-4 h-4"/><span>Règlements Fournisseurs</span></button>
          </nav>
        </div>
      </div>

      <motion.div key={activeTab} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
        <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-700">Total des Règlements {activeTab === 'Client' ? 'Reçus' : 'Effectués'}</h3>
            <p className="text-2xl font-bold text-pink-600">{totalAmount.toLocaleString('fr-FR')} DA</p>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">{activeTab}</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Montant</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Méthode</th>
              <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Référence Facture</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredPayments.map((p, index) => (
              <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className="hover:bg-gray-50">
                <td className="p-3 text-sm text-gray-500">{new Date(p.date).toLocaleDateString('fr-FR')}</td>
                <td className="p-3 font-medium text-gray-800">{p.partyName}</td>
                <td className="p-3 font-bold text-gray-900">{p.amount.toLocaleString('fr-FR')} DA</td>
                <td className="p-3"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getMethodColor(p.method)}`}>{p.method}</span></td>
                <td className="p-3 text-sm text-blue-600 hover:underline cursor-pointer">{p.reference}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
};

export default PaymentsModule;
