import { html } from '../utils/dom.js';
import { Icon, iconForCategory, hueForId } from './Icon.js';

/**
 * Product "image" placeholder: a tinted tile with the category icon.
 * When the database later gets an Image_URL column, render an <img>
 * here instead — no page needs to change.
 */
export function ProductThumb({ categoryName = '', categoryId, size = 'md' }) {
  return html`<span class="thumb thumb-${size} hue-${hueForId(categoryId)}" aria-hidden="true">${Icon(iconForCategory(categoryName), { size: size === 'lg' ? 34 : size === 'sm' ? 16 : 20 })}</span>`;
}
