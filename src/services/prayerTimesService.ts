import {
  AsrMadhab,
  DailyPrayerSchedule,
  PrayerCalculationMethod,
  PrayerLocation,
  PrayerName,
} from '../types';
import {
  addDaysToDateKey,
  calculateScheduleForDateKey,
  getDateKeyInTimeZone,
} from './prayerCalculationService';

export type PrayerVisualStatus = 'completed' | 'current' | 'next' | 'upcoming';

export interface PrayerRowModel {
  id: PrayerName;
  timeIso: string;
  status: PrayerVisualStatus;
}

export interface LivePrayerSnapshot {
  todayDateKey: string;
  todaySchedule: DailyPrayerSchedule;
  tomorrowSchedule: DailyPrayerSchedule;
  prayers: PrayerRowModel[];
  nextPrayer: {
    id: PrayerName;
    timeIso: string;
    isTomorrow: boolean;
  };
  currentPrayer: PrayerName | null;
  remainingMs: number;
  lastPrayerOfDayPassed: boolean;
}

export function makeScheduleCacheKey(
  dateKey: string,
  locationId: string,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab
): string {
  return `${dateKey}|${locationId}|${method}|${madhab}`;
}

export function getOrComputeSchedule(
  dateKey: string,
  location: PrayerLocation,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab,
  cache: Record<string, DailyPrayerSchedule>
): { schedule: DailyPrayerSchedule; wasCached: boolean } {
  const key = makeScheduleCacheKey(dateKey, location.id, method, madhab);
  const existing = cache[key];
  if (existing && existing.fajrIso && existing.ishaIso) {
    return { schedule: existing, wasCached: true };
  }
  const computed = calculateScheduleForDateKey(dateKey, location, method, madhab);
  return { schedule: computed, wasCached: false };
}

export function buildUpdatedScheduleCache(
  baseDateKey: string,
  location: PrayerLocation,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab,
  existingCache: Record<string, DailyPrayerSchedule>
): Record<string, DailyPrayerSchedule> {
  const nextCache: Record<string, DailyPrayerSchedule> = {};
  // Keep recent/active entries up to 45 items max to avoid localStorage bloat
  const keys = Object.keys(existingCache).slice(-35);
  for (const k of keys) {
    nextCache[k] = existingCache[k];
  }

  for (let offset = 0; offset < 7; offset++) {
    const dk = addDaysToDateKey(baseDateKey, offset);
    const cacheKey = makeScheduleCacheKey(dk, location.id, method, madhab);
    if (!nextCache[cacheKey]) {
      nextCache[cacheKey] = calculateScheduleForDateKey(
        dk,
        location,
        method,
        madhab
      );
    }
  }
  return nextCache;
}

export function computeLivePrayerSnapshot(
  now: Date,
  location: PrayerLocation,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab,
  cache: Record<string, DailyPrayerSchedule>
): LivePrayerSnapshot {
  const todayDateKey = getDateKeyInTimeZone(now, location.timezone);
  const tomorrowDateKey = addDaysToDateKey(todayDateKey, 1);

  const todaySchedule = getOrComputeSchedule(
    todayDateKey,
    location,
    method,
    madhab,
    cache
  ).schedule;
  const tomorrowSchedule = getOrComputeSchedule(
    tomorrowDateKey,
    location,
    method,
    madhab,
    cache
  ).schedule;

  const nowMs = now.getTime();
  const fajrMs = new Date(todaySchedule.fajrIso).getTime();
  const sunriseMs = new Date(todaySchedule.sunriseIso).getTime();
  const dhuhrMs = new Date(todaySchedule.dhuhrIso).getTime();
  const asrMs = new Date(todaySchedule.asrIso).getTime();
  const maghribMs = new Date(todaySchedule.maghribIso).getTime();
  const ishaMs = new Date(todaySchedule.ishaIso).getTime();

  let currentPrayer: PrayerName | null = null;
  if (nowMs >= fajrMs && nowMs < sunriseMs) {
    currentPrayer = 'fajr';
  } else if (nowMs >= dhuhrMs && nowMs < asrMs) {
    currentPrayer = 'dhuhr';
  } else if (nowMs >= asrMs && nowMs < maghribMs) {
    currentPrayer = 'asr';
  } else if (nowMs >= maghribMs && nowMs < ishaMs) {
    currentPrayer = 'maghrib';
  } else if (nowMs >= ishaMs) {
    currentPrayer = 'isha';
  }

  const orderedToday: { id: PrayerName; iso: string; ms: number }[] = [
    { id: 'fajr', iso: todaySchedule.fajrIso, ms: fajrMs },
    { id: 'dhuhr', iso: todaySchedule.dhuhrIso, ms: dhuhrMs },
    { id: 'asr', iso: todaySchedule.asrIso, ms: asrMs },
    { id: 'maghrib', iso: todaySchedule.maghribIso, ms: maghribMs },
    { id: 'isha', iso: todaySchedule.ishaIso, ms: ishaMs },
  ];

  const firstFuture = orderedToday.find((p) => p.ms > nowMs);
  const lastPrayerOfDayPassed = !firstFuture;

  const nextPrayer = firstFuture
    ? { id: firstFuture.id, timeIso: firstFuture.iso, isTomorrow: false }
    : { id: 'fajr' as PrayerName, timeIso: tomorrowSchedule.fajrIso, isTomorrow: true };

  const remainingMs = Math.max(
    0,
    new Date(nextPrayer.timeIso).getTime() - nowMs
  );

  const prayers: PrayerRowModel[] = orderedToday.map((item) => {
    let status: PrayerVisualStatus = 'upcoming';
    if (currentPrayer === item.id) {
      status = 'current';
    } else if (item.ms <= nowMs) {
      status = 'completed';
    } else if (!nextPrayer.isTomorrow && nextPrayer.id === item.id) {
      status = 'next';
    } else {
      status = 'upcoming';
    }
    return {
      id: item.id,
      timeIso: item.iso,
      status,
    };
  });

  return {
    todayDateKey,
    todaySchedule,
    tomorrowSchedule,
    prayers,
    nextPrayer,
    currentPrayer,
    remainingMs,
    lastPrayerOfDayPassed,
  };
}
