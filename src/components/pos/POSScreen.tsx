import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
// import { generateProducts, generateCustomers } from '../../lib/faker';
import { Product, CartItem, Invoice, Customer } from '../../types';
import {
  Search,
  Printer,

  Check,
  Pause,
  History,

  ArrowLeft,
  Percent,
  X,
  Play,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { createSale, createOrUpdateInvoice, fetchSales, getSaleItems, updateSale } from '../../lib/api';
// import { printInvoice } from '../../lib/printInvoice';
import ReceiptPreviewModal from './ReceiptPreviewModal';
import Modal from '../common/Modal';
import CustomerForm from '../forms/CustomerForm';
import { SevenSegment as SevenDisplay } from '../common/SevenSegment';

interface POSScreenProps {
  setActiveModule: (module: string) => void;
}

const currency = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2 }) + ' Da';

const Numpad: React.FC<{
  onInput: (key: string) => void;
  onClear: () => void;
  onBackspace: () => void;
}> = ({ onInput, onClear, onBackspace }) => (
  <div className="grid grid-cols-3 gap-2">
    {['7','8','9','4','5','6','1','2','3','0','.'].map(k => (
      <button key={k} onClick={() => onInput(k)} className="h-12 bg-white border-2 border-gray-300 rounded-md text-xl font-bold text-gray-800 hover:bg-gray-50 active:bg-gray-100">
        {k}
      </button>
    ))}
    <button onClick={onBackspace} className="h-12 bg-white border-2 border-gray-300 rounded-md text-xl font-bold text-gray-800 hover:bg-gray-50">←</button>
    <button onClick={onClear} className="h-12 bg-red-50 border-2 border-red-300 rounded-md text-xl font-bold text-red-700 hover:bg-red-100">C</button>
  </div>
);

// Calculator modal inspired by screenshot: seven-seg display, operations, CE, +/- and =
const CalculatorModal: React.FC<{
  isOpen: boolean;
  title?: string;
  initialValue: number;
  allowNegative?: boolean;
  onConfirm: (val: number) => void;
  onClose: () => void;
}> = ({ isOpen, title, initialValue, allowNegative = false, onConfirm, onClose }) => {
  const [display, setDisplay] = useState<string>(() => String(initialValue).replace('.', ','));
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<'+'|'-'|'*'|'/'|null>(null);

  useEffect(()=>{
    if (isOpen) {
      setDisplay(String(initialValue).replace('.', ','));
      setAcc(null);
      setOp(null);
    }
  }, [isOpen, initialValue]);

  // Parse display into number (comma decimal)
  const parseDisp = () => {
    const s = display.replace(/\s+/g,'').replace(',', '.');
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };

  const setDigit = (k: string) => {
    setDisplay(prev => {
      if (k === ',') {
        if (prev.includes(',')) return prev;
        return prev ? prev + ',' : '0,';
      }
      if (/^0$/.test(prev)) return k; // replace leading 0
      return (prev || '') + k;
    });
  };

  const doOp = (nextOp: '+'|'-'|'*'|'/') => {
    const val = parseDisp();
    if (acc === null) {
      setAcc(val);
    } else if (op) {
      const res = calc(acc, val, op);
      setAcc(res);
      setDisplay(String(res).replace('.', ','));
    }
    setOp(nextOp);
    setDisplay('');
  };

  const calc = (a: number, b: number, oper: string) => {
    switch (oper) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? a : a / b;
      default: return b;
    }
  };

  const equals = () => {
    const val = parseDisp();
    if (acc !== null && op) {
      const res = calc(acc, val, op);
      setDisplay(String(res).replace('.', ','));
      setAcc(null);
      setOp(null);
    }
  };

  const clearAll = () => { setDisplay(''); setAcc(null); setOp(null); };
  const toggleSign = () => {
    if (!allowNegative && display.startsWith('-')) { setDisplay(display.slice(1)); return; }
    if (!display) { if (allowNegative) setDisplay('-'); return; }
    if (display.startsWith('-')) setDisplay(display.slice(1)); else setDisplay('-' + display);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-md border-2 border-gray-300 shadow-xl w-[360px] p-3">
        {title && <div className="mb-2 text-sm text-gray-600">{title}</div>}
        {/* Display - seven segment style (transparent) */}
        <div className="w-full h-16 mb-2 px-3 flex items-center justify-end bg-white border-2 border-gray-300 rounded">
          <SevenDisplay value={(display || '0')} backgroundColor={null} />
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          {/* Left grid: digits and CE */}
          <div className="grid grid-cols-4 gap-2">
            {/* row 1 */}
            {['7','8','9','/'].map(k => (
              k !== '/' ? (
                <button key={k} onClick={()=>setDigit(k)} className="h-12 bg-white border-2 border-gray-300 rounded text-xl font-bold">{k}</button>
              ) : (
                <button key={k} onClick={()=>doOp('/')} className="h-12 bg-gray-100 border-2 border-gray-300 rounded text-xl font-bold">/</button>
              )
            ))}
            {/* row 2 */}
            {['4','5','6','*'].map(k => (
              k !== '*' ? (
                <button key={k} onClick={()=>setDigit(k)} className="h-12 bg-white border-2 border-gray-300 rounded text-xl font-bold">{k}</button>
              ) : (
                <button key={k} onClick={()=>doOp('*')} className="h-12 bg-gray-100 border-2 border-gray-300 rounded text-xl font-bold">x</button>
              )
            ))}
            {/* row 3 */}
            {['1','2','3','-'].map(k => (
              k !== '-' ? (
                <button key={k} onClick={()=>setDigit(k)} className="h-12 bg-white border-2 border-gray-300 rounded text-xl font-bold">{k}</button>
              ) : (
                <button key={k} onClick={()=>doOp('-')} className="h-12 bg-gray-100 border-2 border-gray-300 rounded text-xl font-bold">-</button>
              )
            ))}
            {/* row 4 */}
            <button onClick={()=>setDigit('0')} className="col-span-2 h-12 bg-white border-2 border-gray-300 rounded text-xl font-bold">0</button>
            <button onClick={()=>setDigit(',')} className="h-12 bg-white border-2 border-gray-300 rounded text-xl font-bold">,</button>
            <button onClick={toggleSign} className="h-12 bg-gray-100 border-2 border-gray-300 rounded text-xl font-bold">+/−</button>
          </div>
          {/* Right column: CE and = */}
          <div className="flex flex-col gap-2">
            <button onClick={clearAll} className="h-12 bg-sky-500 hover:bg-sky-600 text-white border-2 border-sky-600 rounded text-xl font-bold">CE</button>
            <button onClick={()=>doOp('+')} className="h-12 bg-gray-100 border-2 border-gray-300 rounded text-xl font-bold">+</button>
            <button onClick={equals} className="flex-1 bg-green-400 hover:bg-green-500 text-gray-900 border-2 border-green-500 rounded text-xl font-bold">=</button>
          </div>
        </div>
        {/* Bottom actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={()=>{ onConfirm(parseDisp()); onClose(); }} className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-lg font-bold border-2 border-emerald-700">Valider</button>
          <button onClick={onClose} className="h-12 bg-red-500 hover:bg-red-600 text-white rounded text-lg font-bold border-2 border-red-600">✕</button>
        </div>
      </div>
    </div>
  );
};

const POSScreen: React.FC<POSScreenProps> = ({ setActiveModule }) => {
  const { logout } = useAuth();
  const { products, reloadProducts } = useProductCatalog(); // المنتجات من القاعدة عبر السياق + إعادة التحميل بعد البيع
  const [customers, setCustomers] = useState<Customer[]>([]); // سيتم جلب العملاء من API
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const selectedCustomer = useMemo(() => customers.find(c => c.id === selectedCustomerId) || null, [customers, selectedCustomerId]);

  // تحميل العملاء و إضافة Client Comptoir
  useEffect(() => {
    (async () => {
      try {
        const { fetchCustomers } = await import('../../lib/api');
        const list = await fetchCustomers();
        // تحويل ApiCustomer -> Customer البسيط
        const mapped = list.map(c => ({
          id: c.id,
          name: c.name,
          email: c.email || '',
          phone: c.phone || '',
          address: c.address || '',
          debt: Number(c.debt || 0),
          credit: Number(c.credit || 0),
          paymentTerms: Number(c.payment_terms || 0),
          status: (c.status as any) || 'active',
          totalPurchases: Number(c.total_purchases || 0),
          lastPurchase: c.last_purchase || '',
        }));
        // إضافة Client Comptoir افتراضياً في أول القائمة (id فارغ للتعامل الخاص)
        const comptoir: Customer = {
          id: '',
          name: 'Client Comptoir',
          email: '',
          phone: '',
          address: '',
          debt: 0,
          credit: 0,
          paymentTerms: 0,
          status: 'active',
          totalPurchases: 0,
          lastPurchase: ''
        } as any;
        setCustomers([comptoir, ...mapped]);
        setSelectedCustomerId(''); // افتراضياً Comptoir
        setClient('Client Comptoir');
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldCarts, setHeldCarts] = useState<{ id: string; at: string; items: CartItem[]; discount: number; paymentAmount: number; client: string; }[]>([]);

  const [selectedCartItemIndex, setSelectedCartItemIndex] = useState<number | null>(null);
  const [activeInputMode, setActiveInputMode] = useState<'quantity' | 'price' | 'payment'>('quantity'); // quantity will be integer-only
  // Input buffer for numpad to replace value instead of appending existing
  const [, setInputBuffer] = useState<string>(''); // buffer is internal; we only use setter
  const [bufferItemIndex, setBufferItemIndex] = useState<number | null>(null);
  const [bufferField, setBufferField] = useState<'quantity' | 'price' | 'payment'>('quantity');
  const [selectedHeldId, setSelectedHeldId] = useState<string>('');

  // Auto-select a held invoice to avoid hidden/disabled resume state
  useEffect(() => {
    if (!selectedHeldId && heldCarts.length > 0) {
      setSelectedHeldId(heldCarts[0].id);
    }
    if (heldCarts.length === 0 && selectedHeldId) {
      setSelectedHeldId('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heldCarts.length]);

  const [productSearch, setProductSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    // autofocus search for quick barcode scan
    searchInputRef.current?.focus();
  }, []);

  // Keyboard shortcuts for calculator triggers (F3: Remise, F5: Versement)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F3') {
        e.preventDefault();
        setCalcTarget({ kind: 'discount' });
        setCalcOpen(true);
      }
      if (e.key === 'F5') {
        e.preventDefault();
        setCalcTarget({ kind: 'payment' });
        setCalcOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown as any);
    return () => window.removeEventListener('keydown', onKeyDown as any);
  }, []);
  const [family, setFamily] = useState('Aucune famille');
  const [stockFilter, setStockFilter] = useState<'all' | 'available'>('available');

  const [discount, setDiscount] = useState(0);
  const [discountMode, setDiscountMode] = useState<'amount' | 'percent'>('percent');
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [client, setClient] = useState('Client Comptoir');
  const [paymentType, setPaymentType] = useState<'Cash' | 'Crédit'>('Cash');
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);

  // Tiered pricing: retail (0%), demi gros (10%), gros (15%), super gros (20%)
  const [priceTier, setPriceTier] = useState<'retail' | 'demi' | 'gros' | 'super'>('retail');
  const tierPercent = useMemo(() => {
    switch (priceTier) {
      case 'demi': return 10;
      case 'gros': return 15;
      case 'super': return 20;
      default: return 0;
    }
  }, [priceTier]);

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const computeTierPrice = (base: number, minPurchase: number) => {
    const discounted = base * (1 - tierPercent / 100);
    return Math.max(minPurchase || 0, round2(discounted));
  };

  // Calculator modal state
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcTarget, setCalcTarget] = useState<
    | { kind: 'payment' }
    | { kind: 'discount' }
    | { kind: 'quantity'; index: number }
    | null
  >(null);

  // Edit previous invoice flow
  const [isEditingSaleId, setIsEditingSaleId] = useState<string | null>(null);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [prevSales, setPrevSales] = useState<Array<{ id: string; customer_id?: string | null; customer_name?: string | null; paid?: number }>>([]);
  const [prevIndex, setPrevIndex] = useState<number>(-1);

  // Load edit target from invoicing list if set
  useEffect(() => {
    try {
      const s = localStorage.getItem('pos_edit_sale_id');
      if (s) {
        setIsEditingSaleId(s);
        localStorage.removeItem('pos_edit_sale_id');
      }
    } catch {}
  }, []);

  // Printer toggle persisted to localStorage
  const [printerEnabled, setPrinterEnabled] = useState<boolean>(() => {
    try { return localStorage.getItem('pos_printer_enabled') === '1'; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem('pos_printer_enabled', printerEnabled ? '1' : '0'); } catch {}
  }, [printerEnabled]);

  // Top-center transient warning when stock is exhausted
  const [stockWarning, setStockWarning] = useState(false);
  const warningTimerRef = useRef<number | null>(null);
  const showOutWarning = () => {
    setStockWarning(true);
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current as any);
    }
    warningTimerRef.current = window.setTimeout(() => setStockWarning(false), 1500);
  };
  useEffect(() => {
    return () => {
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current as any);
    };
  }, []);

  // Local preview state
  const [preview, setPreview] = useState<null | Invoice>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
  const computedDiscount = discountMode === 'percent'
    ? Math.max(0, Math.min(100, discount)) * subtotal / 100
    : Math.max(0, Math.min(discount, subtotal));
  const total = Math.max(0, subtotal - computedDiscount);
  const change = Math.max(0, paymentAmount - total);
  const due = Math.max(0, total - paymentAmount);

  const filteredProducts = useMemo(() => {
    const q = productSearch.toLowerCase();
    return products
      .filter(p => (family === 'Aucune famille' ? true : (p.category || '') === family))
      .filter(p => stockFilter === 'all' ? true : p.stock > 0)
      .filter(p => {
        const inName = p.name.toLowerCase().includes(q);
        const inRef = p.reference.toLowerCase().includes(q);
        const inPrimaryBarcode = (p.barcode || '').toLowerCase().includes(q);
        const inExtra = Array.isArray(p.extraBarcodes) && p.extraBarcodes.some(b => (b || '').toLowerCase().includes(q));
        return inName || inRef || inPrimaryBarcode || inExtra;
      })
      .slice(0, 300);
  }, [products, productSearch, stockFilter, family]);

  const addToCart = (product: Product) => {
    // If product has no stock, show warning and do nothing
    if ((product.stock || 0) <= 0) {
      showOutWarning();
      return;
    }

    const basePrice = product.salePrice || 0; // default base is salePrice
    const minPrice = product.purchasePrice || 0; // لا ينزل تحت سعر الشراء

    // If product has variants, ask user to choose one, and enforce per-variant stock
    if (product.variants && product.variants.items && product.variants.items.length > 0) {
      const choice = window.prompt(`Choisir variante (${product.variants.type}) pour ${product.name}:\n` + product.variants.items.map((v, i) => `${i+1}. ${v.name} (Qté: ${v.quantity})`).join('\n') + '\n\nEntrez le numéro:');
      const idxChoice = choice ? parseInt(choice, 10) - 1 : -1;
      const variant = (idxChoice >= 0 && idxChoice < product.variants.items.length) ? product.variants.items[idxChoice] : null;
      if (!variant) return; // cancelled or invalid
      if ((variant.quantity || 0) <= 0) { showOutWarning(); return; }

      const variantBase = (variant.salePrice ?? basePrice);
      const tierPrice = computeTierPrice(variantBase, minPrice);

      setCart(prev => {
        // Match by product id + variantName to separate lines per size/color
        const idx = prev.findIndex(it => it.id === product.id && it.variantName === variant.name);
        if (idx > -1) {
          const currentQty = prev[idx].quantity;
          if (currentQty + 1 > (variant.quantity || 0)) { showOutWarning(); return prev; }
          const cp = [...prev];
          cp[idx] = { ...cp[idx], quantity: currentQty + 1, salePrice: tierPrice };
          setSelectedCartItemIndex(idx);
          setInputBuffer('');
          setBufferItemIndex(idx);
          setBufferField(activeInputMode);
          return cp;
        }
        const nextItem = { ...product, quantity: 1, salePrice: tierPrice, variantName: variant.name, variantBarcode: variant.barcode } as any;
        const next = [...prev, nextItem];
        const newIndex = next.length - 1;
        setSelectedCartItemIndex(newIndex);
        setInputBuffer('');
        setBufferItemIndex(newIndex);
        setBufferField(activeInputMode);
        return next;
      });
      return;
    }

    // No variants → simple behavior based on global stock
    setCart(prev => {
      const idx = prev.findIndex(it => it.id === product.id);
      const tierPrice = computeTierPrice(basePrice, minPrice);
      if (idx > -1) {
        const currentQty = prev[idx].quantity;
        // Prevent exceeding available stock
        if (currentQty + 1 > (product.stock || 0)) {
          showOutWarning();
          return prev;
        }
        const cp = [...prev];
        cp[idx] = { ...cp[idx], quantity: currentQty + 1, salePrice: tierPrice };
        setSelectedCartItemIndex(idx);
        setInputBuffer(''); // reset buffer when switching item
        setBufferItemIndex(idx);
        setBufferField(activeInputMode);
        return cp;
      }
      const next = [...prev, { ...product, quantity: 1, salePrice: tierPrice }];
      const newIndex = next.length - 1;
      setSelectedCartItemIndex(newIndex);
      setInputBuffer('');
      setBufferItemIndex(newIndex);
      setBufferField(activeInputMode);
      return next;
    });
  };

  const updateCartItem = (index: number, field: 'quantity' | 'price', value: number) => {
    setCart(prev => {
      if (index < 0 || index >= prev.length) return prev;
      const next = [...prev];
      if (field === 'quantity') {
        const item = next[index];
        // Per-variant available if variantName selected, else global stock
        let available = item.stock ?? 0;
        if (item.variantName && item.variants?.items?.length) {
          const vi = item.variants.items.find(v => v.name === item.variantName);
          if (vi) available = vi.quantity || 0;
        }
        if (value <= 0) {
          next.splice(index, 1);
          if (selectedCartItemIndex === index) setSelectedCartItemIndex(null);
        } else if (value > available) {
          showOutWarning();
          next[index] = { ...item, quantity: available };
        } else {
          next[index] = { ...item, quantity: value };
        }
      } else {
        // Enforce minimum price >= purchase price
        const item = next[index];
        const minPrice = item.purchasePrice || 0;
        const adjusted = Math.max(minPrice, value || 0);
        next[index] = { ...item, salePrice: adjusted } as any;
      }
      return next;
    });
  };

  // Reset buffer when selecting a different cart row
  useEffect(() => {
    setInputBuffer('');
    setBufferItemIndex(selectedCartItemIndex);
    setBufferField(activeInputMode);
  }, [selectedCartItemIndex]);

  const handleNumpadInput = (key: string) => {
    // If editing payment, handle without requiring a selected cart item
    if (activeInputMode === 'payment') {
      setInputBuffer(prev => {
        if (key === '.' && prev.includes('.')) return prev;
        const next = prev === '' && key === '.' ? '0.' : prev + key;
        const parsed = parseFloat(next);
        setPaymentAmount(isNaN(parsed) ? 0 : parsed);
        return next;
      });
      return;
    }

    if (selectedCartItemIndex === null) return;

    // Reset buffer when switching item or field
    if (bufferItemIndex !== selectedCartItemIndex || bufferField !== activeInputMode) {
      setInputBuffer('');
      setBufferItemIndex(selectedCartItemIndex);
      setBufferField(activeInputMode);
    }

    // Build buffer with digits/decimal; quantity is integer-only
    setInputBuffer(prev => {
      if (activeInputMode === 'quantity') {
        if (key === '.') return prev; // ignore dot for quantity
        const next = prev === '0' ? key : prev + key;
        const parsed = parseInt(next || '0', 10);
        updateCartItem(selectedCartItemIndex, 'quantity', isNaN(parsed) ? 0 : parsed);
        return next;
      } else {
        if (key === '.' && prev.includes('.')) return prev;
        const next = prev === '' && key === '.' ? '0.' : prev + key;
        const parsed = parseFloat(next);
        updateCartItem(selectedCartItemIndex, 'price', isNaN(parsed) ? 0 : parsed);
        return next;
      }
    });
  };

  const handleNumpadClear = () => {
    if (activeInputMode === 'payment') {
      setInputBuffer('');
      setPaymentAmount(0);
      setBufferItemIndex(null);
      setBufferField('payment');
      return;
    }
    if (selectedCartItemIndex === null) return;
    setInputBuffer('');
    setBufferItemIndex(selectedCartItemIndex);
    setBufferField(activeInputMode);
    updateCartItem(selectedCartItemIndex, activeInputMode as 'quantity' | 'price', 0);
  };

  const handleNumpadBackspace = () => {
    if (activeInputMode === 'payment') {
      setInputBuffer(prev => {
        const next = prev.slice(0, -1);
        const parsed = parseFloat(next || '0');
        setPaymentAmount(isNaN(parsed) ? 0 : parsed);
        return next;
      });
      return;
    }
    if (selectedCartItemIndex === null) return;
    setInputBuffer(prev => {
      const next = prev.slice(0, -1);
      if (activeInputMode === 'quantity') {
        const parsed = parseInt(next || '0', 10);
        updateCartItem(selectedCartItemIndex, 'quantity', isNaN(parsed) ? 0 : parsed);
      } else {
        const parsed = parseFloat(next || '0');
        updateCartItem(selectedCartItemIndex, 'price', isNaN(parsed) ? 0 : parsed);
      }
      return next;
    });
  };

  // Finalize from preview (Terminer or Enter)
  const finalizePreview = () => {
    setPreview(null);
    setCart([]);
    setDiscount(0);
    setPaymentAmount(0);
    setSelectedCartItemIndex(null);
    toast.success('تم إنهاء البيع وتفريغ السلة');
  };
  
  // Keyboard: enable typing from the physical keyboard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const target = e.target as HTMLElement | null;
      const tag = (target?.tagName || '').toLowerCase();
      const isEditable = !!(target && ((target as any).isContentEditable || tag === 'input' || tag === 'textarea' || tag === 'select'));

      // If preview modal is open: allow Escape to close and Enter to finalize (Terminer)
      if (preview) {
        if (key === 'Escape') { e.preventDefault(); setPreview(null); return; }
        if (key === 'Enter') { e.preventDefault(); finalizePreview(); return; }
        return;
      }

      // If user is typing in an input/select/textarea/contenteditable, don't hijack typing keys
      if (isEditable) {
        // allow function keys to switch modes even while typing
        if (key === 'F3') {
          e.preventDefault();
          setActiveInputMode('quantity');
          setInputBuffer('');
          setBufferItemIndex(selectedCartItemIndex);
          setBufferField('quantity');
          return;
        } else if (key === 'F4') {
          e.preventDefault();
          setActiveInputMode('price');
          setInputBuffer('');
          setBufferItemIndex(selectedCartItemIndex);
          setBufferField('price');
          return;
        } else if (key === 'F5') {
          e.preventDefault();
          setActiveInputMode('payment');
          setInputBuffer('');
          setBufferItemIndex(null);
          setBufferField('payment');
          return;
        }
        return; // let the field handle Backspace/Enter/digits/etc.
      }

      if ((key >= '0' && key <= '9') || key === '.') {
        e.preventDefault();
        handleNumpadInput(key);
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleNumpadBackspace();
      } else if (key === 'c' || key === 'C') {
        e.preventDefault();
        handleNumpadClear();
      } else if (key === 'F3') {
        e.preventDefault();
        setActiveInputMode('quantity');
        setInputBuffer('');
        setBufferItemIndex(selectedCartItemIndex);
        setBufferField('quantity');
      } else if (key === 'F4') {
        e.preventDefault();
        setActiveInputMode('price');
        setInputBuffer('');
        setBufferItemIndex(selectedCartItemIndex);
        setBufferField('price');
      } else if (key === 'F5') {
        e.preventDefault();
        setActiveInputMode('payment');
        setInputBuffer('');
        setBufferItemIndex(null);
        setBufferField('payment');
      } else if (key === 'Enter') {
        e.preventDefault();
        finalizeSale();
      } else if (key === '+' && selectedCartItemIndex !== null) {
        e.preventDefault();
        const it = cart[selectedCartItemIndex];
        updateCartItem(selectedCartItemIndex, 'quantity', it.quantity + 1);
      } else if (key === '-' && selectedCartItemIndex !== null) {
        e.preventDefault();
        const it = cart[selectedCartItemIndex];
        updateCartItem(selectedCartItemIndex, 'quantity', Math.max(0, it.quantity - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, selectedCartItemIndex, activeInputMode, preview]);

  // Load an existing sale into the current cart (used by Previous/Next buttons)
  // Renamed to avoid redeclaration error
  async function handleLoadSaleIntoCart(saleId: string, customerId: string | null, paid: number) {
    try {
      const rows = await getSaleItems(saleId);
      const items: CartItem[] = rows.map(row => {
        const found = row.product_id ? products.find(p => p.id === row.product_id) : null;
        if (found) {
          // Start from catalog product to keep fields consistent, override sale price and quantity
          const asCart: CartItem = { ...found, salePrice: row.unit_price ?? found.salePrice, quantity: row.quantity } as any;
          return asCart;
        }
        // Fallback to a minimal unknown product reconstructed from sale item row
        const fallbackId = row.product_id || `unknown-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const unknown: CartItem = {
          id: fallbackId,
          name: row.product_name || 'Produit',
          reference: 'UNK',
          barcode: '',
          category: 'Divers',
          subCategory: '',
          description: 'Importé depuis vente',
          purchasePrice: 0,
          salePrice: row.unit_price,
          wholesalePrice: row.unit_price,
          retailPrice: row.unit_price,
          stock: 0,
          virtualStock: 0,
          minStock: 0,
          supplier: 'N/A',
          isComposite: false,
          components: [],
          lot: '',
          unit: 'pièce',
          quantity: row.quantity,
        } as any;
        return unknown;
      });

      setCart(items);
      setDiscount(0);
      setPaymentAmount(paid || 0);
      setSelectedCartItemIndex(items.length ? 0 : null);

      if (customerId) {
        setSelectedCustomerId(customerId);
        const c = customers.find(c => c.id === customerId);
        if (c) setClient(c.name);
      } else {
        setSelectedCustomerId('');
        setClient('Client Comptoir');
      }

      setIsEditingSaleId(saleId);
      
      // البحث عن الفاتورة الموجودة وتخزين ID الخاص بها
      try {
        const { listInvoices } = await import('../../lib/api');
        const invoices = await listInvoices();
        const existingInvoice = invoices.find(inv => inv.reference === saleId);
        setEditingInvoiceId(existingInvoice?.id || null);
      } catch (e) {
        console.warn('Failed to fetch invoice ID for editing:', e);
        setEditingInvoiceId(null);
      }
    } catch (e) {
      console.error(e);
      toast.error('فشل تحميل الفاتورة في السلة');
    }
  };

  const finalizeSale = async () => {
    if (cart.length === 0) return toast.error('Le panier est vide');

    // إذا كنا في وضع التعديل، استخدم ID المبيعة الموجودة
    // وإلا أنشئ ID جديد
    const payload: import('../../lib/api').ApiSale = {
      id: isEditingSaleId || (undefined as any), // إذا كان تعديل، استخدم ID الموجود، وإلا اترك الـ backend ينشئ ID
      customer_id: selectedCustomer?.id || null,
      total: total,
      paid: paymentType === 'Crédit' ? Math.min(paymentAmount, total) : total,
      status: paymentType === 'Crédit' ? (paymentAmount >= total ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending')) : 'paid',
      discount: computedDiscount,
      tax: 0,
      items: cart.map(it => ({
        product_id: it.id.startsWith('unknown-') ? null : it.id,
        product_name: it.id.startsWith('unknown-') ? it.name : undefined,
        quantity: it.quantity,
        unit_price: it.salePrice,
        discount: 0,
        variant_name: (it as any).variantName || undefined,
        variant_barcode: (it as any).variantBarcode || undefined,
      })),
    };

    // استخدم ID المبيعة من الـ payload (إما الموجود أو الذي أنشأه الـ backend)
    let newSaleId = payload.id || 'pending';
    // رقم الفاتورة يجب أن يكون متطابقاً مع رقم المبيعة
    // INV- + نفس الرقم بدون S-
    let invoiceId = newSaleId === 'pending' ? 'pending' : ('INV-' + String(newSaleId).replace(/^S-/, ''));

    try {
      if (isEditingSaleId) {
        const { id: _drop, ...payloadNoId } = payload;
        await updateSale(isEditingSaleId, payloadNoId);
      } else {
        const result = await createSale({ ...payload, id: undefined as any });
        // تحديث newSaleId و invoiceId بعد إنشاء المبيعة
        if (result && result.id) {
          newSaleId = result.id;
          invoiceId = 'INV-' + String(newSaleId).replace(/^S-/, '');
        }
      }

      // Also create/update the invoice entry so it remains the same invoice id when editing
      if (invoiceId !== 'pending') {
        try {
          console.log('Updating invoice with ID:', invoiceId, 'for sale:', newSaleId);
          await createOrUpdateInvoice({
            id: invoiceId,
            document_type: 'Facture',
            reference: newSaleId,
            party_name: selectedCustomer?.name || client || 'Client Inconnu',
            date: new Date().toISOString(),
            due_date: new Date().toISOString(),
            discount: computedDiscount,
            tax: 0,
            paid: paymentType === 'Crédit' ? Math.min(paymentAmount, total) : total,
            status: paymentType === 'Crédit' ? (paymentAmount >= total ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending')) : 'paid',
            items: cart.map(it => ({ description: it.variantName ? `${it.name} - ${it.variantName}` : it.name, quantity: it.quantity, unit_price: it.salePrice })),
          });
          console.log('Invoice updated successfully');
        } catch (e) {
          console.warn('Invoice creation failed, continuing sale flow', e);
        }
      }
      // Refresh products to reflect stock decrease
      await reloadProducts();
    } catch (e) {
      console.error(e);
      return toast.error("Échec de l'enregistrement de la vente");
    }

    // Build invoice object for preview/print
    const itemsForInvoice = cart.map(it => ({ description: it.variantName ? `${it.name} - ${it.variantName}` : it.name, quantity: it.quantity, unitPrice: it.salePrice }));
    const invoice: Invoice = {
      id: invoiceId,
      documentType: 'Facture',
      reference: newSaleId,
      partyName: (selectedCustomer?.name || client || 'Client Inconnu') + (paymentType === 'Crédit' ? ' (Crédit)' : ''),
      date: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      items: itemsForInvoice,
      discount: computedDiscount,
      tax: 0,
      total: total,
      paid: paymentType === 'Crédit' ? Math.min(paymentAmount, total) : total,
      status: paymentType === 'Crédit' ? (paymentAmount >= total ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending')) : 'paid',
    } as any;

    // Exit edit mode after successful save
    setIsEditingSaleId(null);
    setEditingInvoiceId(null);

    // افتح المعاينة عند تفعيل الطابعة
    if (printerEnabled) {
      setPreview(invoice);
      toast.success('Vente validée');
    } else {
      toast.success('Vente validée');
      setCart([]);
      setDiscount(0);
      setPaymentAmount(0);
      setSelectedCartItemIndex(null);
    }
  };



  const holdCart = () => {
    if (cart.length === 0) return toast.error('Aucun article à تعليق');
    const id = 'H-' + Date.now();
    setHeldCarts(prev => [
      { id, at: new Date().toLocaleString(), items: cart, discount, paymentAmount, client },
      ...prev
    ]);
    // Auto-select the newly held invoice so the resume button becomes active
    setSelectedHeldId(id);
    setCart([]);
    setDiscount(0);
    setPaymentAmount(0);
    setClient('Client Comptoir');
    setSelectedCartItemIndex(null);
    toast.success('تم تعليق الفاتورة');
  };

  const resumeHeld = (id: string) => {
    setHeldCarts(prev => {
      const h = prev.find(x => x.id === id);
      if (h) {
        setCart(h.items);
        setDiscount(h.discount);
        setPaymentAmount(h.paymentAmount);
        setClient(h.client);
      }
      return prev.filter(x => x.id !== id);
    });
    toast.success('تم استرجاع الفاتورة');
  };



  // Add an on-the-fly unknown product to cart with given price
  const addUnknownProduct = (price: number) => {
    const id = 'unknown-' + Date.now();
    const unknown: CartItem = {
      id,
      name: 'Produit inconnu',
      reference: 'UNK',
      barcode: '',
      category: 'Divers',
      subCategory: '',
      description: 'Non référencé',
      purchasePrice: 0,
      salePrice: price,
      wholesalePrice: price,
      retailPrice: price,
      stock: 0,
      virtualStock: 0,
      minStock: 0,
      supplier: 'N/A',
      isComposite: false,
      components: [],
      lot: '',
      unit: 'pièce',
      quantity: 1,
    } as any;

    setCart(prev => {
      const next = [...prev, unknown];
      const newIndex = next.length - 1;
      setSelectedCartItemIndex(newIndex);
      setInputBuffer('');
      setBufferItemIndex(newIndex);
      setBufferField(activeInputMode);
      return next;
    });
  };

  // Remove a cart line by its 1-based number
  const removeCartLineByNumber = (line: number) => {
    setCart(prev => {
      const idx = line - 1;
      if (idx < 0 || idx >= prev.length) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      if (selectedCartItemIndex !== null) {
        if (selectedCartItemIndex === idx) {
          setSelectedCartItemIndex(null);
        } else if (selectedCartItemIndex > idx) {
          setSelectedCartItemIndex(selectedCartItemIndex - 1);
        }
      }
      return next;
    });
  };

  // Quick command parser for search box (Enter)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const tryHandleQuickCommand = (raw: string): boolean => {
    const code = raw.trim().toLowerCase();
    if (!code) return false;

    // "/100" → add unknown product with price 100
    if (/^\/\d+(\.\d+)?$/.test(code)) {
      const price = parseFloat(code.slice(1));
      if (!isNaN(price)) {
        addUnknownProduct(price);
        toast.success('تمت إضافة منتج غير معروف');
        return true;
      }
      return false;
    }

    // "-2" → remove line 2
    if (/^-\d+$/.test(code)) {
      const line = parseInt(code.slice(1), 10);
      if (!line) return true;
      if (line < 1 || line > cart.length) {
        toast.error('رقم السطر غير صالح');
        return true;
      }
      removeCartLineByNumber(line);
      toast.success(`تم حذف السطر ${line}`);
      return true;
    }

    // "*+3" → add 3 to quantity of selected row
    if (/^\*\+\d+$/.test(code)) {
      const addQty = parseInt(code.slice(2), 10);
      if (!addQty) return true;
      if (selectedCartItemIndex === null) {
        toast.error('اختر سطرًا أولاً');
        return true;
      }
      const it = cart[selectedCartItemIndex];
      updateCartItem(selectedCartItemIndex, 'quantity', it.quantity + addQty);
      toast.success(`تمت إضافة ${addQty} للكمية`);
      return true;
    }

    // "*100" → add 100 to price of selected row
    if (/^\*\d+(\.\d+)?$/.test(code)) {
      const amount = parseFloat(code.slice(1));
      if (isNaN(amount)) return true;
      if (selectedCartItemIndex === null) {
        toast.error('اختر سطرًا أولاً');
        return true;
      }
      const it = cart[selectedCartItemIndex];
      updateCartItem(selectedCartItemIndex, 'price', it.salePrice + amount);
      toast.success(`تمت إضافة ${currency(amount)} للسعر`);
      return true;
    }

    return false;
  };

  return (
    <div className="h-[calc(100vh-70px)] p-3 md:p-4 bg-gray-100 relative">
      {/* Top center stock warning */}
      {stockWarning && (
        <div className="fixed left-1/2 top-4 -translate-x-1/2 z-50" role="alert" aria-live="assertive">
          <div className="px-4 py-2 rounded-md bg-white border-2 border-red-500 shadow-lg">
            <span className="text-red-600 font-extrabold tracking-widest">WARING - Rupture de stock (نفاد المخزون)</span>
          </div>
        </div>
      )}

      {preview && (
        <ReceiptPreviewModal
          invoice={preview}
          onClose={() => setPreview(null)}
          onFinalize={finalizePreview}
        />
      )}

      {/* Calculator modal for Remise, Versement, and Quantity */}
      <CalculatorModal
        isOpen={calcOpen}
        title={
          calcTarget?.kind === 'payment' ? 'Versement'
          : calcTarget?.kind === 'discount' ? 'Remise'
          : calcTarget?.kind === 'quantity' ? 'Quantité'
          : undefined
        }
        initialValue={
          calcTarget?.kind === 'payment' ? paymentAmount
          : calcTarget?.kind === 'discount' ? discount
          : calcTarget?.kind === 'quantity' && selectedCartItemIndex !== null ? (cart[selectedCartItemIndex]?.quantity || 0)
          : 0
        }
        allowNegative={false}
        onConfirm={(val)=>{
          if (calcTarget?.kind === 'payment') {
            setPaymentAmount(Math.max(0, val));
          } else if (calcTarget?.kind === 'discount') {
            setDiscount(Math.max(0, val));
          } else if (calcTarget?.kind === 'quantity') {
            const idx = calcTarget.index;
            const v = Math.max(0, Math.floor(val));
            updateCartItem(idx, 'quantity', v);
          }
        }}
        onClose={()=>{ setCalcOpen(false); setCalcTarget(null); }}
      />



      {/* Add Customer Modal */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        title="Ajouter un Nouveau Client"
      >
        <CustomerForm
          onClose={() => setIsCustomerModalOpen(false)}
          onSave={async (c)=>{
            try {
              const created = await (await import('../../lib/api')).createCustomer({
                name: c.name,
                email: c.email,
                phone: c.phone,
                address: c.address,
                payment_terms: c.paymentTerms,
                status: c.status,
              });
              setCustomers(prev=>[{
                id: created.id,
                name: created.name,
                email: created.email || '',
                phone: created.phone || '',
                address: created.address || '',
                debt: Number(created.debt || 0),
                credit: Number(created.credit || 0),
                paymentTerms: Number(created.payment_terms || 0),
                status: (created.status as any) || 'active',
                totalPurchases: Number(created.total_purchases || 0),
                lastPurchase: created.last_purchase || new Date().toISOString(),
              }, ...prev]);
              setSelectedCustomerId(created.id);
              setClient(created.name);
              setIsCustomerModalOpen(false);
              toast.success('Client ajouté et sélectionné');
            } catch (e) {
              console.error(e);
              toast.error('Échec de l\'ajout du client');
            }
          }}
          customerToEdit={null}
        />
      </Modal>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveModule('dashboard')} className="px-3 py-1 bg-gray-200 border-2 border-gray-300 rounded hover:bg-gray-300">
            <ArrowLeft className="inline-block w-4 h-4 mr-1"/> Retour
          </button>
          <h1 className="text-xl font-bold">Point de Vente (POS)</h1>
        </div>
        <button 
          onClick={logout} 
          className="px-3 py-1 bg-red-600 text-white border-2 border-red-700 rounded hover:bg-red-700 flex items-center gap-1"
          title="تسجيل الخروج"
        >
          <LogOut className="w-4 h-4"/> تسجيل الخروج
        </button>
      </div>

      <div className="grid grid-cols-12 gap-3 h-[calc(100%-40px)]">
        {/* LEFT column: stacked blocks */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-3 min-h-0">
          {/* Products Block (Top) */}
          <div className="bg-white border-2 border-gray-300 rounded shadow-sm flex-1 min-h-0 flex flex-col">
            {/* Top bar */}
            <div className="p-2 border-b-2 border-gray-300 flex items-center gap-2 flex-wrap">
              {/* Client selector + add client + payment type */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedCustomerId}
                  onChange={e=>{
                    const id = e.target.value;
                    setSelectedCustomerId(id);
                    const found = customers.find(c=>c.id===id);
                    setClient(found ? found.name : 'Client Comptoir');
                  }}
                  className="h-8 px-2 border-2 border-gray-300 rounded"
                >
                  <option value="">Client Comptoir</option>
                  {customers.map(c=> (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <button
                  onClick={()=> setIsCustomerModalOpen(true)}
                  className="h-8 px-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  title="Ajouter un client"
                >+ Client</button>
                <select
                  value={paymentType}
                  onChange={e=> setPaymentType(e.target.value as any)}
                  className="h-8 px-2 border-2 border-gray-300 rounded"
                >
                  <option value="Cash">Comptant</option>
                  <option value="Crédit">À crédit</option>
                </select>
              </div>
              <select value={stockFilter} onChange={e=>setStockFilter(e.target.value as any)} className="h-8 px-2 border-2 border-gray-300 rounded">
                <option value="available">Stock disponible</option>
                <option value="all">Tous</option>
              </select>
              <select value={family} onChange={e=>setFamily(e.target.value)} className="h-8 px-2 border-2 border-gray-300 rounded">
                <option>Aucune famille</option>
                {[...new Set(products.map(p => p.category).filter(Boolean))].map(cat => (
                  <option key={cat as string}>{cat as string}</option>
                ))}
              </select>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"/>
                <input
                  ref={searchInputRef}
                  value={productSearch}
                  onChange={e=>setProductSearch(e.target.value)}
                  onKeyDown={(e)=>{
                    e.stopPropagation(); // prevent global handler from hijacking digits/backspace
                    if (e.key === 'Enter') {
                      const raw = productSearch.trim();
                      if (!raw) return;

                      // 1) Slash: /<amount> → add unknown product with given price
                      if (raw.startsWith('/')) {
                        const amt = parseFloat(raw.slice(1).trim());
                        if (!isNaN(amt) && amt > 0) {
                          addUnknownProduct(amt);
                          toast.success('تمت إضافة منتج غير معروف');
                          setProductSearch('');
                        } else {
                          toast.error('مبلغ غير صالح');
                        }
                        return;
                      }

                      // 2) Delete line: -<n> → remove line number n
                      if (raw.startsWith('-')) {
                        const n = parseInt(raw.slice(1).trim(), 10);
                        if (!isNaN(n) && n >= 1 && n <= cart.length) {
                          setCart(prev => {
                            const idx = n - 1;
                            const next = [...prev];
                            next.splice(idx, 1);
                            return next;
                          });
                          if (selectedCartItemIndex !== null) {
                            if (selectedCartItemIndex === n - 1) {
                              setSelectedCartItemIndex(null);
                            } else if (selectedCartItemIndex > n - 1) {
                              setSelectedCartItemIndex(selectedCartItemIndex - 1);
                            }
                          }
                          toast.success(`تم حذف السطر ${n}`);
                        } else {
                          toast.error('Numéro de ligne invalide');
                        }
                        setProductSearch('');
                        return;
                      }

                      // 3) Star operations on selected line
                      if (raw.startsWith('*')) {
                        const rest = raw.slice(1).trim();
                        if (rest.startsWith('+')) {
                          // *+N → add N to quantity
                          const inc = parseInt(rest.slice(1).trim(), 10);
                          if (!isNaN(inc) && inc > 0) {
                            if (selectedCartItemIndex !== null) {
                              const it = cart[selectedCartItemIndex];
                              updateCartItem(selectedCartItemIndex, 'quantity', it.quantity + inc);
                              toast.success(`Quantité +${inc}`);
                            } else {
                              toast.error('Aucune ligne sélectionnée');
                            }
                          } else {
                            toast.error('Quantité invalide');
                          }
                          setProductSearch('');
                          return;
                        } else {
                          // *N → add N to price
                          const addAmt = parseFloat(rest);
                          if (!isNaN(addAmt) && addAmt !== 0) {
                            if (selectedCartItemIndex !== null) {
                              const it = cart[selectedCartItemIndex];
                              const nextPrice = Math.max(0, it.salePrice + addAmt);
                              updateCartItem(selectedCartItemIndex, 'price', nextPrice);
                              toast.success(`${addAmt > 0 ? 'Prix +' : 'Prix '}${addAmt}`);
                            } else {
                              toast.error('Aucune ligne sélectionnée');
                            }
                          } else {
                            toast.error('Montant invalide');
                          }
                          setProductSearch('');
                          return;
                        }
                      }

                      // 4) Exact barcode/reference match → add product
                      const code = raw.toLowerCase();
                      const byBarcode = products.find(p => (p.barcode || '').toLowerCase() === code || (Array.isArray(p.extraBarcodes) && p.extraBarcodes.some(b => (b||'').toLowerCase() === code)));
                      const byRef = products.find(p => (p.reference || '').toLowerCase() === code);
                      const match = byBarcode || byRef;
                      if (match) {
                        // If scanned code matches one of variant barcodes, preselect that variant
                        let preselectVariantName: string | undefined;
                        if (match.variants && match.variants.items?.length) {
                          const vi = match.variants.items.find(v => (v.barcode || '').toLowerCase() === code);
                          if (vi) preselectVariantName = vi.name;
                        }
                        if (preselectVariantName) {
                          // Bypass prompt and add that specific variant
                          const variant = match.variants!.items.find(v => v.name === preselectVariantName)!;
                          setCart(prev => {
                            const idx = prev.findIndex(it => it.id === match.id && it.variantName === variant.name);
                            if (idx > -1) {
                              const currentQty = prev[idx].quantity;
                              if (currentQty + 1 > (variant.quantity || 0)) { showOutWarning(); return prev; }
                              const cp = [...prev];
                              cp[idx] = { ...cp[idx], quantity: currentQty + 1 };
                              setSelectedCartItemIndex(idx);
                              setInputBuffer('');
                              setBufferItemIndex(idx);
                              setBufferField(activeInputMode);
                              return cp;
                            }
                            const nextItem = { ...match, quantity: 1, salePrice: (variant.salePrice ?? match.salePrice), variantName: variant.name, variantBarcode: variant.barcode } as any;
                            const next = [...prev, nextItem];
                            const newIndex = next.length - 1;
                            setSelectedCartItemIndex(newIndex);
                            setInputBuffer('');
                            setBufferItemIndex(newIndex);
                            setBufferField(activeInputMode);
                            return next;
                          });
                        } else {
                          addToCart(match);
                        }
                        setProductSearch('');
                      }
                    } else if (e.key === 'Escape') {
                      setProductSearch('');
                    }
                  }}
                  placeholder="Recherche / Barcode"
                  className="w-full h-8 pl-7 pr-8 border-2 border-gray-300 rounded"
                />
                {productSearch && (
                  <button
                    onClick={()=>setProductSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title="Effacer"
                  >✕</button>
                )}
              </div>
            </div>
            {/* Table header */}
            <div className="bg-cyan-600 text-white text-xs font-semibold">
              <div className="grid grid-cols-12">
                <div className="p-2 col-span-2 border-r border-cyan-500">REFERENCE</div>
                <div className="p-2 col-span-6 border-r border-cyan-500">DESIGNATION</div>
                <div className="p-2 col-span-2 border-r border-cyan-500 text-right">PRIX VENTE</div>
                <div className="p-2 col-span-2 text-right">STOCK</div>
              </div>
            </div>
            {/* Rows */}
            <div className="flex-1 overflow-auto">
              {filteredProducts.map(p => (
                <div key={p.id} className="grid grid-cols-12 text-sm border-b border-gray-200 hover:bg-gray-50 cursor-pointer" onClick={() => addToCart(p)} title={p.variants && p.variants.items.length ? `Variantes: ${p.variants.items.map(v=>`${v.name}(${v.quantity})`).join(', ')}` : undefined}>
                  <div className="p-2 col-span-2">{p.reference}</div>
                  <div className="p-2 col-span-6 truncate">{p.name}</div>
                  <div className="p-2 col-span-2 text-right">{currency(p.salePrice)}</div>
                  <div className="p-2 col-span-2 text-right">{p.stock}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Cart Block (Middle) */}
          <div className="bg-white border-2 border-gray-300 rounded shadow-sm flex-1 min-h-0 flex flex-col">
            {/* Header */}
            <div className="bg-cyan-600 text-white text-xs font-semibold">
              <div className="grid grid-cols-12">
                <div className="p-2 col-span-1 border-r border-cyan-500">Lot</div>
                <div className="p-2 col-span-2 border-r border-cyan-500">QUANTITÉ</div>
                <div className="p-2 col-span-2 border-r border-cyan-500">REFERENCE</div>
                <div className="p-2 col-span-5 border-r border-cyan-500">DESIGNATION</div>
                <div className="p-2 col-span-2 text-right">PRIX VENTE</div>
              </div>
            </div>
            {/* Rows */}
            <div className="flex-1 overflow-auto">
              {cart.length === 0 ? (
                <div className="p-4 text-gray-400 text-sm">Aucun article</div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={`${item.id}-${item.variantName || 'default'}-${idx}`}
                    className={`grid grid-cols-12 text-sm border-b border-gray-200 ${selectedCartItemIndex===idx?'bg-yellow-50':''}`}
                    onClick={() => setSelectedCartItemIndex(idx)}
                  >
                    <div className="p-2 col-span-1">{idx + 1}</div>
                    <div className="p-2 col-span-2 flex items-center gap-1">
                      <button onClick={() => updateCartItem(idx, 'quantity', Math.max(0, item.quantity - 1))} className="px-2 py-0.5 border-2 border-gray-300 rounded hover:bg-gray-50">-</button>
                      <input
                          value={item.quantity}
                          onChange={(e)=>updateCartItem(idx,'quantity',parseInt(e.target.value||'0',10)||0)}
                          className="w-16 text-center border-2 border-gray-300 rounded"
                          type="number"
                          min={0}
                          step={1}
                        />
                      <button onClick={() => updateCartItem(idx, 'quantity', item.quantity + 1)} className="px-2 py-0.5 border-2 border-gray-300 rounded hover:bg-gray-50">+</button>
                      <button onClick={() => { setCalcTarget({ kind: 'quantity', index: idx }); setCalcOpen(true); }} className="px-2 py-0.5 border-2 border-gray-300 rounded hover:bg-gray-50" title="آلة حاسبة الكمية">Calc</button>
                    </div>
                    <div className="p-2 col-span-2">{item.reference}</div>
                    <div className="p-2 col-span-5 truncate">{item.variantName ? `${item.name} - ${item.variantName}` : item.name}</div>
                    <div className="p-2 col-span-2 text-right font-semibold">
                      {/* Allow inline price edit when price mode is active and row is selected */}
                      {selectedCartItemIndex===idx && activeInputMode==='price' ? (
                        <input
                          value={item.salePrice}
                          onChange={(e)=>updateCartItem(idx,'price',parseFloat(e.target.value)||0)}
                          type="number"
                          min={0}
                          className="w-24 text-right border-2 border-gray-300 rounded px-1"
                        />
                      ) : (
                        currency(item.salePrice)
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bottom Totals Bar */}
          <div className="bg-white border-2 border-gray-300 rounded shadow-sm p-2">
            <div className="flex items-end justify-between gap-3">
              {/* Left totals list */}
              <div className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-1 gap-2 text-xs w-full max-w-[420px]">
                <div className="p-2 bg-gray-50 border-2 border-gray-200 rounded">
                  <div className="text-gray-500">Sous-total</div>
                  <div className="font-semibold">{currency(subtotal)}</div>
                </div>
                <div className="p-2 bg-gray-50 border-2 border-gray-200 rounded">
                  <div className="flex items-center justify-between text-gray-500">
                    <span>Remise</span>
                    <div className="flex items-center gap-1">
                      <button
                        className={`px-1 h-5 text-[10px] rounded border ${discountMode==='amount'?'bg-cyan-600 text-white border-cyan-700':'bg-white border-gray-300'}`}
                        onClick={()=>setDiscountMode('amount')}
                        title="Remise montant"
                      >Da</button>
                      <button
                        className={`px-1 h-5 text-[10px] rounded border ${discountMode==='percent'?'bg-cyan-600 text-white border-cyan-700':'bg-white border-gray-300'}`}
                        onClick={()=>setDiscountMode('percent')}
                        title="Remise %"
                      >%</button>
                      <Percent className="w-3 h-3"/>
                    </div>
                  </div>
                  <input
                      value={discount}
                      onChange={e=>setDiscount(parseFloat(e.target.value)||0)}
                      step="0.01"
                      type="number"
                      className="w-full h-7 border-2 border-gray-300 rounded px-2 text-right font-semibold"
                    />
                  <div className="text-[10px] text-gray-500 mt-1">
                    {discountMode==='percent' ? `≈ - ${currency(computedDiscount)}` : ''}
                  </div>
                </div>
                <div className="p-2 bg-gray-50 border-2 border-gray-200 rounded">
                  <div className="flex items-center justify-between text-gray-500">
                    <span>Versement</span>
                    <button
                      className={`px-2 h-6 text-[10px] rounded border ${activeInputMode==='payment'?'bg-cyan-600 text-white border-cyan-700':'bg-white border-gray-300'}`}
                      onClick={()=>{ setActiveInputMode('payment'); setInputBuffer(''); setBufferItemIndex(null); setBufferField('payment'); }}
                      title="VERSEMENT (F5)"
                    >F5</button>
                  </div>
                  <input
                      value={paymentAmount}
                      onChange={e=>setPaymentAmount(parseFloat(e.target.value)||0)}
                      type="number"
                      step="0.01"
                      className="w-full h-7 border-2 border-gray-300 rounded px-2 text-right font-semibold"
                    />
                </div>
                <div className="p-2 bg-gray-50 border-2 border-gray-200 rounded">
                  <div className="text-gray-500">الحالة</div>
                  {change > 0 ? (
                    <div className="font-semibold text-emerald-700">يرجع للعميل: {currency(change)}</div>
                  ) : due > 0 ? (
                    <div className="font-semibold text-red-600">باقٍ غير مدفوع: {currency(due)}</div>
                  ) : (
                    <div className="font-semibold text-gray-700">مدفوع بالكامل</div>
                  )}
                </div>
              </div>

              {/* Digital total with seven-segment style */}
              <div className="flex-1 text-right">
                <div className="inline-block rounded px-4 py-2">
                  {/* Use seven-segment for green electronic digits (transparent bg) */}
                  {(() => {
                    const formatted = total.toFixed(2).replace('.', ',');
                    return (
                      // @ts-ignore - dynamic import type
                      <SevenDisplay value={formatted} size={56} color="#22C55E" backgroundColor={null} />
                    );
                  })()}
                </div>
                <div className="text-xs text-gray-500 mt-1">المجموع</div>

                {/* Actions under total: Valider / Annuler */}
                <div className="mt-2 grid grid-cols-2 gap-2 w-[380px] max-w-full ml-auto">
                  <button
                    onClick={() => {
                      finalizeSale();
                    }}
                    className="h-12 bg-green-600 hover:bg-green-700 text-white font-bold rounded flex items-center justify-center gap-2 border-2 border-green-700"
                  >
                    <Check className="w-5 h-5"/> Valider
                  </button>
                  <button
                    onClick={()=>setCart([])}
                    className="h-12 bg-red-50 text-red-700 hover:bg-red-100 font-bold rounded flex items-center justify-center gap-2 border-2 border-red-300"
                  >
                    <X className="w-5 h-5"/> Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT column: actions and numpad */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-3">
          <div className="bg-white border-2 border-gray-300 rounded shadow-sm p-2">
            {/* Edit banner */}
            {isEditingSaleId && (
              <div className="mb-2 p-2 border-2 border-amber-300 bg-amber-50 rounded text-sm">
                <div>Modification de la vente: <b>{isEditingSaleId}</b></div>
                <div>N° Facture: <b>{editingInvoiceId || ('INV-' + String(isEditingSaleId).replace(/^S-/, ''))}</b></div>
              </div>
            )}
            {/* Mode toggle */}
            <div className="flex items-center gap-2 mb-2">
              <button
                className={`px-2 py-1 rounded border-2 ${activeInputMode==='quantity'?'bg-cyan-600 text-white border-cyan-700':'bg-gray-50 border-gray-300'}`}
                onClick={()=>{
                  setActiveInputMode('quantity');
                  setInputBuffer('');
                  setBufferItemIndex(selectedCartItemIndex);
                  setBufferField('quantity');
                }}
              >
                QTE (F3)
              </button>
              <button
                className={`px-2 py-1 rounded border-2 ${activeInputMode==='price'?'bg-cyan-600 text-white border-cyan-700':'bg-gray-50 border-gray-300'}`}
                onClick={()=>{
                  setActiveInputMode('price');
                  setInputBuffer('');
                  setBufferItemIndex(selectedCartItemIndex);
                  setBufferField('price');
                }}
              >
                PRIX (F4)
              </button>
              <button
                className={`px-2 py-1 rounded border-2 ${activeInputMode==='payment'?'bg-cyan-600 text-white border-cyan-700':'bg-gray-50 border-gray-300'}`}
                onClick={()=>{
                  setActiveInputMode('payment');
                  setInputBuffer('');
                  setBufferItemIndex(null);
                  setBufferField('payment');
                }}
              >
                VERSEMENT (F5)
              </button>
            </div>

            {/* Tiered pricing buttons */}
            <div className="flex items-center gap-2 mb-3 text-xs">
              <span className="text-gray-600">Tarif:</span>
              <button
                className={`px-2 py-1 rounded border ${priceTier==='retail'?'bg-emerald-600 text-white border-emerald-700':'bg-white border-gray-300'}`}
                onClick={()=>setPriceTier('retail')}
                title="Prix détail"
              >Détail</button>
              <button
                className={`px-2 py-1 rounded border ${priceTier==='demi'?'bg-emerald-600 text-white border-emerald-700':'bg-white border-gray-300'}`}
                onClick={()=>setPriceTier('demi')}
                title="Demi gros (10% remise)"
              >Demi gros -10%</button>
              <button
                className={`px-2 py-1 rounded border ${priceTier==='gros'?'bg-emerald-600 text-white border-emerald-700':'bg-white border-gray-300'}`}
                onClick={()=>setPriceTier('gros')}
                title="Gros (15% remise)"
              >Gros -15%</button>
              <button
                className={`px-2 py-1 rounded border ${priceTier==='super'?'bg-emerald-600 text-white border-emerald-700':'bg-white border-gray-300'}`}
                onClick={()=>setPriceTier('super')}
                title="Super gros (20% remise)"
              >Super -20%</button>
              <span className="text-gray-500">(لا ينزل تحت سعر الشراء)</span>
            </div>

            <Numpad onInput={handleNumpadInput} onClear={handleNumpadClear} onBackspace={handleNumpadBackspace} />

            {/* Action buttons */}
            <div className="grid grid-cols-3 gap-2 mt-3">
              <button
                onClick={async () => {
                  try {
                    // Load latest sales list once
                    if (prevSales.length === 0) {
                      const list = await fetchSales();
                      // store as-is to preserve ordering (desc by date from backend)
                      setPrevSales(list as any);
                      if (list.length === 0) { toast.error('لا توجد فواتير سابقة'); return; }
                      setPrevIndex(0);
                      const current = list[0];
                      await handleLoadSaleIntoCart(current.id, current.customer_id || null, current.paid || 0);
                      toast.success('تم فتح آخر فاتورة');
                    } else {
                      // move to previous index if possible
                      const nextIndex = prevIndex + 1;
                      if (nextIndex >= prevSales.length) { toast('وصلت إلى أول فاتورة'); return; }
                      setPrevIndex(nextIndex);
                      const current = prevSales[nextIndex];
                      await handleLoadSaleIntoCart(current.id, current.customer_id || null, current.paid || 0);
                      toast.success('تم فتح فاتورة سابقة');
                    }
                  } catch (e) {
                    console.error(e);
                    toast.error('فشل فتح الفاتورة السابقة');
                  }
                }}
                className="h-10 border-2 border-gray-300 rounded hover:bg-gray-50"
                title="العودة إلى الفاتورة السابقة"
              >
                <History className="mx-auto w-5 h-5"/>
              </button>
              <button
                onClick={async () => {
                  try {
                    // Move forward (next) toward the most recent
                    if (prevSales.length === 0) {
                      const list = await fetchSales();
                      if (list.length === 0) { toast.error('لا توجد فواتير'); return; }
                      setPrevSales(list as any);
                      setPrevIndex(0);
                      const current = list[0];
                      await handleLoadSaleIntoCart(current.id, current.customer_id || null, current.paid || 0);
                      toast.success('تم فتح آخر فاتورة');
                      return;
                    }
                    const nextIndex = Math.max(0, prevIndex - 1);
                    setPrevIndex(nextIndex);
                    const current = prevSales[nextIndex];
                    await handleLoadSaleIntoCart(current.id, current.customer_id || null, current.paid || 0);
                    toast.success('تم فتح فاتورة أحدث');
                  } catch (e) {
                    console.error(e);
                    toast.error('فشل فتح الفاتورة');
                  }
                }}
                className="h-10 border-2 border-gray-300 rounded hover:bg-gray-50"
                title="الذهاب إلى الفاتورة التالية"
              >
                <History className="mx-auto w-5 h-5"/>
              </button>
              <button
                onClick={() => setPrinterEnabled((v)=>!v)}
                className={`h-10 border-2 rounded ${printerEnabled? 'bg-green-100 border-green-300 hover:bg-green-200':'bg-gray-50 border-gray-300 hover:bg-gray-100'}`}
                title={printerEnabled? 'إلغاء تفعيل الطابعة':'تفعيل الطابعة'}
              >
                <span className="mx-auto text-sm font-semibold">{printerEnabled? 'الطابعة: مفعلة':'الطابعة: معطلة'}</span>
              </button>
              <button
                onClick={() => {
                  if (cart.length === 0) return toast.error('Le panier est vide');
                  const id = 'S-' + Date.now();
                  const invoice: Invoice = {
                    id,
                    documentType: 'Facture',
                    reference: 'ROKNO.POS',
                    partyName: client || 'Client Inconnu',
                    date: new Date().toISOString(),
                    dueDate: new Date().toISOString(),
                    items: cart.map(it => ({ description: it.variantName ? `${it.name} - ${it.variantName}` : it.name, quantity: it.quantity, unitPrice: it.salePrice })),
                    discount: computedDiscount,
                    tax: 0,
                    total,
                    paid: Math.min(paymentAmount, total),
                    status: 'Payée',
                  } as any;
                  setPreview(invoice);
                }}
                className="h-10 border-2 border-gray-300 rounded hover:bg-gray-50"
                title="Imprimer"
              >
                <Printer className="mx-auto w-5 h-5"/>
              </button>
              <button onClick={holdCart} className="h-10 bg-amber-100 text-amber-800 border-2 border-amber-300 rounded hover:bg-amber-200" title="تعليق الفاتورة"><Pause className="mx-auto w-5 h-5"/></button>
              <div className="col-span-2">
                <div className="h-10 flex items-stretch gap-2">
                  <select
                    className="flex-1 border-2 border-gray-300 rounded px-2 text-sm"
                    value={selectedHeldId}
                    onChange={(e)=>setSelectedHeldId(e.target.value)}
                    disabled={heldCarts.length===0}
                    title="اختر فاتورة معلقة"
                  >
                    <option value="">الفواتير المعلقة ({heldCarts.length})</option>
                    {heldCarts.map(h => (
                      <option key={h.id} value={h.id}>{h.id} - {h.at}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      // إذا لم يحدد المستخدم فاتورة، نأخذ الأولى تلقائياً لتحسين التجربة
                      const idToResume = selectedHeldId || heldCarts[0]?.id;
                      if (idToResume) {
                        resumeHeld(idToResume);
                        setSelectedHeldId('');
                      }
                    }}
                    disabled={heldCarts.length===0}
                    className={`px-3 h-10 flex items-center gap-1 border-2 rounded ${heldCarts.length>0 ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700' : 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'}`}
                    title="استرجاع الفاتورة المعلقة"
                  >
                    <Play className="w-5 h-5"/>
                    <span className="text-sm font-semibold">استرجاع</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Validate / Clear moved under TOTAL */}

            {/* Payment */}
            <div className="mt-3">
              <label className="text-xs text-gray-600">Paiement</label>
              <input value={paymentAmount} onChange={e=>setPaymentAmount(parseFloat(e.target.value)||0)} type="number" className="w-full h-10 border-2 border-gray-300 rounded px-2 text-right font-semibold"/>
              <div className="text-xs text-gray-500 mt-1">Client
                <select value={client} onChange={e=>setClient(e.target.value)} className="ml-2 h-7 px-2 border-2 border-gray-300 rounded">
                  <option>Client Comptoir</option>
                  <option>Client Fidèle</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default POSScreen;
