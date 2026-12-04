import React, { useMemo, useState } from 'react';
import { Download, Printer, Receipt, Search, X } from 'lucide-react';
import { Transaction } from '../types/pos';
import { formatDateTime, formatRupiah, getLocalDateKey } from '../utils/format';

interface HistoryViewProps {
  transactions: Transaction[];
  onViewReceipt: (tx: Transaction) => void;
  onNotify: (message: string, type?: 'info' | 'error') => void;
}

type DateScope = 'today' | 'all' | 'custom';

export const HistoryView: React.FC<HistoryViewProps> = ({
  transactions,
  onViewReceipt,
  onNotify,
}) => {
  const todayKey = getLocalDateKey(new Date().toISOString());
  const [dateScope, setDateScope] = useState<DateScope>('today');
  const [customDate, setCustomDate] = useState<string>(todayKey);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      const txDate = getLocalDateKey(tx.createdAt);
      if (dateScope === 'today' && txDate !== todayKey) return false;
      if (dateScope === 'custom' && customDate && txDate !== customDate) return false;
      if (!q) return true;
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.paymentMethod.toLowerCase().includes(q) ||
        tx.items.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, dateScope, customDate, todayKey, searchQuery]);

  const summary = useMemo(() => {
    const totalRevenue = filteredTransactions.reduce((sum, tx) => sum + tx.total, 0);
    const txCount = filteredTransactions.length;
    const avgTransaction = txCount > 0 ? Math.round(totalRevenue / txCount) : 0;

    const itemCounts = new Map<string, { name: string; qty: number }>();
    for (const tx of filteredTransactions) {
      for (const item of tx.items) {
        const existing = itemCounts.get(item.productId);
        if (existing) {
          existing.qty += item.qty;
        } else {
          itemCounts.set(item.productId, { name: item.name, qty: item.qty });
        }
      }
    }

    let topProduct = 'Belum ada';
    let topQty = 0;
    for (const entry of itemCounts.values()) {
      if (entry.qty > topQty) {
        topQty = entry.qty;
        topProduct = `${entry.name} (${entry.qty})`;
      }
    }

    return { totalRevenue, txCount, avgTransaction, topProduct };
  }, [filteredTransactions]);

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      onNotify('Tidak ada data transaksi untuk diekspor.', 'error');
      return;
    }

    const headers = [
      'No Invoice',
      'Waktu',
      'Metode Bayar',
      'Subtotal',
      'Diskon',
      'PPN',
      'Total',
      'Dibayar',
      'Kembalian',
      'Daftar Barang',
    ];

    const rows = filteredTransactions.map((tx) => {
      const itemSummary = tx.items
        .map((i) => `${i.name} (${i.qty} ${i.unit})`)
        .join('; ');
      return [
        tx.id,
        formatDateTime(tx.createdAt),
        tx.paymentMethod,
        tx.subtotal,
        tx.discountAmount,
        tx.taxAmount,
        tx.total,
        tx.amountPaid,
        tx.changeAmount,
        `"${itemSummary.replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-penjualan-${dateScope === 'custom' ? customDate : dateScope}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Laporan penjualan berhasil diunduh sebagai CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Sales Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Total Omzet</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-slate-900 mt-1">
            {formatRupiah(summary.totalRevenue)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Jumlah Transaksi</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-slate-900 mt-1">
            {summary.txCount}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Rata-Rata Belanja</p>
          <p className="font-mono font-bold text-2xl tabular-nums text-slate-900 mt-1">
            {formatRupiah(summary.avgTransaction)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 font-medium">Produk Terlaris</p>
          <p
            className="font-display font-semibold text-sm text-slate-900 mt-2 truncate"
            title={summary.topProduct}
          >
            {summary.topProduct}
          </p>
        </div>
      </div>

      {/* Filter & Export Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setDateScope('today')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                dateScope === 'today'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setDateScope('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                dateScope === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Riwayat
            </button>
            <button
              type="button"
              onClick={() => setDateScope('custom')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                dateScope === 'custom'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pilih Tanggal
            </button>
          </div>

          {dateScope === 'custom' && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#048A51]/20 focus:border-[#048A51]"
            />
          )}

          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari no. invoice atau barang..."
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
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Belum ada transaksi pada periode ini
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Transaksi yang diselesaikan di layar Kasir akan tercatat otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">No. Invoice</th>
                  <th className="py-3 px-4 whitespace-nowrap">Waktu</th>
                  <th className="py-3 px-4">Ringkasan Barang</th>
                  <th className="py-3 px-4 whitespace-nowrap">Metode</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTransactions.map((tx) => {
                  const totalQty = tx.items.reduce((sum, i) => sum + i.qty, 0);
                  const previewItems = tx.items
                    .slice(0, 2)
                    .map((i) => `${i.name} (${i.qty})`)
                    .join(', ');
                  const extraCount = tx.items.length > 2 ? ` +${tx.items.length - 2} lainnya` : '';

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 min-w-[220px]">
                        <span className="font-medium text-slate-900">
                          {totalQty} item
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span>
                          {previewItems}
                          {extraCount}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatRupiah(tx.total)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          className="px-3 py-1.5 text-xs font-medium text-[#048A51] bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Lihat Struk</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
