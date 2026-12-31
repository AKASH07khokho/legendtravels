const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken(role = 'customer') {
  return localStorage.getItem(role === 'admin' ? 'lt_admin_token' : 'lt_customer_token');
}

async function request(path, options = {}, authRole = null) {
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (authRole) {
    const token = getToken(authRole);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = {
      success: false,
      error:
        res.status >= 500
          ? 'Backend server is not reachable. Please make sure the Flask backend is running on port 5000 (cd backend && python app.py).'
          : 'Invalid response from server.',
    };
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  health: () => request('/api/health'),
  getBusiness: () => request('/api/business'),
  getPricing: () => request('/api/pricing'),
  getCategories: (includeInactive = false) =>
    request(`/api/categories${includeInactive ? '?include_inactive=true' : ''}`),
  getCategory: (id) => request(`/api/categories/${encodeURIComponent(id)}`),
  getVehicles: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/vehicles${qs ? `?${qs}` : ''}`);
  },
  getVehicle: (id) => request(`/api/vehicles/${id}`),
  getDestinations: (popular = false) =>
    request(`/api/destinations${popular ? '?popular=true' : ''}`),

  // Maps & Distance
  autocompletePlaces: (q) =>
    request(`/api/distance/autocomplete?q=${encodeURIComponent(q)}`),
  calculateDistance: (payload) =>
    request('/api/distance/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  estimateManualDistance: (payload) =>
    request('/api/distance/estimate-manual', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Bookings (public + customer)
  createBooking: (payload, useCustomerToken = false, idempotencyKey = null) =>
    request(
      '/api/bookings',
      {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
        body: JSON.stringify(payload),
      },
      useCustomerToken ? 'customer' : null
    ),
  requestCancellation: (bookingId, reason) =>
    request(
      `/api/bookings/${bookingId}/request-cancellation`,
      { method: 'POST', body: JSON.stringify({ reason }) },
      'customer'
    ),
  trackBooking: (ref) => request(`/api/bookings/track/${encodeURIComponent(ref)}`),

  // Customer auth
  registerCustomer: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginCustomer: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getCustomerProfile: () => request('/api/auth/me', {}, 'customer'),
  updateCustomerProfile: (payload) =>
    request('/api/auth/me', { method: 'PUT', body: JSON.stringify(payload) }, 'customer'),
  getMyBookings: () => request('/api/bookings/my-bookings', {}, 'customer'),

  // Admin auth & dashboard
  loginAdmin: (payload) =>
    request('/api/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminProfile: () => request('/api/auth/admin/me', {}, 'admin'),
  getAdminDashboard: () => request('/api/admin/dashboard', {}, 'admin'),
  getAdminCustomers: () => request('/api/admin/customers', {}, 'admin'),

  // Admin bookings
  getAdminBookings: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/api/bookings${qs ? `?${qs}` : ''}`, {}, 'admin');
  },
  updateBooking: (id, payload) =>
    request(`/api/bookings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),

  // Admin vehicles
  createVehicle: (payload) =>
    request('/api/vehicles', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
  updateVehicle: (id, payload) =>
    request(`/api/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
  deleteVehicle: (id) =>
    request(`/api/vehicles/${id}`, { method: 'DELETE' }, 'admin'),
  uploadVehicleImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/vehicles/upload-image', { method: 'POST', body: formData }, 'admin');
  },

  // Admin pricing
  updatePricing: (payload) =>
    request('/api/pricing', { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),

  // Admin categories, blackouts, audit, privacy
  updateCategory: (id, payload) =>
    request(`/api/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
  getAuditLogs: (limit = 50) => request(`/api/admin/audit-logs?limit=${limit}`, {}, 'admin'),
  getBlackouts: () => request('/api/admin/blackouts', {}, 'admin'),
  createBlackout: (payload) =>
    request('/api/admin/blackouts', { method: 'POST', body: JSON.stringify(payload) }, 'admin'),
  deleteBlackout: (id) =>
    request(`/api/admin/blackouts/${id}`, { method: 'DELETE' }, 'admin'),
  updateBusinessProfile: (payload) =>
    request('/api/admin/business-profile', { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
  getPrivacySettings: () => request('/api/admin/privacy-settings', {}, 'admin'),
  updatePrivacySettings: (payload) =>
    request('/api/admin/privacy-settings', { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),

  // Contact enquiries
  submitContact: (payload) =>
    request('/api/contact', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminMessages: () => request('/api/contact', {}, 'admin'),
  updateContactMessage: (id, payload) =>
    request(`/api/contact/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, 'admin'),
};

export function resolveImageUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  if (!path) return `${base}images/legend-main.jpg`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/api/')) return `${API_BASE}${path}`;
  return `${base}${path.replace(/^\/+/, '')}`;
}
