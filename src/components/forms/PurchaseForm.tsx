import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Purchase, Supplier, Product, PurchaseItem } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';
import { Plus, Trash2 } from 'lucide-react';

interface PurchaseFormProps {
  onClose: () => void;
  onSave: (purchase: Purchase) => void;
  purchaseToEdit: Purchase | null;
  suppliers: Supplier[];
  products: Product[];
}

const PurchaseForm: React.FC<PurchaseFormProps> = ({ onClose, onSave, purchaseToEdit, suppliers, products }) => {
  const [purchase, setPurchase] = useState<Purchase>(
    purchaseToEdit || {
      id: `ACH-${faker.string.alphanumeric(6).toUpperCase()}`,
      supplierId: '',
      date: new Date().toISOString().split('T')[0],
      items: [],
      total: 0,
      paid: 0,
      status: 'pending',
    }
  );
  const [isReturn, setIsReturn] = useState<boolean>(purchaseToEdit?.status === 'returned');
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  useEffect(() => {
    if (purchaseToEdit) {
      setPurchase(purchaseToEdit);
    }
  }, [purchaseToEdit]);

  useEffect(() => {
    const raw = purchase.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = isReturn ? -Math.abs(raw) : raw;
    setPurchase(prev => ({ ...prev, total, status: isReturn ? 'returned' : prev.status }));
  }, [purchase.items, isReturn]);

  // Status will be computed on-the-fly in UI and on submit, not stored

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setPurchase(prev => ({ ...prev, [name]: value }));
  };
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPurchase(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleItemChange = (index: number, field: 'quantity' | 'price', value: number) => {
    const newItems = [...purchase.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setPurchase(prev => ({ ...prev, items: newItems }));
  };

  const handleAddItem = () => {
    const productToAdd = products.find(p => p.id === selectedProductId);
    if (productToAdd && !purchase.items.find(item => item.productId === productToAdd.id)) {
      const newItem: PurchaseItem = {
        productId: productToAdd.id,
        quantity: 1,
        price: productToAdd.purchasePrice,
      };
      setPurchase(prev => ({
        ...prev,
        items: [...prev.items, newItem]
      }));
    }
    setSelectedProductId('');
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...purchase.items];
    newItems.splice(index, 1);
    setPurchase(prev => ({ ...prev, items: newItems }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchase.supplierId) {
      alert("Veuillez sélectionner un fournisseur.");
      return;
    }

    // Compute status at submit time
    const t = Number(purchase.total) || 0;
    const p = Number(purchase.paid) || 0;
    const computedStatus: Purchase['status'] = isReturn
      ? 'returned'
      : (p >= t ? 'received' : (p > 0 ? 'partial' : 'pending'));

    const payload: Purchase = {
      ...purchase,
      status: computedStatus,
      items: purchase.items.map(it => ({
        ...it,
        quantity: isReturn ? -Math.abs(it.quantity) : it.quantity,
      })),
      total: isReturn ? -Math.abs(purchase.total) : purchase.total,
    };

    onSave(payload);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Fournisseur</label>
            <select name="supplierId" value={purchase.supplierId} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required>
              <option value="">Sélectionner un fournisseur</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date</label>
            <input type="date" name="date" value={purchase.date} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div className="flex items-end">
            <label className="inline-flex items-center space-x-2">
              <input type="checkbox" className="rounded" checked={isReturn} onChange={e => setIsReturn(e.target.checked)} />
              <span className="text-sm text-gray-700">Retour (Bon de Retour)</span>
            </label>
          </div>
        </div>

        <div className="border-t pt-4">
          <h4 className="text-lg font-medium text-gray-800 mb-2">Articles</h4>
          <div className="space-y-2">
            {purchase.items.map((item, index) => {
              const product = products.find(p => p.id === item.productId);
              return (
                <div key={item.productId} className="flex items-center space-x-2 bg-gray-50 p-2 rounded-md">
                  <p className="flex-grow font-medium">{product?.name || 'Produit inconnu'}</p>
                  <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} className="w-20 p-1 border-gray-300 rounded-md" />
                  <input type="number" value={item.price} onChange={e => handleItemChange(index, 'price', parseFloat(e.target.value))} className="w-24 p-1 border-gray-300 rounded-md" />
                  <p className="w-24 text-right font-semibold">{(item.quantity * item.price).toFixed(2)} DA</p>
                  <button type="button" onClick={() => handleRemoveItem(index)} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={16}/></button>
                </div>
              );
            })}
          </div>
          <div className="flex items-center space-x-2 mt-2">
            <select value={selectedProductId} onChange={e => setSelectedProductId(e.target.value)} className="flex-grow border-gray-300 rounded-md shadow-sm">
              <option value="">Ajouter un produit...</option>
              {products.filter(p => !purchase.items.find(i => i.productId === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" onClick={handleAddItem} className="bg-purple-500 text-white p-2 rounded-md hover:bg-purple-600"><Plus size={16}/></button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Montant Payé</label>
            <input type="number" name="paid" value={purchase.paid} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Statut</label>
            {(() => {
              const t = Number(purchase.total) || 0;
              const p = Number(purchase.paid) || 0;
              const st = isReturn ? 'returned' : (p >= t ? 'received' : (p > 0 ? 'partial' : 'pending'));
              const label = st === 'returned' ? 'Retourné' : st === 'received' ? 'Reçu' : st === 'partial' ? 'Partiel' : 'En attente';
              return <input type="text" readOnly value={label} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100" />;
            })()}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="p-3 rounded bg-gray-50">
            <div className="text-sm text-gray-600">Total</div>
            <div className="text-lg font-bold">{purchase.total.toFixed(2)} DA</div>
          </div>
          <div className="p-3 rounded bg-gray-50">
            <div className="text-sm text-gray-600">Reste à Payer</div>
            <div className="text-lg font-bold">{(Number(purchase.total) - Number(purchase.paid || 0)).toFixed(2)} DA</div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700">{purchaseToEdit ? 'Mettre à Jour' : "Enregistrer l'Achat"}</motion.button>
      </div>
    </form>
  );
};

export default PurchaseForm;
