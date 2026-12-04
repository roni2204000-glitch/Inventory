export type ProductCategory =
  | 'Sembako & Makanan'
  | 'Minuman'
  | 'Kebersihan'
  | 'Alat Tulis'
  | 'Elektronik & Rumah';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Kartu / Transfer';

export type DiscountType = 'nominal' | 'percent';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  minStock: number;
  unit: string;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  price: number;
  qty: number;
  unit: string;
}

export interface Transaction {
  id: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxEnabled: boolean;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  note?: string;
}

export interface StoreSettings {
  storeName: string;
  address: string;
  phone: string;
  taxEnabled: boolean;
  taxRate: number;
  receiptFooter: string;
}

export type ActiveTab = 'cashier' | 'inventory' | 'history' | 'addItem';

export type OperatorRole = 'owner' | 'manager';

export interface OperatorSession {
  role: OperatorRole;
  name: string;
}

