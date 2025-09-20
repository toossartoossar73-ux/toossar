import type { Purchase, Supplier } from '../types';
import logoUrl from '../../toossar pos.png';

function openPrintWindow(html: string) {
  const w = window.open('', '_blank', 'noopener,noreferrer,width=980,height=980');
  if (w && typeof w.document !== 'undefined') {
    w.document.open();
    w.document.write(html);
    w.document.close();
    try { w.focus(); } catch {}
    try {
      w.addEventListener('load', () => {
        setTimeout(() => { try { w.print(); } catch {} }, 150);
      });
    } catch {
      setTimeout(() => { try { w.print(); } catch {} }, 300);
    }
    return;
  }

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

function fmt(d: string) {
  try { return new Date(d).toLocaleDateString('fr-FR'); } catch { return d; }
}

export function renderBonReceptionHTML(args: {
  purchase: Purchase;
  supplier?: Supplier;
  productNameById: Record<string, string>;
}) {
  const { purchase, supplier, productNameById } = args;
  const items = purchase.items || [];
  const total = items.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);

  return `
  <html lang="fr"><head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      @page { size: A4; margin: 0; }
      html, body { background:#f3f4f6; }
      body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; color:#111827; }
      .no-print { display:block; }
      .topbar { position: sticky; top:0; z-index:10; background:#f3f4f6; padding:10px 0; display:flex; justify-content:center; }
      .print-btn { background:#111827; color:#fff; border:none; padding:10px 16px; border-radius:8px; font-weight:700; cursor:pointer; box-shadow: 0 2px 6px rgba(0,0,0,.15); }
      .page { width:210mm; min-height:297mm; margin: 12px auto 24px; background:#fff; box-shadow: 0 8px 26px rgba(0,0,0,.12); border: 2px solid #111827; }
      .content { padding: 14mm; }
      .header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom: 24px; }
      .brand { display:flex; align-items:center; gap:10px; }
      .brand-logo { width:48px; height:48px; object-fit:contain; }
      .title { font-size:32px; font-weight:800; letter-spacing:.5px; color:#111827; }
      .meta { text-align:right; font-size:12px; color:#374151; }
      .section { border:2px solid #111827; border-radius:8px; padding:14px; margin-bottom:16px; }
      .grid-2 { display:grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .label { font-weight:700; color:#111827; margin-bottom:4px; font-size:12px; }
      table { width:100%; border-collapse: collapse; }
      thead th { background:#F9FAFB; font-weight:700; color:#111827; border:2px solid #111827; }
      tbody td { border:2px solid #111827; }
      th, td { padding:10px; font-size:12px; }
      .right { text-align:right; }
      .footer { display:grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top:20px; }
      .sign { height:90px; border:2px dashed #9CA3AF; border-radius:8px; display:flex; align-items:flex-end; justify-content:center; padding:8px; color:#6B7280; }
      @media print { html, body { background:#fff; } .no-print { display:none !important; } .page { box-shadow:none; margin:0; width:auto; min-height:auto; border:none; } }
    </style>
  </head><body>
    <div class="topbar no-print">
      <button class="print-btn" onclick="window.print()">🖨️ Imprimer</button>
    </div>
    <div class="page">
      <div class="content">
        <div class="header">
          <div class="brand">
            <img src="${logoUrl}" alt="Logo" class="brand-logo" />
            <div>
              <div class="title">Bon de Réception</div>
              <div style="color:#6B7280;font-size:12px">Système Toossar POS</div>
            </div>
          </div>
          <div class="meta">
            <div><b>BR n°:</b> ${purchase.id}</div>
            <div><b>Date de réception:</b> ${fmt(purchase.date)}</div>
            <div><b>Statut:</b> ${purchase.status}</div>
          </div>
        </div>

        <div class="section">
          <div class="grid-2">
            <div>
              <div class="label">Fournisseur</div>
              <div>${supplier?.name || '-'}</div>
              <div style="color:#6B7280">${supplier?.address || ''}</div>
              <div style="color:#6B7280">${supplier?.phone || ''}</div>
            </div>
            <div class="right">
              <div class="label">Références</div>
              <div style="color:#6B7280">Commande: ${purchase.id}</div>
              <div style="color:#6B7280">Paiement: ${purchase.paid?.toLocaleString('fr-FR')} DA / ${purchase.total?.toLocaleString('fr-FR')} DA</div>
            </div>
          </div>
        </div>

        <table class="section">
          <thead>
            <tr>
              <th style="width:120px">ID Produit</th>
              <th>Désignation</th>
              <th style="width:100px" class="right">Quantité</th>
              <th style="width:120px" class="right">Prix d'achat</th>
              <th style="width:140px" class="right">Montant</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(it => `
              <tr>
                <td>${it.productId}</td>
                <td>${productNameById[it.productId] || '-'}</td>
                <td class="right">${Number(it.quantity)}</td>
                <td class="right">${Number(it.price).toLocaleString('fr-FR')} DA</td>
                <td class="right">${(Number(it.price) * Number(it.quantity)).toLocaleString('fr-FR')} DA</td>
              </tr>
            `).join('')}
            ${items.length === 0 ? '<tr><td colspan="5" style="color:#6B7280">Aucun article</td></tr>' : ''}
          </tbody>
        </table>

        <div style="display:flex; justify-content:flex-end; margin-top:8px">
          <div style="width:360px; border:2px solid #111827; border-radius:8px;">
            <table style="width:100%; border-collapse:separate; border-spacing:0;">
              <tbody>
                <tr><td style="padding:10px;">Total</td><td class="right" style="padding:10px; font-weight:700">${total.toLocaleString('fr-FR')} DA</td></tr>
                <tr><td style="padding:10px;">Payé</td><td class="right" style="padding:10px;">${Number(purchase.paid||0).toLocaleString('fr-FR')} DA</td></tr>
                <tr><td style="padding:10px;">Reste</td><td class="right" style="padding:10px;">${(Number(total) - Number(purchase.paid||0)).toLocaleString('fr-FR')} DA</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="footer">
          <div>
            <div class="label">Signature magasinier</div>
            <div class="sign">Nom et signature</div>
          </div>
          <div>
            <div class="label">Signature fournisseur</div>
            <div class="sign">Nom et signature</div>
          </div>
        </div>
      </div>
    </div>
  </body></html>`;
}

export function printBonReception(args: {
  purchase: Purchase;
  supplier?: Supplier;
  productNameById: Record<string, string>;
}) {
  const html = renderBonReceptionHTML(args);
  openPrintWindow(html);
}