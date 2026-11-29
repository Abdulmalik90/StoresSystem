/**
 * Dashboard service — composes the entity services.
 * It needs NO dedicated backend endpoint: everything is computed from
 * GET /products, /categories, /suppliers, /customers and /receipts.
 * (Optional later optimisation: a GET /api/dashboard endpoint that
 *  returns the same object, computed with SQL aggregates.)
 */
import { productService } from './productService.js';
import { categoryService } from './categoryService.js';
import { supplierService } from './supplierService.js';
import { customerService } from './customerService.js';
import { receiptService } from './receiptService.js';
import { lowStockProducts, inventoryHealth } from '../utils/stock.js';
import * as insights from './insights.js';

const DAY_MS = 86400000;

export const dashboardService = {
  async getOverview(threshold) {
    const [products, categories, suppliers, customers, receipts] = await Promise.all([
      productService.getProducts(),
      categoryService.getCategories(),
      supplierService.getSuppliers(),
      customerService.getCustomers(),
      receiptService.getReceipts(),
    ]);

    const now = new Date();
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const weekStart = new Date(today.getTime() - 6 * DAY_MS);
    const prevWeekStart = new Date(weekStart.getTime() - 7 * DAY_MS);
    const tomorrow = new Date(today.getTime() + DAY_MS);

    const weekRevenue = insights.revenueBetween(receipts, weekStart, tomorrow);
    const prevWeekRevenue = insights.revenueBetween(receipts, prevWeekStart, weekStart);

    return {
      products,
      categories,
      suppliers,
      receipts,
      categoryById: insights.indexById(categories),
      customerById: insights.indexById(customers),
      counts: {
        products: products.length,
        categories: categories.length,
        suppliers: suppliers.length,
        customers: customers.length,
      },
      sales: {
        total: receipts.reduce((s, r) => s + r.totalPrice, 0),
        receiptCount: receipts.length,
        today: insights.revenueBetween(receipts, today, tomorrow),
        week: weekRevenue,
        weekChangePct: prevWeekRevenue ? Math.round(((weekRevenue - prevWeekRevenue) / prevWeekRevenue) * 100) : null,
      },
      stock: {
        low: lowStockProducts(products, threshold),
        outCount: products.filter((p) => p.quantity === 0).length,
        lowCount: products.filter((p) => p.quantity > 0 && p.quantity <= threshold).length,
        health: inventoryHealth(products, threshold),
        healthyCount: products.filter((p) => p.quantity > threshold).length,
        value: insights.inventoryValue(products),
        units: products.reduce((s, p) => s + p.quantity, 0),
      },
      trend: insights.salesTrend(receipts, 7, now),
      topSellers: insights.topSellers(receipts, products, 5),
      recentReceipts: receipts.slice().sort((a, b) => b.date - a.date).slice(0, 5),
    };
  },
};
