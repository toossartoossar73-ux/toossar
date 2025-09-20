import React, { useEffect, useMemo, useState } from 'react';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { 
  ApiInventoryLine,
  ApiInventorySession,
  ApiInventorySummary,
  countInventory,
  closeInventorySession,
  exportInventoryCsv,
  getInventorySummary,
  listInventoryLines,
  listInventorySessions,
  startInventoryAnnual,
} from '../../lib/api';
import { exportOneToExcel } from '../../lib/exportExcel';
import { ArrowRight, Barcode, CheckCircle2, Download, Filter, PackageSearch, Play, Save, Search, ShieldCheck, Upload, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

// Ouvre une fenêtre d'impression avec un HTML donné
function openPrintWindow(html: string) {
  const w = window.open('', '_blank', 'noopener,noreferrer,width=980,height=980');
  if (w && typeof w.document !== 'undefined') {
    w.document.open();
    w.document.write(html);
    w.document.close();
    try { w.focus(); } catch {}
    setTimeout(() => { try { w.print(); } catch {} }, 250);
    return;
  }
  // Fallback IFrame
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();
}

const InventoryModule: React.FC = () => {
  const { products, reloadProducts } = useProductCatalog();
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState<ApiInventorySession[]>([]);
  const [activeSession, setActiveSession] = useState<ApiInventorySession | null>(null);
  const [lines, setLines] = useState<ApiInventoryLine[]>([]);
  const [summary, setSummary] = useState<ApiInventorySummary | null>(null);
  const [search, setSearch] = useState('');
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [scanner, setScanner] = useState('');
  const [countQty, setCountQty] = useState<string>('');
  const [counterName, setCounterName] = useState('');
  const [comment, setComment] = useState('');
  const [mode, setMode] = useState<'scan'|'exact'>('scan'); // scan = +1 par scan, exact = saisie exacte

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lines.filter(l => {
      const matchesQ = !q || [l.product_name, l.barcode, l.reference].some(x => String(x || '').toLowerCase().includes(q));
      const matchesDiff = !onlyDiff || Math.round((l.delta || 0) * 1000) !== 0;
      return matchesQ && matchesDiff;
    });
  }, [lines, search, onlyDiff]);

  const loadSessions = async () => {
    try {
      const r = await listInventorySessions();
      setSessions(r);
      const open = r.find(s => s.status === 'open');
      setActiveSession(open || r[0] || null);
    } catch (e: any) {
      console.error(e);
      toast.error(String(e.message || e));
    }
  };
  const loadLines = async (sid: string) => {
    try {
      const r = await listInventoryLines(sid);
      setLines(r);
      const s = await getInventorySummary(sid);
      setSummary(s);
    } catch(e: any) {
      console.error(e);
      toast.error(String(e.message || e));
    }
  };

  useEffect(() => { loadSessions(); }, []);
  useEffect(() => { if (activeSession) loadLines(activeSession.id); }, [activeSession?.id]);

  const startSession = async () => {
    try {
      setLoading(true);
      const year = new Date().getFullYear();
      const s = await startInventoryAnnual({ year_id: String(year), created_by: counterName || undefined });
      toast.success('Session inventaire démarrée');
      await loadSessions();
      setActiveSession(s);
    } catch (e: any) {
      toast.error(String(e.message || e));
    } finally { setLoading(false); }
  };

  const findProductByKey = (key: string) => {
    const k = (key||'').trim();
    if (!k) return undefined as any;
    return products.find(p => p.barcode === k || p.extraBarcodes?.includes(k) || p.id === k || p.reference === k || p.name.toLowerCase() === k.toLowerCase());
  };

  const submitCount = async () => {
    if (!activeSession) return toast.error('Aucune session ouverte');
    const match = findProductByKey(scanner);
    if (!match) return toast.error('Produit introuvable');

    let nextCount: number;
    if (mode === 'scan') {
      // Incrémenter de 1 en se basant sur la ligne existante
      const existing = lines.find(l => l.product_id === match.id);
      nextCount = (existing?.counted_qty || 0) + 1;
    } else {
      const qty = Number(countQty);
      if (!Number.isFinite(qty)) return toast.error('Quantité invalide');
      nextCount = qty;
    }

    try {
      setLoading(true);
      await countInventory(activeSession.id, { product_id: match.id, counted_qty: nextCount, counted_by: counterName || undefined, comment: comment || undefined });
      // Reset des champs (en mode scan, conserver éventuellement scanner pour scans successifs)
      if (mode === 'exact') setScanner('');
      setCountQty(''); setComment('');
      await loadLines(activeSession.id);
      toast.success('Comptage enregistré');
    } catch (e: any) {
      toast.error(String(e.message || e));
    } finally { setLoading(false); }
  };

  const canClose = user?.role === 'Administrateur' || user?.role === 'Manager';

  // Export XLSX des lignes de la session
  const exportXlsx = async () => {
    if (!activeSession) return;
    try {
      const rows = lines.map(l => ({
        Produit: l.product_name || '',
        Reference: l.reference || '',
        Barcode: l.barcode || '',
        Quantite_systeme: l.system_qty,
        Quantite_comptee: l.counted_qty,
        Delta: l.delta,
        Remarque: l.comment || '',
      }));
      await exportOneToExcel(rows, `inventaire-${activeSession.id}.xlsx`, 'Inventaire');
    } catch (e: any) {
      toast.error(String(e.message || e));
    }
  };

  // Import XLSX pour appliquer des comptages en masse
  const onImportXlsx = async (file?: File | null) => {
    if (!file || !activeSession) return;
    try {
      setLoading(true);
      // Import dynamique de xlsx
      // @ts-ignore
      const XLSX = (await import('xlsx')).default ?? (await import('xlsx'));
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const first = wb.SheetNames[0];
      const ws = wb.Sheets[first];
      const json = XLSX.utils.sheet_to_json(ws, { defval: '' }) as any[];
      let ok = 0, skip = 0;
      for (const row of json) {
        const key = String(row.product_id || row.barcode || row.reference || '').trim();
        const qtyVal = row.counted_qty ?? row.Quantite_comptee ?? row.counted ?? row.Qte;
        const nqty = Number(qtyVal);
        if (!key || !Number.isFinite(nqty)) { skip++; continue; }
        const p = findProductByKey(key);
        if (!p) { skip++; continue; }
        try {
          await countInventory(activeSession.id, { product_id: p.id, counted_qty: nqty, counted_by: counterName || undefined, comment: row.comment || row.Remarque || undefined });
          ok++;
        } catch { skip++; }
      }
      await loadLines(activeSession.id);
      toast.success(`Import terminé. Lignes appliquées: ${ok}, ignorées: ${skip}`);
    } catch (e: any) {
      toast.error(String(e.message || e));
    } finally { setLoading(false); }
  };

  // Générer un récap imprimable (PDF via impression navigateur)
  const printRecap = () => {
    if (!activeSession) return;
    const title = `Récapitulatif inventaire ${activeSession.year_id} (${activeSession.id})`;
    const rowsHtml = lines.map(l => {
      const color = l.delta > 0 ? 'color:#059669' : (l.delta < 0 ? 'color:#DC2626' : 'color:#6B7280');
      return `<tr>
        <td>${l.product_name || ''}</td>
        <td>${l.barcode || ''}</td>
        <td style="text-align:right">${l.system_qty}</td>
        <td style="text-align:right">${l.counted_qty}</td>
        <td style="text-align:right; font-weight:700; ${color}">${l.delta > 0 ? `+${l.delta}` : l.delta}</td>
        <td>${l.comment || ''}</td>
      </tr>`;
    }).join('');

    const sum = summary;
    const html = `
    <html><head><meta charset="utf-8"/>
      <style>
        body{font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; color:#111827;}
        h1{font-size:18px; margin:8px 0}
        table{border-collapse:collapse; width:100%}
        th,td{border:1px solid #E5E7EB; padding:6px; font-size:12px}
        th{background:#F9FAFB; text-align:left}
        .grid{display:grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap:8px; margin:8px 0}
        .card{border:1px solid #E5E7EB; border-radius:8px; padding:8px}
        .muted{color:#6B7280}
        @page { size: A4; margin: 12mm; }
      </style>
    </head><body>
      <h1>${title}</h1>
      <div class="grid">
        <div class="card">Lignes: <b>${sum?.lines ?? lines.length}</b></div>
        <div class="card">Augmentations: <b>${sum?.total_increase ?? 0}</b></div>
        <div class="card">Diminutions: <b>${sum?.total_decrease ?? 0}</b></div>
        <div class="card">Zéro: <b>${sum?.zeros ?? 0}</b></div>
      </div>
      <table>
        <thead><tr>
          <th>Produit</th><th>Code-barres</th><th>Qté système</th><th>Qté comptée</th><th>Δ</th><th>Commentaire</th>
        </tr></thead>
        <tbody>${rowsHtml || `<tr><td class='muted' colspan='6'>Aucune ligne</td></tr>`}</tbody>
      </table>
    </body></html>`;
    openPrintWindow(html);
  };

  const closeSession = async () => {
    if (!activeSession) return;
    if (!canClose) return toast.error('Seul Administrateur/Manager peut clôturer.');
    // Récap PDF avant confirmation
    printRecap();
    const token = prompt('Pour confirmer la clôture et appliquer les ajustements de stock, tapez: CLOTURE');
    if (token !== 'CLOTURE') return toast('Clôture annulée');

    try {
      setLoading(true);
      const r = await closeInventorySession(activeSession.id);
      toast.success(`Clôturé. Lignes ajustées: ${r.adjusted_lines}`);
      await loadSessions();
      await reloadProducts();
    } catch (e: any) {
      toast.error(String(e.message || e));
    } finally { setLoading(false); }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Module Inventaire</h1>
          <p className="text-gray-500">Comptage réaliste: scan rapide, saisie exacte, export/import Excel, récap PDF, clôture sécurisée</p>
        </div>
        <div className="flex items-center gap-2">
          <input value={counterName} onChange={e => setCounterName(e.target.value)} placeholder={'Nom du compteur'} className="px-2 py-1 border rounded" />
          {activeSession?.status !== 'open' && (
            <button onClick={startSession} className="px-3 py-2 bg-emerald-600 text-white rounded flex items-center gap-2">
              <Play className="w-4 h-4" /> Démarrer la session
            </button>
          )}
          {activeSession && (
            <>
              <button onClick={() => exportInventoryCsv(activeSession.id)} className="px-3 py-2 bg-blue-600 text-white rounded flex items-center gap-2">
                <Download className="w-4 h-4" /> CSV
              </button>
              <button onClick={exportXlsx} className="px-3 py-2 bg-indigo-600 text-white rounded flex items-center gap-2">
                <Download className="w-4 h-4" /> Excel
              </button>
              <label className="px-3 py-2 bg-gray-700 text-white rounded flex items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" /> Import Excel
                <input type="file" accept=".xlsx" className="hidden" onChange={e => onImportXlsx(e.target.files?.[0] || null)} />
              </label>
              {activeSession.status === 'open' && (
                <button onClick={closeSession} disabled={!canClose} className={`px-3 py-2 text-white rounded flex items-center gap-2 ${canClose ? 'bg-red-600' : 'bg-red-300 cursor-not-allowed'}`}>
                  <ShieldCheck className="w-4 h-4" /> Clôturer
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="col-span-2 space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-white p-2 rounded shadow">
              <Search className="w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={'Rechercher dans les lignes'} className="w-full outline-none" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyDiff} onChange={e => setOnlyDiff(e.target.checked)} />
              <span className="select-none">Différences seulement</span>
            </label>
          </div>

          <div className="bg-white rounded shadow overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-2 text-left">#</th>
                  <th className="p-2 text-left">Produit</th>
                  <th className="p-2 text-left">Code-barres</th>
                  <th className="p-2 text-right">Système</th>
                  <th className="p-2 text-right">Compté</th>
                  <th className="p-2 text-right">Δ</th>
                  <th className="p-2">Commentaire</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l, i) => (
                  <tr key={l.id} className="border-t hover:bg-gray-50">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2">{l.product_name || l.product_id}</td>
                    <td className="p-2">{l.barcode || ''}</td>
                    <td className="p-2 text-right">{l.system_qty}</td>
                    <td className="p-2 text-right">{l.counted_qty}</td>
                    <td className={`p-2 text-right font-semibold ${l.delta > 0 ? 'text-emerald-600' : l.delta < 0 ? 'text-red-600' : 'text-gray-500'}`}>{l.delta > 0 ? `+${l.delta}` : l.delta}</td>
                    <td className="p-2">{l.comment || ''}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-gray-500">Aucune ligne</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <div className="bg-white p-3 rounded shadow space-y-2">
            <h3 className="font-semibold flex items-center gap-2"><PackageSearch className="w-4 h-4" /> Saisir un comptage</h3>

            <div className="flex items-center gap-2">
              <button onClick={() => setMode('scan')} className={`px-2 py-1 rounded border ${mode==='scan' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white'}`}>Mode Scan (+1)</button>
              <button onClick={() => setMode('exact')} className={`px-2 py-1 rounded border ${mode==='exact' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white'}`}>Saisie exacte</button>
            </div>

            <input
              value={scanner}
              onChange={e => setScanner(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && mode === 'scan') submitCount(); }}
              placeholder={'Code-barres/Référence/Nom/ID'}
              className="w-full px-2 py-1 border rounded"
            />

            {mode === 'exact' && (
              <input
                value={countQty}
                onChange={e => setCountQty(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') submitCount(); }}
                placeholder={'Quantité'}
                className="w-full px-2 py-1 border rounded"
              />
            )}

            <input value={comment} onChange={e => setComment(e.target.value)} placeholder={'Commentaire (optionnel)'} className="w-full px-2 py-1 border rounded" />
            <button onClick={submitCount} disabled={loading || !activeSession || activeSession.status !== 'open'} className="w-full px-3 py-2 bg-blue-600 text-white rounded flex items-center justify-center gap-2">
              <Save className="w-4 h-4" /> Enregistrer
            </button>
          </div>

          <div className="bg-white p-3 rounded shadow space-y-2">
            <h3 className="font-semibold flex items-center gap-2"><Filter className="w-4 h-4" /> Résumé</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="p-2 bg-gray-50 rounded">Lignes: {summary?.lines ?? 0}</div>
              <div className="p-2 bg-gray-50 rounded text-emerald-700">+ {summary?.total_increase ?? 0}</div>
              <div className="p-2 bg-gray-50 rounded text-red-700">- {summary?.total_decrease ?? 0}</div>
              <div className="p-2 bg-gray-50 rounded">Zéro: {summary?.zeros ?? 0}</div>
            </div>
            <button onClick={printRecap} className="w-full px-3 py-2 bg-gray-800 text-white rounded">Imprimer le récap</button>
          </div>

          <div className="bg-white p-3 rounded shadow space-y-2">
            <h3 className="font-semibold flex items-center gap-2"><ArrowRight className="w-4 h-4" /> Session</h3>
            <select value={activeSession?.id || ''} onChange={e => setActiveSession(sessions.find(s => s.id === e.target.value) || null)} className="w-full px-2 py-1 border rounded">
              <option value="">Choisir une session</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.year_id} - {s.status}</option>
              ))}
            </select>
            <div className="text-xs text-gray-500">
              {activeSession ? (
                <span>Statut: {activeSession.status} • {activeSession.started_at}</span>
              ) : (
                <span>Aucune session</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryModule;