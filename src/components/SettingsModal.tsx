import React, { useState } from 'react';
import { X } from 'lucide-react';
import { StoreSettings } from '../types/pos';

interface SettingsModalProps {
  isOpen: boolean;
  settings: StoreSettings;
  onSave: (next: StoreSettings) => void;
  onClearTransactions: () => void;
  onResetAllDemoData: () => void;
  onClose: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onSave,
  onClearTransactions,
  onResetAllDemoData,
  onClose,
  onNotify,
}) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [confirmClearTx, setConfirmClearTx] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = form.storeName.trim() || 'Toko Retail Sejahtera';
    onSave({
      ...form,
      storeName: cleanedName,
      address: form.address.trim(),
      phone: form.phone.trim(),
      taxRate: Math.min(100, Math.max(0, Number(form.taxRate) || 0)),
      receiptFooter: form.receiptFooter.trim(),
    });
    onNotify('Pengaturan toko berhasil disimpan.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-display font-semibold text-base text-slate-900">
            Pengaturan Toko & Struk
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
            aria-label="Tutup pengaturan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Toko
            </label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              placeholder="Toko Retail Sejahtera"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Telepon
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0812-3456-7890"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tarif PPN Default (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.taxRate}
                onChange={(e) =>
                  setForm({ ...form, taxRate: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Toko (Tampil di Struk)
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Jl. Merdeka No. 45, Jakarta"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <p className="text-xs font-medium text-slate-900">
                Aktifkan PPN secara otomatis
              </p>
              <p className="text-[11px] text-slate-500">
                Otomatis menyalakan pajak pada setiap transaksi kasir baru.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.taxEnabled}
              onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
              className="w-4 h-4 accent-[#048A51] rounded cursor-pointer"
              aria-label="Aktifkan PPN secara otomatis"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Kaki Struk
            </label>
            <textarea
              rows={2}
              value={form.receiptFooter}
              onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              placeholder="Terima kasih telah berbelanja!"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            />
          </div>

          {/* Local Data Management */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Kelola Data Lokal</p>
            <div className="flex flex-wrap gap-2">
              {!confirmClearTx ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearTx(true)}
                  className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                >
                  Hapus Riwayat Transaksi
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1">
                  <span className="text-xs text-red-800">Hapus semua riwayat?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearTransactions();
                      setConfirmClearTx(false);
                      onNotify('Seluruh riwayat transaksi telah dihapus.');
                    }}
                    className="px-2 py-0.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearTx(false)}
                    className="px-2 py-0.5 text-xs text-slate-700 hover:bg-red-100 rounded"
                  >
                    Batal
                  </button>
                </div>
              )}

              {!confirmResetAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(true)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
                >
                  Reset Semua Data Awal
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                  <span className="text-xs text-amber-800">Reset semua data?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllDemoData();
                      setConfirmResetAll(false);
                      onNotify('Semua data dikembalikan ke pengaturan awal.');
                      onClose();
                    }}
                    className="px-2 py-0.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(false)}
                    className="px-2 py-0.5 text-xs text-slate-700 hover:bg-amber-100 rounded"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
