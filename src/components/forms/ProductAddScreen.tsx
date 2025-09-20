import React, { useMemo, useState, useEffect } from 'react';
import { Product } from '../../types';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { Check, Plus, X } from 'lucide-react';
import VariantsModal from '../modals/VariantsModal';
import toast from 'react-hot-toast';

// Simple local generators to avoid faker
const genNumeric = (len: number) => Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');
const genAlphaNum = (len: number) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

/*
  Product Add Screen — layout mimicking the provided reference UI
  - Two columns with dense card sections
  - Fields: reference, name, barcode list, family/category, purchase/sale prices, margin, unit, VAT, stock controls, specs, packaging etc.
  - This is a frontend-only implementation storing data in localStorage via context
*/

const currency = (v: number) => v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' Da';

const ProductAddScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { addProduct } = useProductCatalog();

  // Core product state
  const [reference, setReference] = useState('REF' + genNumeric(4));
  const [name, setName] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodes, setBarcodes] = useState<string[]>([]);
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('Pièce');
  const [vat, setVat] = useState(19);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [margin, setMargin] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [minStock, setMinStock] = useState(0);
  const [alertDays, setAlertDays] = useState(0);
  const [image, setImage] = useState('');

  // Wholesale prices
  const [wholesalePrice, setWholesalePrice] = useState(0);
  const [semiWholesalePrice, setSemiWholesalePrice] = useState(0);
  const [superWholesalePrice, setSuperWholesalePrice] = useState(0);

  // Specifications
  const [spec1, setSpec1] = useState('');
  const [spec2, setSpec2] = useState('');
  const [spec3, setSpec3] = useState('');

  // Packaging
  const [packagePrice, setPackagePrice] = useState(0);
  const [quantityPerPackage, setQuantityPerPackage] = useState(0);
  const [packageQuantity, setPackageQuantity] = useState(0);
  const [packageBarcode, setPackageBarcode] = useState('');

  // Variants
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [variants, setVariants] = useState<Product['variants']>(undefined);

  // Derived TTC price
  const priceTTC = useMemo(() => salePrice * (1 + vat / 100), [salePrice, vat]);

  const addBarcode = () => {
    const b = barcodeInput.trim();
    if (!b) return;
    if (barcodes.includes(b)) return toast.error('Code barre déjà ajouté');
    setBarcodes((prev) => [...prev, b]);
    setBarcodeInput('');
  };

  const addAutoBarcode = () => {
    const gen = genNumeric(13);
    setBarcodeInput(gen);
    setTimeout(addBarcode, 0);
  };

  const addFamily = () => {
    const v = window.prompt('Nom de la famille (catégorie):');
    if (v && v.trim()) setCategory(v.trim());
  };

  const autoRef = () => setReference('REF' + genNumeric(4));

  const removeBarcode = (b: string) => setBarcodes(prev => prev.filter(x => x !== b));

  const handleSave = () => {
    if (!name) return toast.error('Le nom est obligatoire');
    const primaryBarcode = barcodes[0] || genNumeric(13);
    const product: Product = {
      id: 'PROD-' + genAlphaNum(6),
      name,
      reference,
      barcode: primaryBarcode,
      category,
      subCategory: '',
      description: '',
      purchasePrice,
      salePrice,
      wholesalePrice,
      retailPrice: salePrice,
      stock,
      virtualStock: 0,
      minStock,
      expiryDate: alertDays > 0 ? new Date(Date.now() + alertDays * 24 * 60 * 60 * 1000).toISOString() : undefined,
      supplier: '',
      image,
      isComposite: false,
      lot: 'L' + genNumeric(5),
      unit: unit.toLowerCase() as any,
      variants,
      // Add custom fields to metadata
      metadata: {
        semiWholesalePrice,
        superWholesalePrice,
        spec1,
        spec2,
        spec3,
        packagePrice,
        quantityPerPackage,
        packageQuantity,
        packageBarcode,
        vat
      }
    };

    addProduct(product);
    toast.success('Produit ajouté');
    if (onBack) onBack();
    // reset basic fields for continuity
    setReference('REF' + genNumeric(4));
    setName('');
    setBarcodes([]);
    setCategory('');
    setPurchasePrice(0);
    setMargin(0);
    setSalePrice(0);
    setStock(0);
    setMinStock(0);
    setAlertDays(0);
    setImage('');
    setVariants(undefined);
    
    // Reset new fields
    setWholesalePrice(0);
    setSemiWholesalePrice(0);
    setSuperWholesalePrice(0);
    setSpec1('');
    setSpec2('');
    setSpec3('');
    setPackagePrice(0);
    setQuantityPerPackage(0);
    setPackageQuantity(0);
    setPackageBarcode('');
  };

  // Auto-calc: sale price from purchase + margin %
  const onChangeMargin = (m: number) => {
    setMargin(m);
    const s = purchasePrice * (1 + m / 100);
    setSalePrice(Number.isFinite(s) ? Number(s.toFixed(2)) : 0);
  };

  // Auto-calc: wholesale prices from sale price
  const calculateWholesalePrices = (basePrice: number) => {
    // Gros: 15% discount from retail price
    setWholesalePrice(Number((basePrice * 0.85).toFixed(2)));
    // Demi-gros: 10% discount from retail price  
    setSemiWholesalePrice(Number((basePrice * 0.90).toFixed(2)));
    // Super gros: 20% discount from retail price
    setSuperWholesalePrice(Number((basePrice * 0.80).toFixed(2)));
  };

  // Auto-calc: when sale price changes, update wholesale prices
  useEffect(() => {
    if (salePrice > 0) {
      calculateWholesalePrices(salePrice);
    }
  }, [salePrice]);

  // Auto-calc: when purchase price changes, update sale price if margin is set
  useEffect(() => {
    if (margin > 0 && purchasePrice > 0) {
      const s = purchasePrice * (1 + margin / 100);
      setSalePrice(Number.isFinite(s) ? Number(s.toFixed(2)) : 0);
    }
  }, [purchasePrice, margin]);

  return (
    <div className="p-4 form-emphasis">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Fiche Produit</h2>
        <div className="space-x-2">
          {onBack && (
            <button onClick={onBack} className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 inline-flex items-center"><X className="w-4 h-4 mr-1"/>Fermer</button>
          )}
          <button onClick={handleSave} className="px-3 py-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 inline-flex items-center"><Check className="w-4 h-4 mr-1"/>Enregistrer</button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* LEFT COLUMN */}
        <div className="space-y-3 lg:col-span-2">
          {/* Identité */}
          <div className="section-card p-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div>
                <label className="text-xs">Référence</label>
                <input value={reference} onChange={e=>setReference(e.target.value)} className="w-full px-2 py-1"/>
              </div>
              <div>
                <label className="text-xs">Nom</label>
                <input value={name} onChange={e=>setName(e.target.value)} className="w-full px-2 py-1"/>
              </div>
              <div>
                <label className="text-xs">Famille</label>
                <div className="flex gap-2">
                  <input value={category} onChange={e=>setCategory(e.target.value)} className="flex-1 px-2 py-1"/>
                  <button onClick={addFamily} className="px-2 bg-cyan-600 text-white rounded" title="Ajouter famille"><Plus className="w-4 h-4"/></button>
                </div>
              </div>
              {/* Barcode list */}
              <div>
                <label className="text-xs">Codes Barres</label>
                <div className="flex gap-2 mb-1">
                  <input value={barcodeInput} onChange={e=>setBarcodeInput(e.target.value)} placeholder="Ajouter un code barre" className="flex-1 px-2 py-1"/>
                  <button onClick={()=> (barcodeInput.trim() ? addBarcode() : addAutoBarcode())} className="px-2 bg-cyan-600 text-white rounded" title="Ajouter / Générer"><Plus className="w-4 h-4"/></button>
                  <button onClick={addAutoBarcode} className="px-2 bg-indigo-600 text-white rounded" title="CB Auto">CB</button>
                </div>
                <div className="border-2 rounded h-24 overflow-auto">
                  {barcodes.length === 0 && <div className="text-xs text-gray-400 p-2">Aucun code barre ajouté</div>}
                  {barcodes.map(b => (
                    <div key={b} className="flex items-center justify-between px-2 py-1 border-b text-sm">
                      <span>{b}</span>
                      <button onClick={()=>removeBarcode(b)} className="text-red-600 hover:text-red-800">Supprimer</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Prix et TVA */}
          <div className="section-card p-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <div>
                <label className="text-xs">Prix d'achat</label>
                <input type="number" value={purchasePrice} onChange={e=>setPurchasePrice(parseFloat(e.target.value)||0)} className="w-full px-2 py-1"/>
              </div>
              <div>
                <label className="text-xs">Marge %</label>
                <input type="number" value={margin} onChange={e=>onChangeMargin(parseFloat(e.target.value)||0)} className="w-full px-2 py-1"/>
              </div>
              <div>
                <label className="text-xs">Prix de vente</label>
                <input type="number" value={salePrice} onChange={e=>setSalePrice(parseFloat(e.target.value)||0)} className="w-full px-2 py-1"/>
              </div>
              <div>
                <label className="text-xs">TVA</label>
                <select value={vat} onChange={e=>setVat(parseFloat(e.target.value))} className="w-full px-2 py-1">
                  {[0,7,9,14,17,19].map(v => <option key={v} value={v}>{v.toFixed(0)}%</option>)}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="text-xs">Prix de vente TTC</label>
                <div className="w-full border-2 rounded px-2 py-1 bg-gray-50">{currency(priceTTC)}</div>
              </div>
              <div>
                <label className="text-xs">Unité</label>
                <select value={unit} onChange={e=>setUnit(e.target.value)} className="w-full px-2 py-1">
                  {['Pièce','Kg','Litre','Mètre'].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Tarifs (exemple simplifié) */}
          <div className="section-card p-3">
            <div className="section-title">TARIFS (Gros / Demi-gros / Super gros)</div>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="border-2 rounded p-2">
                <div className="text-gray-500">Gros (15% remise)</div>
                <input 
                  type="number" 
                  value={wholesalePrice} 
                  onChange={e => setWholesalePrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 mt-1 border-2 rounded" 
                  placeholder="Prix gros"
                />
              </div>
              <div className="border-2 rounded p-2">
                <div className="text-gray-500">Demi gros (10% remise)</div>
                <input 
                  type="number" 
                  value={semiWholesalePrice} 
                  onChange={e => setSemiWholesalePrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 mt-1 border-2 rounded" 
                  placeholder="Prix demi-gros"
                />
              </div>
              <div className="border-2 rounded p-2">
                <div className="text-gray-500">Super gros (20% remise)</div>
                <input 
                  type="number" 
                  value={superWholesalePrice} 
                  onChange={e => setSuperWholesalePrice(parseFloat(e.target.value) || 0)}
                  className="w-full px-2 py-1 mt-1 border-2 rounded" 
                  placeholder="Prix super-gros"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-3">
          {/* Logo */}
          <div className="section-card p-3">
            <div className="section-title">Logo</div>
            <div className="aspect-square border-2 rounded flex items-center justify-center overflow-hidden">
              {image ? (
                <img src={image} alt="logo" className="w-full h-full object-cover"/>
              ) : (
                <div className="text-gray-400 text-sm">Aucune image</div>
              )}
            </div>
            <input value={image} onChange={e=>setImage(e.target.value)} placeholder="URL image" className="mt-2 w-full px-2 py-1"/>
          </div>

          {/* Production / Stock */}
          <div className="section-card p-3">
            <div className="section-title">Production</div>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <label className="text-xs">Quantité (Stock)</label>
                <input type="number" value={stock} onChange={e=>setStock(parseFloat(e.target.value)||0)} className="w-full px-2 py-1" placeholder="Qté en stock"/>
              </div>
              <div>
                <label className="text-xs">Qté d'alerte</label>
                <input type="number" value={minStock} onChange={e=>setMinStock(parseFloat(e.target.value)||0)} className="w-full px-2 py-1" placeholder="Qté min"/>
              </div>
              <input type="number" value={alertDays} onChange={e=>setAlertDays(parseFloat(e.target.value)||0)} placeholder="Alerte Péremption (jours)" className="px-2 py-1"/>
              <button onClick={()=>setVariantsOpen(true)} className="col-span-2 px-3 py-1 bg-indigo-600 text-white rounded">VARIANTES  LOTS  TAILLES</button>
              {variants && <div className="text-xs text-gray-600">Variantes: {variants.items.length} (Qté totale: {variants.items.reduce((s,i)=>s+i.quantity,0)})</div>}
            </div>
          </div>

          {/* Spécificité (placeholder) */}
          <div className="section-card p-3">
            <div className="section-title">Rayonnage / Spécificité</div>
            <div className="grid grid-cols-1 gap-2 text-sm">
              <input 
                value={spec1} 
                onChange={e => setSpec1(e.target.value)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="SPEC 1 (ex: Couleur, Matériau)"
              />
              <input 
                value={spec2} 
                onChange={e => setSpec2(e.target.value)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="SPEC 2 (ex: Type, Style)"
              />
              <input 
                value={spec3} 
                onChange={e => setSpec3(e.target.value)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="SPEC 3 (ex: Marque, Modèle)"
              />
            </div>
          </div>

          {/* Colisage (placeholder) */}
          <div className="section-card p-3">
            <div className="section-title">Colisage</div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <input 
                type="number"
                value={packagePrice} 
                onChange={e => setPackagePrice(parseFloat(e.target.value) || 0)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="Prix du Colis"
              />
              <input 
                type="number"
                value={quantityPerPackage} 
                onChange={e => setQuantityPerPackage(parseFloat(e.target.value) || 0)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="Qté par Colis"
              />
              <input 
                type="number"
                value={packageQuantity} 
                onChange={e => setPackageQuantity(parseFloat(e.target.value) || 0)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="Qté de Colis"
              />
              <input 
                value={packageBarcode} 
                onChange={e => setPackageBarcode(e.target.value)}
                className="px-2 py-1 border-2 rounded" 
                placeholder="Code-barre Colis"
              />
            </div>
            {packagePrice > 0 && quantityPerPackage > 0 && (
              <div className="text-xs text-blue-600 mt-2">
                💡 Prix unitaire par colis: {currency(packagePrice / quantityPerPackage)}
              </div>
            )}
          </div>
        </div>
      </div>

      <VariantsModal
        isOpen={variantsOpen}
        onClose={()=>setVariantsOpen(false)}
        baseSalePrice={salePrice}
        onSave={(v)=>{
          setVariants(v);
          // If variants are defined and user distributed quantities, reflect sum into stock for visual coherence
          const sum = v.items.reduce((s,i)=>s+i.quantity,0);
          if (sum > 0) setStock(sum);
        }}
      />
    </div>
  );
};

export default ProductAddScreen;