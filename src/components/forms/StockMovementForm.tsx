import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { StockMovement, Product } from '../../types';
import { createStockMovement } from '../../lib/api';
import { fakerFR as faker } from '@faker-js/faker';

interface StockMovementFormProps {
  onClose: () => void;
  onSave: (movement: StockMovement) => void;
  products: Product[];
  movementType: StockMovement['type'];
}

const StockMovementForm: React.FC<StockMovementFormProps> = ({ onClose, onSave, products, movementType }) => {
  // Reload products after a successful movement so stocks update everywhere
  // We call via context provider from parent after onSave; no dynamic import here
  const [movement, setMovement] = useState<StockMovement>({
    id: `MOV-${faker.string.alphanumeric(8).toUpperCase()}`,
    productId: '',
    productName: '',
    type: movementType,
    quantity: 1,
    date: new Date().toISOString().split('T')[0],
    reference: '',
    notes: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'productId') {
      const productName = products.find(p => p.id === value)?.name || '';
      setMovement(prev => ({ ...prev, productId: value, productName }));
    } else {
      setMovement(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setMovement(prev => ({ ...prev, [name]: parseInt(value, 10) || 0 }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movement.productId || movement.quantity <= 0) {
      alert("Veuillez sélectionner un produit et entrer une quantité valide.");
      return;
    }
    try {
      // Persist to backend so stock updates DB and propagates everywhere
      await createStockMovement({
        product_id: movement.productId,
        type: movement.type,
        quantity: movement.quantity,
        reference: movement.reference,
        notes: movement.notes,
      });
      onSave(movement);
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la mise à jour du stock');
    }
  };

  const typeText = {
    'in': 'Entrée de Stock',
    'out': 'Sortie de Stock',
    'transfer': 'Transfert de Stock',
    'adjustment': 'Ajustement de Stock',
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <h3 className="text-lg font-medium">{typeText[movementType]}</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700">Produit</label>
          <select name="productId" value={movement.productId} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required>
            <option value="">Sélectionner un produit</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Quantité</label>
          <input type="number" name="quantity" value={movement.quantity} onChange={handleNumberChange} min="1" className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Référence (ex: Vente, Achat)</label>
          <input type="text" name="reference" value={movement.reference} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea name="notes" value={movement.notes} onChange={handleChange} rows={3} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm"></textarea>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600">Enregistrer</motion.button>
      </div>
    </form>
  );
};

export default StockMovementForm;
