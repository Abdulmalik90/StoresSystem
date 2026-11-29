import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { attrs } from './Button.js';
import { toDateInputValue } from '../utils/format.js';

/**
 * Reusable form field.
 * field = { name, label, type, placeholder, required, options:[{value,label}],
 *           min, max, step, suffix, icon, hint, span }
 * Every field has an error placeholder (<p data-error-for>) that
 * `showFieldErrors()` fills in.
 */
export function FormInput(field, value = '', error = '') {
  const id = `f-${field.name}-${Math.random().toString(36).slice(2, 7)}`;
  const common = {
    id,
    name: field.name,
    required: field.required || undefined,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': `${id}-msg`,
  };

  let control;
  if (field.type === 'select') {
    const options = field.options || [];
    control = html`<select class="input"${attrs(common)}>
      ${field.placeholder ? html`<option value="" ${value === '' || value === null || value === undefined ? 'selected' : ''} disabled>${field.placeholder}</option>` : ''}
      ${options.map((o) => html`<option value="${o.value}" ${String(o.value) === String(value ?? '') ? 'selected' : ''}>${o.label}</option>`)}
    </select>`;
  } else if (field.type === 'textarea') {
    control = html`<textarea class="input" rows="3"${attrs({ ...common, placeholder: field.placeholder })}>${value ?? ''}</textarea>`;
  } else {
    const v = field.type === 'date' ? toDateInputValue(value) : value ?? '';
    control = html`<input class="input" type="${field.type || 'text'}"${attrs({
      ...common, value: v, placeholder: field.placeholder, min: field.min, max: field.max, step: field.step,
      inputmode: field.type === 'number' ? 'decimal' : field.type === 'tel' ? 'tel' : undefined,
      autocomplete: 'off',
    })}>`;
  }

  return html`<div class="field ${field.span === 2 ? 'span-2' : ''} ${error ? 'has-error' : ''}" data-field="${field.name}">
    <label class="field-label" for="${id}">${field.label}${field.required ? html`<span class="req" aria-hidden="true">*</span>` : ''}</label>
    <div class="input-wrap ${field.icon ? 'has-icon' : ''} ${field.suffix ? 'has-suffix' : ''}">
      ${field.icon ? html`<span class="input-icon">${Icon(field.icon, { size: 16 })}</span>` : ''}
      ${control}
      ${field.suffix ? html`<span class="input-suffix">${field.suffix}</span>` : ''}
    </div>
    <p class="field-msg" id="${id}-msg" data-error-for="${field.name}">${error || field.hint || ''}</p>
  </div>`;
}

/** Read and coerce values from a <form> according to its field schema. */
export function readForm(form, fields) {
  const data = new FormData(form);
  const values = {};
  fields.forEach((f) => {
    const v = data.get(f.name);
    if (f.type === 'number') values[f.name] = v === '' || v === null ? '' : Number(v);
    else if (f.type === 'select' && f.numeric !== false && /^\d+$/.test(String(v ?? ''))) values[f.name] = Number(v);
    else values[f.name] = v === null ? '' : String(v).trim();
  });
  return values;
}

/** Show (or clear) inline validation messages. */
export function showFieldErrors(form, errors = {}, fields = []) {
  fields.forEach((f) => {
    const wrapper = form.querySelector(`[data-field="${f.name}"]`);
    const msg = form.querySelector(`[data-error-for="${f.name}"]`);
    const control = wrapper?.querySelector('.input');
    const error = errors[f.name];
    wrapper?.classList.toggle('has-error', Boolean(error));
    control?.setAttribute('aria-invalid', error ? 'true' : 'false');
    if (msg) msg.textContent = error || f.hint || '';
  });
  const first = form.querySelector('.has-error .input');
  if (first) first.focus();
}
