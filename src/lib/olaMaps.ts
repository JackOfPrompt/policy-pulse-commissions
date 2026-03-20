// src/lib/olaMaps.ts
// Ola Maps API integration for WorkNest HRMS

export interface OlaMapLocation {
  lat: number;
  lng: number;
  accuracy: number;
  address?: string;
  placeName?: string;
  city?: string;
  timestamp: number;
}

export interface GeoValidationResult {
  valid: boolean;
  distanceMeters: number;
  locationId?: string;
  locationName?: string;
  radiusMeters?: number;
  accuracyOk: boolean;
  message: string;
}

export interface PlaceSuggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

export function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number
): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getCurrentPosition(
  options?: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      reject,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0, ...options }
    );
  });
}

export function watchPosition(
  callback: (pos: OlaMapLocation) => void,
  onError?: (err: GeolocationPositionError) => void
): () => void {
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      callback({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: pos.timestamp,
      });
    },
    onError,
    { enableHighAccuracy: true, maximumAge: 5000 }
  );
  return () => navigator.geolocation.clearWatch(watchId);
}

export async function reverseGeocode(
  lat: number, lng: number, apiKey: string
): Promise<{ address: string; placeName: string; city: string }> {
  try {
    const url = `https://api.olamaps.io/places/v1/reverse-geocode?latlng=${lat},${lng}&api_key=${apiKey}`;
    const res = await fetch(url, {
      headers: { "X-Request-Id": crypto.randomUUID() },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const result = data.results?.[0];
    if (!result) return { address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, placeName: "Unknown", city: "" };

    const components = result.address_components || [];
    const get = (type: string) =>
      components.find((c: any) => c.types?.includes(type))?.long_name || "";

    return {
      address: result.formatted_address || `${lat}, ${lng}`,
      placeName: result.name || result.formatted_address?.split(",")[0] || "Location",
      city: get("administrative_area_level_2") || get("locality") || "",
    };
  } catch {
    return {
      address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      placeName: "Current Location",
      city: "",
    };
  }
}

export function getStaticMapUrl(
  lat: number, lng: number, apiKey: string,
  zoom = 17, width = 400, height = 200
): string {
  return `https://api.olamaps.io/tiles/v1/styles/default/static/${lng},${lat},${zoom}/${width}x${height}.png?api_key=${apiKey}&markers=color:red|${lat},${lng}`;
}

export function validateGeoClientSide(
  userLat: number, userLng: number,
  offices: Array<{ id: string; name: string; latitude: number; longitude: number; radius_meters: number }>,
  accuracy: number
): GeoValidationResult {
  if (offices.length === 0) {
    return { valid: true, distanceMeters: 0, accuracyOk: true, message: "No office locations configured" };
  }

  let nearest = offices[0];
  let minDist = Infinity;

  for (const office of offices) {
    const dist = haversineDistance(userLat, userLng, office.latitude, office.longitude);
    if (dist < minDist) {
      minDist = dist;
      nearest = office;
    }
  }

  const isWithin = minDist <= nearest.radius_meters;
  const accuracyOk = accuracy <= 50;

  return {
    valid: isWithin,
    distanceMeters: Math.round(minDist),
    locationId: nearest.id,
    locationName: nearest.name,
    radiusMeters: nearest.radius_meters,
    accuracyOk,
    message: isWithin
      ? `Within ${nearest.name} (${Math.round(minDist)}m)`
      : `${Math.round(minDist)}m from ${nearest.name} (max: ${nearest.radius_meters}m)`,
  };
}

export function getAccuracyLabel(accuracy: number): { label: string; color: string } {
  if (accuracy <= 10) return { label: "Excellent", color: "text-emerald-600" };
  if (accuracy <= 30) return { label: "Good", color: "text-emerald-500" };
  if (accuracy <= 50) return { label: "Fair", color: "text-amber-500" };
  return { label: "Poor", color: "text-red-500" };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}
