import { useEffect, useState } from 'react';
import {
  createInitialTransactions,
  DEFAULT_STORE_SETTINGS,
  INITIAL_PRODUCTS,
} from '../data/initialData';
import {
  CartItem,
  DiscountType,
  PaymentMethod,
  Product,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { generateInvoiceId, getLocalDateKey } from '../utils/format';

const STORAGE_KEYS = {
  products: 'kasirku_retail_products_v1',
  transactions: 'kasirku_retail_transactions_v1',
  settings: 'kasirku_retail_settings_v1',
  cart: 'kasirku_retail_cart_v1',
};

function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export function usePosStore() {
  const [products, setProducts] = useState<Product[]>(() =>
    readStorage(STORAGE_KEYS.products, () => INITIAL_PRODUCTS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    readStorage(STORAGE_KEYS.transactions, () => createInitialTransactions())
  );
  const [settings, setSettings] = useState<StoreSettings>(() =>
    readStorage(STORAGE_KEYS.settings, () => DEFAULT_STORE_SETTINGS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage(STORAGE_KEYS.cart, () => [])
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addToCart = (product: Product): { ok: boolean; message?: string } => {
    if (product.stock <= 0) {
      return { ok: false, message: `Stok "${product.name}" sudah habis.` };
    }

    const existing = cart.find((item) => item.productId === product.id);
    if (existing && existing.qty >= product.stock) {
      return {
        ok: false,
        message: `Stok maksimal untuk "${product.name}" hanya ${product.stock} ${product.unit}.`,
      };
    }

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx === -1) {
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            price: product.price,
            qty: 1,
            unit: product.unit,
          },
        ];
      }
      return prev.map((item) =>
        item.productId === product.id ? { ...item, qty: item.qty + 1 } : item
      );
    });

    return { ok: true };
  };

  const updateCartQty = (productId: string, nextQty: number): { ok: boolean; message?: string } => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return { ok: true };
    }

    const product = products.find((p) => p.id === productId);
    if (product && nextQty > product.stock) {
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, qty: product.stock } : item
        )
      );
      return {
        ok: false,
        message: `Maksimal stok tersedia: ${product.stock} ${product.unit}.`,
      };
    }

    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, qty: nextQty } : item
      )
    );
    return { ok: true };
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const completeTransaction = (params: {
    discountType: DiscountType;
    discountValue: number;
    taxEnabled: boolean;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    note?: string;
  }): { ok: boolean; transaction?: Transaction; message?: string } => {
    if (cart.length === 0) {
      return { ok: false, message: 'Keranjang belanja masih kosong.' };
    }

    for (const item of cart) {
      const product = products.find((p) => p.id === item.productId);
      if (!product || product.stock < item.qty) {
        return {
          ok: false,
          message: `Stok "${item.name}" tidak mencukupi untuk diselesaikan.`,
        };
      }
    }

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const rawDiscount =
      params.discountType === 'percent'
        ? Math.round((subtotal * Math.min(Math.max(params.discountValue, 0), 100)) / 100)
        : Math.min(Math.max(params.discountValue, 0), subtotal);
    const afterDiscount = Math.max(0, subtotal - rawDiscount);
    const taxRate = params.taxEnabled ? settings.taxRate : 0;
    const taxAmount = params.taxEnabled ? Math.round((afterDiscount * taxRate) / 100) : 0;
    const total = afterDiscount + taxAmount;

    const effectivePaid =
      params.paymentMethod === 'Tunai' ? params.amountPaid : total;

    if (params.paymentMethod === 'Tunai' && effectivePaid < total) {
      return {
        ok: false,
        message: 'Nominal uang tunai yang diterima masih kurang dari total tagihan.',
      };
    }

    const changeAmount = Math.max(0, effectivePaid - total);
    const todayKey = getLocalDateKey(new Date().toISOString());
    const countToday = transactions.filter(
      (t) => getLocalDateKey(t.createdAt) === todayKey
    ).length;

    const newTransaction: Transaction = {
      id: generateInvoiceId(countToday),
      createdAt: new Date().toISOString(),
      items: cart.map((c) => ({ ...c })),
      subtotal,
      discountType: params.discountType,
      discountValue: params.discountValue,
      discountAmount: rawDiscount,
      taxEnabled: params.taxEnabled,
      taxRate: settings.taxRate,
      taxAmount,
      total,
      paymentMethod: params.paymentMethod,
      amountPaid: effectivePaid,
      changeAmount,
      note: params.note?.trim() ? params.note.trim() : undefined,
    };

    setProducts((prev) =>
      prev.map((prod) => {
        const bought = cart.find((c) => c.productId === prod.id);
        if (!bought) return prod;
        return { ...prod, stock: Math.max(0, prod.stock - bought.qty) };
      })
    );

    setTransactions((prev) => [newTransaction, ...prev]);
    setCart([]);

    return { ok: true, transaction: newTransaction };
  };

  const addProduct = (data: Omit<Product, 'id'>): { ok: boolean; message?: string } => {
    const normalizedSku = data.sku.trim().toUpperCase();
    if (products.some((p) => p.sku.toUpperCase() === normalizedSku)) {
      return { ok: false, message: `Kode SKU "${normalizedSku}" sudah digunakan produk lain.` };
    }
    const newProduct: Product = {
      ...data,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sku: normalizedSku,
      name: data.name.trim(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    return { ok: true };
  };

  const updateProduct = (
    id: string,
    data: Omit<Product, 'id'>
  ): { ok: boolean; message?: string } => {
    const normalizedSku = data.sku.trim().toUpperCase();
    if (products.some((p) => p.id !== id && p.sku.toUpperCase() === normalizedSku)) {
      return { ok: false, message: `Kode SKU "${normalizedSku}" sudah digunakan produk lain.` };
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...data,
              id,
              sku: normalizedSku,
              name: data.name.trim(),
            }
          : p
      )
    );
    setCart((prev) =>
      prev.map((c) =>
        c.productId === id
          ? {
              ...c,
              sku: normalizedSku,
              name: data.name.trim(),
              price: data.price,
              unit: data.unit,
              qty: Math.min(c.qty, Math.max(1, data.stock)),
            }
          : c
      ).filter((c) => {
        if (c.productId !== id) return true;
        return data.stock > 0;
      })
    );
    return { ok: true };
  };

  const adjustProductStock = (id: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p
      )
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.productId !== id));
  };

  const resetCatalogToDefault = () => {
    setProducts(INITIAL_PRODUCTS);
    setCart([]);
  };

  const clearTransactions = () => {
    setTransactions([]);
  };

  const resetAllDemoData = () => {
    setProducts(INITIAL_PRODUCTS);
    setTransactions(createInitialTransactions());
    setSettings(DEFAULT_STORE_SETTINGS);
    setCart([]);
  };

  return {
    products,
    transactions,
    settings,
    cart,
    setSettings,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    completeTransaction,
    addProduct,
    updateProduct,
    adjustProductStock,
    deleteProduct,
    resetCatalogToDefault,
    clearTransactions,
    resetAllDemoData,
  };
}
