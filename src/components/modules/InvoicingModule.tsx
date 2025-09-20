import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Filter, Eye, Printer } from 'lucide-react';
import InvoiceDetailModal from '../modals/InvoiceDetailModal';
// import { generateInvoices } from '../../lib/faker';
import { Invoice } from '../../types';
import Modal from '../common/Modal';
import InvoiceForm from '../forms/InvoiceForm';
import toast from 'react-hot-toast';
import { buildInvoiceHtml, type PrintInvoiceType } from '../../lib/printInvoice';
import { listInvoices } from '../../lib/api';
import PrintPreviewModal from '../modals/PrintPreviewModal';
import ReceiptPreviewModal from '../pos/ReceiptPreviewModal';

const InvoicingModule: React.FC<{ setActiveModule?: (m: string) => void }> = ({ setActiveModule }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  React.useEffect(() => {
    (async () => {
      try {
        const api = await listInvoices();
        setInvoices(api.map(a => ({
          id: a.id,
          documentType: (a.document_type as any) || 'Facture',
          reference: a.reference || '',
          partyName: a.party_name,
          date: a.date || new Date().toISOString(),
          dueDate: a.due_date || new Date().toISOString(),
          total: Number(a.total || 0),
          paid: Number(a.paid || 0),
          status: (a.status as any) || 'Brouillon',
        })));
      } catch (e) { console.error(e); }
    })();
  }, []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [docType, setDocType] = useState<Invoice['documentType']>('Facture');
  const [printChoice, setPrintChoice] = useState<{ open: boolean; invoice: Invoice | null }>({ open: false, invoice: null });
  const [preview, setPreview] = useState<{ open: boolean; html: string; type: PrintInvoiceType } | null>(null);
  const [posReceipt, setPosReceipt] = useState<{ open: boolean; invoice: Invoice | null } | null>(null);
  const [detail, setDetail] = useState<{ open: boolean; invoice: Invoice | null }>({ open: false, invoice: null });

  const handleOpenModal = (type: Invoice['documentType']) => {
    setDocType(type);
    setIsModalOpen(true);
  };

  const handleSaveInvoice = (invoice: Invoice) => {
    setInvoices(prev => [invoice, ...prev]);
    toast.success(`${invoice.documentType} enregistrée!`);
    setIsModalOpen(false);
  };

  const getStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'Payée': return 'bg-green-100 text-green-800';
      case 'Partielle': return 'bg-yellow-100 text-yellow-800';
      case 'En retard': return 'bg-red-100 text-red-800';
      case 'Envoyée': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + inv.paid, 0);
  const totalDue = totalInvoiced - totalPaid;

  return (
    <>
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Nouveau Document: ${docType}`}>
        <InvoiceForm onClose={() => setIsModalOpen(false)} onSave={handleSaveInvoice} docType={docType} />
      </Modal>

      <div className="p-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Facturation et Documents</h2>
          <p className="text-gray-600">Gérez toutes vos factures, devis et bons de livraison</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="flex space-x-2">
              <button onClick={() => handleOpenModal('Facture')} className="bg-red-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-red-700"><Plus className="w-4 h-4" /><span>Nouvelle Facture</span></button>
              <button onClick={() => handleOpenModal('Facture Proforma')} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700"><Plus className="w-4 h-4" /><span>Nouveau Devis</span></button>
            </div>
            <div className="flex items-center space-x-2">
              <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" /><input type="text" placeholder="Rechercher un document..." className="pl-10 pr-4 py-2 border rounded-lg focus:ring-red-500"/></div>
              <button className="p-2 border rounded-lg hover:bg-gray-50"><Filter className="w-4 h-4 text-gray-600" /></button>
              <button
                onClick={async () => {
                  if (!window.confirm('حذف كل الفواتير نهائياً؟ هذا الإجراء لا يمكن التراجع عنه.')) return;
                  try {
                    const { deleteAllInvoices } = await import('../../lib/api');
                    await deleteAllInvoices();
                    setInvoices([]);
                    toast.success('تم حذف جميع الفواتير');
                  } catch (e) {
                    toast.error('فشل حذف جميع الفواتير');
                  }
                }}
                className="px-3 py-2 border rounded-lg text-red-600 hover:bg-red-50"
                title="Supprimer toutes les factures"
              >
                Supprimer tout
              </button>
            </div>
          </div>
        </motion.div>
        
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Total Facturé</h3><p className="text-2xl font-bold text-gray-900">{totalInvoiced.toLocaleString('fr-FR')} DA</p></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Total Encaissé</h3><p className="text-2xl font-bold text-green-600">{totalPaid.toLocaleString('fr-FR')} DA</p></div>
          <div className="bg-white p-4 rounded-lg shadow-sm border"><h3 className="text-sm font-medium text-gray-500">Montant Dû</h3><p className="text-2xl font-bold text-red-600">{totalDue.toLocaleString('fr-FR')} DA</p></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Document</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Client/Fournisseur</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoices.map((inv, index) => (
                <motion.tr key={inv.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} className="hover:bg-gray-50">
                  <td className="p-3"><div className="font-medium text-gray-800">{inv.id}</div><div className="text-sm text-gray-500">{inv.documentType}</div></td>
                  <td className="p-3 text-sm text-gray-600">{inv.partyName}</td>
                  <td className="p-3 text-sm text-gray-500">{new Date(inv.date).toLocaleDateString('fr-FR')}</td>
                  <td className="p-3 text-sm font-medium text-gray-800">{inv.total.toLocaleString('fr-FR')} DA</td>
                  <td className="p-3"><span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(inv.status)}`}>{inv.status}</span></td>
                  <td className="p-3"><div className="flex space-x-2">
                        <button
                          className="text-blue-600 p-1"
                          title="Voir"
                          onClick={async () => {
                            try {
                              const { getInvoiceItems } = await import('../../lib/api');
                              const items = await getInvoiceItems(inv.id);
                              const enriched = {
                                ...inv,
                                items: items.map(it => ({
                                  description: it.description,
                                  quantity: Number(it.quantity),
                                  unitPrice: Number(it.unit_price),
                                })),
                              } as Invoice;
                              setDetail({ open: true, invoice: enriched });
                            } catch (e) {
                              // fallback: open without items
                              setDetail({ open: true, invoice: inv });
                            }
                          }}
                        >
                          <Eye className="w-4 h-4"/>
                        </button>
                        {setActiveModule && (
                          <button
                            className="text-indigo-600 p-1"
                            title="Modifier au POS"
                            onClick={() => {
                              try {
                                localStorage.setItem('pos_edit_sale_id', inv.reference);
                              } catch {}
                              setActiveModule('pos');
                            }}
                          >
                            ✎
                          </button>
                        )}
                        <button className="text-green-600 p-1" onClick={() => setPrintChoice({ open: true, invoice: inv })} title="Imprimer"><Printer className="w-4 h-4"/></button>
                        <button className="text-purple-600 p-1" onClick={async () => {
                          try {
                            const { returnInvoice } = await import('../../lib/api');
                            await returnInvoice(inv.id);
                            setInvoices(prev => prev.filter(x => x.id !== inv.id));
                            toast.success('تم إرجاع الفاتورة واسترجاع المخزون');
                          } catch (e) {
                            toast.error('فشل إرجاع الفاتورة');
                          }
                        }}>Retour</button>
                      </div></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>

      {/* Print choice modal */}
      <Modal isOpen={printChoice.open} onClose={() => setPrintChoice({ open: false, invoice: null })} title="Impression de la facture">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Choisissez le format d'impression:</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <button
              onClick={async () => {
                if (!printChoice.invoice) return;
                try {
                  const { getInvoiceItems } = await import('../../lib/api');
                  const items = await getInvoiceItems(printChoice.invoice.id);
                  const enriched = {
                    ...printChoice.invoice,
                    items: items.map(it => ({ description: it.description, quantity: Number(it.quantity), unitPrice: Number(it.unit_price) }))
                  };
                  const html = buildInvoiceHtml(enriched, 'a4-pro');
                  setPreview({ open: true, html, type: 'a4-pro' });
                } catch {
                  const html = buildInvoiceHtml(printChoice.invoice, 'a4-pro');
                  setPreview({ open: true, html, type: 'a4-pro' });
                } finally {
                  setPrintChoice({ open: false, invoice: null });
                }
              }}
              className="border rounded p-3 hover:bg-gray-50 text-left"
            >
              <div className="font-semibold mb-1">Facture A4 Professionnelle</div>
              <div className="text-xs text-gray-500">Mise en page soignée avec totaux et en-tête.</div>
            </button>
            <button
              onClick={async () => {
                if (!printChoice.invoice) return;
                try {
                  const { getInvoiceItems } = await import('../../lib/api');
                  const items = await getInvoiceItems(printChoice.invoice.id);
                  const enriched = {
                    ...printChoice.invoice,
                    items: items.map(it => ({ description: it.description, quantity: Number(it.quantity), unitPrice: Number(it.unit_price) }))
                  };
                  const html = buildInvoiceHtml(enriched, 'a4-simple');
                  setPreview({ open: true, html, type: 'a4-simple' });
                } catch {
                  const html = buildInvoiceHtml(printChoice.invoice, 'a4-simple');
                  setPreview({ open: true, html, type: 'a4-simple' });
                } finally {
                  setPrintChoice({ open: false, invoice: null });
                }
              }}
              className="border rounded p-3 hover:bg-gray-50 text-left"
            >
              <div className="font-semibold mb-1">Facture A4 Simple</div>
              <div className="text-xs text-gray-500">Version rapide وخفيفة للطباعة.</div>
            </button>
            <button
              onClick={async () => {
                if (!printChoice.invoice) return;
                try {
                  const { getInvoiceItems } = await import('../../lib/api');
                  const items = await getInvoiceItems(printChoice.invoice.id);
                  const enriched = {
                    ...printChoice.invoice,
                    items: items.map(it => ({ description: it.description, quantity: Number(it.quantity), unitPrice: Number(it.unit_price) }))
                  };
                  const html = buildInvoiceHtml(enriched, 'thermal-pro');
                  setPreview({ open: true, html, type: 'thermal-pro' });
                } catch {
                  const html = buildInvoiceHtml(printChoice.invoice, 'thermal-pro');
                  setPreview({ open: true, html, type: 'thermal-pro' });
                } finally {
                  setPrintChoice({ open: false, invoice: null });
                }
              }}
              className="border rounded p-3 hover:bg-gray-50 text-left"
            >
              <div className="font-semibold mb-1">Facture حرارية احترافية (80mm)</div>
              <div className="text-xs text-gray-500">ملائمة لطابعات الكاشير 80mm.</div>
            </button>
            <button
              onClick={async () => {
                if (!printChoice.invoice) return;
                try {
                  const { getInvoiceItems } = await import('../../lib/api');
                  const items = await getInvoiceItems(printChoice.invoice.id);
                  const enriched = {
                    ...printChoice.invoice,
                    items: items.map(it => ({ description: it.description, quantity: Number(it.quantity), unitPrice: Number(it.unit_price) }))
                  };
                  setPosReceipt({ open: true, invoice: enriched as any });
                } catch {
                  setPosReceipt({ open: true, invoice: printChoice.invoice });
                } finally {
                  setPrintChoice({ open: false, invoice: null });
                }
              }}
              className="border rounded p-3 hover:bg-gray-50 text-left"
            >
              <div className="font-semibold mb-1">فاتورة حرارية عربية (80mm)</div>
              <div className="text-xs text-gray-500">قالب عربي RTL للطابعات الحرارية (نفس وصل شاشة البيع).</div>
            </button>
          </div>
        </div>
      </Modal>

      {/* Print Preview */}
      {preview?.open && (
        <PrintPreviewModal
          isOpen={preview.open}
          onClose={() => setPreview(null)}
          html={preview.html}
          type={preview.type}
        />
      )}

      {/* POS Receipt (Arabic thermal) - exactly like POS screen */}
      {posReceipt?.open && posReceipt.invoice && (
        <ReceiptPreviewModal
          invoice={posReceipt.invoice}
          onClose={() => setPosReceipt(null)}
          onFinalize={() => setPosReceipt(null)}
        />
      )}

      {/* Details modal (receipt-like with print button) */}
      <InvoiceDetailModal
        isOpen={detail.open}
        onClose={() => setDetail({ open: false, invoice: null })}
        invoice={detail.invoice}
      />
    </>
  );
};

export default InvoicingModule;
