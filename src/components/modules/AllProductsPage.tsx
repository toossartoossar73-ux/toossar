import React, { useMemo, useState } from 'react';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { Search, Edit, Trash2, Plus, AlertTriangle, Layers, Printer } from 'lucide-react';
import { Product } from '../../types';
import VariantsModal from '../modals/VariantsModal';
import Modal from '../common/Modal';
import ProductForm from '../forms/ProductForm';
import LabelPrintModal from '../modals/LabelPrintModal';
import { createProduct, fetchProducts, updateProduct as apiUpdateProduct } from '../../lib/api';

// Lightweight CSV import controls for Products
const CsvImportControls: React.FC<{ onImported: () => void }> = ({ onImported }) => {
  const [file, setFile] = React.useState<File | null>(null);
  const [rowsInfo, setRowsInfo] = React.useState<{ headers: string[]; count: number } | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [useMargin, setUseMargin] = React.useState(true);
  const [margin, setMargin] = React.useState(0.2); // 20%
  const [log, setLog] = React.useState<string>('');

  function parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; } else { inQuotes = false; }
        } else { cur += ch; }
      } else {
        if (ch === '"') { inQuotes = true; }
        else if (ch === ',') { result.push(cur); cur = ''; }
        else { cur += ch; }
      }
    }
    result.push(cur);
    return result;
  }

  function parseCsvText(text: string) {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim().length > 0);
    if (lines.length === 0) return { headers: [], rows: [] };
    const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
    const rows = [] as any[];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const obj: any = {};
      for (let j = 0; j < headers.length; j++) obj[headers[j]] = cols[j] ?? '';
      rows.push(obj);
    }
    return { headers, rows };
  }

  function toNum(x: any, def = 0) {
    if (x === undefined || x === null || x === '') return def;
    const n = Number(x);
    return Number.isFinite(n) ? n : def;
  }

  function genEan13(seed: number) {
    const base12 = '200' + String(100000000 + (seed % 900000000)).slice(-9);
    const digits = base12.split('').map(d => Number(d));
    let sum = 0;
    for (let i = 0; i < digits.length; i++) sum += digits[digits.length - 1 - i] * (i % 2 === 0 ? 3 : 1);
    const check = (10 - (sum % 10)) % 10;
    return base12 + String(check);
  }

  async function handleImport() {
    if (!file) return;
    setImporting(true);
    setLog('Lecture du fichier...');
    try {
      const text = await file.text();
      const { rows } = parseCsvText(text);

      // Load existing products once for upsert strategy
      const existing = await fetchProducts();
      const byBarcode = new Map<string, any>();
      const byReference = new Map<string, any>();
      for (const p of existing) {
        if (p.barcode) byBarcode.set(String(p.barcode).trim(), p);
        if (p.reference) byReference.set(String(p.reference).trim(), p);
      }

      setLog(`Traitement ${rows.length} lignes...`);
      let created = 0, updated = 0, skipped = 0, failed = 0;
      let counter = 1;

      for (const r of rows) {
        try {
          const purchase_price = toNum(r.purchase_price, 0);
          let sale_price = (r.sale_price !== undefined && r.sale_price !== '') ? toNum(r.sale_price, 0) : 0;
          if (useMargin && (!sale_price || sale_price === 0) && purchase_price > 0) {
            sale_price = Math.round(purchase_price * (1 + margin));
          }
          const payload: any = {
            id: r.id || undefined,
            name: r.name,
            reference: r.reference ? String(r.reference).trim() : undefined,
            barcode: r.barcode && String(r.barcode).trim().length ? String(r.barcode).trim() : undefined,
            category: r.category || undefined,
            sub_category: r.sub_category || undefined,
            description: r.description || undefined,
            purchase_price,
            sale_price,
            wholesale_price: toNum(r.wholesale_price, 0),
            retail_price: toNum(r.retail_price, 0),
            stock: Math.trunc(toNum(r.stock, 0)),
            virtual_stock: Math.trunc(toNum(r.virtual_stock, 0)),
            min_stock: Math.trunc(toNum(r.min_stock, 0)),
            expiry_date: r.expiry_date || undefined,
            supplier: r.supplier || undefined,
            image: r.image || undefined,
            is_composite: String(r.is_composite || '').toLowerCase() === 'true',
            lot: r.lot || undefined,
            unit: r.unit || undefined,
            variants: undefined,
          };

          if (!payload.name || String(payload.name).trim().length === 0) {
            skipped++; continue;
          }

          // Determine if this row matches an existing product
          let match: any | undefined = undefined;
          if (payload.barcode && byBarcode.has(payload.barcode)) match = byBarcode.get(payload.barcode);
          else if (payload.reference && byReference.has(payload.reference)) match = byReference.get(payload.reference);

          // Ensure barcode fallback if new
          if (!match && !payload.barcode) payload.barcode = genEan13(counter++);

          if (match) {
            // Update existing by id using partial fields
            await apiUpdateProduct(match.id, {
              name: payload.name,
              reference: payload.reference ?? null,
              barcode: payload.barcode ?? null,
              category: payload.category ?? null,
              sub_category: payload.sub_category ?? null,
              description: payload.description ?? null,
              purchase_price: payload.purchase_price,
              sale_price: payload.sale_price,
              wholesale_price: payload.wholesale_price,
              retail_price: payload.retail_price,
              stock: payload.stock,
              virtual_stock: payload.virtual_stock,
              min_stock: payload.min_stock,
              expiry_date: payload.expiry_date ?? null,
              supplier: payload.supplier ?? null,
              image: payload.image ?? null,
              is_composite: payload.is_composite,
              lot: payload.lot ?? null,
              unit: payload.unit ?? null,
              variants: payload.variants ?? null,
            });
            updated++;
          } else {
            await createProduct(payload);
            created++;
          }
        } catch (e: any) {
          console.error(e);
          failed++;
        }
      }
      setLog(`Terminé. Créés: ${created}, Mis à jour: ${updated}, Ignorés: ${skipped}, Échecs: ${failed}`);
      onImported();
    } catch (e) {
      console.error(e);
      setLog('Erreur lors de l\'import.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={(e)=>{
          const f = e.target.files?.[0] || null;
          setFile(f);
          setRowsInfo(null);
          setLog('');
          if (f) {
            f.text().then(t=>{
              const parsed = parseCsvText(t);
              setRowsInfo({ headers: parsed.headers, count: parsed.rows.length });
            }).catch(()=>{});
          }
        }}
        className="border px-2 py-1 rounded"
      />
      <label className="text-xs text-gray-600 flex items-center gap-1">
        <input type="checkbox" checked={useMargin} onChange={e=>setUseMargin(e.target.checked)} />
        Marge
      </label>
      <input type="number" min={0} step={0.05} value={margin} onChange={e=>setMargin(Number(e.target.value)||0)} className="w-20 border px-2 py-1 rounded text-sm" title="Marge (ex: 0.2 = 20%)" />
      <button disabled={!file || importing} onClick={handleImport} className="px-3 py-1 bg-emerald-600 disabled:bg-gray-300 text-white rounded">
        {importing ? 'Import...' : 'Importer CSV'}
      </button>
      {rowsInfo && (
        <span className="text-xs text-gray-500">Lignes: {rowsInfo.count}</span>
      )}
      {log && <span className="text-xs ml-2">{log}</span>}
    </div>
  );
};

const AllProductsPage: React.FC<{ onAddNew?: () => void }> = ({ onAddNew }) => {
  const { products, removeProduct, updateProduct, addProduct, reloadProducts } = useProductCatalog();
  const [q, setQ] = useState('');
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [labelProduct, setLabelProduct] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return products.filter(p =>
      p.name.toLowerCase().includes(s) ||
      p.reference.toLowerCase().includes(s) ||
      p.barcode.includes(s)
    );
  }, [q, products]);

  const stockBadge = (p: Product) => {
    if (p.stock === 0) return 'bg-red-100 text-red-700';
    if (p.stock < p.minStock) return 'bg-yellow-100 text-yellow-700';
    return 'bg-green-100 text-green-700';
  };

  const openVariantsEditor = (p: Product) => {
    setEditingProduct(p);
    setVariantsOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductModalOpen(true);
  };

  const handleVariantsSave = (variants: Product['variants']) => {
    if (!editingProduct) return;
    const sum = variants?.items.reduce((s, i) => s + i.quantity, 0) || 0;
    const updated: Product = { ...editingProduct, variants, stock: sum > 0 ? sum : editingProduct.stock };
    updateProduct(updated);
    setVariantsOpen(false);
    setEditingProduct(null);
  };

  const sanitizeImage = (url?: string) => {
    if (!url) return '';
    try {
      if (/loremflickr|unsplash|picsum|placeimg|placeholder/i.test(url)) return '';
    } catch {}
    return url;
  };

  const formatPriceDisplay = (product: Product) => {
    if (product.salePrice === 0 && product.variants && product.variants.items.length > 0) {
      const variantPrices = product.variants.items
        .filter(v => v.salePrice && v.salePrice > 0)
        .map(v => `${v.name}: ${v.salePrice} DA`)
        .join(', ');
      return `${variantPrices} (Variantes)`;
    }
    return product.salePrice.toLocaleString('fr-FR');
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Tous les Produits</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher..." className="pl-7 pr-3 py-1 border rounded"/>
          </div>

          {/* CSV Import controls */}
          <CsvImportControls onImported={reloadProducts} />

          {onAddNew && (
            <button onClick={onAddNew} className="px-3 py-1 bg-indigo-600 text-white rounded inline-flex items-center"><Plus className="w-4 h-4 mr-1"/>Nouveau</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {filtered.map(p => (
          <div
            key={p.id}
            className="bg-white border rounded overflow-hidden cursor-pointer hover:shadow-md transition"
            onClick={()=>{ (p.variants?.items?.length ? openVariantsEditor(p) : openEditProduct(p)); }}
          >
            <div className="h-36 bg-gray-100">
              {sanitizeImage(p.image) ? (
                <img src={sanitizeImage(p.image)} alt={p.name} className="w-full h-full object-cover"/>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">Aucune image</div>
              )}
            </div>
            <div className="p-3">
              <div className="text-xs text-gray-500">{p.category || '—'}</div>
              <div className="font-semibold truncate">{p.name}</div>
              <div className="text-sm text-gray-600">Réf: {p.reference}</div>
              <div className="flex items-center justify-between mt-2">
                <div className="font-bold text-indigo-600">{formatPriceDisplay(p)}</div>
                <span className={`px-2 py-0.5 rounded text-xs ${stockBadge(p)}`}>Stock: {p.stock}</span>
              </div>
              {p.variants && p.variants.items.length > 0 && (
                <div className="text-xs text-gray-500 mt-1">
                  Variantes: {p.variants.items.length} (Qté: {p.variants.items.reduce((s,i)=>s+i.quantity,0)})
                  {p.salePrice === 0 && p.variants.items.some(v => v.salePrice && v.salePrice > 0) && (
                    <div className="text-blue-600 mt-1">
                      Prix: {p.variants.items.filter(v => v.salePrice && v.salePrice > 0).map(v => `${v.name}: ${v.salePrice} DA`).join(', ')}
                    </div>
                  )}
                </div>
              )}
              {p.stock < p.minStock && (
                <div className="flex items-center text-yellow-600 text-xs mt-1"><AlertTriangle className="w-3 h-3 mr-1"/>Stock faible</div>
              )}
              <div className="flex justify-end gap-2 mt-2">
                <button onClick={(e)=>{ e.stopPropagation(); openVariantsEditor(p); }} className="p-1 text-indigo-600 hover:text-indigo-800" title="Éditer variantes"><Layers className="w-4 h-4"/></button>
                <button onClick={(e)=>{ e.stopPropagation(); openEditProduct(p); }} className="p-1 text-yellow-600 hover:text-yellow-800" title="Modifier"><Edit className="w-4 h-4"/></button>
                <button onClick={(e)=>{ e.stopPropagation(); setLabelProduct(p); }} className="p-1 text-gray-700 hover:text-gray-900" title="Imprimer étiquette"><Printer className="w-4 h-4"/></button>
                <button onClick={(e)=>{ e.stopPropagation(); removeProduct(p.id); }} className="p-1 text-red-600 hover:text-red-800" title="Supprimer"><Trash2 className="w-4 h-4"/></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <VariantsModal
        isOpen={variantsOpen}
        onClose={()=>{ setVariantsOpen(false); setEditingProduct(null); }}
        baseSalePrice={editingProduct?.salePrice || 0}
        onSave={handleVariantsSave}
        initial={editingProduct?.variants || null}
      />

      <Modal
        isOpen={productModalOpen}
        onClose={()=>{ setProductModalOpen(false); setEditingProduct(null); }}
        title={editingProduct ? `Modifier: ${editingProduct.name}` : 'Modifier Produit'}
      >
        <ProductForm
          onClose={()=>{ setProductModalOpen(false); setEditingProduct(null); }}
          productToEdit={editingProduct}
          onSave={(p)=>{ updateProduct(p); setProductModalOpen(false); setEditingProduct(null); }}
        />
      </Modal>

      {/* Label print modal */}
      <LabelPrintModal
        isOpen={!!labelProduct}
        onClose={()=>setLabelProduct(null)}
        product={labelProduct}
      />
    </div>
  );
};

export default AllProductsPage;