import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Product, ProductUnit } from '../../types';
import { fakerFR as faker } from '@faker-js/faker';

interface ProductFormProps {
  onClose: () => void;
  onSave: (product: Product) => void;
  productToEdit: Product | null;
}

const ProductForm: React.FC<ProductFormProps> = ({ onClose, onSave, productToEdit }) => {
  const [product, setProduct] = useState<Product>(
    productToEdit || {
      id: `PROD-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: '',
      reference: '',
      barcode: faker.string.numeric(13),
      category: '',
      subCategory: '',
      description: '',
      purchasePrice: 0,
      salePrice: 0,
      wholesalePrice: 0,
      retailPrice: 0,
      stock: 0,
      virtualStock: 0,
      minStock: 10,
      supplier: '',
      image: '',
      isComposite: false,
      lot: `L${faker.string.numeric(5)}`,
      unit: 'pièce',
    }
  );

  useEffect(() => {
    if (productToEdit) {
      setProduct(productToEdit);
    }
  }, [productToEdit]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProduct(prev => ({ ...prev, [name]: value }));
  };
  
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProduct(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(product);
  };

  const units: ProductUnit[] = ['pièce', 'kg', 'litre', 'mètre'];

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto p-1">
        <div className="lg:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Nom du Produit</label>
          <input type="text" name="name" value={product.name} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Référence</label>
          <input type="text" name="reference" value={product.reference} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Code-barres (EAN-13)</label>
          <input type="text" name="barcode" value={product.barcode} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-100" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Catégorie</label>
          <input type="text" name="category" value={product.category} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Date de Péremption</label>
          <input type="date" name="expiryDate" value={(product.expiryDate || '').slice(0,10)} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          {product.expiryDate && (
            <div className="text-xs text-gray-500 mt-1">Français: {new Date(product.expiryDate).toLocaleDateString('fr-FR')}</div>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Fournisseur</label>
          <input type="text" name="supplier" value={product.supplier} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Unité</label>
          <select name="unit" value={product.unit} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
            {units.map(u => <option key={u} value={u}>{u.charAt(0).toUpperCase() + u.slice(1)}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Prix d'Achat</label>
          <input type="number" step="0.01" name="purchasePrice" value={product.purchasePrice} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Prix de Vente</label>
          <input type="number" step="0.01" name="salePrice" value={product.salePrice} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Stock Actuel</label>
          <input type="number" name="stock" value={product.stock} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Stock Minimum</label>
          <input type="number" name="minStock" value={product.minStock} onChange={handleNumberChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700">URL de l'image (Optionnel)</label>
            <input type="text" name="image" value={product.image || ''} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
        </div>
        <div className="md:col-span-2 lg:col-span-3">
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea name="description" value={product.description} onChange={handleChange} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" rows={2}></textarea>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3">
        <motion.button type="button" onClick={onClose} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">Annuler</motion.button>
        <motion.button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">{productToEdit ? 'Mettre à Jour' : 'Enregistrer le Produit'}</motion.button>
      </div>
    </form>
  );
};

export default ProductForm;
