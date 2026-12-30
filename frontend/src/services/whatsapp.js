export const BUSINESS_PHONE = '6380997002';
export const BUSINESS_WHATSAPP = '916380997002';

export function buildWhatsAppUrl({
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

  if (bookingReference) {
    lines.push(`Booking Reference: ${bookingReference}`);
  }

  lines.push('', 'Please confirm availability and final price.');

  return `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return `₹${Number(amount).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}
