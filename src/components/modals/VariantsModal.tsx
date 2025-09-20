import React, { useMemo, useState } from 'react';
import { fakerFR as faker } from '@faker-js/faker';
import { ProductVariantItem, ProductVariants } from '../../types';
import { X, Plus, Check, Barcode, Hash, Image, Grid } from 'lucide-react';

interface VariantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseSalePrice: number;
  onSave: (variants: ProductVariants) => void;
  initial?: ProductVariants | null; // allow editing existing variants
}

const VariantsModal: React.FC<VariantsModalProps> = ({ isOpen, onClose, baseSalePrice, onSave, initial }) => {
  const [variantType, setVariantType] = useState<'taille' | 'couleur' | 'mixte'>('taille');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number | ''>(baseSalePrice || 0);
  const [reference, setReference] = useState('');
  const [barcode, setBarcode] = useState('');
  const [items, setItems] = useState<ProductVariantItem[]>([]);
  const [image, setImage] = useState('');
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const totalQty = useMemo(() => items.reduce((s, it) => s + (Number(it.quantity) || 0), 0), [items]);

  React.useEffect(()=>{
    if (initial) {
      setItems(initial.items || []);
      setVariantType(initial.type);
    } else {
      setItems([]);
    }
    setName('');
    setQuantity(0);
    setSalePrice(baseSalePrice || 0);
    setReference('');
    setBarcode('');
    setImage('');
    setExpiryDate('');
  }, [initial, isOpen, baseSalePrice]);

  if (!isOpen) return null;

  const submitItem = () => {
    const n = name.trim();
    if (!n) return;
    // Prevent duplicate variant name when creating a new one
    if (editingIndex === null && items.some(it => (it.name || '').toLowerCase() === n.toLowerCase())) {
      alert('Cette variante existe déjà');
      return;
    }
    const data: ProductVariantItem = {
      name: n,
      quantity: Math.max(0, Number(quantity) || 0),
      salePrice: salePrice === '' ? undefined : Number(salePrice) || undefined,
      reference: reference.trim() || undefined,
      barcode: barcode.trim() || undefined,
      image: image.trim() || undefined,
      expiryDate: expiryDate || undefined,
    };

    if (editingIndex !== null) {
      // update existing
      setItems(prev => prev.map((it, i) => i === editingIndex ? data : it));
    } else {
      // add new
      setItems(prev => [...prev, data]);
    }

    // reset form
    setEditingIndex(null);
    setName('');
    setQuantity(0);
    setSalePrice(baseSalePrice || 0);
    setReference('');
    setBarcode('');
    setImage('');
    setExpiryDate('');
  };

  const editItem = (idx: number) => {
    const it = items[idx];
    if (!it) return;
    setEditingIndex(idx);
    setName(it.name || '');
    setQuantity(Number(it.quantity) || 0);
    setSalePrice(it.salePrice ?? (baseSalePrice || 0));
    setReference(it.reference || '');
    setBarcode(it.barcode || '');
    setImage(it.image || '');
    setExpiryDate(it.expiryDate || '');
  };

  const removeItem = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
    if (editingIndex === idx) setEditingIndex(null);
  };

  const autoRef = () => setReference('REF-' + faker.string.alphanumeric(4).toUpperCase());
  const autoBarcode = () => setBarcode(faker.string.numeric(13));

  const handleSave = () => {
    // Prevent saving if any variant would exceed total stock logic elsewhere — here we just ensure no negative quantities
    const clean = items.map(it => ({ ...it, quantity: Math.max(0, Number(it.quantity) || 0) }));
    onSave({ type: variantType, items: clean });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl mx-4 rounded shadow-lg max-h-[85vh] flex flex-col" onClick={(e)=>e.stopPropagation()}>
        <div className="flex items-center justify-between p-3 border-b">
          <div className="font-bold">VARIANTE / LOTS / TAILLES</div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded"><X className="w-5 h-5"/></button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto">
          <div className="space-y-2">
            <label className="text-xs">VARIANTE / LOT</label>
            <input value={name} onChange={e=>setName(e.target.value)} className="w-full border-2 rounded px-2 py-1" placeholder={variantType==='taille' ? 'ex: 42' : 'ex: Rouge'} />

            <label className="text-xs">PRIX D'ACHAT</label>
            <input disabled className="w-full border-2 rounded px-2 py-1 bg-gray-50" value={'0,00 Da'} />

            <label className="text-xs">Reference</label>
            <div className="flex gap-2">
              <input value={reference} onChange={e=>setReference(e.target.value)} className="flex-1 border-2 rounded px-2 py-1" />
              <button type="button" onClick={autoRef} title="Ref auto" className="px-2 border rounded inline-flex items-center gap-1"><Hash className="w-4 h-4"/>Ref auto</button>
            </div>

            <label className="text-xs">Image (URL)</label>
            <div className="space-y-2">
              <div className="aspect-square border-2 rounded flex items-center justify-center overflow-hidden bg-gray-50">
                {image ? (
                  <img src={image} alt="variant" className="w-full h-full object-cover"/>
                ) : (
                  <div className="text-gray-400 text-xs">Aucune image</div>
                )}
              </div>
              <input value={image} onChange={e=>setImage(e.target.value)} className="w-full border-2 rounded px-2 py-1" placeholder="URL de l'image" />
            </div>

            <label className="text-xs">DATE DE PEREMPTION</label>
            <input type="date" value={expiryDate} onChange={e=>setExpiryDate(e.target.value)} className="w-full border-2 rounded px-2 py-1" />
          </div>

          <div className="space-y-2">
            <label className="text-xs">QUANTITÉ</label>
            <input type="number" value={quantity} onChange={e=>setQuantity(parseFloat(e.target.value)||0)} className="w-full border-2 rounded px-2 py-1"/>

            <label className="text-xs">Ecart</label>
            <input disabled className="w-full border-2 rounded px-2 py-1 bg-gray-50" value={((Number(salePrice)||0) - baseSalePrice).toFixed(2)} />

            <label className="text-xs">Codebarre lot</label>
            <div className="flex gap-2">
              <input value={barcode} onChange={e=>setBarcode(e.target.value)} className="flex-1 border-2 rounded px-2 py-1" />
              <button type="button" onClick={autoBarcode} title="CB Auto" className="px-2 border rounded inline-flex items-center gap-1"><Barcode className="w-4 h-4"/>CB Auto</button>
            </div>

            <label className="text-xs">PRIX DE VENTE</label>
            <input type="number" value={salePrice} onChange={e=>setSalePrice(e.target.value === '' ? '' : parseFloat(e.target.value)||0)} className="w-full border-2 rounded px-2 py-1"/>
          </div>
        </div>

        <div className="px-4">
          <div className="flex items-center justify-between mb-1">
            <div className="text-sm font-semibold text-gray-600">Prix de vente (par variante)</div>
            <div className="text-xs text-gray-500">Quantité totale: {totalQty}</div>
          </div>
          <div className="border-2 rounded">
            <div className="grid grid-cols-7 bg-cyan-600 text-white text-sm">
              <div className="p-2">Nom</div>
              <div className="p-2">Quantité</div>
              <div className="p-2">Prix de vente</div>
              <div className="p-2">Réf</div>
              <div className="p-2">Codebarre</div>
              <div className="p-2">Péremption</div>
              <div className="p-2">Image</div>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-7 border-t text-sm hover:bg-gray-50 cursor-pointer" onClick={()=>editItem(idx)}>
                <div className="p-2">{it.name}</div>
                <div className="p-2">{it.quantity}</div>
                <div className="p-2">{(it.salePrice ?? baseSalePrice).toLocaleString('fr-FR')} Da</div>
                <div className="p-2">{it.reference || '—'}</div>
                <div className="p-2">{it.barcode || '—'}</div>
                <div className="p-2">{it.expiryDate ? new Date(it.expiryDate).toLocaleDateString('fr-FR') : '—'}</div>
                <div className="p-2 flex items-center justify-between gap-2">
                  {it.image ? (
                    <img src={it.image} alt={it.name} className="w-8 h-8 object-cover rounded"/>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                  <button onClick={(e)=>{ e.stopPropagation(); removeItem(idx); }} className="text-red-600 hover:text-red-800">Supprimer</button>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-2 border-t bg-white sticky bottom-0 flex items-center gap-2">
            <button onClick={submitItem} className="px-3 py-1 bg-green-600 text-white rounded inline-flex items-center">
              <Plus className="w-4 h-4 mr-1"/>{editingIndex !== null ? 'Mettre à jour' : 'Ajouter'}
            </button>
            <button onClick={handleSave} className="px-3 py-1 bg-emerald-600 text-white rounded inline-flex items-center">
              <Check className="w-4 h-4 mr-1"/>Valider
            </button>
            <button onClick={onClose} className="px-3 py-1 bg-red-100 text-red-700 rounded inline-flex items-center">
              <X className="w-4 h-4 mr-1"/>Fermer
            </button>
            <div className="ml-auto flex items-center gap-2 text-xs">
              <label>Type</label>
              <select value={variantType} onChange={e=>setVariantType(e.target.value as any)} className="border rounded px-1 py-0.5 text-xs">
                <option value="taille">Taille</option>
                <option value="couleur">Couleur</option>
                <option value="mixte">Mixte</option>
              </select>
              <div className="flex items-center gap-1">
                <button type="button" className="px-2 py-0.5 border rounded" title="Tailles vêtements" onClick={()=>{
                  const preset = ['XS','S','M','L','XL','XXL','3XL'];
                  const existing = new Set(items.map(i=>i.name));
                  const addeds: ProductVariantItem[] = [];
                  preset.forEach(n=>{ if(!existing.has(n)) addeds.push({ name: n, quantity: 0 }); });
                  if (addeds.length) setItems(prev=>[...prev, ...addeds]);
                }}>Vêtements</button>
                <button type="button" className="px-2 py-0.5 border rounded" title="Pointures chaussures" onClick={()=>{
                  const preset = ['36','37','38','39','40','41','42','43','44','45'];
                  const existing = new Set(items.map(i=>i.name));
                  const addeds: ProductVariantItem[] = [];
                  preset.forEach(n=>{ if(!existing.has(n)) addeds.push({ name: n, quantity: 0 }); });
                  if (addeds.length) setItems(prev=>[...prev, ...addeds]);
                }}>Chaussures</button>
              </div>
            </div>
          </div>
        </div>

        <div className="h-3"/>
      </div>
    </div>
  );
};

export default VariantsModal;