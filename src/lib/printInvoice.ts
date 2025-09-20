import type { Invoice } from '../types';

// Reuse the same logo used on Login page
import logoUrl from '../../toossar pos.png';

export type PrintInvoiceType = 'a4-pro' | 'a4-simple' | 'thermal-pro' | 'thermal-ar';

// Utility to open a print window with provided HTML
// Tries popup first, falls back to hidden iframe if blocked
function openPrintWindow(html: string) {
  const w = window.open('', '_blank', 'noopener,noreferrer,width=980,height=980');
  if (w && typeof w.document !== 'undefined') {
    w.document.open();
    w.document.write(html);
    w.document.close();
    try { w.focus(); } catch {}
    // Print only after the new window finishes loading to avoid blank pages
    try {
      w.addEventListener('load', () => {
        setTimeout(() => { try { w.print(); } catch {} }, 150);
      });
    } catch {
      // Fallback small delay
      setTimeout(() => { try { w.print(); } catch {} }, 300);
    }
    return;
  }

  // Fallback: hidden iframe to show the page (no auto print)
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    alert("Impression indisponible (contexte de sécurité)");
    try { document.body.removeChild(iframe); } catch {}
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
}

function formatDate(d: string) {
  try { return new Date(d).toLocaleDateString('ar-DZ'); } catch { return d; }
}

function baseStyles() {
  return `
    <style>
      * { box-sizing: border-box; }
      html, body { background: #fff; }
      body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, 'Apple Color Emoji', 'Segoe UI Emoji'; color: #111827; }
      .text-right { text-align: right; }
      .text-center { text-align: center; }
      .mb-1 { margin-bottom: 4px; }
      .mb-2 { margin-bottom: 8px; }
      .mb-3 { margin-bottom: 12px; }
      .mb-4 { margin-bottom: 16px; }
      .grid { display: grid; gap: 12px; }
      .grid-2 { grid-template-columns: 1fr 1fr; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 8px; font-size: 12px; }
      th { background: #F9FAFB; text-align: left; }
      .muted { color: #6B7280; }
      .item-table { border: 1px solid #E5E7EB; }
      .item-table th, .item-table td { border: 1px solid #E5E7EB; }
      .section-title { font-weight: 700; letter-spacing: .5px; }
    </style>
  `;
}

function a4ProTemplate(inv: Invoice): string {
  const items = inv.items || [];
  const subtotal = items.reduce((s, i) => s + (Number(i.unitPrice) || 0) * (Number(i.quantity) || 0), 0);
  const tax = Number(inv.tax || 0);
  const discount = Number(inv.discount || 0);
  const total = Number(inv.total || subtotal + tax - discount);
  const paid = Number(inv.paid || 0);
  const due = total - paid;
  return `
  <html lang="fr"><head>
    <meta charset="utf-8" />
    ${baseStyles()}
    <style>
      html, body { background:#f3f4f6; }
      @page { size: A4; margin: 0; }
      .no-print { display:block; }
      .topbar { position: sticky; top:0; z-index:10; background:#f3f4f6; padding:10px 0; display:flex; justify-content:center; }
      .print-btn { background:#111827; color:#fff; border:none; padding:10px 16px; border-radius:8px; font-weight:700; cursor:pointer; box-shadow: 0 2px 6px rgba(0,0,0,.15); }
      .page { width: 210mm; min-height: 297mm; margin: 12px auto 24px; background:#fff; box-shadow: 0 8px 26px rgba(0,0,0,.12); border: 2px solid #111827; }
      .content { padding: 14mm; }
      .header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom: 24px; }
      .brand { display:flex; align-items:center; gap:10px; }
      .brand-logo { width:36px; height:36px; border:3px solid #EF4444; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#EF4444; font-weight:800; }
      .brand-name { font-size:14px; color:#6B7280; }
      .title { font-size:36px; font-weight:800; letter-spacing:1px; color:#111827; }
      .meta { text-align:right; font-size:12px; color:#374151; }
      .section { border:2px solid #111827; border-radius:8px; padding:14px; margin-bottom:16px; }
      .grid-2 { display:grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .label { font-weight:700; color:#111827; margin-bottom:4px; font-size:12px; }
      table { width:100%; border-collapse: collapse; }
      thead th { background:#F9FAFB; font-weight:700; color:#111827; border:2px solid #111827; }
      tbody td { border:2px solid #111827; }
      th, td { padding:10px; font-size:12px; }
      .right { text-align:right; }
      .totals { width: 360px; margin-left:auto; border:2px solid #111827; border-radius:8px; }
      .totals td { border:none; padding:8px 12px; }
      .totals tr:last-child td { font-weight:800; font-size:16px; border-top:2px solid #111827; }
      .footer { display:grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top:18px; }
      .muted { color:#6B7280; }
      @media print {
        html, body { background:#fff; }
        .no-print { display:none !important; }
        .page { box-shadow:none; margin: 0; width:auto; min-height:auto; border:none; }
      }
    </style>
  </head><body>
    <div class="topbar no-print">
      <button class="print-btn" onclick="window.print()">🖨️ Imprimer</button>
    </div>
    <div class="page">
      <div class="content">
        <div class="header">
          <div class="brand">
            <img src="${logoUrl}" alt="Logo" class="brand-logo" style="width:48px;height:48px;border:0;object-fit:contain;" />
            <div>
              <div class="title">Facture</div>
              <div class="brand-name">Toossar Pos</div>
            </div>
          </div>
          <div class="meta">
            <div><b>Facture n°:</b> ${inv.id}</div>
            <div><b>Date d'émission:</b> ${formatDate(inv.date)}</div>
            <div><b>Date d'échéance:</b> ${formatDate(inv.dueDate)}</div>
          </div>
        </div>

        <div class="section">
          <div class="grid-2">
            <div>
              <div class="label">Destinataire</div>
              <div>${inv.partyName || '-'}</div>
              <div class="muted">Adresse: 123 Anywhere St, Any City</div>
              <div class="muted">Tél: +123-456-7890</div>
            </div>
            <div class="right">
              <div class="label">Émetteur</div>
              <div>Toossar Pos</div>
              <div class="muted">Cité 1200 Logements, Alger</div>
              <div class="muted">contact@toossarpos.dz | 0555 00 00 00</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="grid-2">
            <div>
              <div class="label">Mode de paiement</div>
              <div class="muted">Virement bancaire / Espèces</div>
            </div>
            <div class="right">
              <div class="label">Référence</div>
              <div class="muted">${inv.reference || '-'}</div>
            </div>
          </div>
        </div>

        <table class="section">
          <thead>
            <tr>
              <th>Description</th>
              <th style="width:100px" class="right">Quantité</th>
              <th style="width:140px" class="right">Prix unitaire</th>
              <th style="width:160px" class="right">Montant</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(it => `
              <tr>
                <td>${it.description}</td>
                <td class="right">${Number(it.quantity)}</td>
                <td class="right">${Number(it.unitPrice).toLocaleString('fr-FR')} DA</td>
                <td class="right">${(Number(it.unitPrice) * Number(it.quantity)).toLocaleString('fr-FR')} DA</td>
              </tr>
            `).join('')}
            ${items.length === 0 ? '<tr><td colspan="4" class="muted">Aucun article</td></tr>' : ''}
          </tbody>
        </table>

        <table class="totals">
          <tbody>
            <tr>
              <td>Sous-total</td>
              <td class="right">${subtotal.toLocaleString('fr-FR')} DA</td>
            </tr>
            <tr>
              <td>Remise</td>
              <td class="right">${discount.toLocaleString('fr-FR')} DA</td>
            </tr>
            <tr>
              <td>TVA</td>
              <td class="right">${tax.toLocaleString('fr-FR')} DA</td>
            </tr>
            <tr>
              <td>Total</td>
              <td class="right">${total.toLocaleString('fr-FR')} DA</td>
            </tr>
            <tr>
              <td>Payé</td>
              <td class="right">${paid.toLocaleString('fr-FR')} DA</td>
            </tr>
            <tr>
              <td>Reste à payer</td>
              <td class="right">${due.toLocaleString('fr-FR')} DA</td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <div>
            <div class="label">Conditions et modalités</div>
            <div class="muted">
              • Les paiements par virement bancaire ou espèces sont acceptés.<br/>
              • Cette facture est générée automatiquement et ne nécessite pas de signature.<br/>
              • En cas de retard de paiement, des frais peuvent être appliqués.
            </div>
          </div>
          <div class="right">
            <div class="label">Contactez-nous</div>
            <div class="muted">
              Toossar Pos<br/>
              hello@toossarpos.dz<br/>
              +213-555-00-00-00
            </div>
          </div>
        </div>
      </div>
    </div>
  </body></html>`;
}

function a4SimpleTemplate(inv: Invoice): string {
  return `
  <html><head>
    <meta charset="utf-8" />
    ${baseStyles()}
    <style>
      @page { size: A4; margin: 12mm; }
      .h { font-size:18px; font-weight:700; }
    </style>
  </head><body>
    <div class="h mb-2">Facture # ${inv.id}</div>
    <div class="mb-2">Client: ${inv.partyName}</div>
    <div class="muted mb-4">Date: ${formatDate(inv.date)} | Total: ${inv.total.toLocaleString('fr-FR')} DA</div>
    <table>
      <thead><tr><th>Article</th><th>Qte</th><th>PU</th><th class="text-right">Montant</th></tr></thead>
      <tbody>
        ${(inv.items || []).map((it) => `
          <tr>
            <td>${it.description}</td>
            <td>${it.quantity}</td>
            <td>${it.unitPrice.toLocaleString('fr-FR')} DA</td>
            <td class="text-right">${(it.unitPrice * it.quantity).toLocaleString('fr-FR')} DA</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div class="text-right" style="margin-top:10px;font-weight:700">Total: ${inv.total.toLocaleString('fr-FR')} DA</div>
  </body></html>`;
}

function thermalProTemplate(inv: Invoice): string {
  // 80mm width receipt-like
  return `
  <html><head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      @page { size: 80mm auto; margin: 3mm; }
      html, body { margin:0; padding:0; }
      body { width: 72mm; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial; }
      .logo { width: 42px; height: 42px; object-fit: contain; margin: 0 auto 4px; display:block; }
      .center { text-align:center; }
      .muted { color:#6B7280; }
      .bold { font-weight:700; }
      hr { border:0; border-top:1px dashed #9CA3AF; margin:6px 0; }
      table { width:100%; border-collapse: collapse; font-size:12px; }
      th, td { padding:4px 0; }
      .right { text-align:right; }
      .row { display:flex; justify-content:space-between; }
      .tiny { font-size:11px; }
      @media print { html, body { margin:0; padding:0; width: 80mm; } }
    </style>
  </head><body>
    <img class="logo" src="${logoUrl}" alt="Logo" />
    <div class="center"><div class="bold">Votre Société</div><div class="tiny muted">Tél: 0555 00 00 00</div></div>
    <hr/>
    <div class="row tiny"><div>Facture: ${inv.id}</div><div>${formatDate(inv.date)}</div></div>
    <div class="tiny">Client: ${inv.partyName}</div>
    <hr/>
    <table>
      <thead><tr><th>Art.</th><th class="right">Qté</th><th class="right">PU</th><th class="right">Tot.</th></tr></thead>
      <tbody>
        ${(inv.items || []).map((it) => `
          <tr>
            <td>${it.description.slice(0, 24)}</td>
            <td class="right">${it.quantity}</td>
            <td class="right">${it.unitPrice.toLocaleString('fr-FR')}</td>
            <td class="right">${(it.unitPrice * it.quantity).toLocaleString('fr-FR')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <hr/>
    <div class="row tiny"><div>Sous-total</div><div class="right">${(((inv.items||[]).reduce((s,i)=>s+i.unitPrice*i.quantity,0)) .toLocaleString('fr-FR'))} DA</div></div>
    <div class="row tiny"><div>Taxe</div><div class="right">${(inv.tax||0).toLocaleString('fr-FR')} DA</div></div>
    <div class="row tiny"><div>Remise</div><div class="right">${(inv.discount||0).toLocaleString('fr-FR')} DA</div></div>
    <div class="row" style="font-weight:700"><div>Total</div><div class="right">${inv.total.toLocaleString('fr-FR')} DA</div></div>
    <div class="row tiny"><div>Payé</div><div class="right">${inv.paid.toLocaleString('fr-FR')} DA</div></div>
    <div class="row tiny"><div>Reste</div><div class="right">${(inv.total - inv.paid).toLocaleString('fr-FR')} DA</div></div>
    <hr/>
    <div class="center muted tiny">Merci pour votre achat</div>
  </body></html>`;
}

// New: Arabic RTL thermal template resembling the provided design
function thermalArabicTemplate(inv: Invoice): string {
  const items = inv.items || [];
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const nowTime = new Date().toLocaleString('ar-DZ');
  const barcodeValue = String((inv.reference || inv.id) || '').replace(/[^0-9]/g, '') || '000000';

  return `
  <html lang="ar"><head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; }
      @page { size: 80mm auto; margin: 3mm; }
      html, body { background:#fff; margin:0; padding:0; }
      body { 
        font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, Arial; 
        direction: rtl; 
        color:#111827; 
        width: 72mm; 
        margin: 0 auto; 
      }
      .topbar { display:flex; justify-content:flex-end; align-items:center; gap:8px; margin-bottom:8px; }
      .print-btn { background:#EF4444; color:#fff; border:none; padding:8px 12px; border-radius:8px; font-weight:700; cursor:pointer; }
      .title { text-align:center; font-weight:700; font-size:16px; margin: 6px 0 10px; }
      .logo { width:44px; height:44px; display:block; object-fit:contain; margin:0 auto 6px; }
      .pill { display:inline-block; padding:6px 10px; border:1px solid #D1D5DB; border-radius:6px; font-weight:700; font-size:12px; text-align:center; }
      .divider { border:0; border-top:1px dashed #9CA3AF; margin:10px 0; }
      table { width:100%; border-collapse: collapse; font-size:12px; }
      th, td { padding:8px 6px; }
      th { color:#6B7280; font-weight:600; text-align:right; }
      td { text-align:right; }
      .row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .box { border:1px solid #E5E7EB; border-radius:10px; padding:8px; background:#fff; }
      .muted { color:#6B7280; }
      .total { display:flex; align-items:center; justify-content:space-between; }
      .amount { font-size:16px; font-weight:800; }
      .chip { display:inline-flex; align-items:center; gap:6px; border:1px solid #E5E7EB; border-radius:8px; padding:6px 10px; font-size:12px; background:#fff; }
      .footer { text-align:center; font-size:12px; margin:6px 0 8px; }
      .footer b { font-weight:800; }
      .barcode-container { text-align:center; margin-top:8px; }
      .barcode { height:44px; background-image: repeating-linear-gradient(90deg, #000, #000 2px, #fff 2px, #fff 4px); margin: 12px auto 4px; width: 86%; }
      .barcode-text { text-align:center; font-size:12px; letter-spacing:2px; }
      @media print { 
        .topbar { display:none; } 
        html, body { background:#fff; margin:0; padding:0; } 
        body { width: 72mm; }
      }
    </style>
  </head>
  <body dir="rtl">
    <div class="topbar">
      <button class="print-btn" onclick="window.print()">🖨️ طباعة</button>
    </div>
    
    <img class="logo" src="${logoUrl}" alt="Logo" />
    <div class="title">فاتورة الطلب</div>

    <div class="row" style="justify-content:center; margin-bottom:6px;">
      <span class="pill">${(inv.reference || 'ROKNO.POS')}</span>
    </div>

    <table>
      <thead>
        <tr>
          <th>الصنف</th>
          <th>السعر</th>
          <th>كمية</th>
          <th>مجموع</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((it) => `
          <tr>
            <td>${it.description}</td>
            <td>${it.unitPrice.toLocaleString('ar-DZ')}</td>
            <td>${it.quantity}</td>
            <td>${(it.unitPrice * it.quantity).toLocaleString('ar-DZ')}</td>
          </tr>`).join('')}
        ${items.length === 0 ? '<tr><td colspan="4" class="muted">لا توجد عناصر</td></tr>' : ''}
      </tbody>
    </table>

    <hr class="divider" />

    <div class="box" style="margin-bottom:6px;">
      <div class="total">
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="display:inline-flex;width:20px;height:20px;border:1px solid #E5E7EB;border-radius:4px;align-items:center;justify-content:center;">📄</span>
          <span style="font-weight:700">الإجمالي</span>
        </div>
        <div class="amount">${inv.total.toLocaleString('ar-DZ')} دينار</div>
      </div>
      <div class="row" style="margin-top:8px; gap:6px;">
        <div class="chip">
          <span>📅</span>
          <span>${formatDate(inv.date)}</span>
        </div>
        <div class="chip">
          <span>🧾</span>
          <span>عدد الأصناف: ${items.length}</span>
        </div>
        <div class="chip">
          <span>👤</span>
          <span>العميل: ${inv.partyName || 'غير محدد'}</span>
        </div>
      </div>
    </div>

    <div class="footer">
      <b>Toossar Pos</b> | TP
      <div class="muted" style="margin-top:4px;">${nowTime}</div>
    </div>

    <div class="barcode-container">
      <div class="barcode"></div>
      <div class="barcode-text">${barcodeValue}</div>
    </div>
  </body></html>`;
}

export function buildInvoiceHtml(inv: Invoice, type: PrintInvoiceType) {
  return type === 'a4-pro'
    ? a4ProTemplate(inv)
    : type === 'a4-simple'
    ? a4SimpleTemplate(inv)
    : type === 'thermal-ar'
    ? thermalArabicTemplate(inv)
    : thermalProTemplate(inv);
}

export function printInvoice(inv: Invoice, type: PrintInvoiceType) {
  const html = buildInvoiceHtml(inv, type);
  openPrintWindow(html);
}