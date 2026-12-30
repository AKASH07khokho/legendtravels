import AsyncStorage from '@react-native-async-storage/async-storage';

// Update this IP to your computer's LAN IP when testing on a physical Android device
export const API_BASE =
  process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000';

async function request(path, options = {}, auth = false) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (auth) {
    const token = await AsyncStorage.getItem('lt_customer_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Server request failed');
  }
  return data;
}

export const mobileApi = {
  getVehicles: () => request('/api/vehicles'),
  getDestinations: () => request('/api/destinations?popular=true'),
  getPricing: () => request('/api/pricing'),
  calculateDistance: (payload) =>
    request('/api/distance/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  createBooking: (payload, auth = false) =>
    request('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }, auth),
  trackBooking: (ref) => request(`/api/bookings/track/${encodeURIComponent(ref)}`),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getProfile: () => request('/api/auth/me', {}, true),
  getMyBookings: () => request('/api/bookings/my-bookings', {}, true),
};
