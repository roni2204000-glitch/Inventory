import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Keyboard,
  QrCode,
  ShoppingCart,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../data/initialData';
import { Product, ProductCategory } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface AddItemViewProps {
  products: Product[];
  onAddProduct: (data: Omit<Product, 'id'>) => { ok: boolean; message?: string };
  onAddToCart: (product: Product) => { ok: boolean; message?: string };
  onBack: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

export const AddItemView: React.FC<AddItemViewProps> = ({
  products,
  onAddProduct,
  onAddToCart,
  onBack,
  onNotify,
}) => {
  const [mode, setMode] = useState<'scan' | 'manual'>('scan');
  const [scanSkuInput, setScanSkuInput] = useState('');
  const [scanProgress, setScanProgress] = useState(68);
  const [isScanning, setIsScanning] = useState(false);
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const nextSkuSuggestion = `RTL-${products.length + 101}`;
  const [form, setForm] = useState({
    sku: nextSkuSuggestion,
    name: '',
    category: PRODUCT_CATEGORIES[0] as ProductCategory,
    price: '',
    stock: '10',
    minStock: '5',
    unit: 'pcs',
  });
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify('Kamera tidak didukung di browser ini. Gunakan input SKU di bawah.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      onNotify('Izin kamera ditolak atau tidak tersedia. Gunakan input SKU manual.', 'error');
    }
  };

  const triggerScanLookup = (skuValue: string) => {
    const cleaned = skuValue.trim().toUpperCase();
    if (!cleaned) {
      onNotify('Masukkan atau scan kode SKU terlebih dahulu.', 'error');
      return;
    }
    setIsScanning(true);
    setScanProgress(30);
    window.setTimeout(() => setScanProgress(85), 120);
    window.setTimeout(() => {
      setScanProgress(100);
      setIsScanning(false);
      const found = products.find((p) => p.sku.toUpperCase() === cleaned);
      if (found) {
        setMatchedProduct(found);
        onNotify(`Produk "${found.name}" ditemukan.`);
      } else {
        setMatchedProduct(null);
        setForm((prev) => ({ ...prev, sku: cleaned }));
        setMode('manual');
        onNotify(`SKU ${cleaned} belum terdaftar. Silakan lengkapi data produk baru.`);
      }
    }, 280);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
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
      setFormError('Harga jual harus 0 atau lebih.');
      return;
    }
    if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      setFormError('Stok awal harus bilangan bulat 0 atau lebih.');
      return;
    }

    const res = onAddProduct({
      sku,
      name,
      category: form.category,
      price: Math.round(price),
      stock,
      minStock: Number.isNaN(minStock) ? 5 : Math.max(0, Math.round(minStock)),
      unit: form.unit,
    });

    if (!res.ok) {
      setFormError(res.message || 'Gagal menambahkan produk.');
      return;
    }

    onNotify(`Produk "${name}" berhasil ditambahkan ke stok.`);
    setForm({
      sku: `RTL-${products.length + 102}`,
      name: '',
      category: PRODUCT_CATEGORIES[0],
      price: '',
      stock: '10',
      minStock: '5',
      unit: 'pcs',
    });
    onBack();
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7">
        {/* Top Bar matching Screen 3 */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onBack();
            }}
            className="w-10 h-10 rounded-xl bg-[#048A51] hover:bg-[#037343] text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Kembali"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <h1 className="font-display font-bold text-lg text-[#048A51]">
            {mode === 'scan' ? 'Tambah Item' : 'Input Produk Manual'}
          </h1>

          <button
            type="button"
            onClick={toggleCamera}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
              cameraActive
                ? 'bg-emerald-50 border-[#048A51] text-[#048A51]'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
            title={cameraActive ? 'Matikan kamera' : 'Aktifkan kamera scanner'}
            aria-label="Aktifkan kamera scanner"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        {mode === 'scan' ? (
          <div className="flex flex-col items-center text-center">
            {/* Square Scanner Viewfinder with 4 Emerald Corner Brackets */}
            <div className="relative w-full max-w-[260px] aspect-square p-2.5">
              {/* Top-left bracket */}
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-[#048A51] rounded-tl-lg pointer-events-none"
              />
              {/* Top-right bracket */}
              <span
                aria-hidden="true"
                className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-[#048A51] rounded-tr-lg pointer-events-none"
              />
              {/* Bottom-left bracket */}
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-[#048A51] rounded-bl-lg pointer-events-none"
              />
              {/* Bottom-right bracket */}
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-[#048A51] rounded-br-lg pointer-events-none"
              />

              <div className="w-full h-full rounded-xl overflow-hidden bg-slate-100 relative flex items-center justify-center">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="/src/assets/images/scan_package_box_1796375349341.jpg"
                    alt="Pratinjau area pindai barang toko"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>

            <h2 className="font-display font-semibold text-base text-slate-700 mt-6 leading-snug">
              Scan kode QR atau SKU
              <br />
              untuk tambah barang
            </h2>

            {/* Emerald Progress Indicator */}
            <div className="w-full max-w-[260px] mt-4">
              <div className="relative h-1.5 bg-slate-200 rounded-full overflow-visible">
                <div
                  className="h-full bg-[#048A51] rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-[#048A51] transition-all duration-300"
                  style={{ left: `calc(${scanProgress}% - 6px)` }}
                />
              </div>
              <p className="text-xs font-medium text-[#048A51] mt-2">
                {isScanning ? 'Memindai kode SKU...' : 'Siap memindai SKU'}
              </p>
            </div>

            {/* Real SKU Barcode / Keyboard Scanner Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerScanLookup(scanSkuInput);
              }}
              className="w-full max-w-sm mt-5 flex items-center gap-2"
            >
              <div className="relative flex-1">
                <QrCode
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={scanSkuInput}
                  onChange={(e) => setScanSkuInput(e.target.value)}
                  placeholder="Ketik / scan SKU (cth: RTL-101)"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 text-xs font-display font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Cek SKU
              </button>
            </form>

            {/* Matched Product Result */}
            {matchedProduct && (
              <div className="w-full max-w-sm mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-left flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[#048A51] font-semibold">
                    {matchedProduct.sku}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {matchedProduct.name}
                  </p>
                  <p className="text-xs text-slate-600 font-mono tabular-nums">
                    {formatRupiah(matchedProduct.price)} · Stok: {matchedProduct.stock}{' '}
                    {matchedProduct.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onAddToCart(matchedProduct);
                    if (res.ok) {
                      onNotify(`"${matchedProduct.name}" masuk ke keranjang.`);
                    } else if (res.message) {
                      onNotify(res.message, 'error');
                    }
                  }}
                  className="px-3 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-lg inline-flex items-center gap-1.5 shrink-0"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>+ Keranjang</span>
                </button>
              </div>
            )}

            <div className="my-4 text-xs font-semibold text-slate-400">atau</div>

            {/* Enter Manually Primary CTA */}
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('manual');
              }}
              className="w-full max-w-sm min-h-[46px] py-3 px-5 bg-[#048A51] hover:bg-[#037343] text-white font-display font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2"
            >
              <Keyboard className="w-4 h-4" aria-hidden="true" />
              <span>Input Manual</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHelp((prev) => !prev)}
              className="mt-4 text-xs font-medium text-slate-500 hover:text-[#048A51] transition-colors"
            >
              Ada kendala?
            </button>

            {showHelp && (
              <p className="mt-2 text-xs text-slate-500 max-w-xs leading-relaxed">
                Arahkan barcode ke kamera atau ketik kode SKU lalu tekan Enter. Jika SKU belum ada di daftar, aplikasi otomatis membuka formulir tambah produk baru.
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl">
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
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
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
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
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
                placeholder="Contoh: Gula Pasir 1kg"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Harga Jual (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="15000"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Stok Awal
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Satuan
                </label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                >
                  {PRODUCT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMode('scan')}
                className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Kembali ke Scan
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors"
              >
                Simpan ke Stok
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
