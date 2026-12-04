/**
 * KasirKu Retail — Google Apps Script Backend (Spreadsheet API)
 *
 * Cara Pasang:
 * 1. Buka Google Sheets baru (atau spreadsheet toko Anda).
 * 2. Klik menu: Ekstensi (Extensions) > Apps Script.
 * 3. Hapus kode bawaan, lalu tempel seluruh isi file Code.gs ini.
 * 4. Simpan (Ctrl+S), lalu klik "Deploy" > "New deployment".
 * 5. Pilih tipe "Web app":
 *    - Execute as: Me (Saya)
 *    - Who has access: Anyone (Siapa saja)
 * 6. Salin URL Web App (https://script.google.com/macros/s/.../exec)
 *    dan tempel di menu Pengaturan > Sinkronisasi Google Sheets pada aplikasi PWA.
 */

// Opsional: isi token rahasia jika ingin membatasi akses API (samakan dengan di aplikasi PWA)
var API_TOKEN = '';

var SHEET_PRODUCTS = 'Products';
var SHEET_TRANSACTIONS = 'Transactions';
var SHEET_SETTINGS = 'Settings';

var PRODUCT_HEADERS = [
  'id',
  'sku',
  'name',
  'category',
  'price',
  'stock',
  'minStock',
  'unit',
  'updatedAt',
];

var TRANSACTION_HEADERS = [
  'id',
  'createdAt',
  'itemsJson',
  'subtotal',
  'discountType',
  'discountValue',
  'discountAmount',
  'taxEnabled',
  'taxRate',
  'taxAmount',
  'total',
  'paymentMethod',
  'amountPaid',
  'changeAmount',
  'note',
];

var SETTINGS_HEADERS = ['key', 'value'];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function isAuthorized(token) {
  if (!API_TOKEN) return true;
  return String(token || '') === String(API_TOKEN);
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureAllSheets(ss) {
  return {
    productsSheet: ensureSheet(ss, SHEET_PRODUCTS, PRODUCT_HEADERS),
    transactionsSheet: ensureSheet(ss, SHEET_TRANSACTIONS, TRANSACTION_HEADERS),
    settingsSheet: ensureSheet(ss, SHEET_SETTINGS, SETTINGS_HEADERS),
  };
}

function readProducts(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, PRODUCT_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    list.push({
      id: String(row[0]),
      sku: String(row[1] || ''),
      name: String(row[2] || ''),
      category: String(row[3] || 'Sembako & Makanan'),
      price: Number(row[4]) || 0,
      stock: Number(row[5]) || 0,
      minStock: Number(row[6]) || 0,
      unit: String(row[7] || 'pcs'),
    });
  }
  return list;
}

function readTransactions(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, TRANSACTION_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    var parsedItems = [];
    try {
      parsedItems = JSON.parse(String(row[2] || '[]'));
    } catch (err) {
      parsedItems = [];
    }
    list.push({
      id: String(row[0]),
      createdAt: String(row[1] || new Date().toISOString()),
      items: parsedItems,
      subtotal: Number(row[3]) || 0,
      discountType: String(row[4] || 'nominal'),
      discountValue: Number(row[5]) || 0,
      discountAmount: Number(row[6]) || 0,
      taxEnabled: row[7] === true || String(row[7]).toLowerCase() === 'true',
      taxRate: Number(row[8]) || 0,
      taxAmount: Number(row[9]) || 0,
      total: Number(row[10]) || 0,
      paymentMethod: String(row[11] || 'Tunai'),
      amountPaid: Number(row[12]) || 0,
      changeAmount: Number(row[13]) || 0,
      note: row[14] ? String(row[14]) : undefined,
    });
  }
  // Terbaru di urutan atas
  list.sort(function (a, b) {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  return list;
}

function readSettings(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  var values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var map = {};
  for (var i = 0; i < values.length; i++) {
    if (values[i][0]) {
      map[String(values[i][0])] = values[i][1];
    }
  }
  if (!map.storeName) return null;
  return {
    storeName: String(map.storeName || 'Toko Retail Sejahtera'),
    address: String(map.address || ''),
    phone: String(map.phone || ''),
    taxEnabled:
      map.taxEnabled === true || String(map.taxEnabled).toLowerCase() === 'true',
    taxRate: Number(map.taxRate) || 11,
    receiptFooter: String(map.receiptFooter || ''),
  };
}

function findRowIndexById(sheet, id) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2;
    }
  }
  return -1;
}

function upsertProductRow(sheet, product) {
  var rowValues = [
    product.id,
    product.sku,
    product.name,
    product.category,
    Number(product.price) || 0,
    Number(product.stock) || 0,
    Number(product.minStock) || 0,
    product.unit || 'pcs',
    new Date().toISOString(),
  ];
  var rowIndex = findRowIndexById(sheet, product.id);
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function writeSettingsRows(sheet, settings) {
  var keys = ['storeName', 'address', 'phone', 'taxEnabled', 'taxRate', 'receiptFooter'];
  var rows = [];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    rows.push([k, settings[k] !== undefined ? settings[k] : '']);
  }
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 2).clearContent();
  }
  sheet.getRange(2, 1, rows.length, 2).setValues(rows);
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!isAuthorized(params.token)) {
      return jsonResponse({ ok: false, error: 'Token API tidak valid.' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ensureAllSheets(ss);
    var action = params.action || 'syncAll';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'Terhubung ke Google Sheets: ' + ss.getName(),
        spreadsheetName: ss.getName(),
        timestamp: new Date().toISOString(),
      });
    }

    return jsonResponse({
      ok: true,
      spreadsheetName: ss.getName(),
      products: readProducts(sheets.productsSheet),
      transactions: readTransactions(sheets.transactionsSheet),
      settings: readSettings(sheets.settingsSheet),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var raw = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(raw);

    if (!isAuthorized(body.token)) {
      return jsonResponse({ ok: false, error: 'Token API tidak valid.' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ensureAllSheets(ss);
    var action = body.action;

    if (action === 'setup') {
      return jsonResponse({
        ok: true,
        message: 'Sheet Products, Transactions, dan Settings siap digunakan.',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'upsertProduct' && body.product) {
      upsertProductRow(sheets.productsSheet, body.product);
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'deleteProduct' && body.productId) {
      var delIndex = findRowIndexById(sheets.productsSheet, body.productId);
      if (delIndex > 0) {
        sheets.productsSheet.deleteRow(delIndex);
      }
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'adjustStock' && body.productId) {
      var adjIndex = findRowIndexById(sheets.productsSheet, body.productId);
      if (adjIndex > 0) {
        var currentStock = Number(sheets.productsSheet.getRange(adjIndex, 6).getValue()) || 0;
        var nextStock = Math.max(0, currentStock + (Number(body.delta) || 0));
        sheets.productsSheet.getRange(adjIndex, 6).setValue(nextStock);
        sheets.productsSheet.getRange(adjIndex, 9).setValue(new Date().toISOString());
      }
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'recordTransaction' && body.transaction) {
      var tx = body.transaction;
      var existingTx = findRowIndexById(sheets.transactionsSheet, tx.id);
      if (existingTx < 0) {
        sheets.transactionsSheet.appendRow([
          tx.id,
          tx.createdAt,
          JSON.stringify(tx.items || []),
          Number(tx.subtotal) || 0,
          tx.discountType || 'nominal',
          Number(tx.discountValue) || 0,
          Number(tx.discountAmount) || 0,
          Boolean(tx.taxEnabled),
          Number(tx.taxRate) || 0,
          Number(tx.taxAmount) || 0,
          Number(tx.total) || 0,
          tx.paymentMethod || 'Tunai',
          Number(tx.amountPaid) || 0,
          Number(tx.changeAmount) || 0,
          tx.note || '',
        ]);

        // Kurangi stok produk sesuai item transaksi
        var items = tx.items || [];
        for (var i = 0; i < items.length; i++) {
          var item = items[i];
          var pIdx = findRowIndexById(sheets.productsSheet, item.productId);
          if (pIdx > 0) {
            var cur = Number(sheets.productsSheet.getRange(pIdx, 6).getValue()) || 0;
            var updated = Math.max(0, cur - (Number(item.qty) || 0));
            sheets.productsSheet.getRange(pIdx, 6).setValue(updated);
            sheets.productsSheet.getRange(pIdx, 9).setValue(new Date().toISOString());
          }
        }
      }
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'saveSettings' && body.settings) {
      writeSettingsRows(sheets.settingsSheet, body.settings);
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'clearTransactions') {
      var lastTxRow = sheets.transactionsSheet.getLastRow();
      if (lastTxRow > 1) {
        sheets.transactionsSheet.deleteRows(2, lastTxRow - 1);
      }
      return jsonResponse({ ok: true, timestamp: new Date().toISOString() });
    }

    if (action === 'replaceAll') {
      var products = body.products || [];
      var transactions = body.transactions || [];

      var pLast = sheets.productsSheet.getLastRow();
      if (pLast > 1) sheets.productsSheet.deleteRows(2, pLast - 1);
      if (products.length > 0) {
        var nowIso = new Date().toISOString();
        var pRows = products.map(function (p) {
          return [
            p.id,
            p.sku,
            p.name,
            p.category,
            Number(p.price) || 0,
            Number(p.stock) || 0,
            Number(p.minStock) || 0,
            p.unit || 'pcs',
            nowIso,
          ];
        });
        sheets.productsSheet.getRange(2, 1, pRows.length, PRODUCT_HEADERS.length).setValues(pRows);
      }

      var tLast = sheets.transactionsSheet.getLastRow();
      if (tLast > 1) sheets.transactionsSheet.deleteRows(2, tLast - 1);
      if (transactions.length > 0) {
        var tRows = transactions.map(function (t) {
          return [
            t.id,
            t.createdAt,
            JSON.stringify(t.items || []),
            Number(t.subtotal) || 0,
            t.discountType || 'nominal',
            Number(t.discountValue) || 0,
            Number(t.discountAmount) || 0,
            Boolean(t.taxEnabled),
            Number(t.taxRate) || 0,
            Number(t.taxAmount) || 0,
            Number(t.total) || 0,
            t.paymentMethod || 'Tunai',
            Number(t.amountPaid) || 0,
            Number(t.changeAmount) || 0,
            t.note || '',
          ];
        });
        sheets.transactionsSheet
          .getRange(2, 1, tRows.length, TRANSACTION_HEADERS.length)
          .setValues(tRows);
      }

      if (body.settings) {
        writeSettingsRows(sheets.settingsSheet, body.settings);
      }

      return jsonResponse({
        ok: true,
        message: 'Seluruh data berhasil disinkronkan ke Google Sheets.',
        timestamp: new Date().toISOString(),
      });
    }

    return jsonResponse({ ok: false, error: 'Aksi tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}
