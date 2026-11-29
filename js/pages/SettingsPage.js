/**
 * SETTINGS — inventory alert threshold, data-source status, demo data reset.
 * State         : appState.lowStockThreshold
 * Service layer : none (configuration only). Demo reset only exists in mock mode.
 */
import { html, setHtml, delegate } from '../utils/dom.js';
import { CONFIG } from '../config.js';
import { appState } from '../state/appState.js';
import { PageHeader } from '../components/States.js';
import { Button } from '../components/Button.js';
import { Icon } from '../components/Icon.js';
import { StockBadge } from '../components/StockIndicators.js';
import { toast } from '../components/Toast.js';
import { resetMockDatabase } from '../api/mockAdapter.js';
import { activityService, notificationService } from '../services/index.js';

export default {
  title: 'Settings',
  icon: 'settings',

  async mount(root) {
    const cleanups = [];
    const { RUNNING_LOW_MAX, LOW_MAX } = CONFIG.STOCK_LEVELS;

    function render() {
      const threshold = appState.get().lowStockThreshold;
      setHtml(root, html`${PageHeader({ title: 'Settings', subtitle: 'Store preferences and system information.', icon: 'settings' })}
      <div class="settings-grid">
        <section class="card settings-card">
          <h2 class="card-title">${Icon('alert', { size: 18 })} Low Stock Alert</h2>
          <p class="muted">Products with a quantity at or below this number appear in the Low Stock Alert, the notifications bell and the "Needs restock" filter.</p>
          <div class="threshold-row">
            <input type="range" min="1" max="30" value="${threshold}" data-role="threshold-range" aria-label="Low stock threshold">
            <output data-role="threshold-out"><strong>${threshold}</strong> units</output>
          </div>
          <h3 class="section-title">Inventory status colours</h3>
          <ul class="status-legend">
            <li>${StockBadge(RUNNING_LOW_MAX + 1)}<span>Quantity &gt; ${RUNNING_LOW_MAX}</span></li>
            <li>${StockBadge(LOW_MAX + 1)}<span>Quantity ${LOW_MAX + 1} – ${RUNNING_LOW_MAX}</span></li>
            <li>${StockBadge(1)}<span>Quantity 1 – ${LOW_MAX}</span></li>
            <li>${StockBadge(0)}<span>Quantity 0</span></li>
          </ul>
        </section>

        <section class="card settings-card">
          <h2 class="card-title">${Icon('database', { size: 18 })} Data Source</h2>
          <dl class="detail-list">
            <div class="detail-row"><dt>Mode</dt><dd>${CONFIG.USE_MOCK ? html`<span class="tag tone-orange">Mock data (in browser)</span>` : html`<span class="tag tone-green">Live REST API</span>`}</dd></div>
            <div class="detail-row"><dt>API base URL</dt><dd class="mono">${CONFIG.API_BASE_URL}</dd></div>
            <div class="detail-row"><dt>Currency</dt><dd>${CONFIG.CURRENCY}</dd></div>
          </dl>
          <p class="muted small">To connect the Python backend set <code>USE_MOCK: false</code> in <code>js/config.js</code>. See <code>docs/API_CONTRACT.md</code>.</p>
          ${CONFIG.USE_MOCK ? html`<div class="settings-danger">
            <div><strong>Reset demo data</strong><p class="muted small">Restores the original products, customers and receipts and clears recent activity.</p></div>
            ${Button({ label: 'Reset', icon: 'refresh', variant: 'secondary', action: 'reset-demo' })}
          </div>` : ''}
        </section>
      </div>`);
    }

    render();

    cleanups.push(delegate(root, 'input', '[data-role="threshold-range"]', (e, el) => {
      root.querySelector('[data-role="threshold-out"]').innerHTML = `<strong>${Number(el.value)}</strong> units`;
    }));
    cleanups.push(delegate(root, 'change', '[data-role="threshold-range"]', (e, el) => {
      appState.set({ lowStockThreshold: Number(el.value) });
      toast.success(`Low stock alerts now trigger at ${el.value} units or fewer.`, 'Threshold updated');
    }));
    cleanups.push(delegate(root, 'click', '[data-action="reset-demo"]', () => {
      resetMockDatabase();
      activityService.clear();
      notificationService.refresh();
      toast.success('Demo data has been restored.', 'Reset complete');
    }));

    return () => cleanups.forEach((fn) => fn());
  },
};
