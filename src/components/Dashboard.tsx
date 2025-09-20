import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertTriangle, Timer, Calendar, Filter } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import toast from 'react-hot-toast';
import { fetchStatisticsPurchases, fetchStatisticsSales, fetchDebts } from '../lib/api';
import { SALES_REPS } from '../config/salesReps';
import { useProductCatalog } from '../context/ProductCatalogContext';
import { useI18n } from '../context/I18nContext';

// Types
interface DashboardProps { setActiveModule?: (m: string) => void }
interface SeriesPoint { date: string; sales: number; purchases: number }
interface PiePoint { name: string; value: number; color: string }

// Helpers
const formatDA = (v: number) => `${Math.round(v).toLocaleString('fr-DZ')} DA`;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const sameDay = (a: Date, b: Date) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
const sameMonth = (a: Date, b: Date) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth();
const sameYear = (a: Date, b: Date) => a.getFullYear()===b.getFullYear();

// Stable pseudo-random for nice, smart-looking targets per rep (deterministic by month)
function seeded(name: string, seed: string) {
  let h = 0;
  const s = name + '|' + seed;
  for (let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) >>> 0;
  return (h % 10000) / 10000; // 0..1
}

const Dashboard: React.FC<DashboardProps> = ({ setActiveModule }) => {
  const { products } = useProductCatalog();
  const { t } = useI18n();

  // Filters and computed datasets
  const [period, setPeriod] = useState<'month'|'year'>('month');
  const [chartMonthSeries, setChartMonthSeries] = useState<SeriesPoint[]>([]);
  const [chartYearSeries, setChartYearSeries] = useState<SeriesPoint[]>([]);
  const chartData = period === 'month' ? chartMonthSeries : chartYearSeries;

  // KPIs
  const [todaySales, setTodaySales] = useState(0);
  const [monthSales, setMonthSales] = useState(0);
  const [monthPurchases, setMonthPurchases] = useState(0);
  const [yearSales, setYearSales] = useState(0);
  const [lateDebts, setLateDebts] = useState(0);

  // Distributions
  const [statusPieMonth, setStatusPieMonth] = useState<PiePoint[]>([]);
  const [statusPieYear, setStatusPieYear] = useState<PiePoint[]>([]);
  const statusPie = period === 'month' ? statusPieMonth : statusPieYear;

  // Category distribution from catalog (kept)
  const [categoryData, setCategoryData] = useState<PiePoint[]>([]);

  // Fake but smart targets per rep (visual only) — now configurable via SALES_REPS
  const reps = SALES_REPS.length ? SALES_REPS.map(r => r.name) : [];
  const now = new Date();
  const monthSeed = monthKey(now);
  const repTargets = useMemo(() => {
    // Base target: around current month sales (if we have it) with 10–40% uplift
    const base = Math.max(1, monthSales || 1);
    return reps.map((name, i) => {
      const f = seeded(name, monthSeed); // 0..1 deterministic
      const target = base * (1.1 + f * 0.4) / reps.length; // distribute per rep
      const achievedPct = 80 + Math.round(f * 50); // 80%..130% for nice visuals
      return { name, target, achievedPct };
    });
  }, [reps, monthSales, monthSeed]);

  // Alerts derived from product stock/expiry (kept but limited)
  const alerts = useMemo(() => {
    const arr: { type: 'warning'|'error'|'success'|'info'; message: string; icon: any }[] = [];
    const nowD = new Date();
    const soon = new Date();
    soon.setDate(soon.getDate() + 30);
    for (const p of products) {
      const min = Number(p.minStock || (p as any).min_stock || 0);
      const stock = Number(p.stock || 0);
      if (min && stock <= min) arr.push({ type: 'warning', message: `${p.name}: stock faible (${stock}/${min})`, icon: AlertTriangle });
      const exp = (p as any).expiryDate || (p as any).expiry_date;
      if (exp) {
        const d = new Date(exp as any);
        if (!isNaN(d.getTime())) {
          if (d < nowD) arr.push({ type: 'error', message: `${p.name}: expiré`, icon: AlertTriangle });
          else if (d <= soon) arr.push({ type: 'info', message: `${p.name}: expire bientôt`, icon: Timer });
        }
      }
    }
    return arr.slice(0, 6);
  }, [products]);

  // Load backend data
  useEffect(() => {
    (async () => {
      try {
        const nowD = new Date();
        // Fetch a wider window so charts have full 30 days and 12 months of data
        // from12 = first day of the month 11 months ago; to = today
        const firstOfMonth11Ago = new Date(nowD.getFullYear(), nowD.getMonth() - 11, 1);
        const from = `${firstOfMonth11Ago.getFullYear()}-${String(firstOfMonth11Ago.getMonth()+1).padStart(2,'0')}-${String(firstOfMonth11Ago.getDate()).padStart(2,'0')}`;
        const to = `${nowD.getFullYear()}-${String(nowD.getMonth()+1).padStart(2,'0')}-${String(nowD.getDate()).padStart(2,'0')}`;

        const [purchases, sales, debts] = await Promise.all([
          fetchStatisticsPurchases(from, to),
          fetchStatisticsSales(from, to),
          fetchDebts().catch(() => []) as any,
        ]);

        // KPIs
        let _todaySales = 0, _monthSales = 0, _yearSales = 0, _monthPurchases = 0;

        // Prepare maps for series
        const dayMap = new Map<string, { sales: number; purchases: number }>();
        // last 30 days keys
        for (let i = 29; i >= 0; i--) {
          const d = new Date(nowD);
          d.setDate(d.getDate() - i);
          dayMap.set(dayKey(d), { sales: 0, purchases: 0 });
        }

        const monthMap = new Map<string, { sales: number; purchases: number }>();
        // last 12 months keys
        for (let i = 11; i >= 0; i--) {
          const d = new Date(nowD);
          d.setMonth(d.getMonth() - i);
          monthMap.set(monthKey(d), { sales: 0, purchases: 0 });
        }

        // Status pies counters
        const statusMonth: Record<'paid'|'partial'|'pending', number> = { paid: 0, partial: 0, pending: 0 };
        const statusYear: Record<'paid'|'partial'|'pending', number> = { paid: 0, partial: 0, pending: 0 };

        // Purchases pass
        for (const pr of purchases) {
          const d = new Date(pr.date || Date.now());
          const dk = dayKey(d);
          const mk = monthKey(d);
          if (dayMap.has(dk)) dayMap.get(dk)!.purchases += Number(pr.total || 0);
          if (monthMap.has(mk)) monthMap.get(mk)!.purchases += Number(pr.total || 0);
          if (sameMonth(d, nowD)) _monthPurchases += Number(pr.total || 0);
        }

        // Sales pass
        for (const s of sales) {
          const d = new Date(s.date || Date.now());
          const dk = dayKey(d);
          const mk = monthKey(d);
          if (dayMap.has(dk)) dayMap.get(dk)!.sales += Number(s.total || 0);
          if (monthMap.has(mk)) monthMap.get(mk)!.sales += Number(s.total || 0);
          if (sameDay(d, nowD)) _todaySales += Number(s.total || 0);
          if (sameMonth(d, nowD)) _monthSales += Number(s.total || 0);
          if (sameYear(d, nowD)) _yearSales += Number(s.total || 0);

          // Status pies
          const st = (s.status as any) as 'paid'|'partial'|'pending';
          if (sameMonth(d, nowD)) statusMonth[st] = (statusMonth[st] || 0) + 1;
          if (sameYear(d, nowD)) statusYear[st] = (statusYear[st] || 0) + 1;
        }

        setTodaySales(_todaySales);
        setMonthSales(_monthSales);
        setMonthPurchases(_monthPurchases);
        setYearSales(_yearSales);

        // Build series arrays
        setChartMonthSeries(Array.from(dayMap.entries()).map(([k, v]) => ({ date: k, sales: v.sales, purchases: v.purchases })));
        setChartYearSeries(Array.from(monthMap.entries()).map(([k, v]) => ({ date: k, sales: v.sales, purchases: v.purchases })));

        // Build pies
        const colors = { paid: '#00C49F', partial: '#FFBB28', pending: '#FF8042' };
        setStatusPieMonth([
          { name: 'Payée', value: statusMonth.paid, color: colors.paid },
          { name: 'Partielle', value: statusMonth.partial, color: colors.partial },
          { name: 'En attente', value: statusMonth.pending, color: colors.pending },
        ]);
        setStatusPieYear([
          { name: 'Payée', value: statusYear.paid, color: colors.paid },
          { name: 'Partielle', value: statusYear.partial, color: colors.partial },
          { name: 'En attente', value: statusYear.pending, color: colors.pending },
        ]);

        // Debts (activities in sales)
        try {
          const enRetard = Array.isArray(debts) ? debts.filter((d: any) => d.status === 'En retard').length : 0;
          setLateDebts(enRetard);
        } catch {}
      } catch (e) {
        console.error(e);
        toast.error("Échec du chargement des données du tableau de bord");
      }
    })();
  }, []);

  // Category distribution from products
  useEffect(() => {
    try {
      const byCat = new Map<string, number>();
      for (const p of products) {
        const key = ((p as any).category || 'Autre') as string;
        byCat.set(key, (byCat.get(key) || 0) + Number((p as any).stock || 0));
      }
      const palette = ['#8884d8','#82ca9d','#ffc658','#ff8042','#00C49F','#0088FE'];
      const catData = Array.from(byCat.entries()).map(([name, value], i) => ({ name, value, color: palette[i % palette.length] }));
      setCategoryData(catData);
    } catch (e) { console.error(e); }
  }, [products]);

  // Stats cards to display (in DA and counts)
  const stats = [
    { title: 'Ventes aujourd\'hui', value: formatDA(todaySales), trend: 'up' as const, change: '', color: 'green' },
    { title: 'Ventes (mois)', value: formatDA(monthSales), trend: 'up' as const, change: '', color: 'blue' },
    { title: 'Achats (mois)', value: formatDA(monthPurchases), trend: 'down' as const, change: '', color: 'purple' },
    { title: 'Activités en ventes', value: String(lateDebts), trend: 'up' as const, change: 'En retard', color: 'orange' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Onglets supérieurs + barre comme dans la capture */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {['Status','Marketing','Sales','Requests'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                if (!setActiveModule) return;
                if (tab === 'Status') setActiveModule('dashboard');
                if (tab === 'Marketing') setActiveModule('reports');
                if (tab === 'Sales') setActiveModule('sales');
                if (tab === 'Requests') setActiveModule('orders');
              }}
              className={`px-3 py-1 rounded-full border text-sm ${tab==='Status' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-white text-gray-700 border-gray-200'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex-1 mx-4">
          <input
            className="w-full max-w-xl rounded-full border px-4 py-2 text-sm"
            placeholder="Chiffres clés pour l’équipe commerciale"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 hidden md:inline">Période:</span>
          <button className={`px-3 py-1 rounded-full border text-sm ${period==='month'?'bg-gray-900 text-white border-gray-900':'bg-white'}`} onClick={() => setPeriod('month')}>Mois</button>
          <button className={`px-3 py-1 rounded-full border text-sm ${period==='year'?'bg-gray-900 text-white border-gray-900':'bg-white'}`} onClick={() => setPeriod('year')}>Année</button>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                stat.color === 'green' ? 'bg-green-100' :
                stat.color === 'blue' ? 'bg-blue-100' :
                stat.color === 'purple' ? 'bg-purple-100' : 'bg-orange-100'
              }`}>
                {stat.trend === 'up' ? <TrendingUp className="w-6 h-6 text-gray-700" /> : <TrendingDown className="w-6 h-6 text-gray-700" />}
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Row 1: Chart + Status Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white p-6 rounded-lg shadow-sm border"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">{period==='month' ? 'Ventes/Achats (30 jours)' : 'Ventes/Achats (12 mois)'}</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(v:any)=>[formatDA(Number(v)), '']} />
              <Area type="monotone" dataKey="sales" name="Ventes" stackId="1" stroke="#0EA5A4" fill="#0EA5A4" fillOpacity={0.3} />
              <Area type="monotone" dataKey="purchases" name="Achats" stackId="1" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white p-6 rounded-lg shadow-sm border"
        >
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Ventes gagnées par statut</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={statusPie} cx="50%" cy="50%" labelLine={false} outerRadius={90} dataKey="value"
                   label={({ name, value }) => `${name} ${value}`}> 
                {statusPie.map((entry, index) => (
                  <Cell key={`cell-st-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Row 2: Reps targets (visual) + Categories + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top sales reps against target (matches card look) */}
        {reps.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white p-6 rounded-lg shadow-sm border"
          >
            <h3 className="text-base font-semibold text-gray-800 mb-4">Top sales reps against target</h3>
            <div className="space-y-3">
              {repTargets.map((r) => (
                <div key={r.name} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-700 flex items-center justify-center">{r.name.charAt(0)}</div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{r.name}</p>
                      <p className="text-[11px] text-gray-500">Objectif: {formatDA(r.target)}</p>
                    </div>
                  </div>
                  <div className="text-emerald-700 font-bold">{r.achievedPct}%</div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white p-6 rounded-lg shadow-sm border"
        >
          <h3 className="text-base font-semibold text-gray-800 mb-4">Won sales by reason</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={statusPie} cx="50%" cy="50%" labelLine={false} outerRadius={80} dataKey="value"
                   label={({ name, value }) => `${name} ${value}`}> 
                {statusPie.map((entry, index) => (
                  <Cell key={`cell-cat-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-white p-6 rounded-lg shadow-sm border"
        >
          <h3 className="text-base font-semibold text-gray-800 mb-4">Alertes</h3>
          <div className="space-y-3">
            {alerts.map((alert, index) => {
              const Icon = alert.icon;
              return (
                <div key={index} className={`flex items-center gap-3 p-3 rounded-lg ${
                  alert.type === 'warning' ? 'bg-yellow-50 border border-yellow-200' :
                  alert.type === 'error' ? 'bg-red-50 border border-red-200' :
                  alert.type === 'success' ? 'bg-green-50 border border-green-200' :
                  'bg-blue-50 border border-blue-200'
                }`}>
                  <Icon className={`w-5 h-5 ${
                    alert.type === 'warning' ? 'text-yellow-600' :
                    alert.type === 'error' ? 'text-red-600' :
                    alert.type === 'success' ? 'text-green-600' :
                    'text-blue-600'
                  }`} />
                  <span className="text-sm text-gray-700">{alert.message}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
