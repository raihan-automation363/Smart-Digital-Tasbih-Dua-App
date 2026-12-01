import {
  DailyPrayerSchedule,
  Language,
  PrayerAlarmSettings,
  PrayerName,
} from '../types';
import { playPrayerAlarmTone } from '../utils/audio';
import { triggerCompletionVibration } from '../utils/haptics';
import { showPrayerNotification } from './notificationService';
import {
  getVoiceAnnouncementText,
  speakPrayerAnnouncement,
  VoiceAnnouncementResult,
} from './voiceAnnouncementService';

export interface PrayerAlarmTriggerResult {
  triggerKey: string;
  prayer: PrayerName;
  timeIso: string;
}

const CATCHUP_WINDOW_MS = 120_000; // 2-minute foreground/visibility catch-up grace window
let pendingVoiceTimer: number | null = null;
let inFlightTriggerKey: string | null = null;

function scheduleVoiceAnnouncement(
  prayer: PrayerName,
  language: Language,
  volume: number,
  delayMs: number,
  onVoiceOutcome?: (result: VoiceAnnouncementResult) => void
): void {
  if (typeof window === 'undefined') return;
  if (pendingVoiceTimer !== null) {
    window.clearTimeout(pendingVoiceTimer);
    pendingVoiceTimer = null;
  }

  if (delayMs <= 0) {
    void speakPrayerAnnouncement(prayer, language, volume).then((res) => {
      onVoiceOutcome?.(res);
    });
    return;
  }

  pendingVoiceTimer = window.setTimeout(() => {
    pendingVoiceTimer = null;
    void speakPrayerAnnouncement(prayer, language, volume).then((res) => {
      onVoiceOutcome?.(res);
    });
  }, delayMs);
}

export function resetAlarmTriggerDeduplication(): void {
  inFlightTriggerKey = null;
  if (typeof window !== 'undefined' && pendingVoiceTimer !== null) {
    window.clearTimeout(pendingVoiceTimer);
    pendingVoiceTimer = null;
  }
}

export function evaluatePrayerAlarms(
  now: Date,
  schedule: DailyPrayerSchedule,
  alarmSettings: PrayerAlarmSettings,
  language: Language,
  localizedPrayerNames: Record<PrayerName, string>,
  notificationTitlePrefix: string,
  onVoiceOutcome?: (result: VoiceAnnouncementResult) => void
): PrayerAlarmTriggerResult | null {
  const nowMs = now.getTime();
  const candidates: { id: PrayerName; iso: string }[] = [
    { id: 'fajr', iso: schedule.fajrIso },
    { id: 'dhuhr', iso: schedule.dhuhrIso },
    { id: 'asr', iso: schedule.asrIso },
    { id: 'maghrib', iso: schedule.maghribIso },
    { id: 'isha', iso: schedule.ishaIso },
  ];

  for (const item of candidates) {
    if (!alarmSettings.enabledMap[item.id]) continue;
    const prayerMs = new Date(item.iso).getTime();
    const elapsed = nowMs - prayerMs;
    if (elapsed >= 0 && elapsed <= CATCHUP_WINDOW_MS) {
      const triggerKey = `${schedule.dateKey}:${item.id}`;
      if (
        alarmSettings.lastTriggeredKey === triggerKey ||
        inFlightTriggerKey === triggerKey
      ) {
        return null;
      }

      inFlightTriggerKey = triggerKey;

      const hasTone = alarmSettings.soundTone !== 'silent';
      if (hasTone) {
        playPrayerAlarmTone(alarmSettings.soundTone);
      }
      if (alarmSettings.vibrationEnabled) {
        triggerCompletionVibration();
      }
      if (alarmSettings.voiceAnnouncementEnabled) {
        scheduleVoiceAnnouncement(
          item.id,
          language,
          alarmSettings.voiceVolume ?? 1,
          hasTone ? 420 : 0,
          onVoiceOutcome
        );
      }
      if (alarmSettings.notificationsEnabled) {
        const title = `${notificationTitlePrefix}: ${localizedPrayerNames[item.id]}`;
        const body = getVoiceAnnouncementText(item.id, language);
        void showPrayerNotification(title, body, triggerKey);
      }

      return {
        triggerKey,
        prayer: item.id,
        timeIso: item.iso,
      };
    }
  }

  return null;
}

export function testPrayerAlarmAlert(
  samplePrayer: PrayerName,
  alarmSettings: PrayerAlarmSettings,
  language: Language,
  localizedPrayerNames: Record<PrayerName, string>,
  notificationTitlePrefix: string,
  onVoiceOutcome?: (result: VoiceAnnouncementResult) => void
): void {
  const hasTone = alarmSettings.soundTone !== 'silent';
  if (hasTone) {
    playPrayerAlarmTone(alarmSettings.soundTone);
  }
  if (alarmSettings.vibrationEnabled) {
    triggerCompletionVibration();
  }
  if (alarmSettings.voiceAnnouncementEnabled) {
    scheduleVoiceAnnouncement(
      samplePrayer,
      language,
      alarmSettings.voiceVolume ?? 1,
      hasTone ? 420 : 0,
      onVoiceOutcome
    );
  }
  if (alarmSettings.notificationsEnabled) {
    const title = `${notificationTitlePrefix}: ${localizedPrayerNames[samplePrayer]}`;
    const body = getVoiceAnnouncementText(samplePrayer, language);
    void showPrayerNotification(title, body, `test-${samplePrayer}`);
  }
}
