import { Language } from '../types';
import { addDaysToDateKey } from './prayerCalculationService';

export interface HijriDateInfo {
  day: number;
  month: number; // 1..12 (9 = Ramadan)
  year: number;
  monthNameEn: string;
  monthNameBn: string;
  monthNameAr: string;
  formattedDate: string;
}

export interface IslamicDateBundle {
  dateKey: string;
  weekdayLabel: string;
  gregorianFormatted: string;
  hijri: HijriDateInfo;
}

const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Awwal',
  'Jumada al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

const HIJRI_MONTHS_BN = [
  'মুহাররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জুমাদাল উলা',
  'জুমাদাস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];

const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export function localizeDigits(value: number | string, language: Language): string {
  const str = String(value);
  if (language === 'bn') {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return str.replace(/\d/g, (d) => bnDigits[Number(d)]);
  }
  if (language === 'ar') {
    const arDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return str.replace(/\d/g, (d) => arDigits[Number(d)]);
  }
  return str;
}

// Deterministic Kuwaiti/tabular Hijri conversion fallback if ICU lacks islamic-umalqura
function gregorianToTabularHijri(year: number, month: number, day: number): {
  year: number;
  month: number;
  day: number;
} {
  let m = month;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10) {
      b = 0;
      if (day > 4) b = -10;
    }
  }
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;

  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z = z - 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const iy = 30 * cyc + j;
  z = z - Math.floor(j * iyear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = z - Math.floor(29.5001 * im - 29);

  return { year: iy, month: im, day: Math.max(1, Math.min(30, id)) };
}

export function getHijriForDateKey(
  dateKey: string,
  hijriAdjustment = 0,
  language: Language = 'en'
): HijriDateInfo {
  const adjustedKey = addDaysToDateKey(dateKey, hijriAdjustment);
  const [y, m, d] = adjustedKey.split('-').map((n) => parseInt(n, 10));
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  let hYear = 0;
  let hMonth = 0;
  let hDay = 0;

  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const resolved = fmt.resolvedOptions().calendar || '';
    if (resolved.startsWith('islamic')) {
      const parts = fmt.formatToParts(utcDate);
      const yStr = parts.find((p) => p.type === 'year')?.value;
      const mStr = parts.find((p) => p.type === 'month')?.value;
      const dStr = parts.find((p) => p.type === 'day')?.value;
      const py = yStr ? parseInt(yStr, 10) : NaN;
      const pm = mStr ? parseInt(mStr, 10) : NaN;
      const pd = dStr ? parseInt(dStr, 10) : NaN;
      if (
        !Number.isNaN(py) &&
        !Number.isNaN(pm) &&
        !Number.isNaN(pd) &&
        pm >= 1 &&
        pm <= 12 &&
        pd >= 1 &&
        pd <= 30 &&
        py >= 1300
      ) {
        hYear = py;
        hMonth = pm;
        hDay = pd;
      }
    }
  } catch {
    // Use deterministic fallback below
  }

  if (hYear === 0) {
    const fallback = gregorianToTabularHijri(y, m, d);
    hYear = fallback.year;
    hMonth = fallback.month;
    hDay = fallback.day;
  }

  const idx = Math.max(0, Math.min(11, hMonth - 1));
  const monthNameEn = HIJRI_MONTHS_EN[idx];
  const monthNameBn = HIJRI_MONTHS_BN[idx];
  const monthNameAr = HIJRI_MONTHS_AR[idx];

  let formattedDate: string;
  if (language === 'bn') {
    formattedDate = `${localizeDigits(hDay, 'bn')} ${monthNameBn}, ${localizeDigits(hYear, 'bn')} হিজরি`;
  } else if (language === 'ar') {
    formattedDate = `${localizeDigits(hDay, 'ar')} ${monthNameAr} ${localizeDigits(hYear, 'ar')} هـ`;
  } else {
    formattedDate = `${hDay} ${monthNameEn} ${hYear} AH`;
  }

  return {
    day: hDay,
    month: hMonth,
    year: hYear,
    monthNameEn,
    monthNameBn,
    monthNameAr,
    formattedDate,
  };
}

export function getIslamicDateBundle(
  dateKey: string,
  hijriAdjustment: number,
  language: Language
): IslamicDateBundle {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const locale =
    language === 'bn' ? 'bn-BD' : language === 'ar' ? 'ar-SA' : 'en-US';

  const weekdayLabel = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    weekday: 'long',
  }).format(utcDate);

  const gregorianFormatted = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(utcDate);

  return {
    dateKey,
    weekdayLabel,
    gregorianFormatted,
    hijri: getHijriForDateKey(dateKey, hijriAdjustment, language),
  };
}

export function findNextRamadanStart(
  fromDateKey: string,
  hijriAdjustment: number,
  language: Language
): { startDateKey: string; daysRemaining: number; hijriYear: number } | null {
  const todayHijri = getHijriForDateKey(fromDateKey, hijriAdjustment, language);
  if (todayHijri.month === 9) {
    return {
      startDateKey: fromDateKey,
      daysRemaining: 0,
      hijriYear: todayHijri.year,
    };
  }

  for (let offset = 1; offset <= 365; offset++) {
    const candidateKey = addDaysToDateKey(fromDateKey, offset);
    const h = getHijriForDateKey(candidateKey, hijriAdjustment, language);
    if (h.month === 9 && h.day === 1) {
      return {
        startDateKey: candidateKey,
        daysRemaining: offset,
        hijriYear: h.year,
      };
    }
  }
  return null;
}
