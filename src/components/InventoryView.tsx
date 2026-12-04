import React, { useMemo, useState } from 'react';
import { Edit2, Package, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../data/initialData';
import { Product, ProductCategory } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface InventoryViewProps {
  products: Product[];
  onAddProduct: (data: Omit<Product, 'id'>) => { ok: boolean; message?: string };
  onUpdateProduct: (id: string, data: Omit<Product, 'id'>) => { ok: boolean; message?: string };
  onAdjustStock: (id: string, delta: number) => void;
  onDeleteProduct: (id: string) => void;
  onResetCatalog: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

type StockFilter = 'all' | 'low' | 'out';

interface ProductFormState {
  sku: string;
  name: string;
  category: ProductCategory;
  price: string;
  stock: string;
  minStock: string;
  unit: string;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  onAddProduct,
  onUpdateProduct,
  onAdjustStock,
  onDeleteProduct,
  onResetCatalog,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ProductCategory>('Semua');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [form, setForm] = useState<ProductFormState>({
    sku: '',
    name: '',
    category: PRODUCT_CATEGORIES[0],
    price: '',
    stock: '10',
    minStock: '5',
    unit: 'pcs',
  });

  const stats = useMemo(() => {
    const totalSku = products.length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const outOfStockCount = products.filter((p) => p.stock <= 0).length;
    return { totalSku, totalUnits, lowStockCount, outOfStockCount };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryFilter, stockFilter]);

  const openAddModal = () => {
    const nextNum = products.length + 101;
    setEditingProduct(null);
    setFormError(null);
    setForm({
      sku: `RTL-${nextNum}`,
      name: '',
      category: PRODUCT_CATEGORIES[0],
      price: '',
      stock: '10',
      minStock: '5',
      unit: 'pcs',
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormError(null);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
      minStock: String(product.minStock),
      unit: product.unit,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const sku = form.sku.trim().toUpperCase();
    const name = form.name.trim();
    const price = Number(form.price);
    const stock = Number(form.stock);
    const minStock = Number(form.minStock);

    if (!sku) {
      setFormError('Kode SKU wajib diisi.');
      return;
    }
    if (!name) {
      setFormError('Nama produk wajib diisi.');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setFormError('Harga jual harus berupa angka 0 atau lebih.');
      return;
    }
    if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      setFormError('Stok harus berupa bilangan bulat 0 atau lebih.');
      return;
    }
    if (Number.isNaN(minStock) || minStock < 0 || !Number.isInteger(minStock)) {
      setFormError('Batas stok menipis harus berupa bilangan bulat 0 atau lebih.');
      return;
    }

    const payload: Omit<Product, 'id'> = {
      sku,
      name,
      category: form.category,
      price: Math.round(price),
      stock,
      minStock,
      unit: form.unit.trim() || 'pcs',
    };

    const res = editingProduct
      ? onUpdateProduct(editingProduct.id, payload)
      : onAddProduct(payload);

    if (!res.ok) {
      setFormError(res.message || 'Gagal menyimpan produk.');
      return;
    }

    setModalOpen(false);
    onNotify(
      editingProduct
        ? `Produk "${payload.name}" berhasil diperbarui.`
        : `Produk "${payload.name}" berhasil ditambahkan.`
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setStockFilter('all')}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            stockFilter === 'all' ? 'border-slate-400' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-xs text-slate-500 font-medium">Total Jenis Produk</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-slate-900 mt-1">
            {stats.totalSku}
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Total Unit Tersedia</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-slate-900 mt-1">
            {stats.totalUnits}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStockFilter((prev) => (prev === 'low' ? 'all' : 'low'))}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            stockFilter === 'low' ? 'border-amber-600 ring-1 ring-amber-600/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-xs text-slate-500 font-medium">Stok Menipis</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-amber-700 mt-1">
            {stats.lowStockCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStockFilter((prev) => (prev === 'out' ? 'all' : 'out'))}
          className={`text-left bg-white border rounded-xl p-4 transition-colors ${
            stockFilter === 'out' ? 'border-red-600 ring-1 ring-red-600/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <p className="text-xs text-slate-500 font-medium">Stok Habis</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-red-600 mt-1">
            {stats.outOfStockCount}
          </p>
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari SKU atau nama produk..."
              className="w-full pl-10 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | ProductCategory)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            aria-label="Filter kategori produk"
          >
            <option value="Semua">Semua Kategori</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Katalog</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
              <span className="text-xs text-amber-800 whitespace-nowrap">Reset ke awal?</span>
              <button
                type="button"
                onClick={() => {
                  onResetCatalog();
                  setConfirmReset(false);
                  onNotify('Katalog produk dikembalikan ke daftar awal.');
                }}
                className="px-2 py-1 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded"
              >
                Ya
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 text-xs font-medium text-slate-700 hover:bg-amber-100 rounded"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Products Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Package className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Tidak ada produk yang cocok
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ubah kata kunci pencarian atau tambah produk baru ke daftar inventori.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">SKU</th>
                  <th className="py-3 px-4">Nama Produk</th>
                  <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Harga Jual</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Stok</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((product) => {
                  const isOut = product.stock <= 0;
                  const isLow = product.stock > 0 && product.stock <= product.minStock;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {product.sku}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 min-w-[200px]">
                        {product.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatRupiah(product.price)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAdjustStock(product.id, -1)}
                            disabled={product.stock <= 0}
                            className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 text-xs font-mono"
                            title="Kurangi 1 stok"
                            aria-label={`Kurangi 1 stok ${product.name}`}
                          >
                            -1
                          </button>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 min-w-[64px] text-center">
                            {product.stock} {product.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustStock(product.id, 10)}
                            className="w-8 h-7 flex items-center justify-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-mono"
                            title="Tambah 10 stok"
                            aria-label={`Tambah 10 stok ${product.name}`}
                          >
                            +10
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                        {isOut ? (
                          <span className="text-red-600">Stok Habis</span>
                        ) : isLow ? (
                          <span className="text-amber-700">Stok Menipis</span>
                        ) : (
                          <span className="text-emerald-700">Tersedia</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(product.id);
                                setConfirmDeleteId(null);
                                onNotify(`Produk "${product.name}" dihapus.`);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="p-1.5 text-slate-500 hover:text-[#048A51] hover:bg-emerald-50 rounded-md transition-colors"
                              aria-label={`Edit ${product.name}`}
                              title="Edit produk"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              aria-label={`Hapus ${product.name}`}
                              title="Hapus produk"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="font-display font-semibold text-base text-slate-900">
                {editingProduct ? 'Edit Data Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Tutup modal produk"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="RTL-101"
                    className="w-full px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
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
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Minyak Goreng Sawit 2L"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="15000"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stok
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Satuan
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                  >
                    {PRODUCT_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Batas Peringatan Stok Menipis
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                  className="w-32 px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
