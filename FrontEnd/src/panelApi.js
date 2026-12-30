// Keep the collection interface used by the screens. Only the Worker can read the session cookie.
async function send(path, { method = 'GET', query = {}, body } = {}) {
  const url = new URL(path, window.location.origin);
  for (const key of ['page', 'perPage', 'sort', 'filter', 'expand', 'full', 'scope', 'group', 'q', 'entity', 'from', 'to']) {
    if (query[key] != null) url.searchParams.set(key, query[key]);
  }
  const headers = { 'X-Reform-Request': '1' };
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  let res;
  // Only retry reads. A lost response to a write does not mean the write failed.
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(url, { method, headers, body, mode: 'same-origin' });
      if (method !== 'GET' || attempt || ![502, 503, 504].includes(res.status)) break;
    } catch {
      if (method !== 'GET' || attempt) {
        const message =
          method === 'GET'
            ? 'Panel sunucusuna ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.'
            : 'Sunucu yanıt vermedi. Tekrar denemeden önce işlemin kaydedilip kaydedilmediğini kontrol edin.';
        throw Object.assign(new Error(message), { status: 0, data: { message } });
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  if (res.status === 204) return true;
  const data = await res.json().catch(() => {
    throw new Error('Sunucudan geçerli bir yanıt alınamadı.');
  });
  if (!res.ok) {
    if(res.status===403 && path!=='/api/session' && authStore.isValid)refreshSession().catch(()=>{});
    if (res.status === 401 && authStore.isValid) {
      authStore.model = null;
      window.location.replace('/login');
    }
    throw Object.assign(new Error(data.message), { data, status: res.status });
  }
  return data;
}

const authListeners=new Set();
const authStore = {
  _model:null,
  get model(){return this._model;},
  set model(value){if(JSON.stringify(this._model)===JSON.stringify(value))return;this._model=value;authListeners.forEach(listener=>listener());},
  subscribe(listener){authListeners.add(listener);return ()=>authListeners.delete(listener);},
  get isValid() {
    return Boolean(this.model);
  },
  async clear() {
    await send('/api/logout', { method: 'POST' });
    this.model = null;
  },
};

export async function refreshSession(){const {user}=await send('/api/session');authStore.model=user;return user;}

function collection(name) {
  const base = '/api/collections/' + encodeURIComponent(name);
  const records = base + '/records';
  const one = (id) => records + '/' + encodeURIComponent(id);
  const getList = (page = 1, perPage = 30, options = {}) =>
    send(records, { query: { ...options, page, perPage } });
  return {
    getList,
    async getFullList(batch, options = {}) {
      if (typeof batch === 'object') options = batch;
      const all = [];
      for (let page = 1; ; page++) {
        const { items, totalPages } = await getList(page, Number(batch) || 200, options);
        all.push(...items);
        if (page >= totalPages) return all;
      }
    },
    getOne: (id, query) => send(one(id), { query }),
    create: (body) => send(records, { method: 'POST', body }),
    async update(id, body) {
      const row = await send(one(id), { method: 'PATCH', body });
      if (name === 'users' && id === authStore.model?.id) authStore.model = row;
      return row;
    },
    delete: (id) => send(one(id), { method: 'DELETE' }),
    async authWithPassword(identity, password, turnstileToken) {
      authStore.model = await send(base + '/auth-with-password', {
        method: 'POST',
        body: { identity, password, turnstileToken },
      });
    },
  };
}

function getFileUrl(record, filename = record.filename) {
  const file = Array.isArray(filename) ? filename[0] : filename;
  return file ? '/api/files/' + [record.collectionId, record.id, file].map(encodeURIComponent).join('/') : '';
}

export const pb = {
  baseUrl: window.location.origin,
  authStore,
  collection,
  send,
  getFileUrl,
  files: { getUrl: getFileUrl },
};
