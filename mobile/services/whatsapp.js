import { Linking } from 'react-native';
import { BUSINESS } from '../components/Theme';

export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function openPhoneCall() {
  return Linking.openURL(`tel:${BUSINESS.phone}`);
}

export function openWhatsApp({
  pickup = '',
  destination = '',
  travelDate = '',
  passengers = '',
  vehicleType = '',
  distance = '',
  estimatedFare = '',
  bookingReference = '',
} = {}) {
  const lines = [
    'Hello LEGEND TRAVELS,',
    '',
    'I want to book a tourist vehicle.',
    '',
    `Pickup: ${pickup || '-'}`,
    `Destination: ${destination || '-'}`,
    `Travel Date: ${travelDate || '-'}`,
    `Passengers: ${passengers || '-'}`,
    `Vehicle Type: ${vehicleType || '-'}`,
    `Distance: ${distance || '-'}`,
    `Estimated Fare: ${estimatedFare || '-'}`,
  ];
  if (bookingReference) lines.push(`Booking Reference: ${bookingReference}`);
  lines.push('', 'Please confirm availability and final price.');
  const url = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
  return Linking.openURL(url);
}
