import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Eye, Edit, Trash2, Download, Package, TrendingUp, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { Purchase, Supplier } from '../../types';
import { exportToCSV } from '../../lib/export';
import Modal from '../common/Modal';
import ConfirmationModal from '../common/ConfirmationModal';
import PurchaseForm from '../forms/PurchaseForm';
import { useProductCatalog } from '../../context/ProductCatalogContext';
import { fetchSuppliers as apiFetchSuppliers, createPurchase as apiCreatePurchase, updatePurchase as apiUpdatePurchase, fetchPurchases as apiFetchPurchases, ApiSupplier, ApiPurchaseItem, ApiPurchase } from '../../lib/api';
import { printBonReception, renderBonReceptionHTML } from '../../lib/printBonReception';

const PurchasesModule: React.FC = () => {
  const { products, reloadProducts } = useProductCatalog();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);

  // Load suppliers and purchases from API
  useEffect(() => {
    (async () => {
      try {
        const apiList = await apiFetchSuppliers();
        const mapped: Supplier[] = apiList.map((s: ApiSupplier) => ({
          id: s.id,
          name: s.name,
          email: s.email || '',
          phone: s.phone || '',
          address: s.address || '',
          category: s.category || '',
          totalPurchases: Number(s.total_purchases || 0),
          debt: Number(s.debt || 0),
          credit: Number(s.credit || 0),
          lastOrder: s.last_order || new Date().toISOString(),
          status: (s.status as any) || 'active',
          paymentTerms: Number(s.payment_terms || 0),
          products: Number(s.products || 0),
        }));
        setSuppliers(mapped);
      } catch (e) {
        console.error(e);
        toast.error("Échec du chargement des fournisseurs");
      }

      try {
        const apiList: Array<Pick<ApiPurchase,'id'|'supplier_id'|'date'|'total'|'paid'|'status'>> = await apiFetchPurchases();
        const mapped: Purchase[] = apiList.map(p => ({
          id: p.id,
          supplierId: (p as any).supplier_id || '',
          date: (p.date ? new Date(p.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
          items: [],
          total: Number(p.total || 0),
          paid: Number(p.paid || 0),
          status: (p.status as any) || 'pending',
        }));
        setPurchases(mapped);
      } catch (e) {
        console.error(e);
        toast.error("Échec du chargement des achats");
      }
    })();
  }, []);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [isReceptionModalOpen, setIsReceptionModalOpen] = useState(false);
  const [selectedPrintId, setSelectedPrintId] = useState<string>('');
  const [previewPurchase, setPreviewPurchase] = useState<Purchase | null>(null);

  const handleOpenFormModal = async (purchase: Purchase | null) => {
    if (purchase && purchase.id) {
      try {
        // Load full purchase with items for editing
        const full = await (await import('../../lib/api')).fetchPurchase(purchase.id);
        const mapped: Purchase = {
          id: full.id,
          supplierId: (full as any).supplier_id || '',
          date: (full.date ? new Date(full.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
          items: (full.items || []).map(it => ({
            productId: it.product_id,
            quantity: Number(it.quantity),
            price: Number(it.price),
          })),
          total: Number(full.total || 0),
          paid: Number(full.paid || 0),
          status: (full.status as any) || 'pending',
        };
        setSelectedPurchase(mapped);
      } catch (e) {
        console.error(e);
        toast.error("Échec du chargement des détails de l'achat");
        // fallback to minimal data
        setSelectedPurchase(purchase);
      }
    } else {
      setSelectedPurchase(null);
    }
    setIsFormModalOpen(true);
  };

  const handleOpenDeleteModal = (purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setIsDeleteModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsFormModalOpen(false);
    setIsDeleteModalOpen(false);
    setIsReceptionModalOpen(false);
    setSelectedPurchase(null);
  };

  const handleSavePurchase = async (purchaseData: Purchase) => {
    try {
      const items: ApiPurchaseItem[] = purchaseData.items.map(it => ({
        product_id: it.productId,
        quantity: it.quantity,
        price: it.price,
      }));

      if (!items.length) {
        toast.error('Veuillez ajouter des articles');
        return;
      }

      if (purchaseData.id && purchases.find(p => p.id === purchaseData.id)) {
        // Update existing purchase
        const { total } = await apiUpdatePurchase(purchaseData.id, {
          supplier_id: purchaseData.supplierId || undefined,
          status: purchaseData.status,
          paid: purchaseData.paid,
          items,
        });
        setPurchases(prev => prev.map(p => p.id === purchaseData.id ? { ...purchaseData, total } : p));
        await reloadProducts();
        toast.success('Achat modifié avec succès');
      } else {
        // Create new purchase
        const { id, total } = await apiCreatePurchase({
          supplier_id: purchaseData.supplierId || undefined,
          status: purchaseData.status,
          paid: purchaseData.paid,
          items,
        });
        const saved: Purchase = { ...purchaseData, id, total };
        setPurchases(prev => [saved, ...prev]);
        await reloadProducts();
        toast.success('Achat enregistré et stock mis à jour');
      }

      handleCloseModals();
    } catch (e) {
      console.error(e);
      toast.error("Échec de l'enregistrement/modification de l'achat");
    }
  };

  const handleDeletePurchase = async () => {
    if (!selectedPurchase) return;
    try {
      const { deletePurchase: apiDeletePurchase } = await import('../../lib/api');
      await apiDeletePurchase(selectedPurchase.id);
      setPurchases(prev => prev.filter(p => p.id !== selectedPurchase.id));
      await reloadProducts();
      toast.success('Achat supprimé');
    } catch (e) {
      console.error(e);
      toast.error("Échec de la suppression de l'achat");
    }
    handleCloseModals();
  };

  const handlePrintReception = async (purchase: Purchase) => {
    try {
      // Ensure we have full purchase with items
      const api = await import('../../lib/api');
      const full = await api.fetchPurchase(purchase.id);
      const mapped: Purchase = {
        id: full.id,
        supplierId: (full as any).supplier_id || '',
        date: (full.date ? new Date(full.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
        items: (full.items || []).map((it: any) => ({ productId: it.product_id, quantity: Number(it.quantity), price: Number(it.price) })),
        total: Number(full.total || 0),
        paid: Number(full.paid || 0),
        status: (full.status as any) || 'pending',
      };
      const supplier = suppliers.find(s => s.id === mapped.supplierId);
      const productNameById: Record<string, string> = {};
      for (const pr of products) productNameById[pr.id] = pr.name;
      printBonReception({ purchase: mapped, supplier, productNameById });
    } catch (e) {
      console.error(e);
      toast.error("Impossible d'imprimer le Bon de Réception");
    }
  };

  const handleExport = () => {
    const dataToExport = purchases.map(p => ({
      ID: p.id,
      Date: new Date(p.date).toLocaleDateString('fr-FR'),
      Fournisseur: suppliers.find(s => s.id === p.supplierId)?.name || 'Inconnu',
      Total: p.total,
      Payé: p.paid,
      Statut: getStatusText(p.status),
    }));
    exportToCSV(dataToExport, 'achats.csv');
    toast.success('Données exportées avec succès!');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-green-100 text-green-800';
      case 'partial': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
      case 'returned': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'received': return 'Reçu';
      case 'partial': return 'Partiel';
      case 'pending': return 'En attente';
      case 'returned': return 'Retourné';
      default: return 'Inconnu';
    }
  };

  const totalPurchases = purchases.reduce((sum, purchase) => sum + purchase.total, 0);
  const totalPaid = purchases.reduce((sum, purchase) => sum + purchase.paid, 0);
  const totalPending = totalPurchases - totalPaid;

  return (
    <>
      <Modal
        isOpen={isFormModalOpen}
        onClose={handleCloseModals}
        title={selectedPurchase ? "Modifier l'Achat" : 'Ajouter un Nouvel Achat'}
      >
        <PurchaseForm 
          onClose={handleCloseModals} 
          onSave={handleSavePurchase}
          purchaseToEdit={selectedPurchase}
          suppliers={suppliers}
          products={products}
        />
      </Modal>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeletePurchase}
        title="Confirmer la Suppression"
        message={`Êtes-vous sûr de vouloir supprimer l'achat "${selectedPurchase?.id}" ? Cette action est irréversible.`}
      />

      <Modal
        isOpen={isReceptionModalOpen}
        onClose={handleCloseModals}
        title="Bon de Réception"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sélectionner l'achat</label>
            <select
              value={selectedPrintId}
              onChange={async (e) => {
                const id = e.target.value;
                setSelectedPrintId(id);
                setPreviewPurchase(null);
                if (!id) return;
                try {
                  const api = await import('../../lib/api');
                  const full = await api.fetchPurchase(id);
                  const mapped: Purchase = {
                    id: full.id,
                    supplierId: (full as any).supplier_id || '',
                    date: (full.date ? new Date(full.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
                    items: (full.items || []).map((it: any) => ({ productId: it.product_id, quantity: Number(it.quantity), price: Number(it.price) })),
                    total: Number(full.total || 0),
                    paid: Number(full.paid || 0),
                    status: (full.status as any) || 'pending',
                  };
                  setPreviewPurchase(mapped);
                } catch (err) {
                  console.error(err);
                  toast.error("Impossible de charger les articles");
                }
              }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">-- choisir --</option>
              {purchases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} | {new Date(p.date).toLocaleDateString('fr-FR')} | {suppliers.find(s => s.id === p.supplierId)?.name || 'Inconnu'}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-between space-x-2 items-center">
            <div className="flex-1">
              {selectedPrintId ? (
                <iframe
                  title="preview-br"
                  srcDoc={(() => {
                    try {
                      const p = previewPurchase || purchases.find(x => x.id === selectedPrintId);
                      if (!p) return '<div style="padding:12px;color:#6B7280">Sélection invalide</div>';
                      const supplier = suppliers.find(s => s.id === p.supplierId);
                      const productNameById: Record<string, string> = Object.fromEntries(products.map(pr => [pr.id, pr.name]));
                      return renderBonReceptionHTML({ purchase: p, supplier, productNameById });
                    } catch (e) {
                      return '<div style="padding:12px;color:#b91c1c">Erreur d\'aperçu</div>';
                    }
                  })()}
                  style={{ width: '100%', height: 380, border: '1px solid #e5e7eb', borderRadius: 8 }}
                />
              ) : (
                <div className="text-gray-500 text-sm p-4 border border-dashed rounded-lg">Aperçu s\'affichera ici après la sélection</div>
              )}
            </div>
            <div className="flex-none">
              <button onClick={handleCloseModals} className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50">Fermer</button>
              <button
                disabled={!selectedPrintId}
                onClick={() => {
                  const p = previewPurchase || purchases.find(x => x.id === selectedPrintId);
                  if (p) handlePrintReception(p);
                }}
                className={`ml-2 px-4 py-2 rounded-lg text-white ${selectedPrintId ? 'bg-purple-600 hover:bg-purple-700' : 'bg-gray-400 cursor-not-allowed'}`}
              >
                Imprimer
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Achats</h2>
          <p className="text-gray-600">Gérez vos achats, commandes fournisseurs et retours</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => handleOpenFormModal(null)} className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-purple-700">
                <Plus className="w-4 h-4" />
                <span>Nouvel Achat</span>
              </motion.button>
              <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-green-700">
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
              <div className="relative">
                <button onClick={() => { setSelectedPrintId(purchases[0]?.id || ''); setIsReceptionModalOpen(true); }} className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-orange-700">
                  <Package className="w-4 h-4" />
                  <span>Bon de Réception</span>
                </button>
              </div>
            </div>
            <div className="flex space-x-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Rechercher un achat..." className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"/>
              </div>
              <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Filter className="w-4 h-4 text-gray-600" />
              </button>
              <button onClick={() => setIsReceptionModalOpen(true)} className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50" title="Imprimer Bon de Réception">
                <Printer className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Total Achats</h3><p className="text-2xl font-bold text-gray-900">{totalPurchases.toLocaleString()} DA</p></div><div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><Package className="w-5 h-5 text-purple-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Montant Payé</h3><p className="text-2xl font-bold text-green-600">{totalPaid.toLocaleString()} DA</p></div><div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><TrendingUp className="w-5 h-5 text-green-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Reste à Payer</h3><p className="text-2xl font-bold text-red-600">{totalPending.toLocaleString()} DA</p></div><div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><Package className="w-5 h-5 text-red-600" /></div></div></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><div className="flex items-center justify-between"><div><h3 className="text-sm font-medium text-gray-500">Nombre d'Achats</h3><p className="text-2xl font-bold text-gray-900">{purchases.length}</p></div><div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><Package className="w-5 h-5 text-blue-600" /></div></div></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Référence</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {purchases.map((purchase, index) => (
                  <motion.tr key={purchase.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * index }} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{purchase.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(purchase.date).toLocaleDateString('fr-FR')}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{suppliers.find(s => s.id === purchase.supplierId)?.name || 'Inconnu'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{purchase.total.toLocaleString()} DA</td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(purchase.status)}`}>{getStatusText(purchase.status)}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex space-x-2">
                        <button className="text-blue-600 hover:text-blue-800" title="Voir"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenFormModal(purchase)} className="text-yellow-600 hover:text-yellow-800" title="Modifier"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleOpenDeleteModal(purchase)} className="text-red-600 hover:text-red-800" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default PurchasesModule;
