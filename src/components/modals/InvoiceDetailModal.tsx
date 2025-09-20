import React from 'react';
import Modal from '../common/Modal';
import { Printer } from 'lucide-react';
import { Invoice } from '../../types';

interface InvoiceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}

const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({ isOpen, onClose, invoice }) => {
  if (!invoice) return null;

  const handlePrint = () => {
    // we rely on printInvoice from callers; here just trigger window.print for built-in modal content printing
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Détails ${invoice.documentType} #${invoice.id}`}>
      <div className="printable-area">
        <div className="p-4 bg-white">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{invoice.documentType}</h2>
              <p className="text-gray-500">Référence: {invoice.reference || '-'}</p>
              <p className="text-gray-500">Date: {new Date(invoice.date).toLocaleDateString('fr-FR')}</p>
            </div>
            <div className="text-right">
              <h3 className="font-bold text-lg">Toossar Pos</h3>
              <p className="text-sm text-gray-600">Cité 1200 Logements, Alger</p>
              <p className="text-sm text-gray-600">contact@toossarpos.dz</p>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="font-bold text-gray-700">Partie:</h4>
            <p className="text-gray-600">{invoice.partyName}</p>
          </div>

          <table className="w-full mb-6">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left text-sm font-semibold text-gray-700">Article</th>
                <th className="p-2 text-center text-sm font-semibold text-gray-700">Qté</th>
                <th className="p-2 text-right text-sm font-semibold text-gray-700">PU</th>
                <th className="p-2 text-right text-sm font-semibold text-gray-700">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(invoice.items || []).map((it, idx) => (
                <tr key={idx}>
                  <td className="p-2">{it.description}</td>
                  <td className="p-2 text-center">{it.quantity}</td>
                  <td className="p-2 text-right">{Number(it.unitPrice).toFixed(2)} DA</td>
                  <td className="p-2 text-right">{(Number(it.unitPrice) * Number(it.quantity)).toFixed(2)} DA</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full md:w-1/2">
              <div className="flex justify-between text-gray-700">
                <p>Sous-total:</p>
                <p>{(((invoice.items || []).reduce((s, x) => s + Number(x.unitPrice) * Number(x.quantity), 0)) + (invoice.discount || 0)).toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between text-gray-700">
                <p>Remise:</p>
                <p>{Number(invoice.discount || 0).toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between text-gray-700">
                <p>Taxe:</p>
                <p>{Number(invoice.tax || 0).toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between font-bold text-xl text-gray-800 border-t pt-2 mt-2">
                <p>TOTAL:</p>
                <p>{Number(invoice.total || 0).toFixed(2)} DA</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end no-print">
        <button onClick={handlePrint} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700">
          <Printer className="w-4 h-4" />
          <span>Imprimer</span>
        </button>
      </div>
    </Modal>
  );
};

export default InvoiceDetailModal;