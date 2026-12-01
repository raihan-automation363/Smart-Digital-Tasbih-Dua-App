import {
  BANGLADESH_DISTRICTS,
  BANGLADESH_DIVISIONS,
  CITIES_DATASET,
  DEFAULT_DHAKA_LOCATION,
} from '../data/cities';
import { BangladeshDivision, Language, PrayerLocation } from '../types';

export interface GeolocationResult {
  ok: boolean;
  location?: PrayerLocation;
  errorReason?: 'unsupported' | 'denied' | 'unavailable' | 'timeout';
}

export type GeoPermissionStatus =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unsupported'
  | 'unknown';

export interface CountryOption {
  code: string;
  nameEn: string;
  nameBn: string;
  nameAr: string;
}

export function getCountryOptions(): CountryOption[] {
  const map = new Map<string, CountryOption>();
  for (const city of CITIES_DATASET) {
    if (!map.has(city.countryCode)) {
      map.set(city.countryCode, {
        code: city.countryCode,
        nameEn: city.countryEn,
        nameBn: city.countryBn,
        nameAr: city.countryAr,
      });
    }
  }
  return Array.from(map.values());
}

export function getCitiesByCountry(countryCode: string): PrayerLocation[] {
  return CITIES_DATASET.filter((c) => c.countryCode === countryCode);
}

export function getBangladeshDivisions(): BangladeshDivision[] {
  return BANGLADESH_DIVISIONS;
}

export function getAllBangladeshDistricts(): PrayerLocation[] {
  return BANGLADESH_DISTRICTS;
}

export function getDistrictsByDivision(divisionId: string): PrayerLocation[] {
  return BANGLADESH_DISTRICTS.filter((d) => d.divisionId === divisionId);
}

export function searchBangladeshDistricts(
  query: string,
  divisionId?: string
): PrayerLocation[] {
  const q = query.trim().toLowerCase();
  const base =
    divisionId && !q
      ? getDistrictsByDivision(divisionId)
      : BANGLADESH_DISTRICTS;

  if (!q) return base;

  return BANGLADESH_DISTRICTS.filter(
    (d) =>
      d.cityEn.toLowerCase().includes(q) ||
      d.cityBn.toLowerCase().includes(q) ||
      d.cityAr.toLowerCase().includes(q) ||
      (d.divisionEn && d.divisionEn.toLowerCase().includes(q)) ||
      (d.divisionBn && d.divisionBn.toLowerCase().includes(q))
  );
}

export function getLocalizedDivisionName(
  div: BangladeshDivision,
  lang: Language
): string {
  if (lang === 'bn') return div.nameBn;
  if (lang === 'ar') return div.nameAr;
  return div.nameEn;
}

export function getLocalizedLocationDivision(
  loc: PrayerLocation,
  lang: Language
): string | null {
  if (!loc.divisionEn) return null;
  if (lang === 'bn') return loc.divisionBn || loc.divisionEn;
  if (lang === 'ar') return loc.divisionAr || loc.divisionEn;
  return loc.divisionEn;
}

export function getLocalizedCityName(loc: PrayerLocation, lang: Language): string {
  if (lang === 'bn') return loc.cityBn;
  if (lang === 'ar') return loc.cityAr;
  return loc.cityEn;
}

export function getLocalizedCountryName(loc: PrayerLocation, lang: Language): string {
  if (lang === 'bn') return loc.countryBn;
  if (lang === 'ar') return loc.countryAr;
  return loc.countryEn;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCuratedCity(
  lat: number,
  lon: number
): { city: PrayerLocation; distanceKm: number } {
  let best = DEFAULT_DHAKA_LOCATION;
  let bestDist = Infinity;
  for (const city of CITIES_DATASET) {
    const d = haversineKm(lat, lon, city.latitude, city.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return { city: best, distanceKm: bestDist };
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

export async function getGeolocationPermissionStatus(): Promise<GeoPermissionStatus> {
  if (!isGeolocationSupported()) return 'unsupported';
  if (
    typeof navigator === 'undefined' ||
    !('permissions' in navigator) ||
    typeof navigator.permissions?.query !== 'function'
  ) {
    return 'unknown';
  }
  try {
    const res = await navigator.permissions.query({
      name: 'geolocation' as PermissionName,
    });
    if (res.state === 'granted' || res.state === 'prompt' || res.state === 'denied') {
      return res.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export function detectCurrentLocation(): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (!isGeolocationSupported()) {
      resolve({ ok: false, errorReason: 'unsupported' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(4));
        const lon = Number(position.coords.longitude.toFixed(4));
        const deviceTz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        const nearest = findNearestCuratedCity(lat, lon);
        const gpsId = `gps-${lat.toFixed(3)}-${lon.toFixed(3)}`;

        if (nearest.distanceKm <= 60) {
          resolve({
            ok: true,
            location: {
              ...nearest.city,
              id: gpsId,
              latitude: lat,
              longitude: lon,
              timezone: deviceTz || nearest.city.timezone,
              isAutoDetected: true,
            },
          });
          return;
        }

        const coordLabel = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
        resolve({
          ok: true,
          location: {
            id: gpsId,
            countryCode: 'GPS',
            countryEn: deviceTz,
            countryBn: deviceTz,
            countryAr: deviceTz,
            cityEn: `Current Location (${coordLabel})`,
            cityBn: `বর্তমান অবস্থান (${coordLabel})`,
            cityAr: `الموقع الحالي (${coordLabel})`,
            latitude: lat,
            longitude: lon,
            timezone: deviceTz,
            isAutoDetected: true,
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({ ok: false, errorReason: 'denied' });
        } else if (err.code === err.TIMEOUT) {
          resolve({ ok: false, errorReason: 'timeout' });
        } else {
          resolve({ ok: false, errorReason: 'unavailable' });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  });
}
