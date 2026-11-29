/**
 * Generic CRUD service factory.
 * Every entity service is built from this, so the mapping
 * API-row ⇄ UI-model and the change notifications live in one place.
 */
import { http } from '../api/httpClient.js';
import { bus, EVENTS } from '../state/eventBus.js';

export function createCrudService({ resource, model, describe = (m) => m.name }) {
  const base = `/${resource}`;
  const notify = (action, item) =>
    bus.emit(EVENTS.DATA_CHANGED, { entity: model.entity, action, id: item?.id ?? null, label: item ? describe(item) : '' });

  return {
    /** GET /api/{resource}?…filters */
    async list(params = {}) {
      const rows = await http.get(base, params);
      return (rows || []).map(model.fromApi);
    },

    /** GET /api/{resource}/{id} */
    async get(id) {
      return model.fromApi(await http.get(`${base}/${id}`));
    },

    /** POST /api/{resource} */
    async create(item) {
      const created = model.fromApi(await http.post(base, model.toApi(item)));
      notify('created', created);
      return created;
    },

    /** PUT /api/{resource}/{id} */
    async update(id, item) {
      const updated = model.fromApi(await http.put(`${base}/${id}`, model.toApi(item)));
      notify('updated', updated);
      return updated;
    },

    /** DELETE /api/{resource}/{id} */
    async remove(id, item = null) {
      await http.delete(`${base}/${id}`);
      notify('deleted', item || { id });
    },
  };
}
