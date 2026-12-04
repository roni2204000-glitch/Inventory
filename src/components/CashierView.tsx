import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  ChevronRight,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  ShoppingCart,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../data/initialData';
import {
  CartItem,
  DiscountType,
  OperatorSession,
  PaymentMethod,
  Product,
  ProductCategory,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { formatRupiah, getLocalDateKey } from '../utils/format';
import { ProductIcon } from './ProductIcon';

interface CashierViewProps {
  products: Product[];
  transactions: Transaction[];
  cart: CartItem[];
  settings: StoreSettings;
  operator: OperatorSession;
  onAddToCart: (product: Product) => { ok: boolean; message?: string };
  onUpdateCartQty: (productId: string, qty: number) => { ok: boolean; message?: string };
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onUpdateProduct: (id: string, data: Omit<Product, 'id'>) => { ok: boolean; message?: string };
  onDeleteProduct: (id: string) => void;
  onCompleteTransaction: (params: {
    discountType: DiscountType;
    discountValue: number;
    taxEnabled: boolean;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    note?: string;
  }) => { ok: boolean; transaction?: Transaction; message?: string };
  onTransactionSuccess: (tx: Transaction) => void;
  onOpenInventory: () => void;
  onOpenHistory: () => void;
  onOpenRoleModal: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Kartu / Transfer'];

export const CashierView: React.FC<CashierViewProps> = ({
  products,
  transactions,
  cart,
  settings,
  operator,
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onClearCart,
  onUpdateProduct,
  onDeleteProduct,
  onCompleteTransaction,
  onTransactionSuccess,
  onOpenInventory,
  onOpenHistory,
  onOpenRoleModal,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductCategory>('Semua');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    sku: '',
    name: '',
    category: PRODUCT_CATEGORIES[0] as ProductCategory,
    price: '',
    stock: '',
    minStock: '',
    unit: 'pcs',
  });
  const [editError, setEditError] = useState<string | null>(null);

  const [discountType, setDiscountType] = useState<DiscountType>('nominal');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [taxEnabled, setTaxEnabled] = useState<boolean>(settings.taxEnabled);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [cashInput, setCashInput] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTaxEnabled(settings.taxEnabled);
  }, [settings.taxEnabled]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const greetingInfo = useMemo(() => {
    const now = new Date();
    const hour = now.getHours();
    let greeting = 'Selamat Malam,';
    if (hour >= 4 && hour < 11) greeting = 'Selamat Pagi,';
    else if (hour >= 11 && hour < 15) greeting = 'Selamat Siang,';
    else if (hour >= 15 && hour < 18) greeting = 'Selamat Sore,';

    const formattedDate = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(now);

    return { greeting, formattedDate };
  }, []);

  const todayStats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const todayKey = getLocalDateKey(new Date().toISOString());
    const todayTxs = transactions.filter(
      (tx) => getLocalDateKey(tx.createdAt) === todayKey
    );
    const itemsSold = todayTxs.reduce(
      (sum, tx) => sum + tx.items.reduce((iSum, item) => iSum + item.qty, 0),
      0
    );
    const totalSales = todayTxs.reduce((sum, tx) => sum + tx.total, 0);
    return { totalStock, itemsSold, totalSales };
  }, [products, transactions]);

  const topSoldProducts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tx of transactions) {
      for (const item of tx.items) {
        counts.set(item.productId, (counts.get(item.productId) ?? 0) + item.qty);
      }
    }
    const ranked = [...products]
      .map((p) => ({ product: p, sold: counts.get(p.id) ?? 0 }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 3);
    return ranked;
  }, [products, transactions]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(item.productId, item.qty);
    }
    return map;
  }, [cart]);

  const totalItemsInCart = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const parsedDiscountValue = Math.max(0, Number(discountInput) || 0);
  const discountAmount = useMemo(() => {
    if (discountType === 'percent') {
      return Math.round((subtotal * Math.min(parsedDiscountValue, 100)) / 100);
    }
    return Math.min(parsedDiscountValue, subtotal);
  }, [discountType, parsedDiscountValue, subtotal]);

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = taxEnabled ? Math.round((afterDiscount * settings.taxRate) / 100) : 0;
  const grandTotal = afterDiscount + taxAmount;

  const parsedCash = Math.max(0, Number(cashInput) || 0);
  const changeAmount = parsedCash - grandTotal;
  const isCashSufficient = paymentMethod !== 'Tunai' || (grandTotal > 0 && parsedCash >= grandTotal);

  const toggleSelectId = (id: string) => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkTrashClick = () => {
    if (selectedIds.length === 0) {
      onNotify('Centang produk di daftar terlebih dahulu untuk menghapus.', 'error');
      return;
    }
    setConfirmBulkDelete(true);
  };

  const handleConfirmBulkDelete = () => {
    const count = selectedIds.length;
    selectedIds.forEach((id) => onDeleteProduct(id));
    setSelectedIds([]);
    setConfirmBulkDelete(false);
    onNotify(`${count} produk terpilih berhasil dihapus.`);
  };

  const openQuickEdit = (product: Product) => {
    setEditingProduct(product);
    setEditError(null);
    setEditForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      minStock: String(product.minStock),
      unit: product.unit,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setEditError(null);

    const sku = editForm.sku.trim().toUpperCase();
    const name = editForm.name.trim();
    const price = Number(editForm.price);
    const stock = Number(editForm.stock);
    const minStock = Number(editForm.minStock);

    if (!sku || !name) {
      setEditError('Kode SKU dan nama produk wajib diisi.');
      return;
    }
    if (Number.isNaN(price) || price < 0 || Number.isNaN(stock) || stock < 0) {
      setEditError('Harga dan stok harus angka 0 atau lebih.');
      return;
    }

    const res = onUpdateProduct(editingProduct.id, {
      sku,
      name,
      category: editForm.category,
      price: Math.round(price),
      stock: Math.round(stock),
      minStock: Number.isNaN(minStock) ? 5 : Math.max(0, Math.round(minStock)),
      unit: editForm.unit,
    });

    if (!res.ok) {
      setEditError(res.message || 'Gagal memperbarui produk.');
      return;
    }

    onNotify(`Produk "${name}" berhasil diperbarui.`);
    setEditingProduct(null);
  };

  const handleProductAdd = (product: Product) => {
    const res = onAddToCart(product);
    if (!res.ok && res.message) {
      onNotify(res.message, 'error');
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const exactSku = products.find(
        (p) => p.sku.toLowerCase() === searchQuery.trim().toLowerCase()
      );
      const target = exactSku || (filteredProducts.length === 1 ? filteredProducts[0] : null);
      if (target) {
        e.preventDefault();
        const res = onAddToCart(target);
        if (res.ok) {
          onNotify(`"${target.name}" ditambahkan ke keranjang.`);
          setSearchQuery('');
        } else if (res.message) {
          onNotify(res.message, 'error');
        }
      }
    }
  };

  const handleCheckout = () => {
    const res = onCompleteTransaction({
      discountType,
      discountValue: parsedDiscountValue,
      taxEnabled,
      paymentMethod,
      amountPaid: paymentMethod === 'Tunai' ? parsedCash : grandTotal,
      note,
    });

    if (!res.ok) {
      if (res.message) onNotify(res.message, 'error');
      return;
    }

    if (res.transaction) {
      setDiscountInput('');
      setCashInput('');
      setNote('');
      setMobileCartOpen(false);
      onTransactionSuccess(res.transaction);
    }
  };

  const quickCashOptions = useMemo(() => {
    if (grandTotal <= 0) return [20000, 50000, 100000];
    const presets = [10000, 20000, 50000, 100000, 200000];
    return presets.filter((v) => v >= grandTotal).slice(0, 3);
  }, [grandTotal]);

  const cartPanelContent = (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Cart Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-2.5">
          <ShoppingCart className="w-4 h-4 text-[#048A51]" aria-hidden="true" />
          <h2 className="font-display font-semibold text-base text-slate-900">
            Keranjang Kasir
          </h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            ({totalItemsInCart} item)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearCart();
                setDiscountInput('');
                setCashInput('');
              }}
              className="px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Kosongkan
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileCartOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-slate-100">
        {cart.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#048A51] flex items-center justify-center mb-3">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">Keranjang masih kosong</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[26ch]">
              Tekan tombol + pada daftar Produk Tersimpan untuk mulai transaksi.
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            const maxStock = product?.stock ?? item.qty;
            return (
              <div key={item.productId} className="py-3 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 leading-snug truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {item.sku} · {formatRupiah(item.price)}/{item.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveFromCart(item.productId)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between mt-2.5">
                  <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                    <button
                      type="button"
                      onClick={() => onUpdateCartQty(item.productId, item.qty - 1)}
                      className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-xl transition-colors"
                      aria-label={`Kurangi jumlah ${item.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxStock}
                      value={item.qty}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          const res = onUpdateCartQty(item.productId, val);
                          if (!res.ok && res.message) onNotify(res.message, 'error');
                        }
                      }}
                      className="w-11 h-9 text-center text-sm font-mono font-semibold tabular-nums bg-white border-x border-slate-200 text-slate-900 focus:outline-none"
                      aria-label={`Jumlah ${item.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = onUpdateCartQty(item.productId, item.qty + 1);
                        if (!res.ok && res.message) onNotify(res.message, 'error');
                      }}
                      disabled={item.qty >= maxStock}
                      className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label={`Tambah jumlah ${item.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                    {formatRupiah(item.price * item.qty)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout & Payment Panel */}
      <div className="border-t border-slate-200 bg-slate-50/80 px-4 py-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Diskon
            </label>
            <div className="flex items-center border border-slate-200 bg-white rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#048A51]/20 focus-within:border-[#048A51]">
              <button
                type="button"
                onClick={() =>
                  setDiscountType((prev) => (prev === 'nominal' ? 'percent' : 'nominal'))
                }
                className="px-2.5 py-2 text-xs font-mono font-semibold bg-slate-100 text-slate-700 border-r border-slate-200 hover:bg-slate-200/70 transition-colors shrink-0"
                title="Klik untuk ganti tipe diskon Rp atau %"
              >
                {discountType === 'nominal' ? 'Rp' : '%'}
              </button>
              <input
                type="number"
                min={0}
                max={discountType === 'percent' ? 100 : undefined}
                placeholder="0"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Pajak (PPN {settings.taxRate}%)
            </label>
            <button
              type="button"
              onClick={() => setTaxEnabled((prev) => !prev)}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-medium transition-colors text-left flex items-center justify-between ${
                taxEnabled
                  ? 'bg-emerald-50 border-emerald-200 text-[#048A51]'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{taxEnabled ? 'PPN Aktif' : 'Tanpa PPN'}</span>
              <span className="font-mono tabular-nums">
                {taxEnabled ? formatRupiah(taxAmount) : 'Rp 0'}
              </span>
            </button>
          </div>
        </div>

        {/* Summary Lines */}
        <div className="space-y-1 text-xs text-slate-600 pt-1">
          <div className="flex items-center justify-between">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums text-slate-800">
              {formatRupiah(subtotal)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-[#048A51]">
              <span>
                Diskon {discountType === 'percent' ? `(${parsedDiscountValue}%)` : ''}
              </span>
              <span className="font-mono tabular-nums">-{formatRupiah(discountAmount)}</span>
            </div>
          )}
          {taxEnabled && (
            <div className="flex items-center justify-between">
              <span>PPN ({settings.taxRate}%)</span>
              <span className="font-mono tabular-nums text-slate-800">
                {formatRupiah(taxAmount)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-slate-900">
            <span className="font-display font-semibold text-sm">Total Tagihan</span>
            <span className="font-mono font-bold text-xl tabular-nums text-slate-900">
              {formatRupiah(grandTotal)}
            </span>
          </div>
        </div>

        {/* Payment Method Segmented Selector */}
        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Metode Pembayaran
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
            {PAYMENT_METHODS.map((method) => {
              const active = paymentMethod === method;
              const Icon =
                method === 'Tunai' ? Banknote : method === 'QRIS' ? QrCode : CreditCard;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#048A51] shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {method === 'Kartu / Transfer' ? 'Transfer' : method}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cash Calculator */}
        {paymentMethod === 'Tunai' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="cash-received" className="text-xs font-medium text-slate-600">
                Uang Diterima
              </label>
              {cart.length > 0 && cashInput !== '' && (
                <span
                  className={`text-xs font-mono font-semibold tabular-nums ${
                    changeAmount >= 0 ? 'text-[#048A51]' : 'text-rose-600'
                  }`}
                >
                  {changeAmount >= 0
                    ? `Kembalian: ${formatRupiah(changeAmount)}`
                    : `Kurang: ${formatRupiah(Math.abs(changeAmount))}`}
                </span>
              )}
            </div>
            <div className="flex items-center border border-slate-200 bg-white rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#048A51]/20 focus-within:border-[#048A51]">
              <span className="px-3 py-2 text-xs font-mono font-semibold text-slate-500 bg-slate-100 border-r border-slate-200">
                Rp
              </span>
              <input
                id="cash-received"
                type="number"
                min={0}
                placeholder="0"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono font-semibold tabular-nums text-slate-900 focus:outline-none"
              />
            </div>

            {grandTotal > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashInput(String(grandTotal))}
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-[#048A51] hover:text-[#048A51] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Uang Pas
                </button>
                {quickCashOptions.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setCashInput(String(amount))}
                    className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 hover:border-[#048A51] hover:text-[#048A51] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {formatRupiah(amount)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Optional Note */}
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan transaksi (opsional)..."
          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
        />

        {/* Primary Checkout CTA */}
        <button
          type="button"
          onClick={handleCheckout}
          disabled={cart.length === 0 || !isCashSufficient}
          className="w-full min-h-[44px] py-2.5 px-4 bg-[#048A51] hover:bg-[#037343] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-display font-semibold text-sm rounded-xl transition-colors whitespace-nowrap"
        >
          {cart.length === 0
            ? 'Pilih Barang Terlebih Dahulu'
            : paymentMethod === 'Tunai' && !isCashSufficient
            ? 'Masukkan Nominal Uang Tunai'
            : `Bayar & Cetak Struk · ${formatRupiah(grandTotal)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start h-full">
      {/* Left / Main Column matching Screen 2 */}
      <div className="flex-1 w-full min-w-0 space-y-5">
        {/* Greeting + Operator Avatar Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display font-bold text-xl sm:text-2xl text-[#048A51] leading-tight">
                {greetingInfo.greeting}
              </h1>
              <p className="text-xs font-medium text-[#048A51]/80 mt-0.5">
                {greetingInfo.formattedDate} · {operator.name} (
                {operator.role === 'owner' ? 'Owner' : 'Manager'})
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenRoleModal}
              className="shrink-0 rounded-xl overflow-hidden border border-slate-200 hover:border-[#048A51] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#048A51]"
              title="Ganti Operator (Owner / Manager)"
              aria-label="Ganti Operator"
            >
              <img
                src="/src/assets/images/owner_avatar_1796375347401.jpg"
                alt={operator.name}
                className="w-11 h-11 object-cover"
              />
            </button>
          </div>

          {/* Today's Store KPI Strip */}
          <div>
            <h2 className="font-display font-semibold text-sm text-slate-800 mb-2">
              Toko Hari Ini
            </h2>
            <div className="rounded-2xl overflow-hidden grid grid-cols-[1fr_1fr_1.35fr_44px] sm:grid-cols-[1fr_1fr_1.3fr_48px]">
              <div className="bg-[#F59E0B] text-white px-3 py-3 sm:px-4 sm:py-3.5">
                <p className="font-mono font-bold text-lg sm:text-xl tabular-nums leading-tight">
                  {todayStats.totalStock}
                </p>
                <p className="text-[11px] font-medium text-white/95 mt-1 truncate">
                  Stok Tersedia
                </p>
              </div>

              <div className="bg-[#5A5FA3] text-white px-3 py-3 sm:px-4 sm:py-3.5">
                <p className="font-mono font-bold text-lg sm:text-xl tabular-nums leading-tight">
                  {todayStats.itemsSold}
                </p>
                <p className="text-[11px] font-medium text-white/95 mt-1 truncate">
                  Item Terjual
                </p>
              </div>

              <div className="bg-[#F43F5E] text-white px-3 py-3 sm:px-4 sm:py-3.5 min-w-0">
                <p className="font-mono font-bold text-base sm:text-xl tabular-nums leading-tight truncate">
                  {formatRupiah(todayStats.totalSales)}
                </p>
                <p className="text-[11px] font-medium text-white/95 mt-1 truncate">
                  Total Penjualan
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenHistory}
                className="bg-[#048A51] hover:bg-[#037343] text-white flex items-center justify-center transition-colors"
                aria-label="Lihat detail transaksi"
                title="Lihat riwayat transaksi"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Product Stored Section */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display font-semibold text-base text-slate-900">
              Produk Tersimpan
            </h2>

            <button
              type="button"
              onClick={onOpenInventory}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#048A51] hover:text-[#037343] whitespace-nowrap shrink-0"
            >
              <span>Lihat Semua</span>
              <span className="w-6 h-6 rounded-md bg-[#048A51] text-white flex items-center justify-center">
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          {/* Search Bar + Bulk Delete Action */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Cari Produk atau SKU... (tekan /)"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-100 border border-transparent rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {!confirmBulkDelete ? (
              <button
                type="button"
                onClick={handleBulkTrashClick}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                  selectedIds.length > 0
                    ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                    : 'bg-white border-slate-200 text-rose-500 hover:bg-rose-50'
                }`}
                title="Hapus produk terpilih"
                aria-label="Hapus produk terpilih"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-2.5 py-1.5 shrink-0">
                <span className="text-xs text-rose-800 font-medium">
                  Hapus {selectedIds.length}?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmBulkDelete}
                  className="px-2 py-1 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(false)}
                  className="px-2 py-1 text-xs text-slate-600 hover:bg-rose-100 rounded-lg"
                >
                  Batal
                </button>
              </div>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#048A51] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Product Stored List */}
          {filteredProducts.length === 0 ? (
            <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-2xl">
              <p className="text-sm font-medium text-slate-800">
                Produk tidak ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium bg-[#048A51] text-white rounded-xl hover:bg-[#037343] transition-colors"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-400">
                    <th className="py-2.5 pr-2 w-7">#</th>
                    <th className="py-2.5 px-2">Produk</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Harga</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Stok</th>
                    <th className="py-2.5 pl-2 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((product) => {
                    const checked = selectedIds.includes(product.id);
                    const inCartQty = cartQtyById.get(product.id) ?? 0;
                    const isOut = product.stock <= 0;
                    const isLow = product.stock > 0 && product.stock <= product.minStock;

                    return (
                      <tr
                        key={product.id}
                        className={`transition-colors ${
                          inCartQty > 0 ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="py-3 pr-2 align-middle">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectId(product.id)}
                            className="w-4 h-4 accent-[#048A51] rounded cursor-pointer"
                            aria-label={`Pilih ${product.name}`}
                          />
                        </td>

                        <td className="py-3 px-2 align-middle">
                          <div className="flex items-center gap-3 min-w-[160px]">
                            <ProductIcon category={product.category} size="md" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 leading-snug line-clamp-1">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                <span className="font-mono">{product.sku}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{product.category}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2 text-right align-middle whitespace-nowrap font-mono font-semibold text-xs sm:text-sm tabular-nums text-slate-900">
                          {formatRupiah(product.price)}
                        </td>

                        <td className="py-3 px-2 text-right align-middle whitespace-nowrap">
                          <span
                            className={`text-xs font-mono tabular-nums ${
                              isOut
                                ? 'text-rose-600 font-semibold'
                                : isLow
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-600'
                            }`}
                          >
                            {isOut ? 'Habis' : `${product.stock} ${product.unit}`}
                          </span>
                        </td>

                        <td className="py-3 pl-2 text-right align-middle whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {inCartQty === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleProductAdd(product)}
                                disabled={isOut}
                                className="h-9 px-3 rounded-xl bg-[#048A51] hover:bg-[#037343] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-medium transition-colors inline-flex items-center gap-1"
                                aria-label={`Tambah ${product.name} ke keranjang`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Kasir</span>
                              </button>
                            ) : (
                              <div className="inline-flex items-center bg-emerald-50 border border-emerald-200 rounded-xl h-9">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateCartQty(product.id, inCartQty - 1)
                                  }
                                  className="w-7 h-full flex items-center justify-center text-[#048A51] hover:bg-emerald-100 rounded-l-xl"
                                  aria-label={`Kurangi ${product.name}`}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-1.5 font-mono text-xs font-bold tabular-nums text-[#048A51]">
                                  {inCartQty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleProductAdd(product)}
                                  disabled={inCartQty >= product.stock}
                                  className="w-7 h-full flex items-center justify-center text-[#048A51] hover:bg-emerald-100 rounded-r-xl disabled:opacity-40"
                                  aria-label={`Tambah ${product.name}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => openQuickEdit(product)}
                              className="w-9 h-9 rounded-xl text-[#048A51] hover:bg-emerald-50 flex items-center justify-center transition-colors"
                              aria-label={`Edit ${product.name}`}
                              title="Edit produk"
                            >
                              <SquarePen className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Top Sold Items Section */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold text-base text-slate-900">
              Produk Terlaris
            </h2>
            <span className="text-xs text-slate-500">Klik untuk tambah ke keranjang</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topSoldProducts.map(({ product, sold }) => (
              <button
                key={product.id}
                type="button"
                onClick={() => handleProductAdd(product)}
                disabled={product.stock <= 0}
                className="text-left p-3 rounded-2xl border border-slate-200 hover:border-[#048A51] hover:bg-emerald-50/30 transition-colors flex items-center gap-3 disabled:opacity-50"
              >
                <ProductIcon category={product.category} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {product.name}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {formatRupiah(product.price)} · {sold > 0 ? `${sold} terjual` : `Stok ${product.stock}`}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Desktop Right Column: Cart & Payment */}
      <aside className="hidden lg:block w-[400px] xl:w-[430px] shrink-0 sticky top-20 h-[calc(100vh-104px)]">
        {cartPanelContent}
      </aside>

      {/* Mobile Compact Cart Trigger Bar (Only visible when cart has items, sits cleanly above mobile bottom nav) */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[72px] md:bottom-3 inset-x-3 z-20 bg-[#048A51] text-white rounded-2xl px-4 py-2.5 shadow-lg shadow-emerald-950/20 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-emerald-100 font-mono tabular-nums">
              {totalItemsInCart} barang di keranjang
            </p>
            <p className="font-mono font-bold text-base tabular-nums truncate">
              {formatRupiah(grandTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="px-4 py-2 bg-white text-[#048A51] hover:bg-emerald-50 text-xs font-display font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Bayar</span>
          </button>
        </div>
      )}

      {/* Mobile Cart Drawer */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-md h-full p-2 sm:p-4">
            {cartPanelContent}
          </div>
        </div>
      )}

      {/* Quick Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-semibold text-base text-slate-900">
                Edit Produk
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-3.5">
              {editError && (
                <div className="p-2.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode SKU
                  </label>
                  <input
                    type="text"
                    value={editForm.sku}
                    onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Produk
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stok
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editForm.stock}
                    onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Satuan
                  </label>
                  <select
                    value={editForm.unit}
                    onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#048A51]"
                  >
                    {PRODUCT_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
