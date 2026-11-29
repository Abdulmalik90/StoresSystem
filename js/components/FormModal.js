import { html, qs } from '../utils/dom.js';
import { openModal } from './Modal.js';
import { Button, setButtonLoading } from './Button.js';
import { FormInput, readForm, showFieldErrors } from './FormInput.js';
import { Icon } from './Icon.js';
import { toast } from './Toast.js';

/**
 * Generic Add / Edit form in a modal — used by every entity.
 *
 * @param {{
 *   title:string, subtitle?:string, icon?:string,
 *   fields:Array, initial:object, options?:Record<string,{value,label}[]>,
 *   validate:(values)=>Record<string,string>,
 *   submitLabel?:string, successTitle?:string, successMessage?:(saved)=>string,
 *   onSubmit:(values)=>Promise<any>
 * }} config
 * @returns {Promise<any|null>} the saved record, or null if cancelled
 */
export function openFormModal({ title, subtitle, icon = 'edit', fields, initial, options = {}, validate, submitLabel = 'Save', successTitle = 'Saved', successMessage, onSubmit, size = 'md' }) {
  const resolvedFields = fields.map((f) => (f.optionsKey ? { ...f, options: options[f.optionsKey] || [] } : f));

  return new Promise((resolve) => {
    let saved = null;
    openModal({
      title,
      subtitle,
      icon,
      size,
      body: html`<form class="form-grid" novalidate data-entity-form>
        <div class="inline-alert tone-red span-2" data-form-error hidden></div>
        ${resolvedFields.map((f) => FormInput(f, initial[f.name]))}
        <button type="submit" hidden></button>
      </form>`,
      footer: html`${Button({ label: 'Cancel', variant: 'secondary', data: { 'data-modal-close': true } })}
        ${Button({ label: submitLabel, icon: 'check', action: 'submit-form' })}`,
      onClose: () => resolve(saved),
      onMount(el, api) {
        const form = qs('[data-entity-form]', el);
        const submitBtn = qs('[data-action="submit-form"]', el);
        const errorBox = qs('[data-form-error]', el);

        const showFormError = (message) => {
          errorBox.hidden = !message;
          errorBox.textContent = '';
          if (message) {
            errorBox.insertAdjacentHTML('beforeend', String(Icon('alert-circle', { size: 16 })));
            const span = document.createElement('span');
            span.textContent = message;
            errorBox.appendChild(span);
          }
        };

        const submit = async () => {
          const values = { ...initial, ...readForm(form, resolvedFields) };
          const errors = validate ? validate(values) : {};
          showFieldErrors(form, errors, resolvedFields);
          if (Object.keys(errors).length) { showFormError('Please fix the highlighted fields.'); return; }
          showFormError('');
          const restore = setButtonLoading(submitBtn);
          try {
            saved = await onSubmit(values);
            toast.success(successMessage ? successMessage(saved) : 'Changes saved.', successTitle);
            api.close();
          } catch (err) {
            restore();
            // Server-side validation errors can target specific fields.
            if (err.details && typeof err.details === 'object') showFieldErrors(form, mapServerErrors(err.details, resolvedFields), resolvedFields);
            showFormError(err.message || 'Could not save. Please try again.');
          }
        };

        form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
        submitBtn.addEventListener('click', submit);
        form.addEventListener('input', (e) => {
          const wrapper = e.target.closest('.field.has-error');
          if (wrapper) {
            wrapper.classList.remove('has-error');
            const f = resolvedFields.find((x) => x.name === wrapper.dataset.field);
            const msg = wrapper.querySelector('.field-msg');
            if (msg) msg.textContent = f?.hint || '';
          }
        });
      },
    });
  });
}

/** Backend may return { details: { pname: "..." } } — map SQL column names to UI field names. */
const SERVER_FIELD_ALIASES = {
  pname: 'name', cname: 'name', sname: 'name', ename: 'name', categoryname: 'name',
  mobilenumber: 'mobile', categoryid: 'categoryId', sid: 'supplierId', joindate: 'joinDate',
};
function mapServerErrors(details, fields) {
  const out = {};
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
  Object.entries(details).forEach(([key, message]) => {
    const target = SERVER_FIELD_ALIASES[norm(key)] || key;
    const field = fields.find((f) => norm(f.name) === norm(target));
    if (field) out[field.name] = String(message);
  });
  return out;
}
