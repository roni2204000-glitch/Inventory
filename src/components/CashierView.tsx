import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../data/initialData';
import {
  CartItem,
  DiscountType,
  PaymentMethod,
  Product,
  ProductCategory,
  StoreSettings,
  Transaction,
} from '../types/pos';
import { formatRupiah } from '../utils/format';

interface CashierViewProps {
  products: Product[];
  cart: CartItem[];
  settings: StoreSettings;
  onAddToCart: (product: Product) => { ok: boolean; message?: string };
  onUpdateCartQty: (productId: string, qty: number) => { ok: boolean; message?: string };
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onCompleteTransaction: (params: {
    discountType: DiscountType;
    discountValue: number;
    taxEnabled: boolean;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    note?: string;
  }) => { ok: boolean; transaction?: Transaction; message?: string };
  onTransactionSuccess: (tx: Transaction) => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Kartu / Transfer'];

export const CashierView: React.FC<CashierViewProps> = ({
  products,
  cart,
  settings,
  onAddToCart,
  onUpdateCartQty,
  onRemoveFromCart,
  onClearCart,
  onCompleteTransaction,
  onTransactionSuccess,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductCategory>('Semua');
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

  const handleProductClick = (product: Product) => {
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
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Cart Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-2.5">
          <ShoppingCart className="w-4 h-4 text-slate-700" aria-hidden="true" />
          <h2 className="font-display font-semibold text-base text-slate-900">
            Keranjang Transaksi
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
              className="px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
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
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">Keranjang masih kosong</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[26ch]">
              Klik produk di katalog sebelah kiri atau ketik kode SKU untuk memulai transaksi.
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
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors shrink-0"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between mt-2.5">
                  <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                    <button
                      type="button"
                      onClick={() => onUpdateCartQty(item.productId, item.qty - 1)}
                      className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-l-lg transition-colors"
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
                      className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-200/70 rounded-r-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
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
      <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3.5 space-y-3">
        {/* Discount & Tax controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Diskon
            </label>
            <div className="flex items-center border border-slate-200 bg-white rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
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
              className={`w-full py-2 px-3 rounded-lg border text-xs font-medium transition-colors text-left flex items-center justify-between ${
                taxEnabled
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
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
            <div className="flex items-center justify-between text-emerald-700">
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
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-lg">
            {PAYMENT_METHODS.map((method) => {
              const active = paymentMethod === method;
              const Icon =
                method === 'Tunai' ? Banknote : method === 'QRIS' ? QrCode : CreditCard;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{method === 'Kartu / Transfer' ? 'Transfer' : method}</span>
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
                    changeAmount >= 0 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {changeAmount >= 0
                    ? `Kembalian: ${formatRupiah(changeAmount)}`
                    : `Kurang: ${formatRupiah(Math.abs(changeAmount))}`}
                </span>
              )}
            </div>
            <div className="flex items-center border border-slate-200 bg-white rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600">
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
                  className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Uang Pas
                </button>
                {quickCashOptions.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setCashInput(String(amount))}
                    className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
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
          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />

        {/* Primary Checkout CTA */}
        <button
          type="button"
          onClick={handleCheckout}
          disabled={cart.length === 0 || !isCashSufficient}
          className="w-full min-h-[44px] py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-display font-semibold text-sm rounded-lg transition-colors whitespace-nowrap"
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
      {/* Left Column: Search, Categories & Product Catalog */}
      <div className="flex-1 w-full min-w-0 space-y-4 pb-20 lg:pb-0">
        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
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
                placeholder="Cari nama barang atau scan/ketik kode SKU... (tekan /)"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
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
            <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
              Menampilkan {filteredProducts.length} dari {products.length} produk
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center">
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
              className="mt-4 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredProducts.map((product) => {
              const inCartQty = cartQtyById.get(product.id) ?? 0;
              const isOut = product.stock <= 0;
              const isLow = product.stock > 0 && product.stock <= product.minStock;

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => handleProductClick(product)}
                  disabled={isOut}
                  className={`group text-left bg-white border rounded-xl p-4 transition-all duration-150 flex flex-col justify-between min-h-[124px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isOut
                      ? 'border-slate-200 opacity-55 cursor-not-allowed bg-slate-50'
                      : inCartQty > 0
                      ? 'border-blue-600 ring-1 ring-blue-600/20 hover:bg-blue-50/20'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 active:scale-[0.99]'
                  }`}
                >
                  <div>
                    {/* Zero-pill metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        <span className="font-mono">{product.sku}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{product.category}</span>
                      </span>
                      {inCartQty > 0 && (
                        <span className="font-mono font-semibold tabular-nums text-blue-700 shrink-0">
                          {inCartQty}x dipilih
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-semibold text-sm text-slate-900 mt-1.5 leading-snug line-clamp-2">
                      {product.name}
                    </h3>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 mt-4 pt-2.5 border-t border-slate-100">
                    <span className="font-mono font-bold text-base tabular-nums text-slate-900">
                      {formatRupiah(product.price)}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums shrink-0 ${
                        isOut
                          ? 'text-red-600 font-semibold'
                          : isLow
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      {isOut
                        ? 'Stok Habis'
                        : isLow
                        ? `Menipis: ${product.stock} ${product.unit}`
                        : `Stok: ${product.stock} ${product.unit}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Right Column: Cart & Payment */}
      <aside className="hidden lg:block w-[400px] xl:w-[430px] shrink-0 sticky top-5 h-[calc(100vh-104px)]">
        {cartPanelContent}
      </aside>

      {/* Mobile Bottom Checkout Trigger Bar (<= 15% viewport height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {totalItemsInCart} barang di keranjang
          </p>
          <p className="font-mono font-bold text-base tabular-nums text-slate-900 truncate">
            {formatRupiah(grandTotal)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-display font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Buka Keranjang</span>
        </button>
      </div>

      {/* Mobile Cart Drawer */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-md h-full p-2 sm:p-4">
            {cartPanelContent}
          </div>
        </div>
      )}
    </div>
  );
};
