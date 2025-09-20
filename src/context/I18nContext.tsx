import React, { createContext, useContext, useMemo, useState } from 'react';

// Minimal i18n provider with FR and AR
export type Lang = 'fr' | 'ar';

type Dict = Record<string, string>;

const fr: Dict = {
  'nav.dashboard': 'Tableau de Bord',
  'nav.pos': 'Point de Vente',
  'nav.sales': 'Ventes',
  'nav.purchases': 'Achats',
  'nav.customers': 'Clients',
  'nav.suppliers': 'Fournisseurs',
  'nav.products': 'Produits',
  'nav.stock': 'Stock',
  'nav.orders': 'Commandes',
  'nav.invoicing': 'Facturation',
  'nav.payments': 'Règlements',
  'nav.debts': 'Dettes & Créances',
  'nav.cash': 'Caisse',
  'nav.reports': 'Rapports',
  'nav.alerts': 'Alertes',
  'nav.expiry': 'Produits Expirés',
  'nav.users': 'Utilisateurs',
  'nav.statistics': 'Statistiques',
  'nav.settings': 'Paramètres',
  'nav.inventory': 'Inventaire',

  'header.title': 'Système de Gestion Commerciale',
  'header.subtitle': 'Gérez votre entreprise de manière efficace et professionnelle',
  'header.session.none': 'Aucune session',
  'header.session.change': 'Changer',
  'header.session.clear': 'Vider',
  'header.lang': 'Langue',

  'dashboard.kpi.items': 'Articles en Stock',
  'dashboard.kpi.value': 'Valeur du Stock',
  'dashboard.chart.salesPurchases': 'Évolution des Ventes et Achats',
  'dashboard.chart.byCategory': 'Répartition par Catégorie',
  'dashboard.alerts.title': 'Alertes et Notifications',
  'dashboard.alert.lowStock': 'Stock bas pour',
  'dashboard.alert.expiringSoon': 'Expire bientôt',
  'dashboard.alert.expired': 'Expiré',

  'stock.title': 'Gestion du Stock',
  'stock.subtitle': 'Suivez tous les mouvements de votre inventaire',
  'stock.newIn': 'Nouvelle Entrée',
  'stock.newOut': 'Nouvelle Sortie',
  'stock.transfer': 'Transfert',
  'stock.searchMovements': 'Rechercher un mouvement...',
  'stock.kpi.value': 'Valeur du Stock',
  'stock.kpi.in30': 'Entrées (30j)',
  'stock.kpi.out30': 'Sorties (30j)',
  'stock.table.date': 'Date',
  'stock.table.product': 'Produit',
  'stock.table.type': 'Type',
  'stock.table.qty': 'Quantité',
  'stock.table.ref': 'Référence',
  'stock.table.notes': 'Notes',
  'stock.inventory.title': 'Inventaire',
  'stock.inventory.search': 'Rechercher un produit...',
  'stock.inventory.lowOnly': 'Stock bas uniquement',
  'stock.inventory.product': 'Produit',
  'stock.inventory.category': 'Catégorie',
  'stock.inventory.stock': 'Stock',
  'stock.inventory.min': 'Min',
  'stock.inventory.status': 'Statut',
  'stock.inventory.status.ok': 'OK',
  'stock.inventory.status.low': 'Bas',
  'stock.inventory.empty': 'Aucun produit à afficher',
  'statistics.stockByCategory': 'Niveaux de Stock par Catégorie',
};

const ar: Dict = {
  'nav.dashboard': 'لوحة التحكم',
  'nav.pos': 'نقطة البيع',
  'nav.sales': 'المبيعات',
  'nav.purchases': 'المشتريات',
  'nav.customers': 'الزبائن',
  'nav.suppliers': 'الموردون',
  'nav.products': 'المنتجات',
  'nav.stock': 'المخزون',
  'nav.orders': 'الطلبات',
  'nav.invoicing': 'الفوترة',
  'nav.payments': 'المدفوعات',
  'nav.debts': 'الديون والذمم',
  'nav.cash': 'الصندوق',
  'nav.reports': 'التقارير',
  'nav.alerts': 'التنبيهات',
  'nav.expiry': 'المنتجات المنتهية',
  'nav.users': 'المستخدمون',
  'nav.statistics': 'الإحصائيات',
  'nav.settings': 'الإعدادات',
  'nav.inventory': 'الجرد',

  'header.title': 'نظام إدارة تجارية',
  'header.subtitle': 'أدر مؤسستك بكفاءة واحترافية',
  'header.session.none': 'لا توجد جلسة',
  'header.session.change': 'تغيير',
  'header.session.clear': 'تفريغ',
  'header.lang': 'اللغة',

  'dashboard.kpi.items': 'عدد العناصر في المخزون',
  'dashboard.kpi.value': 'قيمة المخزون',
  'dashboard.chart.salesPurchases': 'تطور المبيعات والمشتريات',
  'dashboard.chart.byCategory': 'التوزيع حسب الفئة',
  'dashboard.alerts.title': 'التنبيهات والإشعارات',
  'dashboard.alert.lowStock': 'مخزون منخفض لـ',
  'dashboard.alert.expiringSoon': 'ينتهي قريبًا',
  'dashboard.alert.expired': 'منتهي الصلاحية',

  'stock.title': 'إدارة المخزون',
  'stock.subtitle': 'تابع جميع حركات الجرد',
  'stock.newIn': 'إدخال جديد',
  'stock.newOut': 'إخراج جديد',
  'stock.transfer': 'تحويل',
  'stock.searchMovements': 'ابحث عن حركة...',
  'stock.kpi.value': 'قيمة المخزون',
  'stock.kpi.in30': 'المدخلات (30ي)',
  'stock.kpi.out30': 'المخرجات (30ي)',
  'stock.table.date': 'التاريخ',
  'stock.table.product': 'المنتج',
  'stock.table.type': 'النوع',
  'stock.table.qty': 'الكمية',
  'stock.table.ref': 'المرجع',
  'stock.table.notes': 'ملاحظات',
  'stock.inventory.title': 'الجرد',
  'stock.inventory.search': 'ابحث عن منتج...',
  'stock.inventory.lowOnly': 'منخفض فقط',
  'stock.inventory.product': 'المنتج',
  'stock.inventory.category': 'الفئة',
  'stock.inventory.stock': 'المخزون',
  'stock.inventory.min': 'الحد الأدنى',
  'stock.inventory.status': 'الحالة',
  'stock.inventory.status.ok': 'جيد',
  'stock.inventory.status.low': 'منخفض',
  'stock.inventory.empty': 'لا توجد منتجات للعرض',
  'statistics.stockByCategory': 'مستويات المخزون حسب الفئة',
};

const dicts: Record<Lang, Dict> = { fr, ar };

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>('fr');
  const t = (key: string) => dicts[lang][key] ?? key;
  const value = useMemo(() => ({ lang, setLang, t }), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
};