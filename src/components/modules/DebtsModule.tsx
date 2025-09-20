import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Users,
  Truck,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  FileText,
  Download,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Debt } from '../../types';
import { fetchDebts } from '../../lib/api';

// Helpers
const fmtDA = (n: number) => `${n.toLocaleString('fr-FR')} DA`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const daysBetween = (a: Date, b: Date) => Math.ceil((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));

const computeStatus = (d: Debt): Debt['status'] => {
  const amt = d.amount;
  if (amt <= 0) return 'Payée';
  const due = new Date(d.dueDate);
  const now = new Date();
  return due < now ? 'En retard' : 'En cours';
};

const controlBase = 'h-10 px-3 border-2 border-gray-200 rounded text-sm';

const DebtsModule: React.FC = () => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [activeTab, setActiveTab] = useState<'Client' | 'Fournisseur'>('Client');

  // Load debts from backend
  useEffect(() => {
    (async () => {
      try {
        const api = await fetchDebts();
        const mapped: Debt[] = api.map(d => ({
          id: d.id,
          partyName: d.party_name,
          partyType: d.party_type as any,
          amount: Number(d.amount || 0),
          dueDate: d.due_date,
          issueDate: d.issue_date,
          status: d.status as any,
          reference: d.reference || '',
        }));
        setDebts(mapped);
      } catch (e) {
        console.error(e);
        toast.error('Échec du chargement des dettes');
      }
    })();
  }, []);

  // Filters & sorting
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tous' | 'En cours' | 'En retard' | 'Payée'>('Tous');
  const [sortField, setSortField] = useState<'amount' | 'dueDate' | 'issueDate' | 'partyName'>('dueDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [minAmount, setMinAmount] = useState<number | ''>('');
  const [maxAmount, setMaxAmount] = useState<number | ''>('');
  const [issueFrom, setIssueFrom] = useState('');
  const [issueTo, setIssueTo] = useState('');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Payment modal
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'single' | 'bulk'>('single');
  const [currentDebtId, setCurrentDebtId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payDate, setPayDate] = useState<string>(todayISO());
  const [payMethod, setPayMethod] = useState<'Espèce' | 'Chèque' | 'Virement Bancaire' | 'Carte de Crédit'>('Espèce');
  const [payNotes, setPayNotes] = useState('');

  const openSinglePayment = (id: string, suggested?: number) => {
    setPaymentMode('single');
    setCurrentDebtId(id);
    const d = debts.find(x => x.id === id);
    setPayAmount(suggested ?? Math.max(0, (d?.amount || 0)));
    setPayDate(todayISO());
    setPayMethod('Espèce');
    setPayNotes('');
    setPaymentOpen(true);
  };

  const openBulkPayment = () => {
    setPaymentMode('bulk');
    setCurrentDebtId(null);
    setPayAmount(0);
    setPayDate(todayISO());
    setPayMethod('Espèce');
    setPayNotes('');
    setPaymentOpen(true);
  };

  const applyPayment = (ids: string[], amount: number) => {
    if (amount <= 0) return;
    setDebts(prev => prev.map(d => {
      if (!ids.includes(d.id)) return d;
      const remaining = Math.max(0, d.amount - amount);
      const next: Debt = { ...d, amount: remaining };
      (next as any).status = computeStatus(next);
      return next;
    }));
    setSelectedIds(new Set());
  };

  const markSelectedAsPaid = () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setDebts(prev => prev.map(d => ids.includes(d.id) ? ({ ...d, amount: 0, status: 'Payée' }) : d));
    setSelectedIds(new Set());
  };

  // Base list by tab
  const tabDebts = useMemo(() => debts.filter(d => d.partyType === activeTab), [debts, activeTab]);

  // Filtering
  const filteredDebts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tabDebts
      .filter(d => statusFilter === 'Tous' ? true : computeStatus(d) === statusFilter)
      .filter(d => !q || d.partyName.toLowerCase().includes(q) || d.reference.toLowerCase().includes(q))
      .filter(d => (minAmount === '' ? true : d.amount >= (minAmount as number)))
      .filter(d => (maxAmount === '' ? true : d.amount <= (maxAmount as number)))
      .filter(d => issueFrom ? new Date(d.issueDate) >= new Date(issueFrom) : true)
      .filter(d => issueTo ? new Date(d.issueDate) <= new Date(issueTo) : true)
      .filter(d => dueFrom ? new Date(d.dueDate) >= new Date(dueFrom) : true)
      .filter(d => dueTo ? new Date(d.dueDate) <= new Date(dueTo) : true);
  }, [tabDebts, query, statusFilter, minAmount, maxAmount, issueFrom, issueTo, dueFrom, dueTo]);

  // Sorting
  const sortedDebts = useMemo(() => {
    const arr = [...filteredDebts];
    arr.sort((a, b) => {
      let va: number | string = '';
      let vb: number | string = '';
      switch (sortField) {
        case 'amount': va = a.amount; vb = b.amount; break;
        case 'dueDate': va = new Date(a.dueDate).getTime(); vb = new Date(b.dueDate).getTime(); break;
        case 'issueDate': va = new Date(a.issueDate).getTime(); vb = new Date(b.issueDate).getTime(); break;
        case 'partyName': va = a.partyName.toLowerCase(); vb = b.partyName.toLowerCase(); break;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filteredDebts, sortField, sortDir]);

  // KPIs
  const totalDebt = useMemo(() => sortedDebts.filter(d => computeStatus(d) !== 'Payée').reduce((s, d) => s + d.amount, 0), [sortedDebts]);
  const overdueDebt = useMemo(() => {
    const now = new Date();
    return sortedDebts.filter(d => d.amount > 0 && new Date(d.dueDate) < now).reduce((s, d) => s + d.amount, 0);
  }, [sortedDebts]);

  // Aging buckets (0-30, 31-60, 61-90, 90+)
  const aging = useMemo(() => {
    const now = new Date();
    const res = { b0_30: 0, b31_60: 0, b61_90: 0, b90p: 0 };
    for (const d of sortedDebts) {
      if (d.amount <= 0) continue;
      const due = new Date(d.dueDate);
      const dd = daysBetween(now, due);
      if (dd <= 0) continue;
      if (dd <= 30) res.b0_30 += d.amount;
      else if (dd <= 60) res.b31_60 += d.amount;
      else if (dd <= 90) res.b61_90 += d.amount;
      else res.b90p += d.amount;
    }
    return res;
  }, [sortedDebts]);

  const allVisibleSelected = sortedDebts.length > 0 && sortedDebts.every(d => selectedIds.has(d.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const d of sortedDebts) next.delete(d.id);
      } else {
        for (const d of sortedDebts) next.add(d.id);
      }
      return next;
    });
  };

  const exportCSV = () => {
    const header = ['Type', 'Nom', 'Référence', 'Montant', "Date d'émission", "Date d'échéance", 'Statut', 'Jours de retard'];
    const now = new Date();
    const rows = sortedDebts.map(d => {
      const status = computeStatus(d);
      const due = new Date(d.dueDate);
      const daysLate = d.amount > 0 && due < now ? daysBetween(now, due) : 0;
      return [
        d.partyType,
        d.partyName,
        d.reference,
        d.amount.toString().replace('.', ','),
        new Date(d.issueDate).toLocaleDateString('fr-FR'),
        new Date(d.dueDate).toLocaleDateString('fr-FR'),
        status,
        daysLate,
      ];
    });
    const csv = [header, ...rows].map(r => r.map(String).map(v => v.includes(',') ? `"${v}"` : v).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debts_${activeTab.toLowerCase()}_${todayISO()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusInfo = (status: Debt['status']) => {
    switch (status) {
      case 'En cours': return { color: 'bg-blue-100 text-blue-800', icon: <Clock className="w-3 h-3" /> };
      case 'En retard': return { color: 'bg-red-100 text-red-800', icon: <AlertTriangle className="w-3 h-3" /> };
      case 'Payée': return { color: 'bg-green-100 text-green-800', icon: <CheckCircle className="w-3 h-3" /> };
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Dettes & Créances</h2>
        <p className="text-gray-600">Suivez les dettes de vos clients et vos dettes envers les fournisseurs</p>
      </motion.div>

      {/* Tabs */}
      <div className="mb-4">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button onClick={() => { setActiveTab('Client'); setSelectedIds(new Set()); }} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'Client' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Users className="w-4 h-4"/><span>Dettes Clients (Créances)</span></button>
            <button onClick={() => { setActiveTab('Fournisseur'); setSelectedIds(new Set()); }} className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${activeTab === 'Fournisseur' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}><Truck className="w-4 h-4"/><span>Dettes Fournisseurs</span></button>
          </nav>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div key={activeTab} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <h3 className="text-sm font-medium text-gray-500">Total des {activeTab === 'Client' ? 'Créances' : 'Dettes'}</h3>
          <p className="text-2xl font-bold text-gray-900">{fmtDA(totalDebt)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <h3 className="text-sm font-medium text-gray-500">Montant en Retard</h3>
          <p className="text-2xl font-bold text-red-600">{fmtDA(overdueDebt)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <h3 className="text-sm font-medium text-gray-500">Nombre de Dossiers</h3>
          <p className="text-2xl font-bold text-gray-900">{sortedDebts.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <h3 className="text-sm font-medium text-gray-500">Aging (jours de retard)</h3>
          <div className="text-xs text-gray-700 grid grid-cols-4 gap-2 mt-1">
            <div><span className="font-medium">0-30</span><div className="font-semibold">{fmtDA(aging.b0_30)}</div></div>
            <div><span className="font-medium">31-60</span><div className="font-semibold">{fmtDA(aging.b31_60)}</div></div>
            <div><span className="font-medium">61-90</span><div className="font-semibold">{fmtDA(aging.b61_90)}</div></div>
            <div><span className="font-medium">90+</span><div className="font-semibold">{fmtDA(aging.b90p)}</div></div>
          </div>
        </div>
      </motion.div>

      {/* Filters toolbar - unified alignment */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-lg shadow-sm border p-4 mb-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3">
            <label className="text-xs text-gray-600 block mb-1">Recherche</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Nom / Référence" className={`${controlBase} pl-8 w-full`} />
            </div>
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs text-gray-600 block mb-1">Statut</label>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className={`${controlBase} w-full`}>
              <option>Tous</option>
              <option>En cours</option>
              <option>En retard</option>
              <option>Payée</option>
            </select>
          </div>
          <div className="lg:col-span-3">
            <label className="text-xs text-gray-600 block mb-1">Tri</label>
            <div className="grid grid-cols-3 gap-2">
              <select value={sortField} onChange={e => setSortField(e.target.value as any)} className={`${controlBase} w-full col-span-2`}>
                <option value="dueDate">Échéance</option>
                <option value="issueDate">Émission</option>
                <option value="amount">Montant</option>
                <option value="partyName">Nom</option>
              </select>
              <div className="flex gap-2">
                <button onClick={() => setSortDir('asc')} className={`flex-1 ${controlBase} ${sortDir==='asc'?'bg-amber-500 text-white border-amber-600':'bg-white'}`}>Asc</button>
                <button onClick={() => setSortDir('desc')} className={`flex-1 ${controlBase} ${sortDir==='desc'?'bg-amber-500 text-white border-amber-600':'bg-white'}`}>Desc</button>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs text-gray-600 block mb-1">Montant min</label>
            <input type="number" value={minAmount} onChange={e=>setMinAmount(e.target.value===''?'':parseFloat(e.target.value))} className={`${controlBase} w-full text-right`} />
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs text-gray-600 block mb-1">Montant max</label>
            <input type="number" value={maxAmount} onChange={e=>setMaxAmount(e.target.value===''?'':parseFloat(e.target.value))} className={`${controlBase} w-full text-right`} />
          </div>
          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-600 block mb-1">Émission de</label>
              <input type="date" value={issueFrom} onChange={e=>setIssueFrom(e.target.value)} className={`${controlBase} w-full`} />
            </div>
            <div>
              <label className="text-xs text-gray-600 block mb-1">Émission à</label>
              <input type="date" value={issueTo} onChange={e=>setIssueTo(e.target.value)} className={`${controlBase} w-full`} />
            </div>
            <div>
              <label className="text-xs text-gray-600 block mb-1">Échéance de</label>
              <input type="date" value={dueFrom} onChange={e=>setDueFrom(e.target.value)} className={`${controlBase} w-full`} />
            </div>
            <div className="flex flex-col">
              <label className="text-xs text-gray-600 block mb-1">Échéance à</label>
              <div className="flex gap-2">
                <input type="date" value={dueTo} onChange={e=>setDueTo(e.target.value)} className={`${controlBase} w-full`} />
                <button onClick={exportCSV} className={`whitespace-nowrap ${controlBase} border-gray-300 hover:bg-gray-50 inline-flex items-center gap-2`}><Download className="w-4 h-4"/> Export CSV</button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bulk actions */}
      {selectedIds.size > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded p-2 mb-3 flex items-center justify-between">
          <div className="text-sm">{selectedIds.size} sélectionné(s)</div>
          <div className="flex gap-2">
            <button onClick={openBulkPayment} className={`${controlBase} h-9 px-3 border-amber-300 bg-white hover:bg-amber-100 text-sm inline-flex items-center gap-1`}><DollarSign className="w-4 h-4"/> Paiement groupé</button>
            <button onClick={markSelectedAsPaid} className={`${controlBase} h-9 px-3 border-green-300 bg-green-50 hover:bg-green-100 text-sm inline-flex items-center gap-1`}><CheckCircle className="w-4 h-4"/> Marquer comme Payée</button>
          </div>
        </div>
      )}

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full table-fixed">
            <colgroup>
              <col style={{ width: '44px' }} />
              <col style={{ width: '28%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
            </colgroup>
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-center align-middle"></th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-left align-middle">{activeTab}</th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-right align-middle">Montant</th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-center align-middle">Date d'émission</th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-center align-middle">Date d'échéance</th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-center align-middle">Statut</th>
                <th className="p-3 text-xs font-medium text-gray-500 uppercase text-center align-middle">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sortedDebts.map((debt, index) => {
                const status = computeStatus(debt);
                const info = getStatusInfo(status)!;
                const now = new Date();
                const due = new Date(debt.dueDate);
                const daysLate = debt.amount > 0 && due < now ? daysBetween(now, due) : 0;
                const checked = selectedIds.has(debt.id);
                return (
                  <motion.tr key={debt.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className="hover:bg-gray-50">
                    <td className="p-3 align-middle text-center">
                      <input type="checkbox" checked={checked} onChange={() => setSelectedIds(prev => { const next = new Set(prev); checked ? next.delete(debt.id) : next.add(debt.id); return next; })}/>
                    </td>
                    <td className="p-3 align-middle">
                      <div className="font-medium text-gray-800 truncate" title={debt.partyName}>{debt.partyName}</div>
                      <div className="text-xs text-gray-500 truncate" title={debt.reference}>{debt.reference}</div>
                    </td>
                    <td className="p-3 align-middle text-right font-medium text-gray-900 whitespace-nowrap">{fmtDA(debt.amount)}</td>
                    <td className="p-3 align-middle text-center text-sm text-gray-600 whitespace-nowrap">{new Date(debt.issueDate).toLocaleDateString('fr-FR')}</td>
                    <td className="p-3 align-middle text-center text-sm text-gray-600 whitespace-nowrap">{new Date(debt.dueDate).toLocaleDateString('fr-FR')}</td>
                    <td className="p-3 align-middle text-center">
                      <div className={`inline-flex items-center justify-center space-x-1 px-2 py-1 text-xs font-medium rounded-full ${info.color}`}>
                        {info.icon}<span>{status}</span>
                      </div>
                      {daysLate > 0 && (
                        <div className="text-[11px] text-red-600 mt-1">En retard de {daysLate} j</div>
                      )}
                    </td>
                    <td className="p-3 align-middle text-center">
                      <div className="inline-flex items-center gap-2">
                        <button onClick={() => openSinglePayment(debt.id)} className="text-green-700 p-1 rounded hover:bg-green-50" title="Enregistrer un paiement"><DollarSign className="w-4 h-4"/></button>
                        <button className="text-blue-700 p-1 rounded hover:bg-blue-50" title="Voir la facture"><FileText className="w-4 h-4"/></button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
              {sortedDebts.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-sm text-gray-500">Aucun enregistrement</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Payment Modal */}
      {paymentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setPaymentOpen(false)}></div>
          <div className="relative bg-white w-full max-w-md rounded-lg shadow-lg border p-4">
            <h3 className="text-lg font-semibold mb-3">{paymentMode==='single' ? 'Enregistrer un paiement' : 'Paiement groupé'}</h3>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="text-xs text-gray-600 block mb-1">Montant</label>
                <input type="number" value={payAmount} onChange={e=>setPayAmount(parseFloat(e.target.value)||0)} className={`${controlBase} w-full text-right`} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-gray-600 block mb-1">Date</label>
                  <input type="date" value={payDate} onChange={e=>setPayDate(e.target.value)} className={`${controlBase} w-full`} />
                </div>
                <div>
                  <label className="text-xs text-gray-600 block mb-1">Méthode</label>
                  <select value={payMethod} onChange={e=>setPayMethod(e.target.value as any)} className={`${controlBase} w-full`}>
                    <option>Espèce</option>
                    <option>Chèque</option>
                    <option>Virement Bancaire</option>
                    <option>Carte de Crédit</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-600 block mb-1">Notes</label>
                <textarea value={payNotes} onChange={e=>setPayNotes(e.target.value)} className="min-h-[80px] w-full p-3 border-2 border-gray-200 rounded text-sm" placeholder="Référence de paiement, remarques, ..."></textarea>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-4">
              <button onClick={() => setPaymentOpen(false)} className={`${controlBase} h-10 px-4 border-gray-300 hover:bg-gray-50`}>Annuler</button>
              <button onClick={async () => {
                try {
                  if (paymentMode === 'single' && currentDebtId) {
                    const d = debts.find(x => x.id === currentDebtId);
                    if (d) {
                      // سجل في القاعدة: تقليل دين العميل وربط الدفع بمرجع الدين/البيع
                      const { createPayment } = await import('../../lib/api');
                      await createPayment({
                        date: payDate,
                        party_name: d.partyName,
                        party_type: d.partyType,
                        amount: payAmount,
                        method: payMethod,
                        reference: d.reference, // يكون sale id عادة
                      });
                      applyPayment([currentDebtId], payAmount); // تحديث محلي فوري
                    }
                  }
                  if (paymentMode === 'bulk' && selectedIds.size > 0) {
                    // دفعة جماعية: نوزّع المبلغ على الديون بالتسلسل ونسجّل لكل واحدة دفعة
                    const ids = Array.from(selectedIds);
                    let remaining = payAmount;
                    const { createPayment } = await import('../../lib/api');
                    for (const id of ids) {
                      if (remaining <= 0) break;
                      const d = debts.find(x => x.id === id);
                      if (!d || d.amount <= 0) continue;
                      const part = Math.min(remaining, d.amount);
                      await createPayment({
                        date: payDate,
                        party_name: d.partyName,
                        party_type: d.partyType,
                        amount: part,
                        method: payMethod,
                        reference: d.reference,
                      });
                      remaining -= part;
                    }
                    applyPayment(ids, payAmount - remaining);
                  }
                } catch (e) {
                  console.error(e);
                } finally {
                  setPaymentOpen(false);
                }
              }} className={`h-10 px-4 rounded border-2 border-emerald-600 bg-emerald-600 text-white hover:opacity-90 inline-flex items-center gap-2 text-sm`}><DollarSign className="w-4 h-4"/> Enregistrer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DebtsModule;
