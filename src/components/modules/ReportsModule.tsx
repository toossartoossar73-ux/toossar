import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  BarChart2,
  DollarSign,
  Package,
  Users,
  TrendingUp,
  Filter,
  Download,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { exportToCSV } from '../../lib/export';
import { exportOneToExcel, exportMultiToExcel } from '../../lib/exportExcel';
import { fetchSales, fetchPurchases, fetchDebts } from '../../lib/api';
import { Product, Sale } from '../../types';
import { useProductCatalog } from '../../context/ProductCatalogContext';

// --- Helpers
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const groupByDaySum = (rows: { date: string; amount: number }[]) => {
  const map = new Map<string, number>();
  for (const r of rows) {
    const key = startOfDay(new Date(r.date)).toISOString().slice(0, 10);
    map.set(key, (map.get(key) || 0) + r.amount);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, total]) => ({ date, total }));
};

const currency = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'DZD' });

// --- UI bits
const StatCard: React.FC<{ title: string; value: string; sub?: string; icon: React.ElementType; color: string }>
  = ({ title, value, sub, icon: Icon, color }) => (
  <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border shadow-sm flex items-center gap-4">
    <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${color}`}>
      <Icon className="w-6 h-6" />
    </div>
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{title}</p>
      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

const ReportCard: React.FC<{
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  onExport: () => void;
}> = ({ title, description, icon: Icon, color, onExport }) => (
  <motion.div
    whileHover={{ y: -5, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)' }}
    className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border"
  >
    <div className="flex items-start space-x-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{description}</p>
      </div>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button
        onClick={onExport}
        className="w-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-semibold py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
      >
        <Download className="w-4 h-4" /> CSV
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          const evt = new CustomEvent('export-excel', { detail: { title } });
          window.dispatchEvent(evt);
        }}
        className="w-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-200 font-semibold py-2 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors flex items-center justify-center gap-2"
      >
        <Download className="w-4 h-4" /> Excel
      </button>
    </div>
  </motion.div>
);

// --- Main Module
const ReportsModule: React.FC = () => {
  // Date range filter (last 30 days by default)
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  // Products from catalog (seeded in context) or fallback to generated
  const { products: catalogProducts } = useProductCatalog();
  const products: Product[] = useMemo(() => {
    return (catalogProducts && catalogProducts.length > 0) ? catalogProducts : [];
  }, [catalogProducts]);

  // Datasets from API
  const [sales, setSales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [debts, setDebts] = useState<any[]>([]);
  // Optionally add payments, stockMovements later when endpoints exist
  const customers: any[] = [];
  const suppliers: any[] = [];
  const stockMovements: any[] = [];
  const cashTransactions: any[] = [];
  const payments: any[] = [];

  React.useEffect(() => {
    (async () => {
      try {
        const [sls, prs, dbs] = await Promise.all([
          fetchSales(),
          fetchPurchases(),
          fetchDebts(),
        ]);
        setSales(sls || []);
        setPurchases(prs || []);
        setDebts(dbs || []);
      } catch (e) {
        console.error('Failed to load reports datasets', e);
      }
    })();
  }, []);

  const start = useMemo(() => new Date(startDate + 'T00:00:00'), [startDate]);
  const end = useMemo(() => new Date(endDate + 'T23:59:59'), [endDate]);

  const withinRange = (iso: string) => {
    const d = new Date(iso);
    return d >= start && d <= end;
  };

  // Filtered datasets by date
  const fSales = useMemo(() => sales.filter(s => withinRange(s.date)), [sales, start, end]);
  const fPurchases = useMemo(() => purchases.filter(p => withinRange(p.date)), [purchases, start, end]);
  const fStock = useMemo(() => stockMovements.filter(m => withinRange(m.date)), [stockMovements, start, end]);
  const fCash = useMemo(() => cashTransactions.filter(t => withinRange(t.date)), [cashTransactions, start, end]);
  const fDebts = useMemo(() => debts, [debts]); // Debts are static here
  const fPayments = useMemo(() => payments.filter(p => withinRange(p.date)), [payments, start, end]);

  // KPIs
  const kpis = useMemo(() => {
    const salesTotal = fSales.reduce((sum, s: any) => sum + Number(s.total || 0), 0);
    const purchasesTotal = fPurchases.reduce((sum, p: any) => sum + Number(p.total || 0), 0);
    // Without item-level costs from API, set COGS to 0; margin equals salesTotal
    const cogs = 0;
    const margin = salesTotal - cogs;
    const avgTicket = fSales.length ? salesTotal / fSales.length : 0;
    return {
      salesTotal, purchasesTotal, margin, avgTicket, salesCount: fSales.length,
    };
  }, [fSales, fPurchases]);

  // Charts data
  const salesTrend = useMemo(() => groupByDaySum(fSales.map(s => ({ date: s.date, amount: s.total }))), [fSales]);

  const topProducts = useMemo(() => {
    // API sales list has no item breakdown; compute from available fields when present
    return [] as { name: string; qty: number }[];
  }, [fSales]);

  const paymentsBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of fPayments) map.set(p.method, (map.get(p.method) || 0) + p.amount);
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [fPayments]);

  const revVsPurchases = useMemo(() => {
    const salesByDay = groupByDaySum(fSales.map(s => ({ date: s.date, amount: s.total })));
    const purchasesByDay = groupByDaySum(fPurchases.map(p => ({ date: p.date, amount: p.total })));
    const allDays = Array.from(new Set([...salesByDay.map(d => d.date), ...purchasesByDay.map(d => d.date)])).sort();
    return allDays.map(d => ({
      date: d,
      ventes: salesByDay.find(x => x.date === d)?.total || 0,
      achats: purchasesByDay.find(x => x.date === d)?.total || 0,
    }));
  }, [fSales, fPurchases]);

  // Reports Exporters
  type ReportKey = 'sales' | 'purchases' | 'profit' | 'stock' | 'customers' | 'suppliers' | 'cash' | 'taxes';

  const getReportData = (key: ReportKey) => {
    switch (key) {
      case 'sales':
        return fSales.map((s: any) => ({
          id: s.id,
          date: formatDate(s.date || new Date().toISOString()),
          client: s.customer?.name || 'Client',
          articles: Array.isArray(s.items) ? s.items.length : 0,
          total: Number(s.total || 0),
          paye: Number(s.paid || 0),
          statut: s.status,
        }));
      case 'purchases':
        return fPurchases.map((p: any) => ({
          id: p.id,
          date: formatDate(p.date || new Date().toISOString()),
          fournisseur: p.supplier_id || p.supplierId || 'Fournisseur',
          lignes: Array.isArray(p.items) ? p.items.length : 0,
          total: Number(p.total || 0),
          paye: Number(p.paid || 0),
          statut: p.status,
        }));
      case 'profit': {
        const rows: Array<{ id: string; date: string; client: string; chiffre: number; cout: number; marge: number; taux: string }> = [];
        for (const s of fSales as any[]) {
          const chiffre = Number(s.total || 0);
          const cout = 0; // Pas de détail coût côté API
          const marge = chiffre - cout;
          rows.push({
            id: s.id,
            date: formatDate(s.date || new Date().toISOString()),
            client: s.customer?.name || 'Client',
            chiffre,
            cout,
            marge,
            taux: chiffre ? ((marge / chiffre) * 100).toFixed(1) + '%' : '0%'
          });
        }
        return rows;
      }
      case 'stock':
        return products.map(p => ({
          id: p.id,
          produit: p.name,
          categorie: p.category,
          stock: p.stock,
          minimum: p.minStock,
          valeur_achat: p.stock * p.purchasePrice,
          valeur_vente: p.stock * p.salePrice,
        }));
      case 'customers': {
        const map = new Map<string, { id: string; name: string; commandes: number; total: number }>();
        for (const s of fSales) {
          const cur = map.get(s.customer.id) || { id: s.customer.id, name: s.customer.name, commandes: 0, total: 0 };
          cur.commandes += 1;
          cur.total += s.total;
          map.set(s.customer.id, cur);
        }
        return [...map.values()].sort((a, b) => b.total - a.total);
      }
      case 'suppliers': {
        const map = new Map<string, { id: string; name: string; commandes: number; total: number }>();
        for (const p of fPurchases) {
          const name = suppliers.find(s => s.id === p.supplierId)?.name || p.supplierId;
          const cur = map.get(p.supplierId) || { id: p.supplierId, name, commandes: 0, total: 0 };
          cur.commandes += 1;
          cur.total += p.total;
          map.set(p.supplierId, cur);
        }
        return [...map.values()].sort((a, b) => b.total - a.total);
      }
      case 'cash':
        return fCash.map(t => ({
          id: t.id,
          date: formatDate(t.date),
          type: t.type,
          categorie: t.category,
          description: t.description,
          montant: t.amount,
          reference: t.reference,
        }));
      case 'taxes': {
        // Approximate: 18% TVA on sales totals by day
        const daily = groupByDaySum(fSales.map(s => ({ date: s.date, amount: s.total })));
        return daily.map(d => ({ date: d.date, tva: +(d.total * 0.18).toFixed(2) }));
      }
    }
  };

  const handleExport = (key: ReportKey, filename: string) => {
    const data = getReportData(key) as any[];
    if (!data || data.length === 0) return;
    exportToCSV(data, filename);
  };

  const handleExportExcel = (title: string) => {
    const def = reports.find(r => r.title === title);
    if (!def) return;
    const rows = getReportData(def.key) as any[];
    if (!rows || rows.length === 0) return;
    exportOneToExcel(rows, `${def.title.replace(/\s+/g, '_')}_${startDate}_au_${endDate}.xlsx`, def.title);
  };

  // Global Excel (all tabs)
  const handleExportAllExcel = () => {
    const datasets = reports.map(r => ({ name: r.title, rows: (getReportData(r.key) as any[]) || [] }));
    exportMultiToExcel(datasets, `Rapports_Complets_${startDate}_au_${endDate}.xlsx`);
  };

  const reports = [
    { key: 'sales' as ReportKey, title: 'Rapport des Ventes', description: 'Analyse des ventes par période, client et produit.', icon: TrendingUp, color: 'bg-green-500' },
    { key: 'purchases' as ReportKey, title: 'Rapport des Achats', description: 'Suivi des achats par fournisseur et période.', icon: Package, color: 'bg-purple-500' },
    { key: 'profit' as ReportKey, title: 'Analyse des Bénéfices', description: 'Marge par vente et taux de profit.', icon: DollarSign, color: 'bg-yellow-500' },
    { key: 'stock' as ReportKey, title: 'Rapport de Stock', description: 'Valorisation et seuils des stocks.', icon: BarChart2, color: 'bg-blue-500' },
    { key: 'customers' as ReportKey, title: 'Rapport Clients', description: 'Top clients et habitudes d’achat.', icon: Users, color: 'bg-orange-500' },
    { key: 'suppliers' as ReportKey, title: 'Rapport Fournisseurs', description: 'Volumes et dépenses par fournisseur.', icon: Users, color: 'bg-teal-500' },
    { key: 'cash' as ReportKey, title: 'Journal de Caisse', description: 'Historique des encaissements/décaissements.', icon: FileText, color: 'bg-red-500' },
    { key: 'taxes' as ReportKey, title: 'Rapport sur les Taxes', description: 'Résumé TVA estimatif par jour.', icon: FileText, color: 'bg-indigo-500' },
  ];

  const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6', '#EC4899', '#22C55E'];

  // Excel export listener for per-card Excel button
  React.useEffect(() => {
    const handler = (e: any) => handleExportExcel(e.detail.title);
    window.addEventListener('export-excel' as any, handler);
    return () => window.removeEventListener('export-excel' as any, handler);
  }, [startDate, endDate, products]);

  return (
    <div className="p-6 space-y-6 print:p-0 print:space-y-3 printable-area">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3 print:gap-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Rapports & Statistiques</h2>
            <p className="text-gray-600 dark:text-gray-400">Obtenez des insights détaillés sur la performance</p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleExportAllExcel} className="inline-flex items-center gap-2 bg-emerald-600 text-white border px-3 py-2 rounded-lg hover:bg-emerald-700">
              <Download className="w-4 h-4" /> Excel (Tout)
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 bg-white dark:bg-gray-900 border px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 print:hidden">
              <Printer className="w-4 h-4" /> Imprimer PDF
            </button>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300"><Filter className="w-4 h-4" /> Filtres</div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-500">Du</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="border rounded-md px-2 py-1 text-sm dark:bg-gray-800 dark:border-gray-700" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-500">Au</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="border rounded-md px-2 py-1 text-sm dark:bg-gray-800 dark:border-gray-700" />
          </div>
        </div>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Ventes (période)" value={currency(kpis.salesTotal)} sub={`${kpis.salesCount} transactions`} icon={TrendingUp} color="bg-emerald-500" />
        <StatCard title="Achats (période)" value={currency(kpis.purchasesTotal)} icon={Package} color="bg-violet-500" />
        <StatCard title="Marge brute" value={currency(kpis.margin)} icon={DollarSign} color="bg-amber-500" />
        <StatCard title="Ticket moyen" value={currency(kpis.avgTicket)} icon={BarChart2} color="bg-sky-500" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 col-span-2">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Tendance des ventes</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString('fr-FR', { month: '2-digit', day: '2-digit' })} />
                <YAxis tickFormatter={(v) => (v / 1000).toFixed(0) + 'k'} />
                <Tooltip formatter={(v: any) => currency(Number(v))} labelFormatter={(d) => new Date(d).toLocaleDateString('fr-FR')} />
                <Line type="monotone" dataKey="total" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 border rounded-xl p-4">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Top produits (quantité)</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="qty" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1 max-h-24 overflow-y-auto">
            {topProducts.map((p) => (
              <div key={p.name} className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                <span className="truncate mr-2">{p.name}</span>
                <span className="font-semibold">{p.qty}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 border rounded-xl p-4">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Répartition des paiements</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentsBreakdown} dataKey="value" nameKey="name" outerRadius={90}>
                  {paymentsBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip formatter={(v: any) => currency(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 border rounded-xl p-4 col-span-2">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Ventes vs Achats</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revVsPurchases}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString('fr-FR', { month: '2-digit', day: '2-digit' })} />
                <YAxis tickFormatter={(v) => (v / 1000).toFixed(0) + 'k'} />
                <Tooltip formatter={(v: any) => currency(Number(v))} labelFormatter={(d) => new Date(d).toLocaleDateString('fr-FR')} />
                <Area type="monotone" dataKey="ventes" stroke="#10B981" fill="#10B98122" />
                <Area type="monotone" dataKey="achats" stroke="#3B82F6" fill="#3B82F622" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Reports list with export */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3">Rapports détaillés</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((r, i) => (
            <ReportCard
              key={r.key}
              title={r.title}
              description={r.description}
              icon={r.icon}
              color={r.color}
              onExport={() => handleExport(r.key, `${r.title.replace(/\s+/g, '_')}_${startDate}_au_${endDate}.csv`)}
            />
          ))}
        </div>
      </div>

      {/* Small note */}
      <p className="text-xs text-gray-400 print:hidden">Astuce: استخدم المرشحات بالأعلى لاستخراج التقارير للفترة المطلوبة، ثم اضغط Exporter CSV/Excel أو Imprimer PDF.</p>
    </div>
  );
};

export default ReportsModule;
