import { html, raw } from '../utils/dom.js';

/**
 * Lightweight SVG area/line chart (no chart library needed).
 * data: [{ label, value, count? }]
 */
export function LineChart({ data, height = 220, formatValue = (v) => v, formatAxis = formatValue }) {
  const width = 640;
  const pad = { top: 18, right: 16, bottom: 30, left: 56 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = niceCeil(max);
  const x = (i) => pad.left + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const y = (v) => pad.top + innerH - (v / niceMax) * innerH;

  const points = data.map((d, i) => [x(i), y(d.value)]);
  const line = smoothPath(points);
  const area = `${line} L ${x(data.length - 1)} ${pad.top + innerH} L ${x(0)} ${pad.top + innerH} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => niceMax * t);

  const svg = `<svg class="line-chart" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Sales chart">
    <defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--chart-line)" stop-opacity="0.28"/><stop offset="100%" stop-color="var(--chart-line)" stop-opacity="0"/>
    </linearGradient></defs>
    ${ticks.map((t) => `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(t)}" y2="${y(t)}" class="grid"/>
      <text x="${pad.left - 10}" y="${y(t) + 4}" class="axis" text-anchor="end">${esc(formatAxis(t))}</text>`).join('')}
    <path d="${area}" fill="url(#areaFill)"/>
    <path d="${line}" class="line" fill="none"/>
    ${data.map((d, i) => `<g class="pt"><circle cx="${points[i][0]}" cy="${points[i][1]}" r="4.5"/>
      <title>${esc(d.label)}: ${esc(formatValue(d.value))}${d.count !== undefined ? ` (${d.count} receipts)` : ''}</title></g>
      <text x="${points[i][0]}" y="${height - 8}" class="axis" text-anchor="middle">${esc(d.label)}</text>`).join('')}
  </svg>`;
  return raw(svg);
}

/** Circular gauge (e.g. Inventory Health 91%). */
export function DonutGauge({ value, size = 120, stroke = 12, tone = 'green', label = '' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(100, value)) / 100);
  return html`<div class="gauge tone-${tone}" style="width:${size}px;height:${size}px">
    ${raw(`<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="gauge-track" stroke-width="${stroke}" fill="none"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="gauge-value" stroke-width="${stroke}" fill="none"
        stroke-dasharray="${c}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>`)}
    <div class="gauge-label"><strong>${value}%</strong>${label ? html`<span>${label}</span>` : ''}</div>
  </div>`;
}

function niceCeil(v) {
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

function smoothPath(points) {
  if (points.length < 2) return points.length ? `M ${points[0][0]} ${points[0][1]}` : '';
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
