import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Customer } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';

interface CustomerFormProps {
  onClose: () => void;
  onSave: (customer: Customer) => void;
  customerToEdit: Customer | null;
}

const CustomerForm: React.FC<CustomerFormProps> = ({ onClose, onSave, customerToEdit }) => {
  const [customer, setCustomer] = useState<Customer>(
    customerToEdit || {
      id: `C-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: '',
      email: '',
      phone: '',
      address: '',
      debt: 0,
      credit: 0,
      paymentTerms: 30,
      status: 'active',
      totalPurchases: 0,
      lastPurchase: new Date().toISOString(),
    }
  );

  useEffect(() => {
    if (customerToEdit) {
      setCustomer(customerToEdit);
    }
  }, [customerToEdit]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCustomer(prev => ({ ...prev, [name]: value }));
  };
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCustomer(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(customer);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
        <div>
          <label className="block text-sm font-medium text-gray-700">Nom Complet</label>
          <input type="text" name="name" value={customer.name} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input type="email" name="email" value={customer.email} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Téléphone</label>
          <input type="tel" name="phone" value={customer.phone} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Conditions de paiement (jours)</label>
          <input type="number" name="paymentTerms" value={customer.paymentTerms} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Adresse</label>
          <textarea name="address" value={customer.address} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500" rows={3}></textarea>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Statut</label>
          <select name="status" value={customer.status} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500">
            <option value="active">Actif</option>
            <option value="warning">Attention</option>
            <option value="vip">VIP</option>
            <option value="blocked">Bloqué</option>
          </select>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onClose}
          className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300"
        >
          Annuler
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          {customerToEdit ? 'Mettre à Jour' : 'Enregistrer le Client'}
        </motion.button>
      </div>
    </form>
  );
};

export default CustomerForm;
