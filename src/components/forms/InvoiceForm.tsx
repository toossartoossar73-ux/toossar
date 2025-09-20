import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Invoice } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';
import { useProductCatalog } from '../../context/ProductCatalogContext';

interface InvoiceFormProps {
  onClose: () => void;
  onSave: (invoice: Invoice) => void;
  docType: Invoice['documentType'];
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ onClose, onSave, docType }) => {
  const { products } = useProductCatalog();
  const [query, setQuery] = useState('');

  const [invoice, setInvoice] = useState<Invoice>({
    id: `DOC-${faker.string.alphanumeric(7).toUpperCase()}`,
    documentType: docType,
    reference: '',
    partyName: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [],
    discount: 0,
    tax: 0,
    total: 0,
    paid: 0,
    status: 'Brouillon',
  });

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.barcode || '').toLowerCase().includes(q) ||
      (p.reference || '').toLowerCase().includes(q)
    );
  }, [products, query]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setInvoice(prev => ({ ...prev, [name]: value }));
  };
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setInvoice(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  // Recompute totals from items
  const recomputeTotals = (next = invoice) => {
    const sub = (next.items || []).reduce((s, it) => s + it.quantity * it.unitPrice, 0);
    const total = sub + (next.tax || 0) - (next.discount || 0);
    setInvoice({ ...next, total: Math.max(0, Number(total.toFixed(2))) });
  };

  const updateItem = (idx: number, key: 'description'|'quantity'|'unitPrice', value: string | number) => {
    const items = [...(invoice.items || [])];
    const it = { ...items[idx] };
    if (key === 'description') it.description = String(value);
    if (key === 'quantity') it.quantity = Math.max(0, Number(value) || 0);
    if (key === 'unitPrice') it.unitPrice = Math.max(0, Number(value) || 0);
    items[idx] = it;
    const next = { ...invoice, items } as Invoice;
    setInvoice(next);
    recomputeTotals(next);
  };

  const addItem = () => {
    const items = [...(invoice.items || []) , { description: 'Article', quantity: 1, unitPrice: 0 }];
    const next = { ...invoice, items } as Invoice;
    setInvoice(next); recomputeTotals(next);
  };

  const addProduct = (id: string) => {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const items = [...(invoice.items || [])];
    const idx = items.findIndex(i => i.description === p.name);
    if (idx >= 0) {
      items[idx] = { ...items[idx], quantity: (items[idx].quantity || 0) + 1 };
    } else {
      items.push({ description: p.name, quantity: 1, unitPrice: p.salePrice });
    }
    const next = { ...invoice, items } as Invoice;
    setInvoice(next); recomputeTotals(next);
  };

  const removeItem = (idx: number) => {
    const items = (invoice.items || []).filter((_, i) => i !== idx);
    const next = { ...invoice, items } as Invoice;
    setInvoice(next); recomputeTotals(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        document_type: invoice.documentType,
        reference: invoice.reference || undefined,
        party_name: invoice.partyName,
        date: invoice.date,
        due_date: invoice.dueDate,
        discount: invoice.discount || 0,
        tax: invoice.tax || 0,
        items: (invoice.items || []).map(it => ({ description: it.description, quantity: it.quantity, unit_price: it.unitPrice })),
      };
      const { createOrUpdateInvoice } = await import('../../lib/api');
      const saved = await createOrUpdateInvoice(payload as any);
      onSave({ ...invoice, id: saved.id, total: saved.total });
    } catch (err) {
      console.error(err);
      onSave(invoice);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Nouveau Document: {docType}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Client/Fournisseur</label>
              <input type="text" name="partyName" value={invoice.partyName} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Référence (Vente/Commande)</label>
              <input type="text" name="reference" value={invoice.reference} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700">Date d'émission</label>
              <input type="date" name="date" value={invoice.date} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700">Date d'échéance</label>
              <input type="date" name="dueDate" value={invoice.dueDate} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
            </div>
        </div>

        {/* Product picker */}
        <div className="border rounded-md p-3">
          <div className="font-medium mb-2">Produits (du stock)</div>
          <input
            type="text"
            placeholder="Rechercher par nom / code-barres / référence"
            className="w-full border rounded px-2 py-1 mb-2"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="max-h-40 overflow-auto grid grid-cols-2 md:grid-cols-3 gap-2">
            {filteredProducts.slice(0, 50).map(p => (
              <button type="button" key={p.id} className="text-left border rounded p-2 hover:bg-gray-50" onClick={() => addProduct(p.id)}>
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs text-gray-500">{p.barcode || p.reference}</div>
                <div className="text-xs text-gray-700">{p.salePrice.toLocaleString('fr-FR')} DA</div>
              </button>
            ))}
            {filteredProducts.length === 0 && (
              <div className="text-sm text-gray-500 col-span-2">Aucun produit trouvé</div>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="border rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="font-medium">Articles sélectionnés</div>
            <button type="button" onClick={addItem} className="text-sm px-2 py-1 rounded bg-gray-100 hover:bg-gray-200">+ Article libre</button>
          </div>
          <div className="grid grid-cols-12 gap-2 text-sm font-medium text-gray-500 mb-1">
            <div className="col-span-6">Description</div>
            <div className="col-span-2">Qté</div>
            <div className="col-span-2">PU</div>
            <div className="col-span-2 text-right">Montant</div>
          </div>
          {(invoice.items || []).map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center mb-2">
              <input className="col-span-6 border rounded px-2 py-1" value={it.description} onChange={(e) => updateItem(idx, 'description', e.target.value)} />
              <input type="number" className="col-span-2 border rounded px-2 py-1" value={it.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} />
              <input type="number" className="col-span-2 border rounded px-2 py-1" value={it.unitPrice} onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)} />
              <div className="col-span-2 text-right">{(it.quantity * it.unitPrice).toLocaleString('fr-FR')} DA</div>
              <button type="button" onClick={() => removeItem(idx)} className="col-span-12 text-right text-xs text-red-600">Supprimer</button>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Remise</label>
            <input type="number" name="discount" value={invoice.discount || 0} onChange={(e) => { setInvoice({ ...invoice, discount: Number(e.target.value)||0 }); recomputeTotals({ ...invoice, discount: Number(e.target.value)||0 }); }} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Taxe</label>
            <input type="number" name="tax" value={invoice.tax || 0} onChange={(e) => { setInvoice({ ...invoice, tax: Number(e.target.value)||0 }); recomputeTotals({ ...invoice, tax: Number(e.target.value)||0 }); }} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Montant Payé</label>
            <input type="number" name="paid" value={invoice.paid} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          </div>
          <div className="md:col-span-3 text-right font-semibold">Total: {invoice.total.toLocaleString('fr-FR')} DA</div>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">Enregistrer</motion.button>
      </div>
    </form>
  );
};

export default InvoiceForm;
