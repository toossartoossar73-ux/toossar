import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Package, Clock, Download, Save, X, Search, Info } from 'lucide-react';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import type { Product } from '../../types';
import { exportOneToExcel } from '../../lib/exportExcel';

// ---- Date helpers (normalized to start of day for correct comparisons)
const DAY_MS = 24 * 60 * 60 * 1000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const inDays = (d: Date, days: number) => new Date(startOfDay(d).getTime() + days * DAY_MS);
const diffInDays = (from: Date, to: Date) => Math.ceil((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
const todayStart = startOfDay(new Date());

interface EditState {
  stock?: number;
  minStock?: number;
}

const numberOr = (val: any, fallback: number) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const clampNonNegative = (n: number) => (n < 0 ? 0 : n);

const AlertsModule: React.FC = () => {
  const { products, updateProduct } = useProductCatalog();

  const [search, setSearch] = useState('');
  const [edits, setEdits] = useState<Record<string, EditState>>({});
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [threshold, setThreshold] = useState<number>(30); // days for "expiring soon"
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const normalizedSearch = search.trim().toLowerCase();
  const filterMatch = (p: Product) =>
    !normalizedSearch ||
    p.name.toLowerCase().includes(normalizedSearch) ||
    p.reference.toLowerCase().includes(normalizedSearch) ||
    p.barcode.toLowerCase().includes(normalizedSearch);

  const toDate = (s?: string) => (s ? new Date(s) : undefined);

  const { outOfStock, lowStock, expired, expiringSoon } = useMemo(() => {
    // Out of stock: stock === 0, sorted by name
    const out = products
      .filter((p) => p.stock === 0 && filterMatch(p))
      .sort((a, b) => a.name.localeCompare(b.name));

    // Low stock: stock < minStock (but exclude the ones already in out),
    // sorted by most critical (biggest deficit) first
    const low = products
      .filter((p) => p.stock > 0 && p.stock < p.minStock && filterMatch(p))
      .sort((a, b) => (a.stock - a.minStock) - (b.stock - b.minStock));

    // Expired: expiryDate < today, sorted by closest to today first
    const exp = products
      .filter((p) => {
        if (!p.expiryDate) return false;
        const d = toDate(p.expiryDate)!;
        return d < todayStart && filterMatch(p);
      })
      .sort((a, b) => (toDate(a.expiryDate!)!.getTime() - toDate(b.expiryDate!)!.getTime()));

    // Expiring soon: today <= expiryDate <= today+threshold, sorted by soonest first
    const soon = products
      .filter((p) => {
        if (!p.expiryDate) return false;
        const d = toDate(p.expiryDate)!;
        return d >= todayStart && d <= inDays(todayStart, threshold) && filterMatch(p);
      })
      .sort((a, b) => (toDate(a.expiryDate!)!.getTime() - toDate(b.expiryDate!)!.getTime()));

    return { outOfStock: out, lowStock: low, expired: exp, expiringSoon: soon };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, normalizedSearch, threshold]);

  const setEditValue = (id: string, key: keyof EditState, value: number) => {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  };

  const clearMessageSoon = () => {
    window.clearTimeout((clearMessageSoon as any)._t);
    (clearMessageSoon as any)._t = window.setTimeout(() => setMessage(null), 2200);
  };

  const onSave = async (p: Product) => {
    const e = edits[p.id] || {};
    const next: Product = {
      ...p,
      stock: clampNonNegative(numberOr(e.stock, p.stock)),
      minStock: clampNonNegative(numberOr(e.minStock, p.minStock)),
    };

    // No-op if nothing changed
    if (next.stock === p.stock && next.minStock === p.minStock) {
      setEdits((prev) => {
        const { [p.id]: _, ...rest } = prev;
        return rest;
      });
      return;
    }

    try {
      setSavingIds((s) => ({ ...s, [p.id]: true }));
      await updateProduct(next);
      setMessage({ type: 'success', text: 'Modifications enregistrées.' });
      clearMessageSoon();
      setEdits((prev) => {
        const { [p.id]: _, ...rest } = prev;
        return rest;
      });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: "Échec de l'enregistrement." });
      clearMessageSoon();
    } finally {
      setSavingIds((s) => ({ ...s, [p.id]: false }));
    }
  };

  const onCancel = (id: string) => {
    setEdits((prev) => {
      const { [id]: _, ...rest } = prev;
      return rest;
    });
  };

  const exportOutOfStock = async () => {
    await exportOneToExcel(
      outOfStock.map((p) => ({
        Nom: p.name,
        Référence: p.reference,
        CodeBarres: p.barcode,
        Catégorie: p.category,
        Fournisseur: p.supplier,
        Stock: p.stock,
        MinStock: p.minStock,
        PrixVente: p.salePrice,
        DateExpiration: p.expiryDate ?? '',
      })),
      'Rupture_Stock',
      'Rupture de Stock'
    );
  };

  const exportLowStock = async () => {
    await exportOneToExcel(
      lowStock.map((p) => ({
        Nom: p.name,
        Référence: p.reference,
        CodeBarres: p.barcode,
        Catégorie: p.category,
        Fournisseur: p.supplier,
        Stock: p.stock,
        MinStock: p.minStock,
        Deficit: p.stock - p.minStock,
        PrixVente: p.salePrice,
        DateExpiration: p.expiryDate ?? '',
      })),
      'Stock_Faible',
      'Stock Faible'
    );
  };

  const exportExpired = async () => {
    await exportOneToExcel(
      expired.map((p) => {
        const d = p.expiryDate ? new Date(p.expiryDate) : undefined;
        const j = d ? diffInDays(todayStart, d) : '';
        return {
          Nom: p.name,
          Référence: p.reference,
          CodeBarres: p.barcode,
          Catégorie: p.category,
          Fournisseur: p.supplier,
          Stock: p.stock,
          DateExpiration: p.expiryDate ?? '',
          JoursRestants: j,
        };
      }),
      'Produits_Expires',
      'Produits Expirés'
    );
  };

  const exportExpiringSoon = async () => {
    await exportOneToExcel(
      expiringSoon.map((p) => {
        const d = p.expiryDate ? new Date(p.expiryDate) : undefined;
        const j = d ? diffInDays(todayStart, d) : '';
        return {
          Nom: p.name,
          Référence: p.reference,
          CodeBarres: p.barcode,
          Catégorie: p.category,
          Fournisseur: p.supplier,
          Stock: p.stock,
          DateExpiration: p.expiryDate ?? '',
          JoursRestants: j,
        };
      }),
      'Bientot_Expiration',
      "Bientôt à l'Expiration"
    );
  };

  const SectionHeader: React.FC<{ title: string; count: number; onExport?: () => void }>
    = ({ title, count, onExport }) => (
    <div className="flex items-center justify-between mb-3 w-full">
      <div className="flex items-center gap-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <span className="px-2 py-0.5 text-xs font-medium text-white bg-gray-700 rounded-full">
          {count}
        </span>
      </div>
      {onExport && (
        <button
          onClick={onExport}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded"
        >
          <Download className="w-4 h-4" /> Export Excel
        </button>
      )}
    </div>
  );

  const EditableCell: React.FC<{
    product: Product;
    field: 'stock' | 'minStock';
  }> = ({ product, field }) => {
    const current = edits[product.id]?.[field];
    const value = current ?? (product as any)[field];
    return (
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setEditValue(product.id, field, numberOr(e.target.value, value))}
        className="w-24 px-2 py-1 border rounded text-sm"
      />
    );
  };

  const SavingSpinner: React.FC = () => (
    <svg className="animate-spin h-3.5 w-3.5 text-white" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
    </svg>
  );

  const ActionsCell: React.FC<{ product: Product }> = ({ product }) => {
    const hasEdit = edits[product.id] !== undefined;
    const isSaving = !!savingIds[product.id];
    return (
      <div className="flex items-center gap-2">
        {hasEdit ? (
          <>
            <button
              onClick={() => onSave(product)}
              disabled={isSaving}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs text-white rounded hover:opacity-95 ${
                isSaving ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'
              }`}
              title="Enregistrer"
            >
              {isSaving ? <SavingSpinner /> : <Save className="w-3.5 h-3.5" />} {isSaving ? 'Sauvegarde…' : 'Save'}
            </button>
            <button
              onClick={() => onCancel(product.id)}
              disabled={isSaving}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:opacity-60"
              title="Annuler"
            >
              <X className="w-3.5 h-3.5" /> Annuler
            </button>
          </>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </div>
    );
  };

  const DaysBadge: React.FC<{ date?: string }> = ({ date }) => {
    if (!date) return <span>-</span>;
    const d = new Date(date);
    const days = diffInDays(todayStart, d);
    const color = days < 0 ? 'bg-red-100 text-red-700' : days <= 7 ? 'bg-orange-100 text-orange-700' : days <= 30 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700';
    const label = days < 0 ? `${Math.abs(days)} j en retard` : `${days} j`;
    return <span className={`px-2 py-0.5 rounded text-xs ${color}`}>{label}</span>;
  };

  const Table: React.FC<{ rows: Product[]; kind: 'out' | 'low' | 'expired' | 'soon' }> = ({ rows, kind }) => (
    <div className="overflow-auto border rounded">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-700">
          <tr>
            <th className="text-left px-3 py-2">Produit</th>
            <th className="text-left px-3 py-2">Référence</th>
            <th className="text-left px-3 py-2">Stock</th>
            {(kind === 'low' || kind === 'out') && <th className="text-left px-3 py-2">Min. Stock</th>}
            {(kind === 'expired' || kind === 'soon') && (
              <>
                <th className="text-left px-3 py-2">Date Exp.</th>
                <th className="text-left px-3 py-2">Jours</th>
              </>
            )}
            <th className="text-left px-3 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="font-medium text-gray-800">{p.name}</div>
                  {p.stock === 0 && (
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-red-100 text-red-700">
                      Rupture
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500">{p.category} • {p.supplier}</div>
              </td>
              <td className="px-3 py-2">{p.reference}</td>
              <td className="px-3 py-2">
                {kind === 'expired' || kind === 'soon' ? (
                  <span className={`px-2 py-0.5 rounded ${p.stock === 0 ? 'bg-red-100 text-red-700' : p.stock <= p.minStock ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>
                    {p.stock}
                  </span>
                ) : (
                  <EditableCell product={p} field="stock" />
                )}
              </td>
              {(kind === 'low' || kind === 'out') && (
                <td className="px-3 py-2">
                  <EditableCell product={p} field="minStock" />
                </td>
              )}
              {(kind === 'expired' || kind === 'soon') && (
                <>
                  <td className="px-3 py-2">{p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : '-'}</td>
                  <td className="px-3 py-2"><DaysBadge date={p.expiryDate} /></td>
                </>
              )}
              <td className="px-3 py-2">
                {(kind === 'low' || kind === 'out') ? <ActionsCell product={p} /> : <span className="text-xs text-gray-400">—</span>}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center text-gray-500">Aucun élément</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Alertes</h2>
        <p className="text-gray-600 mb-4">راقب المؤشرات الحرِجة و اتخذ الإجراءات بسرعة. Surveillez les points critiques: stock faible, expirations, et actions rapides.</p>

        {/* Message bar */}
        {message && (
          <div className={`mb-4 flex items-start gap-2 p-3 rounded border ${
            message.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <Info className="w-4 h-4 mt-0.5" />
            <span className="text-sm">{message.text}</span>
          </div>
        )}

        {/* Search & options */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
          <div className="relative max-w-md flex-1">
            <input
              className="w-full border rounded pl-9 pr-3 py-2 text-sm"
              placeholder="Rechercher (nom, référence, code-barres)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          {/* Threshold selector */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Bientôt à l'expiration:</span>
            {[7, 15, 30].map((d) => (
              <button
                key={d}
                onClick={() => setThreshold(d)}
                className={`px-2.5 py-1 text-xs rounded border ${
                  threshold === d ? 'bg-orange-600 text-white border-orange-700' : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                ≤ {d} j
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Out of Stock */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center gap-2 mb-2 text-red-700">
          <Package className="w-5 h-5" />
          <SectionHeader title="Rupture de Stock" count={outOfStock.length} onExport={exportOutOfStock} />
        </div>
        <Table rows={outOfStock} kind="out" />
      </motion.div>

      {/* Low Stock */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center gap-2 mb-2 text-yellow-700">
          <Package className="w-5 h-5" />
          <SectionHeader title="Stock Faible" count={lowStock.length} onExport={exportLowStock} />
        </div>
        <Table rows={lowStock} kind="low" />
      </motion.div>

      {/* Expired */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center gap-2 mb-2 text-red-700">
          <Clock className="w-5 h-5" />
          <SectionHeader title="Produits Expirés" count={expired.length} onExport={exportExpired} />
        </div>
        <Table rows={expired} kind="expired" />
      </motion.div>

      {/* Expiring Soon */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex items-center gap-2 mb-2 text-orange-700">
          <Clock className="w-5 h-5" />
          <SectionHeader title={`Bientôt à l'Expiration (≤ ${threshold} jours)`} count={expiringSoon.length} onExport={exportExpiringSoon} />
        </div>
        <Table rows={expiringSoon} kind="soon" />
      </motion.div>
    </div>
  );
};

export default AlertsModule;
