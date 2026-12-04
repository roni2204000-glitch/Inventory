import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import { StoreSettings, Transaction } from '../types/pos';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: StoreSettings;
  isNewTransaction?: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  settings,
  isNewTransaction = false,
  onClose,
}) => {
  if (!transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 print:static print:bg-transparent print:p-0">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden print:border-none print:rounded-none print:max-h-none print:w-full">
        {/* Modal Header (hidden when printing) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            {isNewTransaction && (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            )}
            <h3 className="font-display font-semibold text-sm text-slate-900">
              {isNewTransaction ? 'Transaksi Berhasil' : 'Pratinjau Struk Transaksi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
            aria-label="Tutup struk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable 80mm Thermal Receipt Area */}
        <div className="overflow-y-auto p-5 bg-slate-100/70 print:bg-white print:p-0 print:overflow-visible">
          <div
            id="receipt-print-area"
            className="bg-white border border-slate-200 rounded-lg p-5 font-mono text-xs text-slate-900 max-w-[340px] mx-auto print:border-none print:rounded-none print:p-0 print:max-w-[80mm]"
          >
            {/* Store Header */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <p className="font-bold text-sm uppercase tracking-wide text-slate-900">
                {settings.storeName}
              </p>
              {settings.address && (
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                  {settings.address}
                </p>
              )}
              {settings.phone && (
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Telp: {settings.phone}
                </p>
              )}
            </div>

            {/* Invoice Metadata */}
            <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-semibold tabular-nums">{transaction.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Waktu</span>
                <span className="tabular-nums">{formatDateTime(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pembayaran</span>
                <span>{transaction.paymentMethod}</span>
              </div>
            </div>

            {/* Items */}
            <div className="py-3 border-b border-dashed border-slate-300 space-y-2">
              {transaction.items.map((item) => (
                <div key={item.productId} className="space-y-0.5">
                  <p className="font-medium text-slate-900 leading-snug">{item.name}</p>
                  <div className="flex justify-between text-[11px] text-slate-600 tabular-nums">
                    <span>
                      {item.qty} {item.unit} x {formatRupiah(item.price)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="py-3 border-b border-dashed border-slate-300 space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              {transaction.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Diskon
                    {transaction.discountType === 'percent'
                      ? ` (${transaction.discountValue}%)`
                      : ''}
                  </span>
                  <span>-{formatRupiah(transaction.discountAmount)}</span>
                </div>
              )}
              {transaction.taxEnabled && transaction.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">PPN ({transaction.taxRate}%)</span>
                  <span>{formatRupiah(transaction.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 border-t border-slate-200 text-xs font-bold text-slate-900">
                <span>TOTAL</span>
                <span>{formatRupiah(transaction.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-slate-600">
                  {transaction.paymentMethod === 'Tunai' ? 'Tunai' : 'Dibayar'}
                </span>
                <span>{formatRupiah(transaction.amountPaid)}</span>
              </div>
              {transaction.paymentMethod === 'Tunai' && (
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-600">Kembalian</span>
                  <span>{formatRupiah(transaction.changeAmount)}</span>
                </div>
              )}
            </div>

            {transaction.note && (
              <div className="py-2 border-b border-dashed border-slate-300 text-[11px] text-slate-600">
                Catatan: {transaction.note}
              </div>
            )}

            {/* Footer */}
            <div className="pt-3 text-center text-[11px] text-slate-600 leading-relaxed">
              <p>{settings.receiptFooter || 'Terima kasih telah berbelanja!'}</p>
            </div>
          </div>
        </div>

        {/* Actions Footer (hidden when printing) */}
        <div className="no-print flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            {isNewTransaction ? 'Transaksi Baru' : 'Tutup'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Cetak Struk</span>
          </button>
        </div>
      </div>
    </div>
  );
};
