import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Product } from '../types';
// import { generateProducts } from '../lib/faker';

interface ProductCatalogContextValue {
  products: Product[];
  addProduct: (p: Product) => void | Promise<void>;
  updateProduct: (p: Product) => void | Promise<void>;
  removeProduct: (id: string) => void | Promise<void>;
  reloadProducts: () => Promise<void>;
}

const ProductCatalogContext = createContext<ProductCatalogContextValue | null>(null);

export const ProductCatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);

  // helper to map API -> Product type
  const mapApiProduct = (p: any): Product => {
    const variants = p.variants || undefined;
    const normalizedVariants = variants ? {
      ...variants,
      items: Array.isArray(variants.items) ? variants.items.map((it: any) => ({
        name: it.name,
        quantity: Number(it.quantity || 0),
        salePrice: it.salePrice != null ? Number(it.salePrice) : undefined,
        reference: it.reference || undefined,
        barcode: it.barcode || undefined,
        image: it.image || undefined,
        expiryDate: it.expiryDate || it.expiry_date || undefined,
      })) : []
    } : undefined;
    const variantBarcodes: string[] = Array.isArray(normalizedVariants?.items)
      ? normalizedVariants.items.map((it: any) => String(it?.barcode || '')).filter((b: string) => !!b)
      : [];
    return {
      id: p.id,
      name: p.name,
      reference: p.reference || '',
      barcode: p.barcode || '',
      category: (p.category || '') as any,
      subCategory: (p.sub_category || '') as any,
      description: p.description || '',
      purchasePrice: Number(p.purchase_price || 0),
      salePrice: Number(p.sale_price || 0),
      wholesalePrice: Number(p.wholesale_price || 0),
      retailPrice: Number(p.retail_price || 0),
      stock: Number(p.stock || 0),
      virtualStock: Number(p.virtual_stock || 0),
      minStock: Number(p.min_stock || 0),
      expiryDate: p.expiry_date || undefined,
      supplier: p.supplier || '',
      image: p.image || '',
      isComposite: Boolean(p.is_composite),
      components: [],
      lot: p.lot || '',
      unit: (p.unit || 'pièce') as any,
      variants: normalizedVariants,
      extraBarcodes: variantBarcodes,
    };
  };

  const reloadProducts = async () => {
    try {
      const { fetchProducts } = await import('../lib/api');
      const apiList = await fetchProducts();
      setProducts(apiList.map(mapApiProduct));
    } catch(e) { console.error(e); }
  };

  // Load from API on mount
  useEffect(() => { reloadProducts(); }, []);

  const value = useMemo<ProductCatalogContextValue>(() => ({
    products,
    reloadProducts,
    addProduct: async (p) => {
      try {
        const { createProduct } = await import('../lib/api');
        const created = await createProduct({
          id: p.id,
          name: p.name,
          reference: p.reference,
          barcode: p.barcode,
          category: p.category,
          sub_category: p.subCategory,
          description: p.description,
          purchase_price: p.purchasePrice,
          sale_price: p.salePrice,
          wholesale_price: p.wholesalePrice,
          retail_price: p.retailPrice,
          stock: p.stock,
          virtual_stock: p.virtualStock,
          min_stock: p.minStock,
          expiry_date: p.expiryDate,
          supplier: p.supplier,
          image: p.image,
          is_composite: p.isComposite,
          lot: p.lot,
          unit: p.unit,
          variants: p.variants,
        });
        setProducts(prev => [mapApiProduct(created), ...prev]);
      } catch(e) {
        console.error(e);
      }
    },
    updateProduct: async (p) => {
      try {
        const { updateProduct } = await import('../lib/api');
        const updated = await updateProduct(p.id, {
          name: p.name,
          reference: p.reference,
          barcode: p.barcode,
          category: p.category,
          sub_category: p.subCategory,
          description: p.description,
          purchase_price: p.purchasePrice,
          sale_price: p.salePrice,
          wholesale_price: p.wholesalePrice,
          retail_price: p.retailPrice,
          stock: p.stock,
          virtual_stock: p.virtualStock,
          min_stock: p.minStock,
          expiry_date: p.expiryDate,
          supplier: p.supplier,
          image: p.image,
          is_composite: p.isComposite,
          lot: p.lot,
          unit: p.unit,
          variants: p.variants,
        });
        setProducts(prev => prev.map(x => x.id === p.id ? mapApiProduct(updated) : x));
      } catch(e) {
        console.error(e);
      }
    },
    removeProduct: async (id) => {
      try {
        const { deleteProduct } = await import('../lib/api');
        await deleteProduct(id);
        setProducts(prev => prev.filter(x => x.id !== id));
      } catch(e) {
        console.error(e);
      }
    },
  }), [products]);

  return (
    <ProductCatalogContext.Provider value={value}>
      {children}
    </ProductCatalogContext.Provider>
  );
};

export const useProductCatalog = () => {
  const ctx = useContext(ProductCatalogContext);
  if (!ctx) throw new Error('useProductCatalog must be used within ProductCatalogProvider');
  return ctx;
};