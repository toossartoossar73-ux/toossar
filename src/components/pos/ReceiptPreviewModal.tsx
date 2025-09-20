import React from 'react';
import type { Invoice } from '../../types';
import Barcode from 'react-barcode';
import logoUrl from '../../../toossar pos.png';

interface ReceiptPreviewModalProps {
  invoice: Invoice;
  onClose: () => void;
  onFinalize: () => void;
}

// Small helper for FR formatting
const fr = new Intl.NumberFormat('fr-FR');
const fmtDA = (n: number) => `${fr.format(n)} DA`;

// Function to generate CODE128 barcode SVG
const generateBarcodeSVG = (value: string): string => {
  // Simple CODE128 barcode pattern (this is a basic implementation)
  // In production, you might want to use a proper barcode library
  const code128Patterns: { [key: string]: string } = {
    '0': '11011001100', '1': '11001101100', '2': '11001100110', '3': '10010011000',
    '4': '10010001100', '5': '10001001100', '6': '10011001000', '7': '10011000100',
    '8': '10001100100', '9': '11001001000', 'A': '11001000100', 'B': '11000100100',
    'C': '10110011100', 'D': '10011011100', 'E': '10011001110', 'F': '10111001100',
    'G': '10011101100', 'H': '10011100110', 'I': '11001110010', 'J': '11001011100',
    'K': '11001001110', 'L': '11011100100', 'M': '11001110100', 'N': '11101101110',
    'O': '11101001100', 'P': '11100101100', 'Q': '11100100110', 'R': '11101100100',
    'S': '11100110100', 'T': '11100110010', 'U': '11011011000', 'V': '11011000110',
    'W': '11000110110', 'X': '10100011000', 'Y': '10001011000', 'Z': '10001000110'
  };

  // Start code for CODE128B
  let barcode = '11010010000';
  
  // Add each character
  for (let i = 0; i < value.length; i++) {
    const char = value[i].toUpperCase();
    if (code128Patterns[char]) {
      barcode += code128Patterns[char];
    } else {
      // Default pattern for unknown characters
      barcode += '11011001100';
    }
  }
  
  // Stop code
  barcode += '1100011101011';

  // Generate SVG path with thinner bars for thermal printers
  let path = '';
  let x = 0;
  const barWidth = 1; // Thinner bars for thermal printers
  
  for (let i = 0; i < barcode.length; i++) {
    if (barcode[i] === '1') {
      path += `M${x},0 L${x},36 `;
    }
    x += barWidth; // Thinner spacing
  }

  return `<svg width="${x}" height="36" xmlns="http://www.w3.org/2000/svg">
    <path d="${path}" stroke="black" stroke-width="1" fill="none"/>
  </svg>`;
};

// Function to print receipt in a new window
const printReceipt = (invoice: Invoice) => {
  const items = invoice.items || [];
  const nowTime = new Date().toLocaleString('fr-FR');
  const barcodeValue = String((invoice.reference || invoice.id) || '').replace(/[^0-9]/g, '') || '000000';
  const barcodeSVG = generateBarcodeSVG(barcodeValue);

  const printHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Facture - ${invoice.reference || 'ROKNO.POS'}</title>
      <style>
        * { 
          margin: 0; 
          padding: 0; 
          box-sizing: border-box; 
        }
        
        @page { 
          size: 80mm auto; 
          margin: 3mm; 
        }
        
        body { 
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
          color: #111827;
          background: #fff;
          width: 72mm;
          margin: 0 auto;
          padding: 0;
        }
        
        .logo { 
          width: 44px; 
          height: 44px; 
          display: block; 
          object-fit: contain; 
          margin: 0 auto 6px; 
        }
        
        .title { 
          text-align: center; 
          font-weight: 700; 
          font-size: 16px; 
          margin: 6px 0 10px; 
        }
        
        .pill { 
          display: block; 
          text-align: center; 
          padding: 6px 10px; 
          border: 1px solid #D1D5DB; 
          border-radius: 6px; 
          font-weight: 700; 
          font-size: 12px; 
          margin: 0 auto 6px; 
          width: fit-content;
        }
        
        table { 
          width: 100%; 
          border-collapse: collapse; 
          font-size: 12px; 
          margin: 6px 0; 
        }
        
        th, td { 
          padding: 4px 0; 
          text-align: left; 
        }
        
        th { 
          color: #6B7280; 
          font-weight: 600; 
        }
        
        .divider { 
          border: 0; 
          border-top: 1px dashed #9CA3AF; 
          margin: 6px 0; 
        }
        
        .total { 
          display: flex; 
          align-items: center; 
          justify-content: space-between; 
          margin: 6px 0; 
        }
        
        .amount { 
          font-size: 16px; 
          font-weight: 800; 
        }
        
        .chip { 
          display: inline-flex; 
          align-items: center; 
          gap: 6px; 
          border: 1px solid #E5E7EB; 
          border-radius: 8px; 
          padding: 6px 10px; 
          font-size: 12px; 
          background: #fff; 
          margin: 2px; 
        }
        
        .chips-row { 
          display: flex; 
          flex-wrap: wrap; 
          gap: 4px; 
          margin: 8px 0; 
        }
        
        .footer { 
          text-align: center; 
          font-size: 12px; 
          margin: 6px 0 8px; 
        }
        
        .footer b { 
          font-weight: 800; 
        }
        
        .muted { 
          color: #6B7280; 
        }
        
        .barcode-container { 
          text-align: center; 
          margin-top: 8px; 
        }
        
        .barcode-svg { 
          display: block; 
          margin: 0 auto; 
          max-width: 100%; 
          height: 36px; 
        }
        
        .barcode-text { 
          text-align: center; 
          font-size: 12px; 
          letter-spacing: 2px; 
          margin-top: 4px; 
          font-family: monospace; 
        }
        
        @media print {
          body { 
            width: 72mm; 
            margin: 0; 
            padding: 0; 
          }
          
          .barcode-svg {
            height: 36px;
          }
        }
      </style>
    </head>
    <body>
      <img class="logo" src="${logoUrl}" alt="Logo" />
      <div class="title">Facture de commande</div>
      
      <div class="pill">${invoice.reference || 'ROKNO.POS'}</div>
      
      <table>
        <thead>
          <tr>
            <th>Article</th>
            <th>Prix</th>
            <th>Qté</th>
            <th style="text-align:right">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.length === 0 ? '<tr><td colspan="4" class="muted">Aucun article</td></tr>' : ''}
          ${items.map((it) => `
            <tr>
              <td>${it.description}</td>
              <td>${fr.format(it.unitPrice)}</td>
              <td>${it.quantity}</td>
              <td style="text-align:right">${fr.format(it.unitPrice * it.quantity)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <hr class="divider" />
      
      <div class="total">
        <div style="display:flex; align-items:center; gap:6px">
          <span style="display:inline-flex;width:20px;height:20px;border:1px solid #E5E7EB;border-radius:4px;align-items:center;justify-content:center">📄</span>
          <span style="font-weight:700">Total</span>
        </div>
        <div class="amount">${fmtDA(invoice.total)}</div>
      </div>
      
      <div class="chips-row">
        <div class="chip">
          <span>📅</span>
          <span>${new Date(invoice.date).toLocaleDateString('fr-FR')}</span>
        </div>
        <div class="chip">
          <span>🧾</span>
          <span>Nb d'articles: ${items.length}</span>
        </div>
        <div class="chip">
          <span>👤</span>
          <span>Client: ${invoice.partyName || 'Inconnu'}</span>
        </div>
      </div>
      
      <div class="footer">
        <b>Toossar Pos</b> | TP
        <div class="muted" style="margin-top:4px">${nowTime}</div>
      </div>
      
      <div class="barcode-container">
        ${barcodeSVG}
        <div class="barcode-text">${barcodeValue}</div>
      </div>
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank', 'width=400,height=600');
  if (printWindow) {
    printWindow.document.write(printHtml);
    printWindow.document.close();
    
    // Wait for content to load then print
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }, 500);
    };
  }
};

// Fixed CSS for proper thermal printing
const PrintOnlyStyle = () => (
  <style>{`
    #receipt-preview-backdrop { 
      position: fixed; 
      inset: 0; 
      background: rgba(0,0,0,.45); 
      display:flex; 
      align-items:center; 
      justify-content:center; 
      z-index: 9999; 
    }
    #receipt-card { 
      background:#fff; 
      width: 360px; 
      border:1px solid #E5E7EB; 
      border-radius:12px; 
      box-shadow:0 10px 25px rgba(0,0,0,.35); 
      padding:12px; 
    }
    .title { text-align:center; font-weight:700; font-size:16px; margin: 6px 0 10px; color:#111827; }
    .logo { width:44px; height:44px; display:block; object-fit:contain; margin:0 auto 6px; }
    .topbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
    .left-actions, .right-actions { display:flex; gap:8px; align-items:center; }
    .btn { border-radius:8px; border:1px solid #D1D5DB; height:32px; padding:0 10px; display:inline-flex; align-items:center; gap:6px; font-weight:700; font-size:12px; cursor:pointer; }
    .btn.print { background:#EF4444; color:#fff; border-color:#EF4444; }
    .btn.close { background:#F3F4F6; color:#111827; }
    .pill { display:inline-block; padding:6px 10px; border:1px solid #D1D5DB; border-radius:6px; font-weight:700; font-size:12px; }
    .divider { border:0; border-top:1px dashed #9CA3AF; margin:10px 0; }
    table { width:100%; border-collapse: collapse; font-size:12px; }
    th, td { padding:8px 6px; }
    th { color:#6B7280; font-weight:600; text-align:left; }
    td { text-align:left; }
    .row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
    .box { border:1px solid #E5E7EB; border-radius:10px; padding:8px; background:#fff; }
    .total { display:flex; align-items:center; justify-content:space-between; }
    .amount { font-size:16px; font-weight:800; }
    .chip { display:inline-flex; align-items:center; gap:6px; border:1px solid #E5E7EB; border-radius:8px; padding:6px 10px; font-size:12px; background:#fff; }
    .muted { color:#6B7280; }
    .barcode { height:44px; background-image: repeating-linear-gradient(90deg, #000, #000 2px, #fff 2px, #fff 4px); margin: 12px auto 4px; width: 86%; }
    .barcode-text { text-align:center; font-size:12px; letter-spacing:2px; }
    .footer { text-align:center; font-size:12px; color:#111827; }
    .footer b { font-weight:800; }
  `}</style>
);

const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({ invoice: inv, onClose, onFinalize }) => {
  const items = inv.items || [];
  const nowTime = new Date().toLocaleString('fr-FR');
  // Use sale ID if available (stored in invoice.reference), fallback to invoice.id
  const barcodeValue = String((inv.reference || inv.id) || '').replace(/[^0-9]/g, '') || '000000';

  return (
    <div id="receipt-preview-backdrop" role="dialog" aria-modal="true">
      <PrintOnlyStyle />
      <div id="receipt-card">
        <div className="topbar">
          <div className="left-actions" />
          <div className="right-actions">
            <button className="btn print" onClick={() => printReceipt(inv)}>🖨️ Imprimer</button>
            <button className="btn" onClick={onFinalize}>✔️ Terminer</button>
            <button className="btn close" onClick={onClose}>✕</button>
          </div>
        </div>

        <img className="logo" src={logoUrl} alt="Logo" />
        <div className="title">Facture de commande</div>

        <div className="row" style={{justifyContent:'center', marginBottom:6}}>
          <span className="pill">{inv.reference || 'ROKNO.POS'}</span>
        </div>

        <table>
          <thead>
            <tr>
              <th>Article</th>
              <th>Prix</th>
              <th>Qté</th>
              <th style={{textAlign:'right'}}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td colSpan={4} className="muted">Aucun article</td></tr>
            )}
            {items.map((it, idx) => (
              <tr key={idx}>
                <td>{it.description}</td>
                <td>{fr.format(it.unitPrice)}</td>
                <td>{it.quantity}</td>
                <td style={{textAlign:'right'}}>{fr.format(it.unitPrice * it.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr className="divider" />

        <div className="box" style={{marginBottom:6}}>
          <div className="total">
            <div style={{display:'flex', alignItems:'center', gap:6}}>
              <span style={{display:'inline-flex',width:20,height:20,border:'1px solid #E5E7EB',borderRadius:4,alignItems:'center',justifyContent:'center'}}>📄</span>
              <span style={{fontWeight:700}}>Total</span>
            </div>
            <div className="amount">{fmtDA(inv.total)}</div>
          </div>
          <div className="row" style={{marginTop:8, gap:6}}>
            <div className="chip">
              <span>📅</span>
              <span>{new Date(inv.date).toLocaleDateString('fr-FR')}</span>
            </div>
            <div className="chip">
              <span>🧾</span>
              <span>Nb d'articles: {items.length}</span>
            </div>
            <div className="chip">
              <span>👤</span>
              <span>Client: {inv.partyName || 'Inconnu'}</span>
            </div>
          </div>
        </div>

        <div className="footer" style={{margin:'6px 0 8px'}}>
          <b>Toossar Pos</b> | TP
          <div className="muted" style={{marginTop:4}}>{nowTime}</div>
        </div>

        <div style={{display:'flex', justifyContent:'center', marginTop:8}}>
          <Barcode value={barcodeValue} format="CODE128" height={36} width={1} displayValue={true} fontSize={12} marginTop={0} marginBottom={0} />
        </div>
      </div>
    </div>
  );
};

export default ReceiptPreviewModal;