import { useCallback, useEffect, useState } from 'react';
import { CashierView } from './components/CashierView';
import { HistoryView } from './components/HistoryView';
import { InventoryView } from './components/InventoryView';
import { ReceiptModal } from './components/ReceiptModal';
import { SettingsModal } from './components/SettingsModal';
import { usePosStore } from './hooks/usePosStore';
import { ActiveTab, Transaction } from './types/pos';

interface ToastMessage {
  id: number;
  text: string;
  type: 'info' | 'error';
}

export default function App() {
  const {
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
  } = usePosStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('cashier');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [receiptState, setReceiptState] = useState<{
    transaction: Transaction | null;
    isNew: boolean;
  }>({ transaction: null, isNew: false });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setToast({ id: Date.now(), text, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (Single-line Nav Links) — Zone 3 (1 Primary Action) */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('cashier')}
            className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            {settings.storeName}
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {(
              [
                { id: 'cashier', label: 'Kasir' },
                { id: 'inventory', label: 'Produk & Stok' },
                { id: 'history', label: 'Riwayat' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none ${
                    isActive
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Atur Toko
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
          {activeTab === 'cashier' && (
            <CashierView
              products={products}
              cart={cart}
              settings={settings}
              onAddToCart={addToCart}
              onUpdateCartQty={updateCartQty}
              onRemoveFromCart={removeFromCart}
              onClearCart={clearCart}
              onCompleteTransaction={completeTransaction}
              onTransactionSuccess={(tx) =>
                setReceiptState({ transaction: tx, isNew: true })
              }
              onNotify={notify}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              products={products}
              onAddProduct={addProduct}
              onUpdateProduct={updateProduct}
              onAdjustStock={adjustProductStock}
              onDeleteProduct={deleteProduct}
              onResetCatalog={resetCatalogToDefault}
              onNotify={notify}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              transactions={transactions}
              onViewReceipt={(tx) =>
                setReceiptState({ transaction: tx, isNew: false })
              }
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Modals rendered outside .no-print so receipt printing isolates cleanly */}
      <ReceiptModal
        transaction={receiptState.transaction}
        settings={settings}
        isNewTransaction={receiptState.isNew}
        onClose={() => setReceiptState({ transaction: null, isNew: false })}
      />

      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        isOpen={settingsOpen}
        settings={settings}
        onSave={setSettings}
        onClearTransactions={clearTransactions}
        onResetAllDemoData={resetAllDemoData}
        onClose={() => setSettingsOpen(false)}
        onNotify={notify}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="no-print fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-sm transition-all bg-white text-slate-900 border-slate-200 flex items-center gap-2 max-w-[90vw]">
          <span
            className={toast.type === 'error' ? 'text-red-600' : 'text-emerald-700'}
          >
            {toast.type === 'error' ? 'Peringatan:' : 'Info:'}
          </span>
          <span className="truncate">{toast.text}</span>
        </div>
      )}
    </>
  );
}
