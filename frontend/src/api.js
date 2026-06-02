// Centralized API service — reads base URL from env variable (set in .env)
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

async function request(method, path, body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = data?.detail || `HTTP ${res.status}: ${res.statusText}`;
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  return data;
}

// ─── Products ─────────────────────────────────────────────────────────────────
export const api = {
  // Products
  getProducts:  ()              => request('GET',    '/products'),
  getProduct:   (id)            => request('GET',    `/products/${id}`),
  createProduct: (data)         => request('POST',   '/products', data),
  updateProduct: (id, data)     => request('PUT',    `/products/${id}`, data),
  deleteProduct: (id)           => request('DELETE', `/products/${id}`),

  // Customers
  getCustomers:  ()             => request('GET',    '/customers'),
  getCustomer:   (id)           => request('GET',    `/customers/${id}`),
  createCustomer: (data)        => request('POST',   '/customers', data),
  deleteCustomer: (id)          => request('DELETE', `/customers/${id}`),

  // Orders
  getOrders:   ()               => request('GET',    '/orders'),
  getOrder:    (id)             => request('GET',    `/orders/${id}`),
  createOrder: (data)           => request('POST',   '/orders', data),
  deleteOrder: (id)             => request('DELETE', `/orders/${id}`),

  // Dashboard
  getStats:    ()               => request('GET',    '/stats'),
};
