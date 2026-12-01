import {
  AsrMadhab,
  DailyPrayerSchedule,
  Language,
  PrayerCalculationMethod,
  PrayerLocation,
} from '../types';
import {
  findNextRamadanStart,
  getHijriForDateKey,
} from './islamicCalendarService';
import {
  addDaysToDateKey,
  calculateScheduleForDateKey,
} from './prayerCalculationService';

export type DailyFastingStatus = 'before_sehri' | 'fasting' | 'after_iftar';

export interface TodayRamadanInfo {
  isRamadan: boolean;
  ramadanDay: number | null;
  hijriYear: number;
  sehriEndIso: string; // Fajr minus optional Imsak precaution
  fajrIso: string;
  iftarIso: string; // Matches Maghrib
  maghribIso: string;
  remainingToSehriMs: number | null;
  remainingToIftarMs: number | null;
  fastingStatus: DailyFastingStatus;
  daysUntilRamadan: number | null;
  nextRamadanStartDateKey: string | null;
  nextRamadanHijriYear: number | null;
}

export interface RamadanTimetableRow {
  ramadanDay: number;
  dateKey: string;
  formattedGregorian: string;
  sehriEndIso: string;
  fajrIso: string;
  iftarIso: string;
  maghribIso: string;
  isToday: boolean;
}

export function subtractMinutesIso(iso: string, minutes: number): string {
  const dt = new Date(iso);
  return new Date(dt.getTime() - minutes * 60000).toISOString();
}

export function getTodayRamadanInfo(
  now: Date,
  todaySchedule: DailyPrayerSchedule,
  hijriAdjustment: number,
  imsakPrecautionMinutes: number,
  language: Language
): TodayRamadanInfo {
  const hijri = getHijriForDateKey(todaySchedule.dateKey, hijriAdjustment, language);
  const isRamadan = hijri.month === 9;

  const sehriEndIso = subtractMinutesIso(
    todaySchedule.fajrIso,
    imsakPrecautionMinutes
  );
  const fajrIso = todaySchedule.fajrIso;
  const iftarIso = todaySchedule.maghribIso;

  const nowMs = now.getTime();
  const sehriMs = new Date(sehriEndIso).getTime();
  const fajrMs = new Date(fajrIso).getTime();
  const iftarMs = new Date(iftarIso).getTime();

  let fastingStatus: DailyFastingStatus = 'after_iftar';
  if (nowMs < fajrMs) {
    fastingStatus = 'before_sehri';
  } else if (nowMs < iftarMs) {
    fastingStatus = 'fasting';
  }

  const remainingToSehriMs = sehriMs > nowMs ? sehriMs - nowMs : null;
  const remainingToIftarMs =
    nowMs >= fajrMs && iftarMs > nowMs
      ? iftarMs - nowMs
      : nowMs < sehriMs
      ? iftarMs - nowMs
      : null;

  const upcoming = !isRamadan
    ? findNextRamadanStart(todaySchedule.dateKey, hijriAdjustment, language)
    : null;

  return {
    isRamadan,
    ramadanDay: isRamadan ? hijri.day : null,
    hijriYear: hijri.year,
    sehriEndIso,
    fajrIso,
    iftarIso,
    maghribIso: todaySchedule.maghribIso,
    remainingToSehriMs,
    remainingToIftarMs,
    fastingStatus,
    daysUntilRamadan: upcoming ? upcoming.daysRemaining : null,
    nextRamadanStartDateKey: upcoming ? upcoming.startDateKey : null,
    nextRamadanHijriYear: upcoming ? upcoming.hijriYear : null,
  };
}

export function generateRamadanTimetable(
  todayDateKey: string,
  location: PrayerLocation,
  method: PrayerCalculationMethod,
  madhab: AsrMadhab,
  hijriAdjustment: number,
  imsakPrecautionMinutes: number,
  language: Language
): RamadanTimetableRow[] {
  const currentHijri = getHijriForDateKey(todayDateKey, hijriAdjustment, language);

  // Locate Day 1 of the active or upcoming Ramadan
  let startKey: string | null = null;
  if (currentHijri.month === 9) {
    startKey = addDaysToDateKey(todayDateKey, -(currentHijri.day - 1));
    // Verify we landed cleanly on Ramadan day 1
    let safety = 0;
    while (
      getHijriForDateKey(startKey, hijriAdjustment, language).month === 9 &&
      getHijriForDateKey(startKey, hijriAdjustment, language).day > 1 &&
      safety < 5
    ) {
      startKey = addDaysToDateKey(startKey, -1);
      safety++;
    }
  } else {
    const next = findNextRamadanStart(todayDateKey, hijriAdjustment, language);
    startKey = next ? next.startDateKey : null;
  }

  if (!startKey) return [];

  const locale =
    language === 'bn' ? 'bn-BD' : language === 'ar' ? 'ar-SA' : 'en-US';
  const rows: RamadanTimetableRow[] = [];

  for (let i = 0; i < 30; i++) {
    const dk = addDaysToDateKey(startKey, i);
    const h = getHijriForDateKey(dk, hijriAdjustment, language);
    if (h.month !== 9) break;

    const sched = calculateScheduleForDateKey(dk, location, method, madhab);
    const [y, m, d] = dk.split('-').map((n) => parseInt(n, 10));
    const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const formattedGregorian = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
    }).format(utcDate);

    rows.push({
      ramadanDay: h.day,
      dateKey: dk,
      formattedGregorian,
      sehriEndIso: subtractMinutesIso(sched.fajrIso, imsakPrecautionMinutes),
      fajrIso: sched.fajrIso,
      iftarIso: sched.maghribIso,
      maghribIso: sched.maghribIso,
      isToday: dk === todayDateKey,
    });
  }

  return rows;
}
