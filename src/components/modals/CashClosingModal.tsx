import React from 'react';
import { motion } from 'framer-motion';
import Modal from '../common/Modal';
import { Printer, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

interface CashClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalIn: number;
  totalOut: number;
  balance: number;
}

const CashClosingModal: React.FC<CashClosingModalProps> = ({ isOpen, onClose, totalIn, totalOut, balance }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Clôture de Caisse">
      <div className="printable-area">
        <div className="p-4 bg-white text-center">
          <h3 className="text-xl font-bold mb-4">Rapport de Clôture de Caisse</h3>
          <p className="mb-6">Date: {new Date().toLocaleString('fr-FR')}</p>
          <div className="space-y-4 text-left max-w-sm mx-auto">
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-2">
                <TrendingUp className="text-green-600" />
                <span className="font-medium">Total Encaissements</span>
              </div>
              <span className="font-bold text-green-600">{totalIn.toFixed(2)} DA</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
              <div className="flex items-center space-x-2">
                <TrendingDown className="text-red-600" />
                <span className="font-medium">Total Décaissements</span>
              </div>
              <span className="font-bold text-red-600">{totalOut.toFixed(2)} DA</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border-t-2 border-blue-200">
              <div className="flex items-center space-x-2">
                <DollarSign className="text-blue-600" />
                <span className="font-bold text-lg">Solde Final</span>
              </div>
              <span className={`font-bold text-lg ${balance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>{balance.toFixed(2)} DA</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-3 no-print">
        <motion.button
          onClick={onClose}
          className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300"
        >
          Fermer
        </motion.button>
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

export default CashClosingModal;
