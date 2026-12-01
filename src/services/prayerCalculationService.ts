import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import {
  AsrMadhab,
  DailyPrayerSchedule,
  Language,
  PrayerCalculationMethod,
  PrayerLocation,
} from '../types';

export const CALCULATION_METHOD_KEYS: PrayerCalculationMethod[] = [
  'Karachi',
  'MuslimWorldLeague',
  'Egyptian',
  'Makkah',
  'NorthAmerica',
  'Dubai',
  'Qatar',
  'Kuwait',
  'Singapore',
  'Turkey',
  'Tehran',
  'MoonsightingCommittee',
];

export function buildCalculationParams(
  method: PrayerCalculationMethod,
  asrMadhab: AsrMadhab
): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Makkah':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    default:
      params = CalculationMethod.Karachi();
      break;
  }

  params.madhab = asrMadhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function getDateKeyInTimeZone(date: Date, timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) {
      return `${y}-${m}-${d}`;
    }
  } catch {
    // Fallback to local date if an invalid timezone is encountered
  }

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const ry = dt.getUTCFullYear();
  const rm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function calculateScheduleForDateKey(
  dateKey: string,
  location: PrayerLocation,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab
): DailyPrayerSchedule {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  // adhan reads local year/month/day components to determine the target calendar date
  const calendarDate = new Date(y, m - 1, d, 12, 0, 0);
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildCalculationParams(method, madhab);
  const pt = new PrayerTimes(coords, calendarDate, params);

  return {
    dateKey,
    locationId: location.id,
    method,
    madhab,
    fajrIso: pt.fajr.toISOString(),
    sunriseIso: pt.sunrise.toISOString(),
    dhuhrIso: pt.dhuhr.toISOString(),
    asrIso: pt.asr.toISOString(),
    maghribIso: pt.maghrib.toISOString(),
    sunsetIso: pt.maghrib.toISOString(),
    ishaIso: pt.isha.toISOString(),
  };
}

export function formatTimeInTimeZone(
  dateOrIso: Date | string,
  timezone: string,
  language: Language,
  includeSeconds = false
): string {
  const date = typeof dateOrIso === 'string' ? new Date(dateOrIso) : dateOrIso;
  const locale =
    language === 'bn' ? 'bn-BD' : language === 'ar' ? 'ar-SA' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      ...(includeSeconds ? { second: '2-digit' } : {}),
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      ...(includeSeconds ? { second: '2-digit' } : {}),
      hour12: true,
    });
  }
}

export function getDaylightDurationParts(
  sunriseIso: string,
  sunsetIso: string
): { hours: number; minutes: number } {
  const diffMs = Math.max(
    0,
    new Date(sunsetIso).getTime() - new Date(sunriseIso).getTime()
  );
  const totalMinutes = Math.round(diffMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function splitCountdownMs(ms: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return { hours, minutes, seconds };
}
