import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, MoonStar } from 'lucide-react';
import { TranslationDict } from '../../i18n/translations';
import { localizeDigits } from '../../services/islamicCalendarService';
import {
  formatTimeInTimeZone,
  splitCountdownMs,
} from '../../services/prayerCalculationService';
import {
  generateRamadanTimetable,
  getTodayRamadanInfo,
} from '../../services/ramadanScheduleService';
import {
  AsrMadhab,
  DailyPrayerSchedule,
  Language,
  PrayerCalculationMethod,
  PrayerLocation,
} from '../../types';

interface RamadanSectionProps {
  t: TranslationDict;
  now: Date;
  todaySchedule: DailyPrayerSchedule;
  location: PrayerLocation;
  calculationMethod: PrayerCalculationMethod;
  asrMadhab: AsrMadhab;
  hijriAdjustment: number;
  imsakPrecautionMinutes: number;
  language: Language;
  accentHex: string;
}

export const RamadanSection: React.FC<RamadanSectionProps> = ({
  t,
  now,
  todaySchedule,
  location,
  calculationMethod,
  asrMadhab,
  hijriAdjustment,
  imsakPrecautionMinutes,
  language,
  accentHex,
}) => {
  const ramadanInfo = useMemo(
    () =>
      getTodayRamadanInfo(
        now,
        todaySchedule,
        hijriAdjustment,
        imsakPrecautionMinutes,
        language
      ),
    [now, todaySchedule, hijriAdjustment, imsakPrecautionMinutes, language]
  );

  const [showTimetable, setShowTimetable] = useState(ramadanInfo.isRamadan);

  const timetableRows = useMemo(() => {
    if (!showTimetable && !ramadanInfo.isRamadan) return [];
    return generateRamadanTimetable(
      todaySchedule.dateKey,
      location,
      calculationMethod,
      asrMadhab,
      hijriAdjustment,
      imsakPrecautionMinutes,
      language
    );
  }, [
    showTimetable,
    ramadanInfo.isRamadan,
    todaySchedule.dateKey,
    location,
    calculationMethod,
    asrMadhab,
    hijriAdjustment,
    imsakPrecautionMinutes,
    language,
  ]);

  const activeCountdownMs =
    ramadanInfo.remainingToSehriMs !== null
      ? ramadanInfo.remainingToSehriMs
      : ramadanInfo.remainingToIftarMs;
  const activeCountdownLabel =
    ramadanInfo.remainingToSehriMs !== null
      ? t.prayer.ramadan.countdownToSehri
      : t.prayer.ramadan.countdownToIftar;
  const countdownParts =
    activeCountdownMs !== null ? splitCountdownMs(activeCountdownMs) : null;

  const pad2 = (n: number) => localizeDigits(String(n).padStart(2, '0'), language);

  return (
    <section className="rounded-3xl border border-[#C89B3C]/30 bg-white/95 p-5 shadow-sm sm:p-6 dark:border-[#C89B3C]/25 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MoonStar className="h-5 w-5 shrink-0 text-[#C89B3C]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.prayer.ramadan.sectionTitle}
          </h2>
        </div>

        {ramadanInfo.isRamadan && ramadanInfo.ramadanDay !== null ? (
          <p className="text-xs font-semibold text-[#C89B3C]">
            {t.prayer.ramadan.activeBadge} · {t.prayer.ramadan.dayLabel}{' '}
            <span className="font-mono-num">
              {localizeDigits(ramadanInfo.ramadanDay, language)}
            </span>
          </p>
        ) : ramadanInfo.daysUntilRamadan !== null ? (
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="font-mono-num font-semibold" style={{ color: accentHex }}>
              {localizeDigits(ramadanInfo.daysUntilRamadan, language)}
            </span>{' '}
            {t.prayer.ramadan.daysUntilRamadan}
          </p>
        ) : null}
      </div>

      {/* Upcoming Ramadan banner when outside Ramadan */}
      {!ramadanInfo.isRamadan && ramadanInfo.nextRamadanStartDateKey && (
        <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.prayer.ramadan.upcomingTitle}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                {t.prayer.ramadan.startsOnApprox}:{' '}
                <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                  {ramadanInfo.nextRamadanStartDateKey}
                </span>
                {ramadanInfo.nextRamadanHijriYear
                  ? ` · ${localizeDigits(ramadanInfo.nextRamadanHijriYear, language)} H`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTimetable((v) => !v)}
              style={{ borderColor: accentHex, color: accentHex }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30"
            >
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              <span>
                {showTimetable
                  ? t.prayer.ramadan.hideUpcomingTimetable
                  : t.prayer.ramadan.viewUpcomingTimetable}
              </span>
              {showTimetable ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Today's Sehri, Actual Fajr & Iftar Reference Grid (always live for fasting/Sunnah fasts) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.prayer.ramadan.sehriEndsLabel}
          </p>
          <p className="font-mono-num mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatTimeInTimeZone(ramadanInfo.sehriEndIso, location.timezone, language)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.prayer.ramadan.fajrStartsLabel}
          </p>
          <p className="font-mono-num mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatTimeInTimeZone(ramadanInfo.fajrIso, location.timezone, language)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#C89B3C]/35 bg-amber-50/50 p-3.5 dark:border-[#C89B3C]/25 dark:bg-amber-950/20">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.prayer.ramadan.iftarLabel}
          </p>
          <p className="font-mono-num mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatTimeInTimeZone(ramadanInfo.iftarIso, location.timezone, language)}
          </p>
        </div>
      </div>

      {/* Sehri / Iftar live status + countdown */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40">
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {t.prayer.ramadan.fastingStatuses[ramadanInfo.fastingStatus]}
        </div>
        {countdownParts && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {activeCountdownLabel}:
            </span>
            <span
              className="font-mono-num text-sm font-bold"
              style={{ color: accentHex }}
            >
              {pad2(countdownParts.hours)}:{pad2(countdownParts.minutes)}:
              {pad2(countdownParts.seconds)}
            </span>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {t.prayer.ramadan.sehriFajrDistinctionNote}
      </p>

      {/* Expandable / Active 30-day timetable */}
      {(ramadanInfo.isRamadan || showTimetable) && timetableRows.length > 0 && (
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.prayer.ramadan.timetableTitle}
            </h3>
            {ramadanInfo.isRamadan && (
              <button
                type="button"
                onClick={() => setShowTimetable((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                {showTimetable ? (
                  <>
                    <span>{t.prayer.ramadan.hideUpcomingTimetable}</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <span>{t.prayer.ramadan.viewUpcomingTimetable}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          {showTimetable && (
            <div className="max-h-80 overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-start text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 text-start font-semibold">
                      {t.prayer.ramadan.colDay}
                    </th>
                    <th className="px-3 py-2.5 text-start font-semibold">
                      {t.prayer.ramadan.colDate}
                    </th>
                    <th className="px-3 py-2.5 text-start font-semibold">
                      {t.prayer.ramadan.colSehri}
                    </th>
                    <th className="px-3 py-2.5 text-start font-semibold">
                      {t.prayer.ramadan.colFajr}
                    </th>
                    <th className="px-3 py-2.5 text-start font-semibold">
                      {t.prayer.ramadan.colIftar}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {timetableRows.map((row) => (
                    <tr
                      key={row.dateKey}
                      className={
                        row.isToday
                          ? 'bg-emerald-50/80 font-semibold dark:bg-emerald-950/35'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="font-mono-num px-3 py-2 text-slate-900 dark:text-slate-100">
                        {localizeDigits(row.ramadanDay, language)}
                        {row.isToday ? ` · ${t.prayer.ramadan.todayTag}` : ''}
                      </td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                        {row.formattedGregorian}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-slate-800 dark:text-slate-200">
                        {formatTimeInTimeZone(
                          row.sehriEndIso,
                          location.timezone,
                          language
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-slate-700 dark:text-slate-300">
                        {formatTimeInTimeZone(row.fajrIso, location.timezone, language)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-slate-900 dark:text-slate-100">
                        {formatTimeInTimeZone(row.iftarIso, location.timezone, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
