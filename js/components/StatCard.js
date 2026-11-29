import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';

/**
 * Dashboard statistic card.
 * @param {{ icon:string, label:string, value:any, sub?:any, tone?:string,
 *           trend?:{ value:number, label?:string }|null, href?:string, emphasis?:boolean }} p
 */
export function StatCard({ icon, label, value, sub, tone = 'blue', trend = null, href, emphasis = false }) {
  const trendHtml = trend && trend.value !== null && trend.value !== undefined
    ? html`<span class="trend ${trend.value >= 0 ? 'up' : 'down'}">${Icon(trend.value >= 0 ? 'trending-up' : 'trending-down', { size: 14 })}${Math.abs(trend.value)}%${trend.label ? html`<em>${trend.label}</em>` : ''}</span>`
    : '';
  const inner = html`
    <div class="stat-top">
      <span class="stat-icon tone-${tone}">${Icon(icon, { size: 20 })}</span>
      ${trendHtml}
    </div>
    <p class="stat-label">${label}</p>
    <p class="stat-value">${value}</p>
    ${sub ? html`<p class="stat-sub">${sub}</p>` : ''}`;
  return href
    ? html`<a class="card stat-card tone-${tone} ${emphasis ? 'is-emphasis' : ''}" href="${href}">${inner}</a>`
    : html`<div class="card stat-card tone-${tone} ${emphasis ? 'is-emphasis' : ''}">${inner}</div>`;
}
