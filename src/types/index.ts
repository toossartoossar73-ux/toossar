export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrateur' | 'Manager' | 'Vendeur' | 'Caissier';
  status: 'Actif' | 'Inactif';
  permissions: string[];
}

export type ProductUnit = 'pièce' | 'kg' | 'litre' | 'mètre';

export interface ProductVariantItem {
  name: string; // e.g., size 39 or color "Rouge"
  quantity: number;
  salePrice?: number; // optional override per variant
  reference?: string; // optional per-variant ref
  barcode?: string;
  image?: string; // optional image URL per variant
  expiryDate?: string; // optional per-variant expiry date (YYYY-MM-DD)
}

// Extend CartItem with optional selected variant info
export interface CartVariantInfo {
  variantName?: string; // e.g., "42" or "Rouge"
  variantBarcode?: string;
}

export interface ProductVariants {
  type: 'taille' | 'couleur' | 'mixte';
  items: ProductVariantItem[];
}

export interface Product {
  id: string;
  name: string;
  reference: string;
  barcode: string; // primary barcode
  category: string;
  subCategory: string;
  description: string;
  purchasePrice: number;
  salePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  stock: number;
  virtualStock: number;
  minStock: number;
  expiryDate?: string;
  supplier: string;
  image?: string;
  isComposite: boolean;
  components?: ProductComponent[];
  lot: string;
  unit: ProductUnit;
  variants?: ProductVariants; // optional variant distribution (sizes/colors)
  extraBarcodes?: string[]; // additional barcodes mapped to the same product (e.g., colors)
  metadata?: {
    semiWholesalePrice?: number;
    superWholesalePrice?: number;
    spec1?: string;
    spec2?: string;
    spec3?: string;
    packagePrice?: number;
    quantityPerPackage?: number;
    packageQuantity?: number;
    packageBarcode?: string;
    vat?: number;
  };
}

export interface CartItem extends Product {
  quantity: number;
  // Optional selected variant info to appear in cart and invoice
  variantName?: string;
  variantBarcode?: string;
}

export interface ProductComponent {
  productId: string;
  quantity: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  debt: number;
  credit: number;
  paymentTerms: number;
  status: 'active' | 'warning' | 'vip' | 'blocked';
  totalPurchases: number;
  lastPurchase: string;
}

export interface Supplier {
  id: string;
  name:string;
  email: string;
  phone: string;
  address: string;
  category: string;
  totalPurchases: number;
  debt: number;
  credit: number;
  lastOrder: string;
  status: 'active' | 'preferred' | 'warning' | 'blocked';
  paymentTerms: number;
  products: number;
}

export interface Sale {
  id: string;
  customer: Customer;
  date: string;
  items: CartItem[];
  total: number;
  paid: number;
  status: 'paid' | 'partial' | 'pending';
  discount: number;
  tax: number;
}

export interface SaleItem {
  productId: string;
  quantity: number;
  price: number;
  discount: number;
}

export interface Purchase {
  id: string;
  supplierId: string;
  date: string;
  items: PurchaseItem[];
  total: number;
  paid: number;
  status: 'pending' | 'received' | 'partial' | 'returned';
}

export interface PurchaseItem {
  productId: string;
  quantity: number;
  price: number;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out' | 'transfer' | 'adjustment';
  quantity: number;
  date: string;
  reference: string; // e.g., Purchase ID, Sale ID
  notes: string;
}

export interface Order {
  id: string;
  type: 'Client' | 'Fournisseur';
  partyName: string; // Customer or Supplier Name
  date: string;
  total: number;
  status: 'En attente' | 'En préparation' | 'Expédiée' | 'Livrée' | 'Annulée';
}

export interface InvoiceLine {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  documentType: 'Facture' | 'Facture Proforma' | 'Bon de Commande' | 'Bon de Livraison' | 'Bon de Retour';
  reference: string; // e.g., Sale ID, Order ID
  partyName: string; // Customer or Supplier Name
  date: string;
  dueDate: string;
  items?: InvoiceLine[]; // optional lines for printing
  discount?: number;
  tax?: number;
  total: number;
  paid: number;
  status: 'Brouillon' | 'Envoyée' | 'Payée' | 'Partielle' | 'En retard';
}

export interface CashTransaction {
    id: string;
    date: string;
    type: 'Encaissement' | 'Décaissement';
    description: string;
    amount: number;
    category: string;
    reference?: string; // e.g., Sale ID, Purchase ID, Expense
}

export interface Debt {
  id: string;
  partyName: string;
  partyType: 'Client' | 'Fournisseur';
  amount: number;
  dueDate: string;
  issueDate: string;
  status: 'En cours' | 'En retard' | 'Payée';
  reference: string;
}

export interface Payment {
  id: string;
  date: string;
  partyName: string;
  partyType: 'Client' | 'Fournisseur';
  amount: number;
  method: 'Espèce' | 'Chèque' | 'Virement Bancaire' | 'Carte de Crédit';
  reference: string; // Invoice ID
}
