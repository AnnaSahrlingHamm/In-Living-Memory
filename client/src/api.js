const RAW_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
export const API_BASE = RAW_BASE.replace(/\/$/, '');

function makeUrl(path) {
  if (!path) throw new Error('api(path): path saknas');
 
  if (/^https?:\/\//i.test(path)) return path;
  
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

async function toJSON(res) {
  
  if (res.status === 204) return null;

  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg =
      (data && data.error) ||
      (typeof data === 'string' && data.trim()) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}


export default async function api(path, options = {}) {
  const { body, headers, ...rest } = options;

  const init = {
    method: rest.method || (body ? 'POST' : 'GET'),
    credentials: 'include',
    headers: { ...(headers || {}) },
    ...rest,
  };

  if (body !== undefined) {
    if (body instanceof FormData) {
      
      init.body = body;
    } else {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
  }

  const url = makeUrl(path);
  const res = await fetch(url, init);
  return toJSON(res);
}


export const get    = (p, o)        => api(p, { ...(o || {}), method: 'GET' });
export const post   = (p, body, o)  => api(p, { ...(o || {}), method: 'POST', body });
export const put    = (p, body, o)  => api(p, { ...(o || {}), method: 'PUT', body });
export const del    = (p, o)        => api(p, { ...(o || {}), method: 'DELETE' });
export const upload = (p, fd, o)    => api(p, { ...(o || {}), method: 'POST', body: fd });
