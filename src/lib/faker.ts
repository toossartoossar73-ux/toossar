import { fakerFR as faker } from '@faker-js/faker';
import { Product, StockMovement, Order, Invoice, CashTransaction, Debt, Payment, User, Customer, Supplier, Sale, ProductUnit, CartItem, Purchase, PurchaseItem } from '../types';

export const generateProducts = (count: number): Product[] => {
  const products: Product[] = [];
  const units: ProductUnit[] = ['pièce', 'kg', 'litre', 'mètre'];
  for (let i = 0; i < count; i++) {
    const purchasePrice = faker.number.float({ min: 100, max: 5000, multipleOf: 0.01 });
    const stock = faker.number.int({ min: 0, max: 200 });
    products.push({
      id: `PROD-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: faker.commerce.productName(),
      reference: faker.string.alphanumeric(10).toUpperCase(),
      barcode: faker.string.numeric(13),
      category: faker.commerce.department(),
      subCategory: faker.commerce.productAdjective(),
      description: faker.commerce.productDescription(),
      purchasePrice,
      salePrice: purchasePrice * 1.5,
      wholesalePrice: purchasePrice * 1.3,
      retailPrice: purchasePrice * 1.6,
      stock,
      virtualStock: stock + faker.number.int({ min: 0, max: 50 }),
      minStock: faker.number.int({ min: 10, max: 25 }),
      expiryDate: faker.date.future().toISOString(),
      supplier: faker.company.name(),
      image: faker.datatype.boolean(0.7) ? faker.image.urlLoremFlickr({ category: 'technics', width: 400, height: 400 }) : undefined,
      isComposite: false,
      lot: `L${faker.string.numeric(5)}`,
      unit: faker.helpers.arrayElement(units),
    });
  }
  return products;
};

export const generateCustomers = (count: number): Customer[] => {
  const customers: Customer[] = [];
  for (let i = 0; i < count; i++) {
    customers.push({
      id: `C-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: faker.person.fullName(),
      email: faker.internet.email(),
      phone: faker.phone.number(),
      address: faker.location.streetAddress(),
      debt: faker.number.float({ min: 0, max: 50000, multipleOf: 0.01 }),
      credit: faker.number.float({ min: 0, max: 10000, multipleOf: 0.01 }),
      paymentTerms: faker.helpers.arrayElement([15, 30, 45, 60]),
      status: faker.helpers.arrayElement(['active', 'warning', 'vip', 'blocked']),
      totalPurchases: faker.number.float({ min: 10000, max: 500000, multipleOf: 0.01 }),
      lastPurchase: faker.date.recent({ days: 90 }).toISOString(),
    });
  }
  return customers;
};

export const generateSuppliers = (count: number): Supplier[] => {
  const suppliers: Supplier[] = [];
  for (let i = 0; i < count; i++) {
    suppliers.push({
      id: `F-${faker.string.alphanumeric(6).toUpperCase()}`,
      name: faker.company.name(),
      email: faker.internet.email(),
      phone: faker.phone.number(),
      address: faker.location.streetAddress(),
      category: faker.commerce.department(),
      totalPurchases: faker.number.float({ min: 100000, max: 5000000, multipleOf: 0.01 }),
      debt: faker.number.float({ min: 0, max: 250000, multipleOf: 0.01 }),
      credit: faker.number.float({ min: 0, max: 100000, multipleOf: 0.01 }),
      lastOrder: faker.date.recent({ days: 90 }).toISOString(),
      status: faker.helpers.arrayElement(['active', 'preferred', 'warning', 'blocked']),
      paymentTerms: faker.helpers.arrayElement([30, 60, 90]),
      products: faker.number.int({ min: 10, max: 200 }),
    });
  }
  return suppliers;
};

export const generateSales = (count: number, customers: Customer[], products: Product[]): Sale[] => {
  const sales: Sale[] = [];
  for (let i = 0; i < count; i++) {
    const items: CartItem[] = [];
    const numItems = faker.number.int({ min: 1, max: 5 });
    for (let j = 0; j < numItems; j++) {
      items.push({
        ...faker.helpers.arrayElement(products),
        quantity: faker.number.int({ min: 1, max: 10 }),
      });
    }
    const total = items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
    const status = faker.helpers.arrayElement(['paid', 'partial', 'pending']);
    let paid = 0;
    if (status === 'paid') paid = total;
    if (status === 'partial') paid = faker.number.float({ min: 1, max: total - 1 });

    sales.push({
      id: `V-${faker.string.alphanumeric(6).toUpperCase()}`,
      customer: faker.helpers.arrayElement(customers),
      date: faker.date.recent({ days: 30 }).toISOString(),
      items,
      total,
      paid,
      status,
      discount: 0,
      tax: 0,
    });
  }
  return sales;
};

export const generatePurchases = (count: number, suppliers: Supplier[], products: Product[]): Purchase[] => {
  const purchases: Purchase[] = [];
  for (let i = 0; i < count; i++) {
    const items: PurchaseItem[] = [];
    const numItems = faker.number.int({ min: 1, max: 8 });
    for (let j = 0; j < numItems; j++) {
      const product = faker.helpers.arrayElement(products);
      items.push({
        productId: product.id,
        quantity: faker.number.int({ min: 5, max: 50 }),
        price: product.purchasePrice,
      });
    }
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const status = faker.helpers.arrayElement(['received', 'partial', 'pending', 'returned']);
    let paid = 0;
    if (status === 'received') paid = total;
    if (status === 'partial') paid = faker.number.float({ min: 1, max: total - 1 });

    purchases.push({
      id: `ACH-${faker.string.alphanumeric(6).toUpperCase()}`,
      supplierId: faker.helpers.arrayElement(suppliers).id,
      date: faker.date.recent({ days: 45 }).toISOString(),
      items,
      total,
      paid,
      status,
    });
  }
  return purchases;
};

export const generateStockMovements = (count: number, products: Product[]): StockMovement[] => {
  const movements: StockMovement[] = [];
  for (let i = 0; i < count; i++) {
    const product = faker.helpers.arrayElement(products);
    movements.push({
      id: `MOV-${faker.string.alphanumeric(8).toUpperCase()}`,
      productId: product.id,
      productName: product.name,
      type: faker.helpers.arrayElement(['in', 'out', 'transfer', 'adjustment']),
      quantity: faker.number.int({ min: 1, max: 50 }),
      date: faker.date.recent({ days: 30 }).toISOString(),
      reference: faker.helpers.arrayElement(['ACH-001', 'VTE-002', 'INV-003', 'AJT-004']),
      notes: faker.lorem.sentence(),
    });
  }
  return movements;
};

export const generateOrders = (count: number): Order[] => {
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    orders.push({
      id: `CMD-${faker.string.alphanumeric(7).toUpperCase()}`,
      type: faker.helpers.arrayElement(['Client', 'Fournisseur']),
      partyName: faker.company.name(),
      date: faker.date.recent({ days: 60 }).toISOString(),
      total: faker.number.float({ min: 5000, max: 150000, multipleOf: 0.01 }),
      status: faker.helpers.arrayElement(['En attente', 'En préparation', 'Expédiée', 'Livrée', 'Annulée']),
    });
  }
  return orders;
};

export const generateInvoices = (count: number): Invoice[] => {
  const invoices: Invoice[] = [];
  for (let i = 0; i < count; i++) {
    const numItems = faker.number.int({ min: 2, max: 6 });
    const items = Array.from({ length: numItems }).map(() => {
      const unitPrice = faker.number.float({ min: 100, max: 5000, multipleOf: 0.01 });
      const quantity = faker.number.int({ min: 1, max: 8 });
      return {
        description: faker.commerce.productName(),
        quantity,
        unitPrice,
      };
    });
    const subTotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const discount = faker.number.float({ min: 0, max: subTotal * 0.1, multipleOf: 0.01 });
    const tax = faker.number.float({ min: 0, max: subTotal * 0.2, multipleOf: 0.01 });
    const total = Number((subTotal + tax - discount).toFixed(2));

    const status = faker.helpers.arrayElement(['Brouillon', 'Envoyée', 'Payée', 'Partielle', 'En retard']);
    let paid = 0;
    if (status === 'Payée') paid = total;
    if (status === 'Partielle') paid = faker.number.float({ min: 1, max: total - 1, multipleOf: 0.01 });
    
    invoices.push({
      id: `FAC-${faker.string.alphanumeric(7).toUpperCase()}`,
      documentType: faker.helpers.arrayElement(['Facture', 'Facture Proforma', 'Bon de Livraison']),
      reference: `VTE-${faker.string.numeric(5)}`,
      partyName: faker.company.name(),
      date: faker.date.recent({ days: 90 }).toISOString(),
      dueDate: faker.date.future({ years: 0.1 }).toISOString(),
      items,
      discount,
      tax,
      total,
      paid,
      status,
    });
  }
  return invoices;
};

export const generateCashTransactions = (count: number): CashTransaction[] => {
  const transactions: CashTransaction[] = [];
  for (let i = 0; i < count; i++) {
    transactions.push({
      id: `TR-${faker.string.alphanumeric(8).toUpperCase()}`,
      date: faker.date.recent({ days: 7 }).toISOString(),
      type: faker.helpers.arrayElement(['Encaissement', 'Décaissement']),
      description: faker.lorem.words(3),
      amount: faker.number.float({ min: 500, max: 50000, multipleOf: 0.01 }),
      category: faker.helpers.arrayElement(['Vente', 'Achat', 'Salaire', 'Loyer', 'Divers']),
      reference: `REF-${faker.string.numeric(6)}`,
    });
  }
  return transactions;
};

export const generateDebts = (count: number): Debt[] => {
    const debts: Debt[] = [];
    for (let i = 0; i < count; i++) {
        const issueDate = faker.date.past({ years: 0.5 });
        const dueDate = new Date(issueDate);
        dueDate.setDate(dueDate.getDate() + 30);

        let status: 'En cours' | 'En retard' | 'Payée';
        if (faker.datatype.boolean(0.7)) {
            status = 'Payée';
        } else if (new Date() > dueDate) {
            status = 'En retard';
        } else {
            status = 'En cours';
        }

        debts.push({
            id: `DTE-${faker.string.alphanumeric(7).toUpperCase()}`,
            partyName: faker.company.name(),
            partyType: faker.helpers.arrayElement(['Client', 'Fournisseur']),
            amount: faker.number.float({ min: 2000, max: 100000, multipleOf: 0.01 }),
            issueDate: issueDate.toISOString(),
            dueDate: dueDate.toISOString(),
            status,
            reference: `FAC-${faker.string.numeric(6)}`,
        });
    }
    return debts;
};

export const generatePayments = (count: number): Payment[] => {
  const payments: Payment[] = [];
  for (let i = 0; i < count; i++) {
    payments.push({
      id: `PAY-${faker.string.alphanumeric(8).toUpperCase()}`,
      date: faker.date.recent({ days: 30 }).toISOString(),
      partyName: faker.company.name(),
      partyType: faker.helpers.arrayElement(['Client', 'Fournisseur']),
      amount: faker.number.float({ min: 1000, max: 50000, multipleOf: 0.01 }),
      method: faker.helpers.arrayElement(['Espèce', 'Chèque', 'Virement Bancaire', 'Carte de Crédit']),
      reference: `FAC-${faker.string.numeric(6)}`,
    });
  }
  return payments;
};

export const generateUsers = (count: number): User[] => {
  const users: User[] = [];
  const roles: User['role'][] = ['Administrateur', 'Manager', 'Vendeur', 'Caissier'];
  for (let i = 0; i < count; i++) {
    const role = faker.helpers.arrayElement(roles);
    users.push({
      id: faker.string.uuid(),
      name: faker.person.fullName(),
      email: faker.internet.email(),
      role,
      status: faker.helpers.arrayElement(['Actif', 'Inactif']),
      permissions: [], // Permissions are handled in AuthContext for demo
    });
  }
  return users;
};
