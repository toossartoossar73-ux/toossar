import React from 'react';
import { Sale } from '../../types';
import Modal from '../common/Modal';
import { Printer } from 'lucide-react';

interface SaleDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
}

const SaleDetailModal: React.FC<SaleDetailModalProps> = ({ isOpen, onClose, sale }) => {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Détails de la Vente #${sale.id}`}>
      <div className="printable-area">
        <div className="p-4 bg-white">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">FACTURE</h2>
              <p className="text-gray-500">Référence: {sale.id}</p>
              <p className="text-gray-500">Date: {new Date(sale.date).toLocaleDateString('fr-FR')}</p>
            </div>
            <div className="text-right">
              <h3 className="font-bold text-lg">Toossar Pos</h3>
              <p className="text-sm text-gray-600">Cité 1200 Logements, Alger</p>
              <p className="text-sm text-gray-600">contact@toossarpos.dz</p>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="font-bold text-gray-700">Client:</h4>
            <p className="text-gray-600">{sale.customer.name}</p>
            <p className="text-gray-600">{sale.customer.address}</p>
            <p className="text-gray-600">{sale.customer.phone}</p>
          </div>

          <table className="w-full mb-6">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left text-sm font-semibold text-gray-700">Produit</th>
                <th className="p-2 text-center text-sm font-semibold text-gray-700">Qté</th>
                <th className="p-2 text-right text-sm font-semibold text-gray-700">Prix Unitaire</th>
                <th className="p-2 text-right text-sm font-semibold text-gray-700">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sale.items.map(item => (
                <tr key={item.id}>
                  <td className="p-2">{item.name}</td>
                  <td className="p-2 text-center">{item.quantity}</td>
                  <td className="p-2 text-right">{item.salePrice.toFixed(2)} DA</td>
                  <td className="p-2 text-right">{(item.salePrice * item.quantity).toFixed(2)} DA</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-full md:w-1/2">
              <div className="flex justify-between text-gray-700">
                <p>Sous-total:</p>
                <p>{(sale.total + sale.discount).toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between text-gray-700">
                <p>Remise:</p>
                <p>{sale.discount.toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between font-bold text-xl text-gray-800 border-t pt-2 mt-2">
                <p>TOTAL:</p>
                <p>{sale.total.toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between text-green-600">
                <p>Payé:</p>
                <p>{sale.paid.toFixed(2)} DA</p>
              </div>
              <div className="flex justify-between font-bold text-red-600">
                <p>Reste à payer:</p>
                <p>{(sale.total - sale.paid).toFixed(2)} DA</p>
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

export default SaleDetailModal;
