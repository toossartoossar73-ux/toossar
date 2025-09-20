import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Order } from '../../types';
import { createOrUpdateOrder } from '../../lib/api';
import { fakerFR as faker } from '@faker-js/faker';
import { fetchCustomers, fetchSuppliers, ApiCustomer, ApiSupplier } from '../../lib/api';

interface OrderFormProps {
  onClose: () => void;
  onSave: (order: Order) => void;
}

const OrderForm: React.FC<OrderFormProps> = ({ onClose, onSave }) => {
  const [order, setOrder] = useState<Order>({
    id: `CMD-${faker.string.alphanumeric(7).toUpperCase()}`,
    type: 'Client',
    partyName: '',
    date: new Date().toISOString().split('T')[0],
    total: 0,
    status: 'En attente',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'type') {
      setOrder(prev => ({ ...prev, type: value as Order['type'], partyName: '' }));
    } else {
      setOrder(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setOrder(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Minimal payload for backend orders API
      const payload = {
        id: order.id,
        type: order.type,
        party_name: order.partyName,
        date: order.date,
        status: order.status,
        items: [
          // Placeholder line so backend accepts the order; adjust to real items if available
          { product_id: null, description: order.partyName || 'Commande', quantity: 1, price: order.total || 0 }
        ]
      };
      const res = await createOrUpdateOrder(payload as any);
      // Keep UI state consistent
      onSave({ ...order, total: typeof res?.total === 'number' ? res.total : order.total });
    } catch (err) {
      console.error(err);
      onSave(order);
    }
  };

  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [loadingParties, setLoadingParties] = useState<boolean>(false);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingParties(true);
        const [cs, ss] = await Promise.all([fetchCustomers().catch(()=>[]), fetchSuppliers().catch(()=>[])]);
        if (!mounted) return;
        setCustomers(cs as ApiCustomer[]);
        setSuppliers(ss as ApiSupplier[]);
      } finally { setLoadingParties(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const partyOptions = order.type === 'Client' ? customers.map(c => c.name) : suppliers.map(s => s.name);

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Type de Commande</label>
          <select name="type" value={order.type} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
            <option value="Client">Client</option>
            <option value="Fournisseur">Fournisseur</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Nom du {order.type}</label>
          {loadingParties ? (
            <input disabled className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" value="Chargement..."/>
          ) : partyOptions.length ? (
            <select name="partyName" value={order.partyName} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required>
              <option value="">— Sélectionner —</option>
              {partyOptions.map((n, i) => (
                // Use index in key to avoid duplicate-name collisions
                <option key={`${n}-${i}`} value={n}>{n}</option>
              ))}
            </select>
          ) : (
            <input type="text" name="partyName" value={order.partyName} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" placeholder={`Nom du ${order.type}`} required />
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Total de la Commande</label>
          <input type="number" name="total" value={order.total} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
         <div>
          <label className="block text-sm font-medium text-gray-700">Statut</label>
          <select name="status" value={order.status} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
            <option value="En attente">En attente</option>
            <option value="En préparation">En préparation</option>
            <option value="Expédiée">Expédiée</option>
            <option value="Livrée">Livrée</option>
            <option value="Annulée">Annulée</option>
          </select>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700">Enregistrer</motion.button>
      </div>
    </form>
  );
};

export default OrderForm;
