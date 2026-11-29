import { html, raw, escapeHtml } from '../utils/dom.js';
import { Icon } from './Icon.js';

/** Serialise an attributes object (data-*, aria-*, …) safely. */
export function attrs(map = {}) {
  return raw(
    Object.entries(map)
      .filter(([, v]) => v !== undefined && v !== null && v !== false)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escapeHtml(v)}"`))
      .join(''),
  );
}

/**
 * Reusable button.
 * @param {{
 *  label?:string, icon?:string, iconRight?:string,
 *  variant?:'primary'|'secondary'|'ghost'|'danger'|'soft'|'success',
 *  size?:'sm'|'md'|'lg', action?:string, type?:string, title?:string,
 *  disabled?:boolean, block?:boolean, data?:object, className?:string
 * }} props
 */
export function Button({
  label = '', icon, iconRight, variant = 'primary', size = 'md', action, type = 'button',
  title, disabled = false, block = false, data = {}, className = '',
}) {
  const iconOnly = icon && !label;
  const classes = ['btn', `btn-${variant}`, `btn-${size}`, iconOnly && 'btn-icon', block && 'btn-block', className].filter(Boolean).join(' ');
  return html`<button type="${type}" class="${classes}"${attrs({ 'data-action': action, title, 'aria-label': iconOnly ? title : undefined, disabled, ...data })}>${icon ? Icon(icon, { size: size === 'sm' ? 16 : 18 }) : ''}${label ? html`<span>${label}</span>` : ''}${iconRight ? Icon(iconRight, { size: 16 }) : ''}</button>`;
}

/** Puts a button into a loading state; returns a function that restores it. */
export function setButtonLoading(button, loadingLabel = 'Saving…') {
  if (!button) return () => {};
  const original = button.innerHTML;
  button.disabled = true;
  button.classList.add('is-loading');
  button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingLabel)}</span>`;
  return () => {
    button.disabled = false;
    button.classList.remove('is-loading');
    button.innerHTML = original;
  };
}
