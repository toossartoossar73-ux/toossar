// Simple API client for backend
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// Users API
export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  status?: string | null;
  permissions?: string[];
}
export async function fetchUsers(): Promise<ApiUser[]> {
  const res = await fetch(`${BASE_URL}/users`);
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}
export async function createUser(payload: { id?: string; name: string; email: string; role?: string; status?: string; password: string; permissions?: string[] }): Promise<ApiUser> {
  const res = await fetch(`${BASE_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create user');
  return res.json();
}
export async function updateUser(id: string, payload: Partial<{ name: string; email: string; role: string; status: string; password: string; permissions: string[] }>): Promise<ApiUser> {
  const res = await fetch(`${BASE_URL}/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to update user');
  return res.json();
}
export async function deleteUser(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete user');
  return res.json();
}

// export async function loginApi(payload: { role: string; password: string }): Promise<{ id: string; name: string; email: string; role: string; status: string; permissions: string[] }>{
//   const res = await fetch(`${BASE_URL}/auth/login`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   });
//   if (!res.ok) throw new Error('Invalid credentials');
//   return res.json();
// }

export interface ApiCustomer {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  debt?: number;
  credit?: number;
  payment_terms?: number;
  status?: string;
  total_purchases?: number;
  last_purchase?: string | null;
  created_at?: string;
}

export interface ApiProduct {
  id: string;
  name: string;
  reference?: string | null;
  barcode?: string | null;
  category?: string | null;
  sub_category?: string | null;
  description?: string | null;
  purchase_price?: number;
  sale_price?: number;
  wholesale_price?: number;
  retail_price?: number;
  stock?: number;
  virtual_stock?: number;
  min_stock?: number;
  expiry_date?: string | null;
  supplier?: string | null;
  image?: string | null;
  is_composite?: boolean;
  lot?: string | null;
  unit?: string | null;
  variants?: any;
}

export async function fetchCustomers(): Promise<ApiCustomer[]> {
  const res = await fetch(`${BASE_URL}/customers`);
  if (!res.ok) throw new Error('Failed to fetch customers');
  return res.json();
}

export async function createCustomer(c: Partial<ApiCustomer>): Promise<ApiCustomer> {
  const res = await fetch(`${BASE_URL}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(c),
  });
  if (!res.ok) throw new Error('Failed to create customer');
  return res.json();
}

export async function updateCustomer(id: string, c: Partial<ApiCustomer>): Promise<ApiCustomer> {
  const res = await fetch(`${BASE_URL}/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(c),
  });
  if (!res.ok) throw new Error('Failed to update customer');
  return res.json();
}

export async function deleteCustomer(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete customer');
  return res.json();
}

export async function fetchProducts(): Promise<ApiProduct[]> {
  const res = await fetch(`${BASE_URL}/products`);
  if (!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}

export async function createProduct(p: Partial<ApiProduct>): Promise<ApiProduct> {
  const res = await fetch(`${BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error('Failed to create product');
  return res.json();
}

export async function updateProduct(id: string, p: Partial<ApiProduct>): Promise<ApiProduct> {
  const res = await fetch(`${BASE_URL}/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error('Failed to update product');
  return res.json();
}

export async function deleteProduct(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete product');
  return res.json();
}

// Sales API
export interface ApiSaleItem { product_id: string | null; product_name?: string; quantity: number; unit_price: number; discount?: number; variant_name?: string; variant_barcode?: string; }
export interface ApiSale {
  id: string;
  customer_id?: string | null;
  date?: string;
  total: number;
  paid: number;
  status: 'paid' | 'partial' | 'pending';
  discount?: number;
  tax?: number;
  items: ApiSaleItem[];
}

export async function createSale(payload: Omit<ApiSale,'id'> & { id?: string }): Promise<{ id: string }> {
  const res = await fetch(`${BASE_URL}/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create sale');
  return res.json();
}

export async function fetchSales(): Promise<Array<Pick<ApiSale,'id'|'date'|'total'|'paid'|'status'> & { customer_id?: string | null; customer_name?: string | null }>> {
  const res = await fetch(`${BASE_URL}/sales`);
  if (!res.ok) throw new Error('Failed to fetch sales');
  return res.json();
}

export async function deleteSale(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/sales/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete sale');
  return res.json();
}

export async function getSaleItems(id: string): Promise<Array<{ id: number; product_id: string | null; product_name: string; quantity: number; unit_price: number; discount: number; total: number }>> {
  const res = await fetch(`${BASE_URL}/sales/${encodeURIComponent(id)}/items`);
  if (!res.ok) throw new Error('Failed to load sale items');
  return res.json();
}

export async function returnSale(id: string): Promise<{ ok: boolean; alreadyReturned?: boolean }> {
  const res = await fetch(`${BASE_URL}/sales/${encodeURIComponent(id)}/return`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to return sale');
  return res.json();
}

export async function updateSale(id: string, payload: Omit<ApiSale,'id'>): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/sales/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to update sale');
  return res.json();
}

// Suppliers API
export interface ApiSupplier {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  category?: string | null;
  total_purchases?: number;
  debt?: number;
  credit?: number;
  last_order?: string | null;
  status?: string | null;
  payment_terms?: number;
  products?: number;
}

export async function fetchSuppliers(): Promise<ApiSupplier[]> {
  const res = await fetch(`${BASE_URL}/suppliers`);
  if (!res.ok) throw new Error('Failed to fetch suppliers');
  return res.json();
}

export async function createSupplier(s: Partial<ApiSupplier>): Promise<ApiSupplier> {
  const res = await fetch(`${BASE_URL}/suppliers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(s),
  });
  if (!res.ok) throw new Error('Failed to create supplier');
  return res.json();
}

export async function updateSupplier(id: string, s: Partial<ApiSupplier>): Promise<ApiSupplier> {
  const res = await fetch(`${BASE_URL}/suppliers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(s),
  });
  if (!res.ok) throw new Error('Failed to update supplier');
  return res.json();
}

export async function deleteSupplier(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/suppliers/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete supplier');
  return res.json();
}

export async function deletePurchase(id: string): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/purchases/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete purchase');
  return res.json();
}

// Stock Movements API
export type StockMoveType = 'in' | 'out' | 'transfer' | 'adjustment';
export async function createStockMovement(payload: { product_id: string; type: StockMoveType; quantity: number; reference?: string; notes?: string }): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/stock/movements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create stock movement');
  return res.json();
}

// Orders API
export interface ApiOrderItem { product_id: string | null; description?: string; quantity: number; price: number; }
export interface ApiOrder {
  id: string;
  type: 'Client' | 'Fournisseur';
  party_name: string;
  date?: string;
  total: number;
  status: string;
  items?: ApiOrderItem[];
}
export async function createOrUpdateOrder(payload: Omit<ApiOrder, 'id' | 'total' | 'status'> & { id?: string; status?: string; items: ApiOrderItem[] }) {
  const res = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to save order');
  return res.json();
}
export async function listOrders(): Promise<ApiOrder[]> {
  const res = await fetch(`${BASE_URL}/orders`);
  if (!res.ok) throw new Error('Failed to load orders');
  return res.json();
}
export async function getOrderItems(id: string): Promise<ApiOrderItem[]> {
  const res = await fetch(`${BASE_URL}/orders/${id}/items`);
  if (!res.ok) throw new Error('Failed to load order items');
  return res.json();
}
export async function deleteOrder(id: string) {
  const res = await fetch(`${BASE_URL}/orders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete order');
  return res.json();
}
export async function confirmOrder(id: string): Promise<{ sale_id: string }> {
  const res = await fetch(`${BASE_URL}/orders/${id}/confirm`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to confirm order');
  return res.json();
}

// Invoices API
export interface ApiInvoiceItem { description: string; quantity: number; unit_price: number; }
export interface ApiInvoice {
  id: string;
  document_type: string;
  reference?: string;
  party_name: string;
  date?: string;
  due_date?: string;
  discount?: number;
  tax?: number;
  total?: number; // computed server-side
  paid?: number;
  status?: string;
  items?: ApiInvoiceItem[];
}
export async function createOrUpdateInvoice(payload: Omit<ApiInvoice, 'id'> & { id?: string; items: ApiInvoiceItem[] }): Promise<{ id: string; total: number }> {
  // استخدم POST دائماً لأن backend يدعم upsert عبر ON CONFLICT
  const res = await fetch(`${BASE_URL}/invoices`, {
    method: 'POST', 
    headers: { 'Content-Type': 'application/json' }, 
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to save invoice');
  return res.json();
}
export async function listInvoices(): Promise<ApiInvoice[]> {
  const res = await fetch(`${BASE_URL}/invoices`);
  if (!res.ok) throw new Error('Failed to load invoices');
  return res.json();
}

export async function deleteAllInvoices(): Promise<{ ok: boolean }> {
  const res = await fetch(`${BASE_URL}/invoices`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete all invoices');
  return res.json();
}
export async function getInvoiceItems(id: string): Promise<ApiInvoiceItem[]> {
  const res = await fetch(`${BASE_URL}/invoices/${encodeURIComponent(id)}/items`);
  if (!res.ok) throw new Error('Failed to load invoice items');
  return res.json();
}

export async function returnInvoice(id: string): Promise<{ ok: boolean; alreadyReturned?: boolean }> {
  const res = await fetch(`${BASE_URL}/invoices/${encodeURIComponent(id)}/return`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to return invoice');
  return res.json();
}

// Purchases API
export interface ApiPurchaseItem { product_id: string; quantity: number; price: number; }
export interface ApiPurchase {
  id: string;
  supplier_id?: string | null;
  date?: string;
  total: number;
  paid: number;
  status: 'pending'|'received'|'partial'|'returned';
  items: ApiPurchaseItem[];
}

export async function createPurchase(payload: { supplier_id?: string | null; status?: string; paid?: number; items: ApiPurchaseItem[] }): Promise<{ id: string; total: number }> {
  const res = await fetch(`${BASE_URL}/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create purchase');
  return res.json();
}

export async function updatePurchase(id: string, payload: { supplier_id?: string | null; status?: string; paid?: number; items: ApiPurchaseItem[] }): Promise<{ id: string; total: number }> {
  const res = await fetch(`${BASE_URL}/purchases/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to update purchase');
  return res.json();
}

export async function fetchPurchases(): Promise<Array<Pick<ApiPurchase,'id'|'supplier_id'|'date'|'total'|'paid'|'status'>>> {
  const res = await fetch(`${BASE_URL}/purchases`);
  if (!res.ok) throw new Error('Failed to fetch purchases');
  return res.json();
}

export async function fetchPurchase(id: string): Promise<ApiPurchase & { items: ApiPurchaseItem[] }> {
  const res = await fetch(`${BASE_URL}/purchases/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('Failed to fetch purchase');
  return res.json();
}

// Debts API
export interface ApiDebt {
  id: string;
  party_name: string;
  party_type: 'Client' | 'Fournisseur';
  amount: number;
  due_date: string;
  issue_date: string;
  status: 'En cours' | 'En retard' | 'Payée';
  reference: string;
}

export async function fetchDebts(): Promise<ApiDebt[]> {
  const res = await fetch(`${BASE_URL}/debts`);
  if (!res.ok) throw new Error('Failed to fetch debts');
  return res.json();
}

// Payments API
export interface ApiPayment {
  id: string;
  date: string;
  party_name: string;
  party_type: 'Client' | 'Fournisseur';
  amount: number;
  method: 'Espèce' | 'Chèque' | 'Virement Bancaire' | 'Carte de Crédit';
  reference: string; // e.g., Sale ID
}

export async function createPayment(p: Omit<ApiPayment,'id'> & { id?: string }): Promise<{ id: string }> {
  const res = await fetch(`${BASE_URL}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error('Failed to create payment');
  return res.json();
}

export async function fetchPayments(): Promise<ApiPayment[]> {
  const res = await fetch(`${BASE_URL}/payments`);
  if (!res.ok) throw new Error('Failed to fetch payments');
  return res.json();
}

// Inventory API
export interface ApiInventorySession {
  id: string;
  year_id: string;
  status: 'open' | 'closed';
  started_at: string;
  closed_at?: string | null;
  created_by?: string | null;
  notes?: string | null;
}
export interface ApiInventoryLine {
  id: number;
  product_id: string;
  product_name?: string;
  barcode?: string | null;
  category?: string | null;
  reference?: string | null;
  system_qty: number;
  counted_qty: number;
  delta: number;
  counted_by?: string | null;
  counted_at: string;
  comment?: string | null;
}
export interface ApiInventorySummary {
  lines: number;
  positives: number;
  negatives: number;
  zeros: number;
  total_increase: number;
  total_decrease: number;
  value_delta_sale: number;
  value_delta_purchase: number;
}

export async function listInventorySessions(): Promise<ApiInventorySession[]> {
  const res = await fetch(`${BASE_URL}/inventory/sessions`);
  if (!res.ok) throw new Error('Failed to load inventory sessions');
  return res.json();
}

export async function startInventoryAnnual(payload: { year_id?: string; created_by?: string; notes?: string }): Promise<ApiInventorySession> {
  const res = await fetch(`${BASE_URL}/inventory/annual/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function listInventoryLines(sessionId: string): Promise<ApiInventoryLine[]> {
  const res = await fetch(`${BASE_URL}/inventory/${encodeURIComponent(sessionId)}/lines`);
  if (!res.ok) throw new Error('Failed to load inventory lines');
  return res.json();
}

export async function countInventory(sessionId: string, payload: { product_id: string; counted_qty: number; counted_by?: string; comment?: string }): Promise<ApiInventoryLine> {
  const res = await fetch(`${BASE_URL}/inventory/${encodeURIComponent(sessionId)}/count`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getInventorySummary(sessionId: string): Promise<ApiInventorySummary> {
  const res = await fetch(`${BASE_URL}/inventory/${encodeURIComponent(sessionId)}/summary`);
  if (!res.ok) throw new Error('Failed to load inventory summary');
  return res.json();
}

export function exportInventoryCsv(sessionId: string) {
  const url = `${BASE_URL}/inventory/${encodeURIComponent(sessionId)}/export.csv`;
  window.open(url, '_blank');
}

export async function closeInventorySession(sessionId: string): Promise<{ id: string; adjusted_lines: number; total_delta: number }> {
  const res = await fetch(`${BASE_URL}/inventory/${encodeURIComponent(sessionId)}/close`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// Statistics API
export interface StatisticsSale {
  id: string;
  customer_id?: string | null;
  customer_name?: string;
  date?: string;
  total: number;
  paid: number;
  status: 'paid' | 'partial' | 'pending' | 'returned';
  discount?: number;
  tax?: number;
  cost?: number;
  created_at?: string;
  items?: Array<{
    id: number;
    product_id: string | null;
    product_name: string;
    quantity: number;
    unit_price: number;
    discount: number;
    purchase_price?: number;
  }>;
}

export interface StatisticsPurchase {
  id: string;
  supplier_id?: string | null;
  supplier_name?: string;
  total: number;
  paid: number;
  status: string;
  created_at: string;
  date?: string;
  items?: Array<{
    id: number;
    product_id: string;
    product_name: string;
    quantity: number;
    price: number;
  }>;
}

export interface StatisticsCustomer extends ApiCustomer {
  sales_count: number;
  total_sales: number;
  total_profit: number;
}

export interface StatisticsSupplier extends ApiSupplier {
  purchases_count: number;
  total_purchases: number;
}

export interface StatisticsProduct extends ApiProduct {
  total_sold: number;
  total_revenue: number;
}

export interface StatisticsOverview {
  sales: {
    count: number;
    total: number;
    average: number;
  };
  purchases: {
    count: number;
    total: number;
    average: number;
  };
  products: {
    total_products: number;
    low_stock_products: number;
    stock_value: number;
  };
  customers: {
    count: number;
  };
  suppliers: {
    count: number;
  };
}

export async function fetchStatisticsSales(from?: string, to?: string): Promise<StatisticsSale[]> {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  
  const res = await fetch(`${BASE_URL}/statistics/sales?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch sales statistics');
  return res.json();
}

export async function fetchStatisticsSalesReturns(from?: string, to?: string): Promise<StatisticsSale[]> {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  const res = await fetch(`${BASE_URL}/statistics/sales-returns?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch sales returns statistics');
  return res.json();
}

export async function fetchStatisticsPurchases(from?: string, to?: string): Promise<StatisticsPurchase[]> {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  
  const res = await fetch(`${BASE_URL}/statistics/purchases?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch purchases statistics');
  return res.json();
}

export async function fetchStatisticsCustomers(): Promise<StatisticsCustomer[]> {
  const res = await fetch(`${BASE_URL}/statistics/customers`);
  if (!res.ok) throw new Error('Failed to fetch customers statistics');
  return res.json();
}

export async function fetchStatisticsSuppliers(): Promise<StatisticsSupplier[]> {
  const res = await fetch(`${BASE_URL}/statistics/suppliers`);
  if (!res.ok) throw new Error('Failed to fetch suppliers statistics');
  return res.json();
}

export async function fetchStatisticsProducts(): Promise<StatisticsProduct[]> {
  const res = await fetch(`${BASE_URL}/statistics/products`);
  if (!res.ok) throw new Error('Failed to fetch products statistics');
  return res.json();
}

export async function fetchStatisticsOverview(from?: string, to?: string): Promise<StatisticsOverview> {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  
  const res = await fetch(`${BASE_URL}/statistics/overview?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch statistics overview');
  return res.json();
}

// Generic API client
export const api = {
  get: async (endpoint: string) => {
    const res = await fetch(`${BASE_URL}${endpoint}`);
    if (!res.ok) throw new Error(`Failed to fetch ${endpoint}`);
    return res.json();
  },
  post: async (endpoint: string, data: any) => {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to post to ${endpoint}`);
    return res.json();
  },
  put: async (endpoint: string, data: any) => {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Failed to put to ${endpoint}`);
    return res.json();
  },
  delete: async (endpoint: string) => {
    const res = await fetch(`${BASE_URL}${endpoint}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`Failed to delete ${endpoint}`);
    return res.json();
  },
};

// Settings API
export interface ApiSetting {
  id: string;
  category: string;
  key_name: string;
  value: string;
  value_type: 'text' | 'number' | 'boolean' | 'json';
  description: string;
  is_editable: boolean;
  created_at: string;
  updated_at: string;
}

export async function fetchSettings(): Promise<ApiSetting[]> {
  const res = await fetch(`${BASE_URL}/settings`);
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function fetchSettingsByCategory(category: string): Promise<ApiSetting[]> {
  const res = await fetch(`${BASE_URL}/settings/${category}`);
  if (!res.ok) throw new Error('Failed to fetch settings');
  return res.json();
}

export async function updateSetting(id: string, value: string): Promise<ApiSetting> {
  const res = await fetch(`${BASE_URL}/settings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value })
  });
  if (!res.ok) throw new Error('Failed to update setting');
  return res.json();
}

export async function bulkUpdateSettings(updates: Array<{ id: string; value: string }>): Promise<{ success: boolean; updated: number; results: ApiSetting[] }> {
  const res = await fetch(`${BASE_URL}/settings/bulk-update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ updates })
  });
  if (!res.ok) throw new Error('Failed to bulk update settings');
  return res.json();
}

export async function initializeSettings(): Promise<{ success: boolean; message: string; count: number }> {
  const res = await fetch(`${BASE_URL}/settings/init`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!res.ok) throw new Error('Failed to initialize settings');
  return res.json();
}