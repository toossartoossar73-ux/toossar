import React from 'react';
import { motion } from 'framer-motion';
import { Customer, Supplier, Sale, Purchase } from '../../types';
import Modal from '../common/Modal';
import { Printer } from 'lucide-react';

interface AccountStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  party: Customer | Supplier | null;
  transactions: (Sale | Purchase)[];
}

const AccountStatementModal: React.FC<AccountStatementModalProps> = ({ isOpen, onClose, party, transactions }) => {
  if (!party) return null;

  const handlePrint = () => {
    window.print();
  };

  const isCustomer = 'totalPurchases' in party;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Relevé de Compte - ${party.name}`}>
      <div className="printable-area">
        <div className="p-4 bg-white">
          <h3 className="text-xl font-bold mb-4">Relevé de Compte</h3>
          <div className="mb-4">
            <p><strong>{isCustomer ? 'Client' : 'Fournisseur'}:</strong> {party.name}</p>
            <p><strong>Adresse:</strong> {party.address}</p>
            <p><strong>Date:</strong> {new Date().toLocaleDateString('fr-FR')}</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 text-left">Date</th>
                <th className="p-2 text-left">Référence</th>
                <th className="p-2 text-right">Débit</th>
                <th className="p-2 text-right">Crédit</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx.id} className="border-b">
                  <td className="p-2">{new Date(tx.date).toLocaleDateString('fr-FR')}</td>
                  <td className="p-2">{tx.id}</td>
                  <td className="p-2 text-right text-red-600">{isCustomer ? tx.total.toFixed(2) : tx.paid.toFixed(2)} DA</td>
                  <td className="p-2 text-right text-green-600">{isCustomer ? tx.paid.toFixed(2) : tx.total.toFixed(2)} DA</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-bold">
              <tr>
                <td colSpan={2} className="p-2 text-right">Solde Final:</td>
                <td colSpan={2} className="p-2 text-right">{party.debt.toFixed(2)} DA</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <div className="mt-6 flex justify-end no-print">
        <motion.button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimer</span>
        </motion.button>
      </div>
    </Modal>
  );
};

export default AccountStatementModal;
