import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Supplier } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';

interface SupplierFormProps {
  onClose: () => void;
  onSave: (supplier: Supplier) => void;
  supplierToEdit: Supplier | null;
}

const SupplierForm: React.FC<SupplierFormProps> = ({ onClose, onSave, supplierToEdit }) => {
  const [supplier, setSupplier] = useState<Supplier>(
    supplierToEdit || {
      id: `F-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: '',
      email: '',
      phone: '',
      address: '',
      category: '',
      totalPurchases: 0,
      debt: 0,
      credit: 0,
      lastOrder: new Date().toISOString(),
      status: 'active',
      paymentTerms: 30,
      products: 0,
    }
  );

  useEffect(() => {
    if (supplierToEdit) {
      setSupplier(supplierToEdit);
    }
  }, [supplierToEdit]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSupplier(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSupplier(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(supplier);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
        <div>
          <label className="block text-sm font-medium text-gray-700">Nom du Fournisseur</label>
          <input type="text" name="name" value={supplier.name} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Catégorie</label>
          <input type="text" name="category" value={supplier.category} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input type="email" name="email" value={supplier.email} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Téléphone</label>
          <input type="tel" name="phone" value={supplier.phone} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Adresse</label>
          <textarea name="address" value={supplier.address} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" rows={2}></textarea>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Conditions de paiement (jours)</label>
          <input type="number" name="paymentTerms" value={supplier.paymentTerms} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Statut</label>
          <select name="status" value={supplier.status} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
            <option value="active">Actif</option>
            <option value="preferred">Privilégié</option>
            <option value="warning">Attention</option>
            <option value="blocked">Bloqué</option>
          </select>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700">{supplierToEdit ? 'Mettre à Jour' : 'Enregistrer'}</motion.button>
      </div>
    </form>
  );
};

export default SupplierForm;
