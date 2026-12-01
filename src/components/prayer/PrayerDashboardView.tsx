import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Calendar,
  Clock,
  Info,
  MapPin,
  Minus,
  Play,
  Plus,
  SlidersHorizontal,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import { TranslationDict } from '../../i18n/translations';
import {
  getIslamicDateBundle,
  localizeDigits,
} from '../../services/islamicCalendarService';
import {
  getLocalizedCityName,
  getLocalizedCountryName,
  getLocalizedLocationDivision,
} from '../../services/locationService';
import {
  BrowserNotificationPermission,
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
} from '../../services/notificationService';
import { testPrayerAlarmAlert } from '../../services/prayerAlarmService';
import {
  CALCULATION_METHOD_KEYS,
  formatTimeInTimeZone,
  getDaylightDurationParts,
  splitCountdownMs,
} from '../../services/prayerCalculationService';
import { LivePrayerSnapshot } from '../../services/prayerTimesService';
import {
  hasVoiceForLanguage,
  isSpeechSynthesisSupported,
  speakPrayerAnnouncement,
  VoiceAnnouncementResult,
} from '../../services/voiceAnnouncementService';
import {
  AsrMadhab,
  Language,
  PrayerAlarmSettings,
  PrayerAlarmTone,
  PrayerCalculationMethod,
  PrayerLocation,
  PrayerName,
  PrayerPreferences,
} from '../../types';
import { unlockAudioContext } from '../../utils/audio';
import { isVibrationSupported } from '../../utils/haptics';
import { LocationPickerModal } from './LocationPickerModal';
import { RamadanSection } from './RamadanSection';

interface PrayerDashboardViewProps {
  t: TranslationDict;
  language: Language;
  now: Date;
  snapshot: LivePrayerSnapshot;
  preferences: PrayerPreferences;
  accentHex: string;
  externalVoiceFeedback?: VoiceAnnouncementResult | null;
  onUpdatePreferences: (patch: Partial<PrayerPreferences>) => void;
  onUpdateAlarms: (patch: Partial<PrayerAlarmSettings>) => void;
  onTogglePrayerAlarm: (prayer: PrayerName) => void;
  onSelectLocation: (location: PrayerLocation) => void;
}

const ALARM_TONES: PrayerAlarmTone[] = [
  'adhan_chime',
  'gentle_bell',
  'soft_tone',
  'silent',
];

const PRAYER_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PrayerDashboardView: React.FC<PrayerDashboardViewProps> = ({
  t,
  language,
  now,
  snapshot,
  preferences,
  accentHex,
  externalVoiceFeedback,
  onUpdatePreferences,
  onUpdateAlarms,
  onTogglePrayerAlarm,
  onSelectLocation,
}) => {
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [notifPermission, setNotifPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermission());
  const [localVoiceFeedback, setLocalVoiceFeedback] =
    useState<VoiceAnnouncementResult | null>(null);
  const [previewingPrayer, setPreviewingPrayer] = useState<PrayerName | null>(null);

  const speechSupported = isSpeechSynthesisSupported();
  const vibrationSupported = isVibrationSupported();
  const voicePackLikelyPresent = useMemo(
    () => hasVoiceForLanguage(language),
    [language]
  );

  const dateBundle = useMemo(
    () =>
      getIslamicDateBundle(
        snapshot.todayDateKey,
        preferences.hijriAdjustment,
        language
      ),
    [snapshot.todayDateKey, preferences.hijriAdjustment, language]
  );

  const countdown = useMemo(
    () => splitCountdownMs(snapshot.remainingMs),
    [snapshot.remainingMs]
  );

  const daylight = useMemo(
    () =>
      getDaylightDurationParts(
        snapshot.todaySchedule.sunriseIso,
        snapshot.todaySchedule.sunsetIso
      ),
    [snapshot.todaySchedule.sunriseIso, snapshot.todaySchedule.sunsetIso]
  );

  const pad2 = (n: number) =>
    localizeDigits(String(n).padStart(2, '0'), language);

  const handleRequestNotifications = async () => {
    unlockAudioContext();
    const res = await requestNotificationPermission();
    setNotifPermission(res);
    if (res === 'granted') {
      onUpdateAlarms({ notificationsEnabled: true });
    }
  };

  const handleVoiceOutcome = (res: VoiceAnnouncementResult) => {
    setPreviewingPrayer(null);
    setLocalVoiceFeedback(res);
  };

  const handlePreviewPrayerVoice = async (prayer: PrayerName) => {
    unlockAudioContext();
    setPreviewingPrayer(prayer);
    const res = await speakPrayerAnnouncement(
      prayer,
      language,
      preferences.alarms.voiceVolume ?? 1
    );
    handleVoiceOutcome(res);
  };

  const handleTestAlert = () => {
    unlockAudioContext();
    setPreviewingPrayer(snapshot.nextPrayer.id);
    testPrayerAlarmAlert(
      snapshot.nextPrayer.id,
      preferences.alarms,
      language,
      t.prayer.prayers,
      t.prayer.alarmBannerTitle,
      handleVoiceOutcome
    );
  };

  const activeFeedback = localVoiceFeedback ?? externalVoiceFeedback ?? null;
  let voiceFeedbackMessage: string | null = null;
  let voiceFeedbackIsError = false;
  if (activeFeedback && !activeFeedback.ok) {
    voiceFeedbackIsError = true;
    if (activeFeedback.error === 'autoplay_blocked') {
      voiceFeedbackMessage = t.prayer.voiceErrors.autoplayBlocked;
    } else if (activeFeedback.error === 'tts_unavailable') {
      voiceFeedbackMessage = t.prayer.voiceErrors.ttsUnavailable;
    } else {
      voiceFeedbackMessage = t.prayer.voiceErrors.loadFailed;
    }
  } else if (activeFeedback?.ok && activeFeedback.fallbackVoiceUsed) {
    voiceFeedbackMessage = t.prayer.voiceErrors.ttsFallbackNotice;
  }

  const cityName = getLocalizedCityName(preferences.location, language);
  const divisionName = getLocalizedLocationDivision(preferences.location, language);
  const countryName = getLocalizedCountryName(preferences.location, language);
  const methodLabel = t.prayer.methods[preferences.calculationMethod];
  const madhabLabel =
    preferences.asrMadhab === 'hanafi'
      ? t.prayer.madhabHanafi
      : t.prayer.madhabStandard;
  const coordinateTypeLabel = preferences.location.isAutoDetected
    ? t.prayer.coordinatesGpsLabel
    : t.prayer.coordinatesManualLabel;

  const nextPrayerTitle = snapshot.nextPrayer.isTomorrow
    ? `${t.prayer.tomorrowFajrLabel} (${t.prayer.prayers.fajr})`
    : t.prayer.prayers[snapshot.nextPrayer.id];

  const voiceVolumePct = Math.round((preferences.alarms.voiceVolume ?? 1) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-12">
      {/* Top Location & Date Header */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.prayer.title}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
            <MapPin className="h-4 w-4 shrink-0" style={{ color: accentHex }} />
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {cityName}
              {divisionName ? `, ${divisionName}` : ''}, {countryName}
            </span>
            {preferences.location.isAutoDetected && (
              <span className="text-xs font-medium text-[#C89B3C]">
                · {t.prayer.autoDetectedBadge}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {coordinateTypeLabel} ·{' '}
            <span className="font-mono-num">
              {preferences.location.latitude.toFixed(3)}°,{' '}
              {preferences.location.longitude.toFixed(3)}°
            </span>{' '}
            · {methodLabel} · {madhabLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            style={{ borderColor: accentHex, color: accentHex }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30"
          >
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{t.prayer.changeLocation}</span>
          </button>
        </div>
      </section>

      {/* Hero Next-Prayer Countdown + Daily Islamic Calendar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Hero Countdown Card */}
        <section
          style={{
            background: `linear-gradient(135deg, ${accentHex} 0%, #063F2F 100%)`,
          }}
          className="relative overflow-hidden rounded-3xl border border-[#C89B3C]/40 p-6 text-white shadow-md lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-emerald-100/90">
            <span>{t.prayer.nextPrayerLabel}</span>
            <span className="font-mono-num">
              {t.prayer.currentTimeLabel}:{' '}
              {formatTimeInTimeZone(now, preferences.location.timezone, language, true)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {nextPrayerTitle}
            </h2>
            <p className="font-mono-num text-sm font-semibold text-[#F5DC9B]">
              {t.prayer.startsAt}{' '}
              {formatTimeInTimeZone(
                snapshot.nextPrayer.timeIso,
                preferences.location.timezone,
                language
              )}
            </p>
          </div>

          {/* 3-segment live countdown */}
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/15 bg-black/15 px-3 py-3 text-center">
              <p className="font-mono-num text-3xl font-bold tracking-tight sm:text-4xl">
                {pad2(countdown.hours)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-100/85">
                {t.prayer.hoursLabel}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/15 px-3 py-3 text-center">
              <p className="font-mono-num text-3xl font-bold tracking-tight sm:text-4xl">
                {pad2(countdown.minutes)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-100/85">
                {t.prayer.minutesLabel}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/15 px-3 py-3 text-center">
              <p className="font-mono-num text-3xl font-bold tracking-tight text-[#F5DC9B] sm:text-4xl">
                {pad2(countdown.seconds)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-emerald-100/85">
                {t.prayer.secondsLabel}
              </p>
            </div>
          </div>

          {snapshot.lastPrayerOfDayPassed && (
            <p className="mt-4 text-xs leading-relaxed text-[#F5DC9B]">
              {t.prayer.lastPrayerPassedNotice}
            </p>
          )}
        </section>

        {/* Islamic Calendar & Sunrise/Sunset Summary */}
        <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/90">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Calendar className="h-4 w-4 shrink-0 text-[#C89B3C]" />
              <span>
                {dateBundle.weekdayLabel} · {t.prayer.hijriDateLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">
              {dateBundle.hijri.formattedDate}
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t.prayer.gregorianDateLabel}: {dateBundle.gregorianFormatted}
            </p>

            {/* Moon Sighting Adjustment -2 to +2 */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.prayer.hijriAdjustmentLabel}
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      hijriAdjustment: Math.max(
                        -2,
                        preferences.hijriAdjustment - 1
                      ),
                    })
                  }
                  disabled={preferences.hijriAdjustment <= -2}
                  aria-label="-1"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-num min-w-[3.5rem] text-center text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {preferences.hijriAdjustment > 0 ? '+' : ''}
                  {localizeDigits(preferences.hijriAdjustment, language)}{' '}
                  {t.prayer.hijriDaysUnit}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      hijriAdjustment: Math.min(
                        2,
                        preferences.hijriAdjustment + 1
                      ),
                    })
                  }
                  disabled={preferences.hijriAdjustment >= 2}
                  aria-label="+1"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Sunrise, Sunset & Daylight */}
          <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-slate-50/90 p-2.5 dark:bg-slate-950/60">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Sunrise className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" />
                  <span className="truncate">{t.prayer.sunriseLabel}</span>
                </div>
                <p className="font-mono-num mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatTimeInTimeZone(
                    snapshot.todaySchedule.sunriseIso,
                    preferences.location.timezone,
                    language
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50/90 p-2.5 dark:bg-slate-950/60">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Sunset className="h-3.5 w-3.5 shrink-0 text-[#C89B3C]" />
                  <span className="truncate">{t.prayer.sunsetLabel}</span>
                </div>
                <p className="font-mono-num mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatTimeInTimeZone(
                    snapshot.todaySchedule.sunsetIso,
                    preferences.location.timezone,
                    language
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50/90 p-2.5 dark:bg-slate-950/60">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} />
                  <span className="truncate">{t.prayer.daylightDurationLabel}</span>
                </div>
                <p className="font-mono-num mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                  {localizeDigits(daylight.hours, language)}
                  {t.prayer.hoursShort} {localizeDigits(daylight.minutes, language)}
                  {t.prayer.minutesShort}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t.prayer.sunriseNote}
            </p>
          </div>
        </section>
      </div>

      {/* 5 Daily Prayers Grid */}
      <section aria-label="Five daily prayer times">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {snapshot.prayers.map((row) => {
            const alarmEnabled = preferences.alarms.enabledMap[row.id];
            const isHighlighted = row.status === 'current' || row.status === 'next';
            const isCompleted = row.status === 'completed';

            return (
              <div
                key={row.id}
                style={
                  isHighlighted
                    ? {
                        borderColor:
                          row.status === 'next' ? '#C89B3C' : accentHex,
                      }
                    : undefined
                }
                className={`flex flex-row items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm transition-colors sm:flex-col sm:items-stretch ${
                  row.status === 'current'
                    ? 'bg-emerald-50/75 dark:bg-emerald-950/35'
                    : row.status === 'next'
                    ? 'bg-amber-50/55 dark:bg-amber-950/20'
                    : isCompleted
                    ? 'border-slate-200/70 bg-white/75 opacity-80 dark:border-slate-800/80 dark:bg-slate-900/70'
                    : 'border-slate-200/80 bg-white/95 dark:border-slate-800 dark:bg-slate-900/90'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {t.prayer.prayers[row.id]}
                    </h3>
                    <span
                      style={
                        row.status === 'current'
                          ? { color: accentHex }
                          : row.status === 'next'
                          ? { color: '#B48422' }
                          : undefined
                      }
                      className="text-xs font-semibold text-slate-500 dark:text-slate-400"
                    >
                      · {t.prayer.statuses[row.status]}
                    </span>
                  </div>
                  <p className="font-mono-num mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                    {formatTimeInTimeZone(
                      row.timeIso,
                      preferences.location.timezone,
                      language
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudioContext();
                    onTogglePrayerAlarm(row.id);
                  }}
                  aria-pressed={alarmEnabled}
                  style={
                    alarmEnabled
                      ? {
                          backgroundColor: accentHex,
                          borderColor: accentHex,
                          color: '#ffffff',
                        }
                      : undefined
                  }
                  className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    alarmEnabled
                      ? 'shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {alarmEnabled ? (
                    <Bell className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{alarmEnabled ? t.prayer.alarmOn : t.prayer.alarmOff}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ramadan Companion Section */}
      <RamadanSection
        t={t}
        now={now}
        todaySchedule={snapshot.todaySchedule}
        location={preferences.location}
        calculationMethod={preferences.calculationMethod}
        asrMadhab={preferences.asrMadhab}
        hijriAdjustment={preferences.hijriAdjustment}
        imsakPrecautionMinutes={preferences.imsakPrecautionMinutes}
        language={language}
        accentHex={accentHex}
      />

      {/* Calculation Settings + Smart Prayer Alarm & Voice Controls */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Calculation Settings Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 shrink-0" style={{ color: accentHex }} />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.prayer.calculationSectionTitle}
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="prayer-calc-method"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {t.prayer.calculationMethodLabel}
              </label>
              <select
                id="prayer-calc-method"
                value={preferences.calculationMethod}
                onChange={(e) =>
                  onUpdatePreferences({
                    calculationMethod: e.target.value as PrayerCalculationMethod,
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {CALCULATION_METHOD_KEYS.map((methodKey) => (
                  <option key={methodKey} value={methodKey}>
                    {t.prayer.methods[methodKey]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.prayer.asrMadhabLabel}
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(['standard', 'hanafi'] as AsrMadhab[]).map((madhabKey) => {
                  const active = preferences.asrMadhab === madhabKey;
                  return (
                    <button
                      key={madhabKey}
                      type="button"
                      onClick={() => onUpdatePreferences({ asrMadhab: madhabKey })}
                      style={
                        active
                          ? {
                              backgroundColor: accentHex,
                              borderColor: accentHex,
                              color: '#ffffff',
                            }
                          : undefined
                      }
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                      }`}
                    >
                      {madhabKey === 'hanafi'
                        ? t.prayer.madhabHanafi
                        : t.prayer.madhabStandard}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Imsak Precaution Buffer */}
            <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.prayer.imsakPrecautionLabel}
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({
                        imsakPrecautionMinutes: Math.max(
                          0,
                          preferences.imsakPrecautionMinutes - 5
                        ),
                      })
                    }
                    disabled={preferences.imsakPrecautionMinutes <= 0}
                    aria-label="-5"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num min-w-[2.5rem] text-center text-xs font-bold text-slate-900 dark:text-slate-100">
                    {localizeDigits(preferences.imsakPrecautionMinutes, language)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({
                        imsakPrecautionMinutes: Math.min(
                          20,
                          preferences.imsakPrecautionMinutes + 5
                        ),
                      })
                    }
                    disabled={preferences.imsakPrecautionMinutes >= 20}
                    aria-label="+5"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {localizeDigits(preferences.imsakPrecautionMinutes, language)}{' '}
                {t.prayer.imsakMinutesSuffix}
              </p>
            </div>
          </div>
        </section>

        {/* Smart Alarms, Voice & PWA Disclosure Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-5 w-5 shrink-0" style={{ color: accentHex }} />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.prayer.alarmsSectionTitle}
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            {/* Alarm Tone */}
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.prayer.alarmToneLabel}
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {ALARM_TONES.map((toneKey) => {
                  const active = preferences.alarms.soundTone === toneKey;
                  return (
                    <button
                      key={toneKey}
                      type="button"
                      onClick={() => {
                        unlockAudioContext();
                        onUpdateAlarms({ soundTone: toneKey });
                      }}
                      style={
                        active
                          ? {
                              backgroundColor: accentHex,
                              borderColor: accentHex,
                              color: '#ffffff',
                            }
                          : undefined
                      }
                      className={`min-h-[42px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                      }`}
                    >
                      {t.prayer.alarmTones[toneKey]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multilingual Voice Announcement */}
            <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {t.prayer.voiceAnnouncementLabel}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {t.prayer.voiceAnnouncementDesc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.alarms.voiceAnnouncementEnabled}
                  onChange={(e) =>
                    onUpdateAlarms({ voiceAnnouncementEnabled: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-emerald-700"
                />
              </label>

              {language === 'bn' ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  {t.prayer.voiceModeBengaliMp3Note}
                </p>
              ) : !speechSupported ? (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {t.prayer.voiceUnsupportedNote}
                </p>
              ) : !voicePackLikelyPresent ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.prayer.voiceLanguageFallbackNote}
                </p>
              ) : null}

              {/* Voice Volume Control */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="prayer-voice-volume"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {t.prayer.voiceVolumeLabel}
                </label>
                <div className="flex flex-1 max-w-[14rem] items-center gap-2">
                  <input
                    id="prayer-voice-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={voiceVolumePct}
                    onChange={(e) =>
                      onUpdateAlarms({
                        voiceVolume: Number(e.target.value) / 100,
                      })
                    }
                    className="w-full accent-emerald-700"
                  />
                  <span className="font-mono-num min-w-[2.75rem] text-end text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {localizeDigits(voiceVolumePct, language)}%
                  </span>
                </div>
              </div>

              {/* Per-Prayer Voice Preview (works for Bengali 5 MP3s as well as EN/AR TTS) */}
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.prayer.voicePreviewPerPrayerLabel}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {PRAYER_ORDER.map((prayerId) => {
                    const isPlaying = previewingPrayer === prayerId;
                    return (
                      <button
                        key={prayerId}
                        type="button"
                        onClick={() => void handlePreviewPrayerVoice(prayerId)}
                        style={
                          isPlaying
                            ? { borderColor: accentHex, color: accentHex }
                            : undefined
                        }
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <Play className="h-3 w-3 shrink-0" />
                        <span>{t.prayer.prayers[prayerId]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {voiceFeedbackMessage && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                    voiceFeedbackIsError
                      ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                  }`}
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{voiceFeedbackMessage}</span>
                </div>
              )}
            </div>

            {/* Vibration & Notifications */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <label
                className={`flex min-h-[44px] items-center justify-between gap-3 ${
                  vibrationSupported ? 'cursor-pointer' : 'opacity-50'
                }`}
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {t.prayer.vibrationLabel}
                </span>
                <input
                  type="checkbox"
                  disabled={!vibrationSupported}
                  checked={vibrationSupported && preferences.alarms.vibrationEnabled}
                  onChange={(e) =>
                    onUpdateAlarms({ vibrationEnabled: e.target.checked })
                  }
                  className="h-5 w-5 accent-emerald-700"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {t.prayer.notificationsLabel}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.prayer.notificationStatus[notifPermission]}
                  </p>
                </div>

                {isNotificationSupported() && notifPermission === 'default' && (
                  <button
                    type="button"
                    onClick={handleRequestNotifications}
                    style={{ backgroundColor: accentHex }}
                    className="min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    {t.prayer.enableNotificationsBtn}
                  </button>
                )}

                {notifPermission === 'granted' && (
                  <input
                    type="checkbox"
                    aria-label={t.prayer.notificationsLabel}
                    checked={preferences.alarms.notificationsEnabled}
                    onChange={(e) =>
                      onUpdateAlarms({ notificationsEnabled: e.target.checked })
                    }
                    className="h-5 w-5 accent-emerald-700"
                  />
                )}
              </div>
            </div>

            {/* Test Alert & Unlock Audio */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleTestAlert}
                style={{ borderColor: accentHex, color: accentHex }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30"
              >
                <Bell className="h-4 w-4 shrink-0" />
                <span>{t.prayer.testAlarmBtn}</span>
              </button>
            </div>

            {/* Honest Static PWA Limitations Disclosure */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Info className="h-4 w-4 shrink-0 text-[#C89B3C]" />
                <span>{t.prayer.pwaLimitationTitle}</span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {t.prayer.pwaLimitationPoints.map((point, idx) => (
                  <li key={idx}>• {point}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      <LocationPickerModal
        open={locationModalOpen}
        t={t}
        language={language}
        currentLocation={preferences.location}
        accentHex={accentHex}
        onSelectLocation={onSelectLocation}
        onClose={() => setLocationModalOpen(false)}
      />
    </div>
  );
};
