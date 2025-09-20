import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Minus, Search, Filter, TrendingUp, TrendingDown, Printer } from 'lucide-react';
// import { generateCashTransactions } from '../../lib/faker';
import { CashTransaction } from '../../types';
import Modal from '../common/Modal';
import CashTransactionForm from '../forms/CashTransactionForm';
import CashClosingModal from '../modals/CashClosingModal';
import toast from 'react-hot-toast';

const CashModule: React.FC = () => {
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isClosingModalOpen, setIsClosingModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<CashTransaction['type']>('Encaissement');

  const handleOpenFormModal = (type: CashTransaction['type']) => {
    setTransactionType(type);
    setIsFormModalOpen(true);
  };

  const handleSaveTransaction = (transaction: CashTransaction) => {
    setTransactions(prev => [transaction, ...prev]);
    toast.success('Transaction enregistrée!');
    setIsFormModalOpen(false);
  };

  const getTypeInfo = (type: CashTransaction['type']) => {
    return type === 'Encaissement'
      ? { color: 'text-green-600', icon: <TrendingUp className="w-4 h-4" /> }
      : { color: 'text-red-600', icon: <TrendingDown className="w-4 h-4" /> };
  };

  const totalIn = transactions.filter(t => t.type === 'Encaissement').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transactions.filter(t => t.type === 'Décaissement').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIn - totalOut;

  return (
    <>
      <Modal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} title={`Nouvelle Transaction: ${transactionType}`}>
        <CashTransactionForm 
          onClose={() => setIsFormModalOpen(false)}
          onSave={handleSaveTransaction}
          transactionType={transactionType}
        />
      </Modal>
      
      <CashClosingModal
        isOpen={isClosingModalOpen}
        onClose={() => setIsClosingModalOpen(false)}
        totalIn={totalIn}
        totalOut={totalOut}
        balance={balance}
      />

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion de Caisse</h2>
          <p className="text-gray-600">Suivez vos flux de trésorerie quotidiens</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex space-x-2">
              <button onClick={() => handleOpenFormModal('Encaissement')} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700"><Plus className="w-4 h-4" /><span>Encaissement</span></button>
              <button onClick={() => handleOpenFormModal('Décaissement')} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-red-700"><Minus className="w-4 h-4" /><span>Décaissement</span></button>
              <button onClick={() => setIsClosingModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"><Printer className="w-4 h-4" /><span>Clôture de Caisse</span></button>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Rechercher une transaction..." className="pl-10 pr-4 py-2 border rounded-lg focus:ring-emerald-500"/></div>
              <button className="p-2 border rounded-lg hover:bg-gray-50"><Filter className="w-4 h-4 text-gray-600" /></button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Solde Actuel</h3><p className={`text-2xl font-bold ${balance >= 0 ? 'text-gray-900' : 'text-red-600'}`}>{balance.toLocaleString('fr-FR')} DA</p></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Total Encaissements</h3><p className="text-2xl font-bold text-green-600">{totalIn.toLocaleString('fr-FR')} DA</p></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Total Décaissements</h3><p className="text-2xl font-bold text-red-600">{totalOut.toLocaleString('fr-FR')} DA</p></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Catégorie</th>
                <th className="p-3 text-right text-xs font-medium text-gray-500 uppercase">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {transactions.map((t, index) => {
                const typeInfo = getTypeInfo(t.type);
                return (
                  <motion.tr key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className="hover:bg-gray-50">
                    <td className="p-3 text-sm text-gray-500">{new Date(t.date).toLocaleString('fr-FR')}</td>
                    <td className={`p-3 text-sm font-medium ${typeInfo.color}`}><div className="flex items-center space-x-2">{typeInfo.icon}<span>{t.type}</span></div></td>
                    <td className="p-3 text-sm text-gray-800">{t.description}</td>
                    <td className="p-3"><span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">{t.category}</span></td>
                    <td className={`p-3 text-right font-bold ${typeInfo.color}`}>{t.amount.toLocaleString('fr-FR')} DA</td>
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

export default CashModule;
