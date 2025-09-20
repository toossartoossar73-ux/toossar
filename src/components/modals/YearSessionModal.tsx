import React, { useState } from 'react';
import Modal from '../common/Modal';
import { useYearSession } from '../../context/YearSessionContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const YearSessionModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { setSession } = useYearSession();
  const now = new Date();
  const currentYear = String(now.getFullYear());

  const [id, setId] = useState(currentYear);
  const [name, setName] = useState(`Session ${currentYear}`);
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !name.trim() || !startDate || !endDate) return;
    setSession({ id, name, startDate, endDate, createdAt: new Date().toISOString() });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Nouvelle Session Annuelle">
      <form onSubmit={save} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">Identifiant</label>
          <input value={id} onChange={e => setId(e.target.value)} className="w-full h-10 px-3 border-2 border-gray-200 rounded text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Nom</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full h-10 px-3 border-2 border-gray-200 rounded text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">Date début</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full h-10 px-3 border-2 border-gray-200 rounded text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date fin</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full h-10 px-3 border-2 border-gray-200 rounded text-sm" />
          </div>
        </div>
        <div className="flex justify-end space-x-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded border-2 border-gray-200">Annuler</button>
          <button type="submit" className="px-4 h-10 rounded bg-gray-900 text-white">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
};

export default YearSessionModal;