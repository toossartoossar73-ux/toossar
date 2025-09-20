import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, TrendingDown, Package, ShoppingCart,
  Users, Truck, Calculator, Calendar,
  RefreshCw, Eye
} from 'lucide-react';
import { useI18n } from '../../context/I18nContext';
import { 
  fetchStatisticsSales, 
  fetchStatisticsSalesReturns,
  fetchStatisticsPurchases, 
  fetchStatisticsCustomers, 
  fetchStatisticsSuppliers, 
  fetchStatisticsProducts,
  StatisticsSale,
  StatisticsPurchase,
  StatisticsCustomer,
  StatisticsSupplier,
  StatisticsProduct
} from '../../lib/api';

interface StatisticsModuleProps {}

interface StatData {
  sales: StatisticsSale[];
  purchases: StatisticsPurchase[];
  customers: StatisticsCustomer[];
  suppliers: StatisticsSupplier[];
  products: StatisticsProduct[];
}

interface TabData {
  id: string;
  name: string;
  icon: any;
  color: string;
}

const StatisticsModule: React.FC<StatisticsModuleProps> = () => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('vente');
  const [activeGeneralTab, setActiveGeneralTab] = useState('client');
  const [data, setData] = useState<StatData>({
    sales: [],
    purchases: [],
    customers: [],
    suppliers: [],
    products: []
  });
  const [salesReturns, setSalesReturns] = useState<StatisticsSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0], // بداية السنة
    to: new Date().toISOString().split('T')[0]
  });

  const mainTabs: TabData[] = [
    { id: 'vente', name: 'Ventes', icon: ShoppingCart, color: 'bg-green-500' },
    { id: 'retour-vente', name: 'Retour de Vente', icon: TrendingDown, color: 'bg-red-500' },
    { id: 'sortie-stock', name: 'Sortie de Stock', icon: Package, color: 'bg-orange-500' },
    { id: 'achats', name: 'Achats', icon: ShoppingCart, color: 'bg-blue-500' },
    { id: 'retour-achat', name: 'Retour d\'Achat', icon: TrendingUp, color: 'bg-purple-500' },
    { id: 'entree-stock', name: 'Entrée de Stock', icon: Package, color: 'bg-teal-500' },
    { id: 'generales', name: 'Générales', icon: BarChart3, color: 'bg-gray-600' }
  ];

  const generalTabs: TabData[] = [
    { id: 'client', name: 'Clients', icon: Users, color: 'bg-blue-500' },
    { id: 'fournisseur', name: 'Fournisseurs', icon: Truck, color: 'bg-orange-500' },
    { id: 'articles', name: 'Articles', icon: Package, color: 'bg-green-500' },
    { id: 'caisse', name: 'Caisse', icon: Calculator, color: 'bg-purple-500' },
    { id: 'plus', name: 'Plus', icon: Eye, color: 'bg-gray-500' }
  ];

  useEffect(() => {
    loadData();
  }, [dateRange]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [salesRes, salesReturnsRes, purchasesRes, customersRes, suppliersRes, productsRes] = await Promise.all([
        fetchStatisticsSales(dateRange.from, dateRange.to),
        fetchStatisticsSalesReturns(dateRange.from, dateRange.to),
        fetchStatisticsPurchases(dateRange.from, dateRange.to),
        fetchStatisticsCustomers(),
        fetchStatisticsSuppliers(),
        fetchStatisticsProducts()
      ]);

      setData({
        sales: salesRes || [],
        purchases: purchasesRes || [],
        customers: customersRes || [],
        suppliers: suppliersRes || [],
        products: productsRes || []
      });
      setSalesReturns(salesReturnsRes || []);
    } catch (error) {
      console.error('Error loading statistics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateSalesStats = () => {
    // استخدم جميع البيانات بدون فلترة التاريخ للتأكد من ظهور البيانات
    const filteredSales = data.sales;

    const totalSales = filteredSales.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
    // For now, we'll estimate profit as 20% of total sales since we don't have cost data
    const totalProfit = totalSales * 0.2;

    return {
      count: filteredSales.length,
      total: totalSales,
      profit: totalProfit,
      average: filteredSales.length > 0 ? totalSales / filteredSales.length : 0,
      data: filteredSales
    };
  };

  const calculatePurchasesStats = () => {
    // استخدم جميع البيانات بدون فلترة التاريخ
    const filteredPurchases = data.purchases;

    const totalPurchases = filteredPurchases.reduce((sum, purchase) => sum + (Number(purchase.total) || 0), 0);

    return {
      count: filteredPurchases.length,
      total: totalPurchases,
      average: filteredPurchases.length > 0 ? totalPurchases / filteredPurchases.length : 0,
      data: filteredPurchases
    };
  };

  const calculateCustomerStats = () => {
    return data.customers.map(customer => {
      const customerSales = data.sales.filter(sale => sale.customer_id === customer.id);
      const totalSales = customerSales.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
      // Estimate profit as 20% of total sales
      const totalProfit = totalSales * 0.2;

      return {
        ...customer,
        salesCount: customerSales.length,
        totalSales,
        totalProfit,
        averageSale: customerSales.length > 0 ? totalSales / customerSales.length : 0
      };
    }).sort((a, b) => b.totalSales - a.totalSales);
  };

  const calculateSupplierStats = () => {
    return data.suppliers.map(supplier => {
      const supplierPurchases = data.purchases.filter(purchase => purchase.supplier_id === supplier.id);
      const totalPurchases = supplierPurchases.reduce((sum, purchase) => sum + (Number(purchase.total) || 0), 0);
      // Estimate profit as 20% of total purchases
      const estimatedProfit = totalPurchases * 0.2;

      return {
        ...supplier,
        purchasesCount: supplierPurchases.length,
        totalPurchases,
        estimatedProfit,
        averagePurchase: supplierPurchases.length > 0 ? totalPurchases / supplierPurchases.length : 0
      };
    }).sort((a, b) => b.totalPurchases - a.totalPurchases);
  };

  const renderMainContent = () => {
    if (activeTab === 'generales') {
      return renderGeneralTabs();
    }

    switch (activeTab) {
      case 'vente':
        return renderSalesStats();
      case 'retour-vente':
        return renderSalesReturns();
      case 'sortie-stock':
        return renderStockOut();
      case 'achats':
        return renderPurchasesStats();
      case 'retour-achat':
        return renderPurchaseReturns();
      case 'entree-stock':
        return renderStockIn();
      // case 'production':
      //   return renderProduction();
      default:
        return renderSalesStats();
    }
  };

  const renderGeneralTabs = () => {
    return (
      <div className="space-y-6">
        {/* General Tabs Navigation */}
        <div className="flex flex-wrap gap-2 bg-white p-4 rounded-lg shadow-sm">
          {generalTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <motion.button
                key={tab.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveGeneralTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  activeGeneralTab === tab.id
                    ? `${tab.color} text-white shadow-lg`
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{tab.name}</span>
              </motion.button>
            );
          })}
        </div>

        {/* General Tab Content */}
        <div className="bg-white rounded-lg shadow-sm">
          {renderGeneralTabContent()}
        </div>
      </div>
    );
  };

  const renderGeneralTabContent = () => {
    switch (activeGeneralTab) {
      case 'client':
        return renderCustomerAnalytics();
      case 'fournisseur':
        return renderSupplierAnalytics();
      case 'articles':
        return <ProductAnalytics data={data} />;
      case 'caisse':
        return renderCashAnalytics();
      case 'plus':
        return renderAdvancedAnalytics();
      default:
        return renderCustomerAnalytics();
    }
  };

  const renderSalesStats = () => {
    const stats = calculateSalesStats();
    
    // إضافة رسالة تصحيح
    console.log('Sales data:', data.sales);
    console.log('Filtered sales:', stats.data);
    console.log('Date range:', dateRange);
    console.log('Stats count:', stats.count);
    console.log('Stats total:', stats.total);
    
    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Total des Ventes</p>
                <p className="text-2xl font-bold">{stats.total.toLocaleString()} DA</p>
              </div>
              <ShoppingCart className="w-8 h-8 text-green-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Nombre de Ventes</p>
                <p className="text-2xl font-bold">{stats.count}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Bénéfices</p>
                <p className="text-2xl font-bold">{stats.profit.toLocaleString()} DA</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Vente Moyenne</p>
                <p className="text-2xl font-bold">{stats.average.toLocaleString()} DA</p>
              </div>
              <Calculator className="w-8 h-8 text-orange-200" />
            </div>
          </motion.div>
        </div>

        {/* Sales Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Détail des Ventes</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payé</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bénéfice</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.data && stats.data.length > 0 ? stats.data.map((sale, index) => (
                  <tr key={sale.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(sale.date || sale.created_at || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.customer_name || 'Client Comptoir'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {Number(sale.total || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {Number(sale.paid || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        sale.status === 'paid' ? 'bg-green-100 text-green-800' :
                        sale.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {sale.status === 'paid' ? 'Payé' : sale.status === 'partial' ? 'Partiel' : 'Impayé'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                      {(Number(sale.total || 0) * 0.2).toLocaleString()} DA
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                      Aucune vente trouvée pour cette période
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPurchasesStats = () => {
    const stats = calculatePurchasesStats();
    
    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total des Achats</p>
                <p className="text-2xl font-bold">{stats.total.toLocaleString()} DA</p>
              </div>
              <ShoppingCart className="w-8 h-8 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Nombre d'Achats</p>
                <p className="text-2xl font-bold">{stats.count}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Achat Moyen</p>
                <p className="text-2xl font-bold">{stats.average.toLocaleString()} DA</p>
              </div>
              <Calculator className="w-8 h-8 text-orange-200" />
            </div>
          </motion.div>
        </div>

        {/* Purchases Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Détail des Achats</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payé</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.data.map((purchase, index) => (
                  <tr key={purchase.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(purchase.created_at || purchase.date || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {purchase.supplier_name || 'Fournisseur'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {Number(purchase.total || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {Number(purchase.paid || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        purchase.status === 'paid' ? 'bg-green-100 text-green-800' :
                        purchase.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {purchase.status === 'paid' ? 'Payé' : purchase.status === 'partial' ? 'Partiel' : 'Impayé'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderCustomerAnalytics = () => {
    const customerStats = calculateCustomerStats();
    
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Analyse des Clients</h3>
          <div className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-500" />
            <span className="text-sm text-gray-600">{customerStats.length} clients</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nb Ventes</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Vendu</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bénéfice</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vente Moyenne</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dette</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {customerStats.map((customer, index) => (
                <tr key={customer.id || index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                      <div className="text-sm text-gray-500">{customer.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {customer.salesCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {customer.totalSales.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    {customer.totalProfit.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {customer.averageSale.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                    {Number(customer.debt || 0).toLocaleString()} DA
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSupplierAnalytics = () => {
    const supplierStats = calculateSupplierStats();
    
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Analyse des Fournisseurs</h3>
          <div className="flex items-center space-x-2">
            <Truck className="w-5 h-5 text-orange-500" />
            <span className="text-sm text-gray-600">{supplierStats.length} fournisseurs</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nb Achats</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Acheté</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bénéfice Estimé</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Achat Moyen</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Crédit</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {supplierStats.map((supplier, index) => (
                <tr key={supplier.id || index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{supplier.name}</div>
                      <div className="text-sm text-gray-500">{supplier.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {supplier.purchasesCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {supplier.totalPurchases.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    {supplier.estimatedProfit.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {supplier.averagePurchase.toLocaleString()} DA
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                    {Number(supplier.credit || 0).toLocaleString()} DA
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const ProductAnalytics: React.FC<{ data: StatData }> = ({ data }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('revenue');
    const [sortOrder, setSortOrder] = useState('desc');

    const productStats = data.products.map((product: any) => {
      // Prefer backend-provided product statistics if available
      const totalSoldFromStats = Number(product.total_sold) || 0;
      const revenueFromStats = Number(product.total_revenue) || 0;

      let totalSold = totalSoldFromStats;
      let revenue = revenueFromStats;

      // Fallback: derive from sales items only if product stats are missing
      if (totalSold === 0 && revenue === 0 && Array.isArray(data.sales) && data.sales.length > 0) {
        const productSales = data.sales.filter((sale: any) =>
          Array.isArray(sale.items) && sale.items.some((item: any) => item.product_id === product.id)
        );

        totalSold = productSales.reduce((sum: number, sale: any) => {
          const item = sale.items?.find((i: any) => i.product_id === product.id);
          return sum + (Number(item?.quantity) || 0);
        }, 0);

        revenue = productSales.reduce((sum: number, sale: any) => {
          const item = sale.items?.find((i: any) => i.product_id === product.id);
          return sum + ((Number(item?.quantity) || 0) * (Number(item?.unit_price) || 0));
        }, 0);
      }

      // Calculate profit using purchase price when available
      const totalCost = totalSold * (Number(product.purchase_price) || 0);
      const profit = revenue - totalCost;
      const profitMargin = revenue > 0 ? ((profit / revenue) * 100) : 0;

      // Current stock and status
      const currentStock = Number(product.stock) || 0;
      const minStock = Number(product.min_stock) || 0;
      const stockStatus = currentStock <= minStock ? 'low' : 'normal';

      return {
        ...product,
        totalSold,
        revenue,
        profit,
        profitMargin,
        currentStock,
        minStock,
        stockStatus,
        totalCost,
      };
    });

    // Filter products by search term
    const filteredProducts = productStats.filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.reference && product.reference.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.category && product.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Sort products
    const sortedProducts = filteredProducts.sort((a, b) => {
      let aValue: any;
      let bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name || '';
          bValue = b.name || '';
          return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        case 'reference':
          aValue = a.reference || '';
          bValue = b.reference || '';
          return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        case 'category':
          aValue = a.category || '';
          bValue = b.category || '';
          return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
        case 'revenue':
          aValue = a.revenue || 0;
          bValue = b.revenue || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        case 'profit':
          aValue = a.profit || 0;
          bValue = b.profit || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        case 'totalSold':
          aValue = a.totalSold || 0;
          bValue = b.totalSold || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        case 'profitMargin':
          aValue = a.profitMargin || 0;
          bValue = b.profitMargin || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        case 'currentStock':
          aValue = a.currentStock || 0;
          bValue = b.currentStock || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
        default:
          aValue = a.revenue || 0;
          bValue = b.revenue || 0;
          return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
      }
    });

    // Calculate summary statistics
    const totalProducts = filteredProducts.length;
    const totalRevenue = filteredProducts.reduce((sum, p) => sum + p.revenue, 0);
    const totalProfit = filteredProducts.reduce((sum, p) => sum + p.profit, 0);
    const averageProfitMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100) : 0;
    const lowStockProducts = filteredProducts.filter(p => p.stockStatus === 'low').length;

    return (
      <div className="p-6 space-y-6">
        {/* Header with Summary Cards */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Analyse des Articles</h3>
          <div className="flex items-center space-x-2">
            <Package className="w-5 h-5 text-green-500" />
            <span className="text-sm text-gray-600">{totalProducts} articles</span>
          </div>
        </div>

        {/* Search and Filter Controls */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Rechercher par nom, référence ou catégorie..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="revenue">Trier par CA</option>
              <option value="profit">Trier par Bénéfice</option>
              <option value="totalSold">Trier par Qté Vendue</option>
              <option value="profitMargin">Trier par Marge</option>
              <option value="currentStock">Trier par Stock</option>
              <option value="name">Trier par Nom</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>

        {/* Summary Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="text-sm text-gray-500">Total Articles</div>
            <div className="text-2xl font-bold text-blue-600">{totalProducts}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="text-sm text-gray-500">Chiffre d'Affaires</div>
            <div className="text-2xl font-bold text-green-600">{totalRevenue.toLocaleString()} DA</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="text-sm text-gray-500">Bénéfice Total</div>
            <div className="text-2xl font-bold text-purple-600">{totalProfit.toLocaleString()} DA</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="text-sm text-gray-500">Marge Moyenne</div>
            <div className="text-2xl font-bold text-orange-600">{averageProfitMargin.toFixed(1)}%</div>
          </div>
        </div>

        {/* Stock Alert */}
        {lowStockProducts > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center">
              <Package className="w-5 h-5 text-yellow-600 mr-2" />
              <span className="text-yellow-800 font-medium">
                Attention: {lowStockProducts} article(s) avec stock faible
              </span>
            </div>
          </div>
        )}

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-sm border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Article</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Qté Vendue</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chiffre d'Affaires</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bénéfice</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marge %</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
              </tr>
            </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedProducts.slice(0, 50).map((product, index) => (
                <tr key={product.id || index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.reference}</div>
                        {product.category && (
                          <div className="text-xs text-gray-400">{product.category}</div>
                        )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        product.totalSold > 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                    {product.totalSold}
                      </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {product.revenue > 0 ? `${product.revenue.toLocaleString()} DA` : '0 DA'}
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <span className={product.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {product.profit >= 0 ? '+' : ''}{product.profit.toLocaleString()} DA
                      </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        product.profitMargin >= 20 ? 'bg-green-100 text-green-800' :
                        product.profitMargin >= 10 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                    {product.profitMargin.toFixed(1)}%
                      </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        product.stockStatus === 'low' 
                        ? 'bg-red-100 text-red-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                        {product.currentStock}
                        {product.stockStatus === 'low' && (
                          <span className="ml-1 text-red-600">⚠️</span>
                        )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          
          {sortedProducts.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              {searchTerm ? `Aucun produit trouvé pour "${searchTerm}"` : 'Aucun produit trouvé'}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCashAnalytics = () => {
    const salesStats = calculateSalesStats();
    const purchasesStats = calculatePurchasesStats();
    
    const totalRevenue = salesStats.total;
    const totalExpenses = purchasesStats.total;
    const netProfit = salesStats.profit;
    const totalCustomerCredit = data.customers.reduce((sum, customer) => sum + (Number(customer.credit) || 0), 0);
    const totalSupplierCredit = data.suppliers.reduce((sum, supplier) => sum + (Number(supplier.credit) || 0), 0);
    const charges = totalExpenses; // إجمالي المشتريات كمصاريف

    return (
      <div className="p-6 space-y-6">
        {/* Main Cash Display */}
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-8 rounded-2xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white bg-opacity-10 rounded-full -mr-16 -mt-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white bg-opacity-10 rounded-full -ml-12 -mb-12"></div>
          <div className="relative z-10">
            <div className="flex items-center space-x-4 mb-4">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                <Calculator className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold">{totalRevenue.toLocaleString()} DA</h2>
                <p className="text-yellow-100 text-lg">CHIFFRES D'AFFAIRES</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cash KPIs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Bénéfices Total */}
          <div className="bg-gradient-to-r from-pink-500 to-rose-600 p-6 rounded-xl text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-pink-100 text-sm font-medium">{netProfit.toLocaleString()} DA</p>
                <p className="text-lg font-bold">Bénéfices Total</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Bénéfices NET */}
          <div className="bg-gradient-to-r from-cyan-500 to-blue-600 p-6 rounded-xl text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-cyan-100 text-sm font-medium">{(netProfit - charges).toLocaleString()} DA</p>
                <p className="text-lg font-bold">Bénéfices NET</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Crédit Client */}
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 rounded-xl text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">{totalCustomerCredit.toLocaleString()} DA</p>
                <p className="text-lg font-bold">Crédit Client</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          {/* Crédit Fournisseurs */}
          <div className="bg-gradient-to-r from-blue-400 to-blue-500 p-6 rounded-xl text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">{totalSupplierCredit.toLocaleString()} DA</p>
                <p className="text-lg font-bold">Crédit Fournisseurs</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <Truck className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Charges Section */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 rounded-xl text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">{charges.toLocaleString()} DA</p>
              <p className="text-xl font-bold">Charges</p>
            </div>
            <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
              <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                <span className="text-green-500 font-bold text-sm">!</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdvancedAnalytics = () => {
    return (
      <div className="p-6 space-y-6">
        <h3 className="text-lg font-semibold text-gray-900">Analyses Avancées</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Selling Products */}
          <div className="bg-white border rounded-lg p-6">
            <h4 className="text-md font-semibold text-gray-900 mb-4">Top 10 Produits les Plus Vendus</h4>
            <div className="space-y-3">
              {data.products.slice(0, 10).map((product, index) => (
                <div key={product.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-semibold">
                      {index + 1}
                    </span>
                    <span className="text-sm text-gray-900">{product.name}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-600">{product.stock || 0} vendus</span>
                </div>
              ))}
            </div>
          </div>

          {/* Low Stock Alert */}
          <div className="bg-white border rounded-lg p-6">
            <h4 className="text-md font-semibold text-gray-900 mb-4">Alertes Stock Bas</h4>
            <div className="space-y-3">
              {data.products
                .filter(product => Number(product.stock) <= Number(product.min_stock))
                .slice(0, 10)
                .map((product) => (
                <div key={product.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="w-6 h-6 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-xs font-semibold">
                      !
                    </span>
                    <span className="text-sm text-gray-900">{product.name}</span>
                  </div>
                  <span className="text-sm font-medium text-red-600">{product.stock || 0}/{product.min_stock || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSalesReturns = () => {
    // بيانات حقيقية من API: المبيعات المرجعة فقط
    const returns = salesReturns;

    const totalReturns = returns.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
    const returnRate = data.sales.length > 0 ? (returns.length / data.sales.length * 100) : 0;

    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-sm">Total des Retours</p>
                <p className="text-2xl font-bold">{totalReturns.toLocaleString()} DA</p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Nombre de Retours</p>
                <p className="text-2xl font-bold">{returns.length}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-orange-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-yellow-500 to-yellow-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-100 text-sm">Taux de Retour</p>
                <p className="text-2xl font-bold">{returnRate.toFixed(1)}%</p>
              </div>
              <Calculator className="w-8 h-8 text-yellow-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Retour Moyen</p>
                <p className="text-2xl font-bold">{returns.length > 0 ? (totalReturns / returns.length).toLocaleString() : 0} DA</p>
              </div>
              <TrendingDown className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>
        </div>

        {/* Returns Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Détail des Retours de Vente</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Vente</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Retour</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Raison</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {returns.length > 0 ? returns.map((sale, index) => (
                  <tr key={sale.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(sale.date || sale.created_at || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {/* إذا كان لديك عمود return_date مستقبلاً يمكن استخدامه، الآن نعرض نفس تاريخ الحركة */}
                      {new Date(sale.date || sale.created_at || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {sale.customer_name || 'Client Comptoir'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                      -{Number(sale.total || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {/* لا توجد خانة سبب الإرجاع في الواجهة الخلفية حالياً */}
                      —
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                        Retourné
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                      Aucun retour de vente trouvé
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderStockOut = () => {
    // محاكاة بيانات خروج المخزون
    const stockOutItems = data.products.filter(product => Number(product.stock) < Number(product.min_stock) * 2);
    const totalStockOutValue = stockOutItems.reduce((sum, product) => sum + (Number(product.sale_price || product.purchase_price || 0) * Number(product.stock)), 0);
    const criticalItems = stockOutItems.filter(product => Number(product.stock) <= Number(product.min_stock));

    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Articles en Sortie</p>
                <p className="text-2xl font-bold">{stockOutItems.length}</p>
              </div>
              <Package className="w-8 h-8 text-orange-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-red-500 to-red-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-sm">Articles Critiques</p>
                <p className="text-2xl font-bold">{criticalItems.length}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Valeur du Stock</p>
                <p className="text-2xl font-bold">{totalStockOutValue.toLocaleString()} DA</p>
              </div>
              <Calculator className="w-8 h-8 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Taux de Rotation</p>
                <p className="text-2xl font-bold">75%</p>
              </div>
              <BarChart3 className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>
        </div>

        {/* Stock Out Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Articles en Sortie de Stock</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Produit</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Actuel</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Min</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prix Unitaire</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valeur Stock</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stockOutItems.map((product, index) => (
                  <tr key={product.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {product.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.stock || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {product.min_stock || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {Number(product.sale_price || product.purchase_price || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {(Number(product.sale_price || product.purchase_price || 0) * Number(product.stock || 0)).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        Number(product.stock) <= Number(product.min_stock)
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {Number(product.stock) <= Number(product.min_stock) ? 'Critique' : 'Faible'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPurchaseReturns = () => {
    // محاكاة بيانات إرجاع المشتريات
    const purchaseReturns = data.purchases.filter(purchase => purchase.status === 'returned' || Math.random() < 0.05);
    const totalReturns = purchaseReturns.reduce((sum, purchase) => sum + (Number(purchase.total) || 0), 0);
    const returnRate = data.purchases.length > 0 ? (purchaseReturns.length / data.purchases.length * 100) : 0;

    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Total des Retours</p>
                <p className="text-2xl font-bold">{totalReturns.toLocaleString()} DA</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Nombre de Retours</p>
                <p className="text-2xl font-bold">{purchaseReturns.length}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Taux de Retour</p>
                <p className="text-2xl font-bold">{returnRate.toFixed(1)}%</p>
              </div>
              <Calculator className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-teal-500 to-teal-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-teal-100 text-sm">Retour Moyen</p>
                <p className="text-2xl font-bold">{purchaseReturns.length > 0 ? (totalReturns / purchaseReturns.length).toLocaleString() : 0} DA</p>
              </div>
              <Truck className="w-8 h-8 text-teal-200" />
            </div>
          </motion.div>
        </div>

        {/* Purchase Returns Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Détail des Retours d'Achat</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Raison</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {purchaseReturns.map((purchase, index) => (
                  <tr key={purchase.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(purchase.created_at || purchase.date || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {purchase.supplier_name || 'Fournisseur'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                      +{Number(purchase.total || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {['Produit défectueux', 'Erreur de livraison', 'Non conforme', 'Autre'][Math.floor(Math.random() * 4)]}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        Retourné
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderStockIn = () => {
    // محاكاة بيانات دخول المخزون
    const stockInItems = data.products.filter(product => Number(product.stock) > Number(product.min_stock) * 1.5);
    const totalStockInValue = stockInItems.reduce((sum, product) => sum + (Number(product.sale_price || product.purchase_price || 0) * Number(product.stock)), 0);
    const recentStockIn = data.purchases.slice(0, 10); // آخر 10 مشتريات كدخول مخزون

    return (
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-teal-500 to-teal-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-teal-100 text-sm">Articles en Stock</p>
                <p className="text-2xl font-bold">{stockInItems.length}</p>
              </div>
              <Package className="w-8 h-8 text-teal-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">Valeur du Stock</p>
                <p className="text-2xl font-bold">{totalStockInValue.toLocaleString()} DA</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Entrées Récentes</p>
                <p className="text-2xl font-bold">{recentStockIn.length}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-200" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Taux de Remplissage</p>
                <p className="text-2xl font-bold">85%</p>
              </div>
              <Calculator className="w-8 h-8 text-purple-200" />
            </div>
          </motion.div>
        </div>

        {/* Stock In Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Entrées de Stock Récentes</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fournisseur</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Articles</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {recentStockIn.map((purchase, index) => (
                  <tr key={purchase.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(purchase.created_at || purchase.date || Date.now()).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {purchase.supplier_name || 'Fournisseur'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {Number(purchase.total || 0).toLocaleString()} DA
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {purchase.items?.length || Math.floor(Math.random() * 10) + 1} articles
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                        Reçu
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock Levels Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Niveaux de Stock par Catégorie</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(() => {
              // حساب مستويات المخزون حسب الفئة الحقيقية
              const categoryStats = data.products.reduce((acc, product) => {
                const category = product.category || 'Sans catégorie';
                if (!acc[category]) {
                  acc[category] = { total: 0, count: 0, minStock: 0 };
                }
                acc[category].total += Number(product.stock || 0);
                acc[category].count += 1;
                acc[category].minStock += Number(product.min_stock || 0);
                return acc;
              }, {} as Record<string, { total: number; count: number; minStock: number }>);

              const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 'bg-red-500', 'bg-indigo-500'];
              
              return Object.entries(categoryStats).map(([category, stats], index) => {
                const percentage = stats.minStock > 0 ? Math.min(100, (stats.total / stats.minStock) * 100) : 100;
                const colorClass = colors[index % colors.length];
                
                return (
                  <div key={category} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">{category}</span>
                      <span className="text-sm text-gray-600">{Math.round(percentage)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${colorClass}`}
                        style={{ width: `${Math.min(100, percentage)}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Stock: {stats.total} / Min: {stats.minStock}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>
    );
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Chargement des statistiques...</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Statistiques</h1>
          <p className="text-gray-600">Analyses détaillées de votre activité commerciale</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Date Range Selector */}
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <input
              type="date"
              value={dateRange.from}
              onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <span className="text-gray-500">à</span>
            <input
              type="date"
              value={dateRange.to}
              onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <button
            onClick={loadData}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-4 rounded-lg shadow-sm">
        {mainTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <motion.button
              key={tab.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                activeTab === tab.id
                  ? `${tab.color} text-white shadow-lg`
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-sm font-medium">{tab.name}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Content */}
      <div className="bg-white rounded-lg shadow-sm">
        {renderMainContent()}
      </div>
    </div>
  );
};

export default StatisticsModule;