import { Language, PrayerName } from '../types';

export const BENGALI_PRAYER_AUDIO_PATHS: Record<PrayerName, string> = {
  fajr: 'audio/prayer/bn/fajr.mp3',
  dhuhr: 'audio/prayer/bn/dhuhr.mp3',
  asr: 'audio/prayer/bn/asr.mp3',
  maghrib: 'audio/prayer/bn/maghrib.mp3',
  isha: 'audio/prayer/bn/isha.mp3',
};

export interface VoiceAnnouncementResult {
  ok: boolean;
  mode: 'bn-mp3' | 'tts';
  prayer: PrayerName;
  language: Language;
  url?: string;
  error?: 'load_failed' | 'autoplay_blocked' | 'tts_unavailable';
  fallbackVoiceUsed?: boolean;
}

const PRAYER_NAMES_EN: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

const PRAYER_NAMES_BN_POSSESSIVE: Record<PrayerName, string> = {
  fajr: 'ফজরের',
  dhuhr: 'যোহরের',
  asr: 'আসরের',
  maghrib: 'মাগরিবের',
  isha: 'এশার',
};

const PRAYER_NAMES_AR: Record<PrayerName, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const preloadedAudioMap = new Map<string, HTMLAudioElement>();
let activeAudioEl: HTMLAudioElement | null = null;

export function getBengaliPrayerAudioUrl(
  prayer: PrayerName,
  baseUrlOverride?: string
): string {
  const rawBase =
    baseUrlOverride ??
    (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/');
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}${BENGALI_PRAYER_AUDIO_PATHS[prayer]}`;
}

export function isAudioElementSupported(): boolean {
  return typeof window !== 'undefined' && typeof Audio !== 'undefined';
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getVoiceAnnouncementText(
  prayer: PrayerName,
  language: Language
): string {
  if (language === 'bn') {
    return `এখন ${PRAYER_NAMES_BN_POSSESSIVE[prayer]} নামাজের সময় হয়েছে। নামাজ পড়ুন।`;
  }
  if (language === 'ar') {
    return `حان الآن وقت صلاة ${PRAYER_NAMES_AR[prayer]}. يرجى أداء الصلاة.`;
  }
  return `It is now time for ${PRAYER_NAMES_EN[prayer]} prayer. Please perform your prayer.`;
}

function selectPreferredVoice(
  voices: SpeechSynthesisVoice[],
  language: Language
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const targets =
    language === 'ar'
      ? ['ar-sa', 'ar-eg', 'ar']
      : language === 'en'
      ? ['en-us', 'en-gb', 'en']
      : [language.toLowerCase()];

  for (const prefix of targets) {
    const found = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (found) return found;
  }
  return null;
}

export function hasVoiceForLanguage(language: Language): boolean {
  if (language === 'bn') {
    return isAudioElementSupported();
  }
  if (!isSpeechSynthesisSupported()) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return true; // Voices may still load asynchronously
    return Boolean(selectPreferredVoice(voices, language));
  } catch {
    return false;
  }
}

export function preloadBengaliPrayerAudio(): void {
  if (!isAudioElementSupported()) return;
  const prayers: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const prayer of prayers) {
    const url = getBengaliPrayerAudioUrl(prayer);
    if (!preloadedAudioMap.has(url)) {
      const audio = new Audio(url);
      audio.preload = 'auto';
      preloadedAudioMap.set(url, audio);
    }
  }
}

export function stopPrayerAnnouncement(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
    activeAudioEl = null;
  }
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cleanup errors
    }
  }
}

async function playBengaliMp3Announcement(
  prayer: PrayerName,
  volume: number
): Promise<VoiceAnnouncementResult> {
  const url = getBengaliPrayerAudioUrl(prayer);
  if (!isAudioElementSupported()) {
    return {
      ok: false,
      mode: 'bn-mp3',
      prayer,
      language: 'bn',
      url,
      error: 'load_failed',
    };
  }

  try {
    let audio = preloadedAudioMap.get(url);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = 'auto';
      preloadedAudioMap.set(url, audio);
    }

    // Reset if a previous load error occurred so user can retry
    if (audio.error) {
      audio = new Audio(url);
      audio.preload = 'auto';
      preloadedAudioMap.set(url, audio);
    }

    audio.currentTime = 0;
    audio.volume = Math.max(0, Math.min(1, volume));
    activeAudioEl = audio;

    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        audio!.removeEventListener('error', onError);
      };
      const onError = () => {
        cleanup();
        reject(new Error('MEDIA_LOAD_ERROR'));
      };
      audio!.addEventListener('error', onError, { once: true });

      const playPromise = audio!.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            cleanup();
            resolve();
          })
          .catch((err) => {
            cleanup();
            reject(err);
          });
      } else {
        cleanup();
        resolve();
      }
    });

    return {
      ok: true,
      mode: 'bn-mp3',
      prayer,
      language: 'bn',
      url,
    };
  } catch (err) {
    activeAudioEl = null;
    const name = err instanceof Error ? err.name : '';
    const message = err instanceof Error ? err.message : '';
    const isAutoplayBlocked =
      name === 'NotAllowedError' || message.toLowerCase().includes('user didn\'t interact');

    return {
      ok: false,
      mode: 'bn-mp3',
      prayer,
      language: 'bn',
      url,
      error: isAutoplayBlocked ? 'autoplay_blocked' : 'load_failed',
    };
  }
}

function playTtsAnnouncement(
  prayer: PrayerName,
  language: Language,
  volume: number
): VoiceAnnouncementResult {
  if (!isSpeechSynthesisSupported()) {
    return {
      ok: false,
      mode: 'tts',
      prayer,
      language,
      error: 'tts_unavailable',
    };
  }

  try {
    const synth = window.speechSynthesis;
    const text = getVoiceAnnouncementText(prayer, language);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      language === 'ar' ? 'ar-SA' : language === 'en' ? 'en-US' : language;
    utterance.rate = 0.94;
    utterance.pitch = 1.0;
    utterance.volume = Math.max(0, Math.min(1, volume));

    const voices = synth.getVoices();
    const matched = selectPreferredVoice(voices, language);
    if (matched) {
      utterance.voice = matched;
    }

    synth.speak(utterance);

    return {
      ok: true,
      mode: 'tts',
      prayer,
      language,
      fallbackVoiceUsed: voices.length > 0 && !matched,
    };
  } catch {
    return {
      ok: false,
      mode: 'tts',
      prayer,
      language,
      error: 'tts_unavailable',
    };
  }
}

export async function speakPrayerAnnouncement(
  prayer: PrayerName,
  language: Language,
  volume = 1
): Promise<VoiceAnnouncementResult> {
  // Prevent overlapping playback regardless of active mode or previous language
  stopPrayerAnnouncement();

  // Bengali exclusively uses the 5 uploaded MP3 files; never browser Bengali TTS
  if (language === 'bn') {
    return playBengaliMp3Announcement(prayer, volume);
  }

  // English, Arabic, and any other non-Bengali languages strictly use TTS (never Bengali MP3s)
  return playTtsAnnouncement(prayer, language, volume);
}
