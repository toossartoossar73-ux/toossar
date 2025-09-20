import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sale, Customer, Product } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';
import { Plus, Trash2 } from 'lucide-react';

interface SaleFormProps {
  onClose: () => void;
  onSave: (sale: Sale) => void;
  saleToEdit: Sale | null;
  customers: Customer[];
  products: Product[];
}

const SaleForm: React.FC<SaleFormProps> = ({ onClose, onSave, saleToEdit, customers, products }) => {
  const [sale, setSale] = useState<Omit<Sale, 'customer'> & { customerId: string | null }>(
    saleToEdit 
    ? { ...saleToEdit, customerId: saleToEdit.customer.id }
    : {
      id: `V-${faker.string.alphanumeric(6).toUpperCase()}`,
      customerId: null,
      date: new Date().toISOString().split('T')[0],
      items: [],
      total: 0,
      paid: 0,
      status: 'pending',
      discount: 0,
      tax: 0,
    }
  );
  const [isReturn, setIsReturn] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  useEffect(() => {
    const total = sale.items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0) - sale.discount;
    setSale(prev => ({ ...prev, total }));
  }, [sale.items, sale.discount]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setSale(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSale(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleItemChange = (index: number, field: 'quantity' | 'salePrice', value: number) => {
    const newItems = [...sale.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setSale(prev => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    const productToAdd = products.find(p => p.id === selectedProductId);
    if (productToAdd && !sale.items.find(item => item.id === productToAdd.id)) {
      setSale(prev => ({
        ...prev,
        items: [...prev.items, { ...productToAdd, quantity: 1 }]
      }));
    }
    setSelectedProductId('');
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...sale.items];
    newItems.splice(index, 1);
    setSale(prev => ({ ...prev, items: newItems }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find(c => c.id === sale.customerId);
    if (!customer) {
      alert("Veuillez sélectionner un client.");
      return;
    }

    // Prepare payload for return (negative quantities and total)
    const finalItems = isReturn ? sale.items.map(it => ({ ...it, quantity: -Math.abs(it.quantity) })) : sale.items;
    const finalTotal = isReturn ? -Math.abs(sale.total) : sale.total;

    const finalSale: Sale = {
      ...(sale as any),
      items: finalItems as any,
      total: finalTotal,
      customer,
    } as any;

    // pass a hint flag (non-typed) just in case upper logic needs it
    (finalSale as any).__isReturn = isReturn;

    onSave(finalSale);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700">Client</label>
            <select name="customerId" value={sale.customerId || ''} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required>
              <option value="">Sélectionner un client</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="block text-sm font-medium text-gray-700">Date</label>
            <input type="date" name="date" value={sale.date} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div className="md:col-span-1 flex items-end">
            <label className="inline-flex items-center space-x-2">
              <input type="checkbox" className="rounded" checked={isReturn} onChange={e => setIsReturn(e.target.checked)} />
              <span className="text-sm text-gray-700">Retour (Bon de Retour)</span>
            </label>
          </div>
        </div>

        {/* Items */}
        <div className="border-t pt-4">
          <h4 className="text-lg font-medium text-gray-800 mb-2">Articles</h4>
          <div className="space-y-2">
            {sale.items.map((item, index) => (
              <div key={item.id} className="flex items-center space-x-2 bg-gray-50 p-2 rounded-md">
                <p className="flex-grow font-medium">{item.name}</p>
                <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} className="w-20 p-1 border-gray-300 rounded-md" />
                <input type="number" value={item.salePrice} onChange={e => handleItemChange(index, 'salePrice', parseFloat(e.target.value))} className="w-24 p-1 border-gray-300 rounded-md" />
                <p className="w-24 text-right font-semibold">{(item.quantity * item.salePrice).toFixed(2)} DA</p>
                <button type="button" onClick={() => handleRemoveItem(index)} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={16}/></button>
              </div>
            ))}
          </div>
          <div className="flex items-center space-x-2 mt-2">
            <select value={selectedProductId} onChange={e => setSelectedProductId(e.target.value)} className="flex-grow border-gray-300 rounded-md shadow-sm">
              <option value="">Ajouter un produit...</option>
              {products.filter(p => !sale.items.find(i => i.id === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" onClick={handleAddItem} className="bg-blue-500 text-white p-2 rounded-md hover:bg-blue-600"><Plus size={16}/></button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Remise</label>
            <input type="number" name="discount" value={sale.discount} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Montant Payé</label>
            <input type="number" name="paid" value={sale.paid} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Statut</label>
            <select name="status" value={sale.status} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
              <option value="pending">En attente</option>
              <option value="partial">Partiel</option>
              <option value="paid">Payé</option>
            </select>
          </div>
        </div>

        <div className="text-right font-bold text-xl mt-4">
          Total: {isReturn ? (-Math.abs(sale.total)).toFixed(2) : sale.total.toFixed(2)} DA
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">{saleToEdit ? 'Mettre à Jour' : 'Enregistrer la Vente'}</motion.button>
      </div>
    </form>
  );
};

export default SaleForm;
