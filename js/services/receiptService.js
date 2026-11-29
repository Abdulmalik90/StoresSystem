import { http } from '../api/httpClient.js';
import { ReceiptModel } from '../models/receipt.js';
import { bus, EVENTS } from '../state/eventBus.js';

const emit = (action, receipt) =>
  bus.emit(EVENTS.DATA_CHANGED, { entity: 'Receipt', action, id: receipt.id, label: `Receipt #${receipt.id}` });

/**
 * Receipt service. Receipts are created from the POS screen and are
 * not edited afterwards (like a real till), so there is no update().
 */
export const receiptService = {
  /** 🔌 GET /api/receipts?search=&cid=&eid=&from=YYYY-MM-DD&to=YYYY-MM-DD
   *  Each receipt includes its `items` (rows of the Contains table). */
  async getReceipts({ search, customerId, employeeId, from, to } = {}) {
    const rows = await http.get('/receipts', { search, cid: customerId, eid: employeeId, from, to });
    return (rows || []).map(ReceiptModel.fromApi);
  },

  /** 🔌 GET /api/receipts/:rid */
  async getReceiptById(id) {
    return ReceiptModel.fromApi(await http.get(`/receipts/${id}`));
  },

  /** 🔌 POST /api/receipts   body: { cid, eid, items:[{ pid, quantity_sold, price_at_sale }] }
   *  Backend (one transaction): INSERT Receipt → INSERT Contains rows →
   *  UPDATE Product SET Quantity = Quantity - sold → return the new receipt. */
  async createReceipt({ customerId, employeeId, items }) {
    const created = ReceiptModel.fromApi(await http.post('/receipts', ReceiptModel.toApi({ customerId, employeeId, items })));
    emit('created', created);
    bus.emit(EVENTS.DATA_CHANGED, { entity: 'Product', action: 'stock', id: null, label: 'Stock reduced by sale' });
    return created;
  },

  /** 🔌 PUT /api/receipts/:rid   body: { cid, eid, items:[…] }  (same shape as POST)
   *  Backend (one transaction): return old quantities to stock, check the new ones,
   *  replace the Contains rows, recompute totals. Cashiers may only edit their own receipts. */
  async updateReceipt(id, { customerId, employeeId, items }) {
    const updated = ReceiptModel.fromApi(await http.put(`/receipts/${id}`, ReceiptModel.toApi({ customerId, employeeId, items })));
    emit('updated', updated);
    bus.emit(EVENTS.DATA_CHANGED, { entity: 'Product', action: 'stock', id: null, label: 'Stock adjusted by receipt edit' });
    return updated;
  },

  /** 🔌 DELETE /api/receipts/:rid  (delete Contains rows first, then the Receipt) */
  async deleteReceipt(id) {
    await http.delete(`/receipts/${id}`);
    emit('deleted', { id });
  },
};
