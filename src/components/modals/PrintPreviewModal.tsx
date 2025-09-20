import React, { useMemo, useRef } from 'react';
import Modal from '../common/Modal';
import { type PrintInvoiceType } from '../../lib/printInvoice';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  html: string;
  type: PrintInvoiceType;
}

const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ isOpen, onClose, html, type }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const dims = useMemo(() => {
    const isThermal = type === 'thermal-pro' || type === 'thermal-ar';
    return {
      width: isThermal ? 420 : 920, // px
      height: isThermal ? 640 : 1100,
    };
  }, [type]);

  const handlePrint = () => {
    try {
      const w = iframeRef.current?.contentWindow;
      w?.focus();
      w?.print();
    } catch {}
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Aperçu d'impression">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-end gap-2">
          <button onClick={handlePrint} className="bg-red-600 text-white px-3 py-2 rounded">🖨️ Imprimer</button>
          <button onClick={onClose} className="px-3 py-2 rounded border">Fermer</button>
        </div>
        <div className="w-full overflow-auto flex justify-center">
          <iframe
            ref={iframeRef}
            title="invoice-preview"
            srcDoc={html}
            style={{ width: dims.width, height: dims.height, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}
          />
        </div>
      </div>
    </Modal>
  );
};

export default PrintPreviewModal;