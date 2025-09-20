import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CashTransaction } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';

interface CashTransactionFormProps {
  onClose: () => void;
  onSave: (transaction: CashTransaction) => void;
  transactionType: CashTransaction['type'];
}

const CashTransactionForm: React.FC<CashTransactionFormProps> = ({ onClose, onSave, transactionType }) => {
  const [transaction, setTransaction] = useState<CashTransaction>({
    id: `TR-${faker.string.alphanumeric(8).toUpperCase()}`,
    date: new Date().toISOString().split('T')[0],
    type: transactionType,
    description: '',
    amount: 0,
    category: 'Divers',
    reference: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setTransaction(prev => ({ ...prev, [name]: value }));
  };
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTransaction(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transaction.amount <= 0) {
      alert("Le montant doit être supérieur à zéro.");
      return;
    }
    onSave(transaction);
  };

  const color = transactionType === 'Encaissement' ? 'green' : 'red';

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <h3 className={`text-lg font-medium text-${color}-600`}>{transactionType}</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <input type="text" name="description" value={transaction.description} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Montant</label>
          <input type="number" name="amount" value={transaction.amount} onChange={handleNumberChange} min="0.01" step="0.01" className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Catégorie</label>
          <select name="category" value={transaction.category} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
            <option>Vente</option>
            <option>Achat</option>
            <option>Salaire</option>
            <option>Loyer</option>
            <option>Divers</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Référence</label>
          <input type="text" name="reference" value={transaction.reference || ''} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className={`bg-${color}-600 text-white px-4 py-2 rounded-lg hover:bg-${color}-700`}>Enregistrer</motion.button>
      </div>
    </form>
  );
};

export default CashTransactionForm;
