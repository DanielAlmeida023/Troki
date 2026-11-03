export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculates the great-circle distance between two points on the Earth's surface
 * using the Haversine formula.
 * @returns distance in meters
 */
export function calculateHaversineDistanceMeters(
  coord1: GeoCoordinates,
  coord2: GeoCoordinates
): number {
  const EARTH_RADIUS_METERS = 6371000;

  const lat1Rad = (coord1.latitude * Math.PI) / 180;
  const lat2Rad = (coord2.latitude * Math.PI) / 180;
  const deltaLat = ((coord2.latitude - coord1.latitude) * Math.PI) / 180;
  const deltaLon = ((coord2.longitude - coord1.longitude) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(EARTH_RADIUS_METERS * c * 10) / 10;
}

/**
 * Validates if the given coordinates fall within the allowed geofence of a Safe Point.
 * Default radius is 50 meters.
 */
export function isWithinGeofence(
  deviceCoords: GeoCoordinates,
  safePointCoords: GeoCoordinates,
  radiusMeters: number = 50
): { isWithin: boolean; distanceMeters: number } {
  const distance = calculateHaversineDistanceMeters(deviceCoords, safePointCoords);
  return {
    isWithin: distance <= radiusMeters,
    distanceMeters: distance,
  };
}
