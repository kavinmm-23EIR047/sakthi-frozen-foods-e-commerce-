// Checkout stores the map pin inside the address, e.g. "..., Tamil Nadu - 641044 [area pin: 11.00, 76.95]".
// The pin is kept in the database for delivery, but customers and slips should only see the clean address.
const PIN_TAG = /\s*\[(?:area|map-search|gps)?\s*pin:\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\]\s*$/i;

export function cleanShippingAddress(address?: string | null): string {
  return String(address || '').replace(PIN_TAG, '').trim();
}

export function getAddressPin(address?: string | null): { lat: number; lng: number } | null {
  const match = String(address || '').match(PIN_TAG);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/** True when the extra value (landmark, city, PIN) is already written inside the address text. */
export function addressIncludes(address: string, value?: string | null): boolean {
  return Boolean(value) && address.toLowerCase().includes(String(value).toLowerCase().trim());
}
