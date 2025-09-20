import React, { useMemo, useState } from 'react';
import Modal from '../common/Modal';
import type { Product } from '../../types';
import Barcode from 'react-barcode';

interface LabelPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

// Compute EAN-13 check digit for 12-digit input
function ean13CheckDigit(data12: string): string {
  const digits = data12.split('').map(d => parseInt(d, 10));
  const sum = digits.reduce((acc, d, idx) => acc + d * (idx % 2 === 0 ? 1 : 3), 0);
  const mod = sum % 10;
  return String((10 - mod) % 10);
}

// Ensure a printable EAN-13: if 12 digits -> add checksum; if 13 digits -> validate/fix; otherwise try to derive
function ensureEan13(raw: string, fallbackSeed: string): string {
  const onlyDigits = (raw || '').replace(/\D+/g, '');
  if (onlyDigits.length === 12) return onlyDigits + ean13CheckDigit(onlyDigits);
  if (onlyDigits.length === 13) {
    const base = onlyDigits.slice(0, 12);
    const cd = ean13CheckDigit(base);
    return base + cd; // normalize check digit
  }
  // Derive from fallbackSeed digits; pad with zeros, then compute
  const seed = (fallbackSeed || '').replace(/\D+/g, '').padEnd(12, '0').slice(0, 12);
  const base = seed || String(Date.now()).slice(-12);
  return base + ean13CheckDigit(base);
}

const LabelPrintModal: React.FC<LabelPrintModalProps> = ({ isOpen, onClose, product }) => {
  // Guard before any hooks to keep hook order stable
  if (!isOpen || !product) return null;

  const [copies, setCopies] = useState<number>(1);
  const [paper, setPaper] = useState<'58' | '80'>('58'); // thermal width in mm
  const [variantName, setVariantName] = useState<string>('');
  const [layout, setLayout] = useState<'barcodeOnly' | 'namePriceOnly' | 'nameOnly' | 'full'>('full');
  const [nameSize, setNameSize] = useState<number>(12); // px
  const [priceSize, setPriceSize] = useState<number>(20); // px
  const [barcodeHeight, setBarcodeHeight] = useState<number>(44);
  const [barcodeWidth, setBarcodeWidth] = useState<number>(2);
  const [center, setCenter] = useState<boolean>(true);

  const codeToPrint = useMemo(() => {
    // If variant selected, find its barcode; else use product barcode
    const vBarcode = product.variants?.items?.find(v => v.name === variantName)?.barcode || '';
    const raw = (vBarcode || product.barcode || '').trim();
    return ensureEan13(raw, product.reference || product.id);
  }, [product, variantName]);

  const priceText = useMemo(() => {
    // If variant overrides price, show it; else product salePrice
    const vPrice = product.variants?.items?.find(v => v.name === variantName)?.salePrice;
    const price = (vPrice ?? product.salePrice);
    return price.toLocaleString('fr-FR', { minimumFractionDigits: 2 }) + ' DA';
  }, [product, variantName]);

  // px approximations: 58mm ~ 220px, 80mm ~ 302px at ~96dpi
  const widthPx = paper === '58' ? 220 : 302;
  // EAN-13 has 95 modules; ensure bars fit in the label width
  const computedBarWidth = useMemo(() => {
    const inner = widthPx - 24; // padding estimate inside the label
    const maxWidthPerModule = inner / 95;
    return Math.min(barcodeWidth, Math.max(1, Math.floor(maxWidthPerModule * 10) / 10));
  }, [widthPx, barcodeWidth]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Imprimer Étiquette: ${product.name}`}>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #label-area, #label-area * { visibility: visible !important; }
          #label-area { position: static !important; }
          .controls { display: none !important; }
          .label { page-break-inside: avoid; break-inside: avoid; }
        }
      `}</style>
      <div className="space-y-3">
        {/* Controls */}
        <div className="controls grid grid-cols-2 md:grid-cols-4 gap-2">
          {product.variants?.items?.length ? (
            <div>
              <label className="text-xs text-gray-600">Variante</label>
              <select value={variantName} onChange={e=>setVariantName(e.target.value)} className="w-full border rounded px-2 py-1">
                <option value="">(Sans variante)</option>
                {product.variants.items.map(v => (
                  <option key={v.name} value={v.name}>{v.name}</option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="text-xs text-gray-600">Mise en page</label>
            <select value={layout} onChange={e=>setLayout(e.target.value as any)} className="w-full border rounded px-2 py-1">
              <option value="full">Tous (Nom + Prix + Code-barres)</option>
              <option value="barcodeOnly">Code-barres فقط</option>
              <option value="namePriceOnly">الاسم + السعر</option>
              <option value="nameOnly">الاسم فقط</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Largeur étiquette</label>
            <select value={paper} onChange={e=>setPaper(e.target.value as any)} className="w-full border rounded px-2 py-1">
              <option value="58">Thermique 58mm</option>
              <option value="80">Thermique 80mm</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-600">Nombre d'étiquettes</label>
            <input type="number" min={1} value={copies} onChange={e=>setCopies(Math.max(1, parseInt(e.target.value||'1',10)))} className="w-full border rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-gray-600">Taille الاسم (px)</label>
            <input type="number" min={8} max={48} value={nameSize} onChange={e=>setNameSize(parseInt(e.target.value||'12',10)||12)} className="w-full border rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-gray-600">Taille السعر (px)</label>
            <input type="number" min={10} max={60} value={priceSize} onChange={e=>setPriceSize(parseInt(e.target.value||'20',10)||20)} className="w-full border rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-gray-600">Hauteur الباركود</label>
            <input type="number" min={20} max={100} value={barcodeHeight} onChange={e=>setBarcodeHeight(parseInt(e.target.value||'44',10)||44)} className="w-full border rounded px-2 py-1"/>
          </div>
          <div>
            <label className="text-xs text-gray-600">Largeur خطوط الباركود</label>
            <input type="number" min={1} max={4} step={0.2} value={barcodeWidth} onChange={e=>setBarcodeWidth(parseFloat(e.target.value)||2)} className="w-full border rounded px-2 py-1"/>
          </div>
          <div className="flex items-center gap-2">
            <input id="centered" type="checkbox" checked={center} onChange={e=>setCenter(e.target.checked)} />
            <label htmlFor="centered" className="text-xs text-gray-600">محاذاة في الوسط</label>
          </div>
          <div className="self-end text-right">
            <button onClick={()=>window.print()} className="px-3 py-2 bg-gray-800 text-white rounded">Imprimer</button>
          </div>
        </div>

        {/* Preview/Print area */}
        <div id="label-area" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {Array.from({ length: copies }).map((_, i) => (
            <div key={i} className="label border rounded p-2 bg-white overflow-hidden" style={{ width: widthPx }}>
              {/* Name */}
              {layout !== 'barcodeOnly' && (
                <div className={`${center ? 'text-center' : ''}`} style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.1 }} title={product.name}>
                  {product.name}{variantName ? ` - ${variantName}` : ''}
                </div>
              )}

              {/* Price */}
              {(layout === 'full' || layout === 'namePriceOnly') && (
                <div className={`${center ? 'text-center' : ''} mt-1`} style={{ fontSize: priceSize, fontWeight: 800 }}>
                  {priceText}
                </div>
              )}

              {/* Barcode */}
              {(layout === 'full' || layout === 'barcodeOnly') && (
                <div className={`mt-1 ${center ? 'flex justify-center' : ''}`}>
                  <div className="w-full overflow-hidden">
                    {!!codeToPrint && (
                      <Barcode
                        value={codeToPrint}
                        format="EAN13"
                        height={barcodeHeight}
                        width={computedBarWidth}
                        displayValue={true}
                        fontSize={Math.max(10, Math.min(18, Math.round(barcodeHeight/3)))}
                        textAlign="center"
                        textPosition="bottom"
                        textMargin={2}
                        background="#ffffff"
                        lineColor="#000000"
                        style={{ width: '100%', maxWidth: '100%' }}
                        preserveAspectRatio="xMidYMid meet"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Footer meta */}
              <div className="text-[10px] text-gray-600 mt-1 flex justify-between">
                <span>Réf: {product.reference}</span>
                {product.supplier ? <span>F: {product.supplier}</span> : <span />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};

export default LabelPrintModal;