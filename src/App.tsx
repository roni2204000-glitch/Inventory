import { useCallback, useEffect, useState } from 'react';
import { Home, Package, Plus, Receipt, Settings } from 'lucide-react';
import { AddItemView } from './components/AddItemView';
import { CashierView } from './components/CashierView';
import { HistoryView } from './components/HistoryView';
import { InventoryView } from './components/InventoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReceiptModal } from './components/ReceiptModal';
import { RoleSwitchModal } from './components/RoleSwitchModal';
import { SettingsModal } from './components/SettingsModal';
import { usePosStore } from './hooks/usePosStore';
import { ActiveTab, OperatorSession, Transaction } from './types/pos';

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
    backendConfig,
    syncQueue,
    isSyncing,
    setSettings,
    setBackendConfig,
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
    testBackendConnection,
    pullFromSpreadsheet,
    pushToSpreadsheet,
    flushSyncQueue,
  } = usePosStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('cashier');
  const [previousTab, setPreviousTab] = useState<ActiveTab>('cashier');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [operator, setOperator] = useState<OperatorSession>({
    role: 'owner',
    name: 'Pemilik Toko',
  });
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

  const navigateTo = (tab: ActiveTab) => {
    setSettingsOpen(false);
    if (tab === 'addItem' && activeTab !== 'addItem') {
      setPreviousTab(activeTab);
    }
    setActiveTab(tab);
  };

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#F6F8F7] text-slate-900">
        {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (Single-line Nav Links) — Zone 3 (1 Primary Action) */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('cashier')}
            className="font-display font-extrabold text-base md:text-lg tracking-tight text-[#048A51] whitespace-nowrap truncate text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#048A51] rounded"
          >
            {settings.storeName}
          </button>

          {/* Zone 2: Clean single-line text navigation links (Desktop / Tablet) */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-7 overflow-x-auto">
            {(
              [
                { id: 'cashier', label: 'Home' },
                { id: 'inventory', label: 'Produk' },
                { id: 'history', label: 'Transaksi' },
                { id: 'addItem', label: 'Tambah Item' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none ${
                    isActive
                      ? 'text-[#048A51] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-0.5 bg-[#048A51]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="md:hidden inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[#048A51] bg-emerald-50 border border-emerald-200/70 rounded-xl whitespace-nowrap shrink-0"
            >
              <span>{operator.role === 'owner' ? 'Owner' : 'Manager'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden md:inline-flex px-4 py-2 text-xs font-display font-semibold text-white bg-[#048A51] hover:bg-[#037343] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Pengaturan
            </button>
          </div>
        </header>

        <OfflineIndicator pendingCount={syncQueue.length} />

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 pt-4 sm:pt-5 pb-36 md:pb-8">
          {activeTab === 'cashier' && (
            <CashierView
              products={products}
              transactions={transactions}
              cart={cart}
              settings={settings}
              operator={operator}
              onAddToCart={addToCart}
              onUpdateCartQty={updateCartQty}
              onRemoveFromCart={removeFromCart}
              onClearCart={clearCart}
              onUpdateProduct={updateProduct}
              onDeleteProduct={deleteProduct}
              onCompleteTransaction={completeTransaction}
              onTransactionSuccess={(tx) =>
                setReceiptState({ transaction: tx, isNew: true })
              }
              onOpenInventory={() => navigateTo('inventory')}
              onOpenHistory={() => navigateTo('history')}
              onOpenRoleModal={() => setRoleModalOpen(true)}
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

          {activeTab === 'addItem' && (
            <AddItemView
              products={products}
              onAddProduct={addProduct}
              onAddToCart={addToCart}
              onBack={() =>
                navigateTo(previousTab === 'addItem' ? 'cashier' : previousTab)
              }
              onNotify={notify}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation matching mockup with Home, Produk, floating +, Transaksi, Pengaturan */}
        <nav
          aria-label="Navigasi Mobile"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white border-t border-slate-200 px-1 grid grid-cols-5 items-center"
        >
          <button
            type="button"
            onClick={() => navigateTo('cashier')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none ${
              activeTab === 'cashier' && !settingsOpen
                ? 'text-[#048A51] font-semibold'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('inventory')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none ${
              activeTab === 'inventory' && !settingsOpen
                ? 'text-[#048A51] font-semibold'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Package className="w-5 h-5" aria-hidden="true" />
            <span>Produk</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => navigateTo('addItem')}
              className={`w-12 h-12 -mt-6 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#048A51] ${
                activeTab === 'addItem'
                  ? 'bg-[#037343] text-white shadow-emerald-950/30 ring-4 ring-emerald-100'
                  : 'bg-[#048A51] hover:bg-[#037343] text-white shadow-emerald-950/25'
              }`}
              aria-label="Tambah atau scan barang"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('history')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none ${
              activeTab === 'history' && !settingsOpen
                ? 'text-[#048A51] font-semibold'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Receipt className="w-5 h-5" aria-hidden="true" />
            <span>Transaksi</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none ${
              settingsOpen
                ? 'text-[#048A51] font-semibold'
                : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Settings className="w-5 h-5" aria-hidden="true" />
            <span>Pengaturan</span>
          </button>
        </nav>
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
        backendConfig={backendConfig}
        syncQueue={syncQueue}
        isSyncing={isSyncing}
        onSave={setSettings}
        onSaveBackendConfig={setBackendConfig}
        onTestConnection={testBackendConnection}
        onPullFromSpreadsheet={pullFromSpreadsheet}
        onPushToSpreadsheet={pushToSpreadsheet}
        onFlushQueue={flushSyncQueue}
        onClearTransactions={clearTransactions}
        onResetAllDemoData={resetAllDemoData}
        onClose={() => setSettingsOpen(false)}
        onNotify={notify}
      />

      <RoleSwitchModal
        key={roleModalOpen ? 'role-open' : 'role-closed'}
        isOpen={roleModalOpen}
        session={operator}
        storeName={settings.storeName}
        onSave={setOperator}
        onClose={() => setRoleModalOpen(false)}
        onNotify={notify}
      />

      {/* Toast Feedback */}
      {toast && (
        <div className="no-print fixed bottom-36 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-md transition-all bg-white text-slate-900 border-slate-200 flex items-center gap-2 max-w-[90vw]">
          <span
            className={toast.type === 'error' ? 'text-rose-600' : 'text-[#048A51]'}
          >
            {toast.type === 'error' ? 'Peringatan:' : 'Info:'}
          </span>
          <span className="truncate">{toast.text}</span>
        </div>
      )}
    </>
  );
}
