export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-IN")} km`;
}

export const POPULAR_CITIES = [
  { label: "Bengaluru, Karnataka", lat: 12.9716, lng: 77.5946 },
  { label: "Delhi, India", lat: 28.6139, lng: 77.209 },
  { label: "Mumbai, Maharashtra", lat: 19.076, lng: 72.8777 },
  { label: "Varanasi, Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
  { label: "Chennai, Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { label: "Kolkata, West Bengal", lat: 22.5726, lng: 88.3639 },
  { label: "Hyderabad, Telangana", lat: 17.385, lng: 78.4867 },
  { label: "Pune, Maharashtra", lat: 18.5204, lng: 73.8567 },
  { label: "Ahmedabad, Gujarat", lat: 23.0225, lng: 72.5714 },
  { label: "Jaipur, Rajasthan", lat: 26.9124, lng: 75.7873 },
  { label: "Haridwar, Uttarakhand", lat: 29.9457, lng: 78.1642 },
  { label: "Puri, Odisha", lat: 19.8135, lng: 85.8312 },
];
