import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Product } from '../../types';
import Modal from '../common/Modal';
import { Printer } from 'lucide-react';

interface BarcodePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
}

const Barcode: React.FC<{ code: string }> = ({ code }) => {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-end h-16">
        {code.split('').map((char, index) => {
          const height = 10 + (parseInt(char, 16) % 6) * 5; // pseudo-random height
          const width = faker.helpers.arrayElement(['w-0.5', 'w-1']);
          return <div key={index} className={`bg-black ${width}`} style={{ height: `${height}px` }}></div>;
        })}
      </div>
      <p className="tracking-widest text-sm mt-1">{code}</p>
    </div>
  );
};

const BarcodePrintModal: React.FC<BarcodePrintModalProps> = ({ isOpen, onClose, products }) => {
  const [selectedProductId, setSelectedProductId] = useState<string | null>(products.length > 0 ? products[0].id : null);

  const selectedProduct = products.find(p => p.id === selectedProductId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Imprimer un Code-barres">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Sélectionner un produit</label>
          <select
            value={selectedProductId || ''}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="mt-1 block w-full p-2 border-gray-300 rounded-md shadow-sm"
          >
            {products.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {selectedProduct && (
          <div className="printable-area border-2 border-dashed border-gray-300 p-6 rounded-lg text-center">
            <h3 className="text-lg font-bold">{selectedProduct.name}</h3>
            <p className="text-2xl font-black my-2">{selectedProduct.salePrice.toFixed(2)} DA</p>
            <Barcode code={selectedProduct.barcode} />
          </div>
        )}

        <div className="mt-6 flex justify-end no-print">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handlePrint}
            disabled={!selectedProduct}
            className="bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-gray-700 disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer</span>
          </motion.button>
        </div>
      </div>
    </Modal>
  );
};

// Add a simple faker helper for barcode visualization
const faker = {
    helpers: {
        arrayElement: (arr) => arr[Math.floor(Math.random() * arr.length)]
    }
}

export default BarcodePrintModal;
