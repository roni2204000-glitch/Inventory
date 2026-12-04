import { Product, StoreSettings, Transaction } from '../types/pos';

export interface BackendConfig {
  appsScriptUrl: string;
  apiToken: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export type SyncQueueItem =
  | { id: string; action: 'upsertProduct'; product: Product }
  | { id: string; action: 'deleteProduct'; productId: string }
  | { id: string; action: 'adjustStock'; productId: string; delta: number }
  | { id: string; action: 'recordTransaction'; transaction: Transaction }
  | { id: string; action: 'saveSettings'; settings: StoreSettings }
  | { id: string; action: 'clearTransactions' };

export interface SyncAllResponse {
  ok: boolean;
  spreadsheetName?: string;
  products?: Product[];
  transactions?: Transaction[];
  settings?: StoreSettings | null;
  timestamp?: string;
  error?: string;
}

export interface BasicGasResponse {
  ok: boolean;
  message?: string;
  spreadsheetName?: string;
  timestamp?: string;
  error?: string;
}

function normalizeUrl(rawUrl: string): string {
  return rawUrl.trim();
}

export async function pingAppsScript(
  appsScriptUrl: string,
  apiToken?: string
): Promise<BasicGasResponse> {
  const base = normalizeUrl(appsScriptUrl);
  if (!base) {
    return { ok: false, error: 'URL Web App Apps Script belum diisi.' };
  }

  const url = new URL(base);
  url.searchParams.set('action', 'ping');
  if (apiToken?.trim()) {
    url.searchParams.set('token', apiToken.trim());
  }

  const res = await fetch(url.toString(), { method: 'GET' });
  if (!res.ok) {
    return { ok: false, error: `HTTP ${res.status}` };
  }
  return (await res.json()) as BasicGasResponse;
}

export async function pullAllFromAppsScript(
  appsScriptUrl: string,
  apiToken?: string
): Promise<SyncAllResponse> {
  const base = normalizeUrl(appsScriptUrl);
  if (!base) {
    return { ok: false, error: 'URL Web App Apps Script belum diisi.' };
  }

  const url = new URL(base);
  url.searchParams.set('action', 'syncAll');
  if (apiToken?.trim()) {
    url.searchParams.set('token', apiToken.trim());
  }

  const res = await fetch(url.toString(), { method: 'GET' });
  if (!res.ok) {
    return { ok: false, error: `HTTP ${res.status}` };
  }
  return (await res.json()) as SyncAllResponse;
}

export async function postToAppsScript(
  appsScriptUrl: string,
  payload: Record<string, unknown>,
  apiToken?: string
): Promise<BasicGasResponse> {
  const base = normalizeUrl(appsScriptUrl);
  if (!base) {
    return { ok: false, error: 'URL Web App Apps Script belum diisi.' };
  }

  // Gunakan text/plain agar Google Apps Script Web App tidak memicu CORS preflight OPTIONS
  const res = await fetch(base, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      ...payload,
      token: apiToken?.trim() || '',
    }),
  });

  if (!res.ok) {
    return { ok: false, error: `HTTP ${res.status}` };
  }
  return (await res.json()) as BasicGasResponse;
}

export async function pushAllToAppsScript(
  appsScriptUrl: string,
  data: {
    products: Product[];
    transactions: Transaction[];
    settings: StoreSettings;
  },
  apiToken?: string
): Promise<BasicGasResponse> {
  return postToAppsScript(
    appsScriptUrl,
    {
      action: 'replaceAll',
      products: data.products,
      transactions: data.transactions,
      settings: data.settings,
    },
    apiToken
  );
}
