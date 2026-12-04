import React, { useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  RefreshCw,
  Store,
  X,
} from 'lucide-react';
import appsScriptSource from '../../backend/Code.gs?raw';
import { BackendConfig, SyncQueueItem } from '../services/appsScriptApi';
import { StoreSettings } from '../types/pos';
import { formatDateTime } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  settings: StoreSettings;
  backendConfig: BackendConfig;
  syncQueue: SyncQueueItem[];
  isSyncing: boolean;
  onSave: (next: StoreSettings) => void;
  onSaveBackendConfig: (next: BackendConfig) => void;
  onTestConnection: (url?: string, token?: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onPullFromSpreadsheet: (url?: string, token?: string) => Promise<{ ok: boolean; error?: string }>;
  onPushToSpreadsheet: (url?: string, token?: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onFlushQueue: () => Promise<{ ok: boolean; synced: number; message: string }>;
  onClearTransactions: () => void;
  onResetAllDemoData: () => void;
  onClose: () => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  backendConfig,
  syncQueue,
  isSyncing,
  onSave,
  onSaveBackendConfig,
  onTestConnection,
  onPullFromSpreadsheet,
  onPushToSpreadsheet,
  onFlushQueue,
  onClearTransactions,
  onResetAllDemoData,
  onClose,
  onNotify,
}) => {
  const [section, setSection] = useState<'store' | 'backend'>('store');
  const [form, setForm] = useState<StoreSettings>(settings);
  const [gasForm, setGasForm] = useState<BackendConfig>(backendConfig);
  const [showCode, setShowCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmClearTx, setConfirmClearTx] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  if (!isOpen) return null;

  const handleSubmitStore = (e: React.FormEvent) => {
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

  const persistBackendConfig = () => {
    const cleaned: BackendConfig = {
      ...gasForm,
      appsScriptUrl: gasForm.appsScriptUrl.trim(),
      apiToken: gasForm.apiToken.trim(),
    };
    onSaveBackendConfig(cleaned);
    return cleaned;
  };

  const handleTest = async () => {
    const cleaned = persistBackendConfig();
    const res = await onTestConnection(cleaned.appsScriptUrl, cleaned.apiToken);
    if (res.ok) {
      onNotify(res.message || 'Terhubung ke Google Apps Script.');
    } else {
      onNotify(res.error || 'Koneksi gagal.', 'error');
    }
  };

  const handlePull = async () => {
    const cleaned = persistBackendConfig();
    const res = await onPullFromSpreadsheet(cleaned.appsScriptUrl, cleaned.apiToken);
    if (res.ok) {
      onNotify('Data produk, transaksi, dan pengaturan berhasil ditarik dari Google Sheets.');
    } else {
      onNotify(res.error || 'Gagal menarik data.', 'error');
    }
  };

  const handlePush = async () => {
    const cleaned = persistBackendConfig();
    const res = await onPushToSpreadsheet(cleaned.appsScriptUrl, cleaned.apiToken);
    if (res.ok) {
      onNotify(res.message || 'Seluruh data berhasil dikirim ke Google Sheets.');
    } else {
      onNotify(res.error || 'Gagal mengirim data.', 'error');
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(appsScriptSource);
      setCopiedCode(true);
      onNotify('Kode Code.gs berhasil disalin. Tempel di Google Apps Script.');
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setShowCode(true);
      onNotify('Silakan salin kode secara manual dari kotak di bawah.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-display font-semibold text-base text-slate-900">
            Pengaturan Toko &amp; Sistem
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

        {/* Section Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-slate-100 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setSection('store')}
            className={`py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
              section === 'store'
                ? 'bg-white text-[#048A51] font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Toko &amp; Struk</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('backend')}
            className={`py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
              section === 'backend'
                ? 'bg-white text-[#048A51] font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Apps Script &amp; PWA</span>
          </button>
        </div>

        {section === 'store' ? (
          <form onSubmit={handleSubmitStore} className="overflow-y-auto p-5 space-y-4">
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
        ) : (
          <div className="overflow-y-auto p-5 space-y-4">
            {/* PWA Install Card */}
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Aplikasi Web Progresif (PWA)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    Dapat dipasang di layar utama HP atau desktop dan tetap berjalan saat offline.
                  </p>
                </div>
              </div>
              <PWAInstallButton />
            </div>

            {/* Google Apps Script Config */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  URL Web App Google Apps Script
                </label>
                <input
                  type="url"
                  value={gasForm.appsScriptUrl}
                  onChange={(e) =>
                    setGasForm({ ...gasForm, appsScriptUrl: e.target.value })
                  }
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Token API (Opsional)
                </label>
                <input
                  type="text"
                  value={gasForm.apiToken}
                  onChange={(e) => setGasForm({ ...gasForm, apiToken: e.target.value })}
                  placeholder="Kosongkan jika API_TOKEN di Code.gs kosong"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <p className="text-xs font-medium text-slate-900">
                    Sinkron Otomatis ke Spreadsheet
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Kirim transaksi dan perubahan stok secara langsung (antre saat offline).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={gasForm.autoSync}
                  onChange={(e) =>
                    setGasForm({ ...gasForm, autoSync: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#048A51] rounded cursor-pointer"
                  aria-label="Sinkron otomatis ke Spreadsheet"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleTest}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Tes Koneksi</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handlePull}
                  className="px-3 py-2 text-xs font-medium text-[#048A51] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>Tarik Data</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handlePush}
                  className="col-span-2 sm:col-span-1 px-3 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Kirim Semua</span>
                </button>
              </div>

              {syncQueue.length > 0 && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={async () => {
                    persistBackendConfig();
                    const res = await onFlushQueue();
                    onNotify(res.message, res.ok ? 'info' : 'error');
                  }}
                  className="w-full py-2 px-3 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-xl"
                >
                  Kirim {syncQueue.length} Antrean Offline Sekarang
                </button>
              )}

              {backendConfig.lastSyncedAt && (
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Terakhir sinkron: {formatDateTime(backendConfig.lastSyncedAt)}
                </p>
              )}
            </div>

            {/* Backend Code.gs Copy & Setup Guide */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800">
                  Kode Backend Google Apps Script (Code.gs)
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCode((prev) => !prev)}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    {showCode ? 'Sembunyikan' : 'Lihat Kode'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg inline-flex items-center gap-1"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Code.gs</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <ol className="text-[11px] text-slate-600 space-y-1 list-decimal list-inside leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                <li>Buka Google Sheets, lalu klik <strong>Ekstensi &gt; Apps Script</strong>.</li>
                <li>Salin &amp; tempel kode <code className="font-mono">Code.gs</code> lalu simpan.</li>
                <li>Klik <strong>Deploy &gt; New deployment &gt; Web app</strong>.</li>
                <li>Pilih <em>Execute as: Me</em> dan <em>Who has access: Anyone</em>.</li>
                <li>Tempel URL Web App ke kolom di atas lalu klik <strong>Simpan</strong>.</li>
              </ol>

              {showCode && (
                <textarea
                  readOnly
                  rows={8}
                  value={appsScriptSource}
                  className="w-full p-3 text-[11px] font-mono bg-slate-900 text-emerald-100 rounded-xl focus:outline-none"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  persistBackendConfig();
                  onNotify('Pengaturan Google Apps Script disimpan.');
                  onClose();
                }}
                className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl"
              >
                Simpan Konfigurasi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
