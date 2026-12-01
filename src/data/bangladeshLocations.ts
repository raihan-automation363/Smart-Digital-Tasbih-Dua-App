import { BangladeshDivision, PrayerLocation } from '../types';

export const BANGLADESH_DIVISIONS: BangladeshDivision[] = [
  { id: 'dhaka', nameEn: 'Dhaka', nameBn: 'ঢাকা', nameAr: 'دكا' },
  { id: 'chattogram', nameEn: 'Chattogram', nameBn: 'চট্টগ্রাম', nameAr: 'شيتاغونغ' },
  { id: 'rajshahi', nameEn: 'Rajshahi', nameBn: 'রাজশাহী', nameAr: 'راجشاهي' },
  { id: 'khulna', nameEn: 'Khulna', nameBn: 'খুলনা', nameAr: 'خولنا' },
  { id: 'barishal', nameEn: 'Barishal', nameBn: 'বরিশাল', nameAr: 'باريسال' },
  { id: 'sylhet', nameEn: 'Sylhet', nameBn: 'সিলেট', nameAr: 'سيلهيت' },
  { id: 'rangpur', nameEn: 'Rangpur', nameBn: 'রংপুর', nameAr: 'رانغبور' },
  { id: 'mymensingh', nameEn: 'Mymensingh', nameBn: 'ময়মনসিংহ', nameAr: 'ميمينسينغ' },
];

interface DistrictSeed {
  id: string;
  divisionId: string;
  cityEn: string;
  cityBn: string;
  cityAr: string;
  latitude: number;
  longitude: number;
}

const DISTRICT_SEEDS: DistrictSeed[] = [
  // 1. Dhaka Division (13 districts)
  { id: 'bd-dhaka', divisionId: 'dhaka', cityEn: 'Dhaka', cityBn: 'ঢাকা', cityAr: 'دكا', latitude: 23.8103, longitude: 90.4125 },
  { id: 'bd-faridpur', divisionId: 'dhaka', cityEn: 'Faridpur', cityBn: 'ফরিদপুর', cityAr: 'فريدبور', latitude: 23.607, longitude: 89.8429 },
  { id: 'bd-gazipur', divisionId: 'dhaka', cityEn: 'Gazipur', cityBn: 'গাজীপুর', cityAr: 'غازيبور', latitude: 23.9999, longitude: 90.4203 },
  { id: 'bd-gopalganj', divisionId: 'dhaka', cityEn: 'Gopalganj', cityBn: 'গোপালগঞ্জ', cityAr: 'غوبالغانج', latitude: 23.0051, longitude: 89.8266 },
  { id: 'bd-kishoreganj', divisionId: 'dhaka', cityEn: 'Kishoreganj', cityBn: 'কিশোরগঞ্জ', cityAr: 'كيشوريغانج', latitude: 24.4449, longitude: 90.7766 },
  { id: 'bd-madaripur', divisionId: 'dhaka', cityEn: 'Madaripur', cityBn: 'মাদারীপুর', cityAr: 'ماداريبور', latitude: 23.1641, longitude: 90.1897 },
  { id: 'bd-manikganj', divisionId: 'dhaka', cityEn: 'Manikganj', cityBn: 'মানিকগঞ্জ', cityAr: 'مانيكغانج', latitude: 23.8617, longitude: 90.0003 },
  { id: 'bd-munshiganj', divisionId: 'dhaka', cityEn: 'Munshiganj', cityBn: 'মুন্সিগঞ্জ', cityAr: 'مونشيغانج', latitude: 23.5422, longitude: 90.5305 },
  { id: 'bd-narayanganj', divisionId: 'dhaka', cityEn: 'Narayanganj', cityBn: 'নারায়ণগঞ্জ', cityAr: 'نارايانغانج', latitude: 23.6238, longitude: 90.5 },
  { id: 'bd-narsingdi', divisionId: 'dhaka', cityEn: 'Narsingdi', cityBn: 'নরসিংদী', cityAr: 'نارسينغدي', latitude: 23.9322, longitude: 90.7154 },
  { id: 'bd-rajbari', divisionId: 'dhaka', cityEn: 'Rajbari', cityBn: 'রাজবাড়ী', cityAr: 'راجباري', latitude: 23.7574, longitude: 89.6445 },
  { id: 'bd-shariatpur', divisionId: 'dhaka', cityEn: 'Shariatpur', cityBn: 'শরীয়তপুর', cityAr: 'شرياتبور', latitude: 23.2423, longitude: 90.4348 },
  { id: 'bd-tangail', divisionId: 'dhaka', cityEn: 'Tangail', cityBn: 'টাঙ্গাইল', cityAr: 'تانغايل', latitude: 24.2513, longitude: 89.9167 },

  // 2. Chattogram Division (11 districts)
  { id: 'bd-chattogram', divisionId: 'chattogram', cityEn: 'Chattogram', cityBn: 'চট্টগ্রাম', cityAr: 'شيتاغونغ', latitude: 22.3569, longitude: 91.7832 },
  { id: 'bd-bandarban', divisionId: 'chattogram', cityEn: 'Bandarban', cityBn: 'বান্দরবান', cityAr: 'بندربان', latitude: 22.1953, longitude: 92.2184 },
  { id: 'bd-brahmanbaria', divisionId: 'chattogram', cityEn: 'Brahmanbaria', cityBn: 'ব্রাহ্মণবাড়িয়া', cityAr: 'براهمانباريا', latitude: 23.9571, longitude: 91.1119 },
  { id: 'bd-chandpur', divisionId: 'chattogram', cityEn: 'Chandpur', cityBn: 'চাঁদপুর', cityAr: 'تشاندبور', latitude: 23.2333, longitude: 90.6713 },
  { id: 'bd-coxsbazar', divisionId: 'chattogram', cityEn: "Cox's Bazar", cityBn: 'কক্সবাজার', cityAr: 'كوكس بازار', latitude: 21.4272, longitude: 92.0058 },
  { id: 'bd-cumilla', divisionId: 'chattogram', cityEn: 'Cumilla', cityBn: 'কুমিল্লা', cityAr: 'كوميلا', latitude: 23.4607, longitude: 91.1809 },
  { id: 'bd-feni', divisionId: 'chattogram', cityEn: 'Feni', cityBn: 'ফেনী', cityAr: 'فيني', latitude: 23.0159, longitude: 91.3976 },
  { id: 'bd-khagrachhari', divisionId: 'chattogram', cityEn: 'Khagrachhari', cityBn: 'খাগড়াছড়ি', cityAr: 'خاغراتشاري', latitude: 23.1193, longitude: 91.9847 },
  { id: 'bd-lakshmipur', divisionId: 'chattogram', cityEn: 'Lakshmipur', cityBn: 'লক্ষ্মীপুর', cityAr: 'لاكشميبور', latitude: 22.9425, longitude: 90.8412 },
  { id: 'bd-noakhali', divisionId: 'chattogram', cityEn: 'Noakhali', cityBn: 'নোয়াখালী', cityAr: 'نواخالي', latitude: 22.8696, longitude: 91.0994 },
  { id: 'bd-rangamati', divisionId: 'chattogram', cityEn: 'Rangamati', cityBn: 'রাঙ্গামাটি', cityAr: 'رانغاماتي', latitude: 22.6533, longitude: 92.1789 },

  // 3. Rajshahi Division (8 districts)
  { id: 'bd-rajshahi', divisionId: 'rajshahi', cityEn: 'Rajshahi', cityBn: 'রাজশাহী', cityAr: 'راجشاهي', latitude: 24.3745, longitude: 88.6042 },
  { id: 'bd-bogura', divisionId: 'rajshahi', cityEn: 'Bogura', cityBn: 'বগুড়া', cityAr: 'بوغورا', latitude: 24.8465, longitude: 89.3773 },
  { id: 'bd-chapainawabganj', divisionId: 'rajshahi', cityEn: 'Chapainawabganj', cityBn: 'চাঁপাইনবাবগঞ্জ', cityAr: 'تشاباينوابغانج', latitude: 24.5965, longitude: 88.2775 },
  { id: 'bd-joypurhat', divisionId: 'rajshahi', cityEn: 'Joypurhat', cityBn: 'জয়পুরহাট', cityAr: 'جويبورهات', latitude: 25.0968, longitude: 89.0227 },
  { id: 'bd-naogaon', divisionId: 'rajshahi', cityEn: 'Naogaon', cityBn: 'নওগাঁ', cityAr: 'ناوغان', latitude: 24.7936, longitude: 88.9318 },
  { id: 'bd-natore', divisionId: 'rajshahi', cityEn: 'Natore', cityBn: 'নাটোর', cityAr: 'ناتور', latitude: 24.4206, longitude: 89.0003 },
  { id: 'bd-pabna', divisionId: 'rajshahi', cityEn: 'Pabna', cityBn: 'পাবনা', cityAr: 'بابنا', latitude: 24.0064, longitude: 89.2372 },
  { id: 'bd-sirajganj', divisionId: 'rajshahi', cityEn: 'Sirajganj', cityBn: 'সিরাজগঞ্জ', cityAr: 'سيراجغانج', latitude: 24.4534, longitude: 89.7007 },

  // 4. Khulna Division (10 districts)
  { id: 'bd-khulna', divisionId: 'khulna', cityEn: 'Khulna', cityBn: 'খুলনা', cityAr: 'خولنا', latitude: 22.8456, longitude: 89.5403 },
  { id: 'bd-bagerhat', divisionId: 'khulna', cityEn: 'Bagerhat', cityBn: 'বাগেরহাট', cityAr: 'باغيرهات', latitude: 22.6516, longitude: 89.7859 },
  { id: 'bd-chuadanga', divisionId: 'khulna', cityEn: 'Chuadanga', cityBn: 'চুয়াডাঙ্গা', cityAr: 'تشوادانغا', latitude: 23.6402, longitude: 88.8418 },
  { id: 'bd-jashore', divisionId: 'khulna', cityEn: 'Jashore', cityBn: 'যশোর', cityAr: 'جاشور', latitude: 23.1664, longitude: 89.2081 },
  { id: 'bd-jhenaidah', divisionId: 'khulna', cityEn: 'Jhenaidah', cityBn: 'ঝিনাইদহ', cityAr: 'جينايداه', latitude: 23.5448, longitude: 89.1539 },
  { id: 'bd-kushtia', divisionId: 'khulna', cityEn: 'Kushtia', cityBn: 'কুষ্টিয়া', cityAr: 'كوشتيا', latitude: 23.9013, longitude: 89.1205 },
  { id: 'bd-magura', divisionId: 'khulna', cityEn: 'Magura', cityBn: 'মাগুরা', cityAr: 'ماغورا', latitude: 23.4873, longitude: 89.4199 },
  { id: 'bd-meherpur', divisionId: 'khulna', cityEn: 'Meherpur', cityBn: 'মেহেরপুর', cityAr: 'ميهربور', latitude: 23.7622, longitude: 88.6318 },
  { id: 'bd-narail', divisionId: 'khulna', cityEn: 'Narail', cityBn: 'নড়াইল', cityAr: 'نارايل', latitude: 23.1725, longitude: 89.5127 },
  { id: 'bd-satkhira', divisionId: 'khulna', cityEn: 'Satkhira', cityBn: 'সাতক্ষীরা', cityAr: 'ساتخيرا', latitude: 22.7185, longitude: 89.0705 },

  // 5. Barishal Division (6 districts)
  { id: 'bd-barishal', divisionId: 'barishal', cityEn: 'Barishal', cityBn: 'বরিশাল', cityAr: 'باريسال', latitude: 22.701, longitude: 90.3535 },
  { id: 'bd-barguna', divisionId: 'barishal', cityEn: 'Barguna', cityBn: 'বরগুনা', cityAr: 'بارغونا', latitude: 22.1592, longitude: 90.1256 },
  { id: 'bd-bhola', divisionId: 'barishal', cityEn: 'Bhola', cityBn: 'ভোলা', cityAr: 'بولا', latitude: 22.6859, longitude: 90.6482 },
  { id: 'bd-jhalokathi', divisionId: 'barishal', cityEn: 'Jhalokathi', cityBn: 'ঝালকাঠি', cityAr: 'جالوكاثي', latitude: 22.6406, longitude: 90.1987 },
  { id: 'bd-patuakhali', divisionId: 'barishal', cityEn: 'Patuakhali', cityBn: 'পটুয়াখালী', cityAr: 'باتواخالي', latitude: 22.3596, longitude: 90.3299 },
  { id: 'bd-pirojpur', divisionId: 'barishal', cityEn: 'Pirojpur', cityBn: 'পিরোজপুর', cityAr: 'بيروجبور', latitude: 22.5841, longitude: 89.972 },

  // 6. Sylhet Division (4 districts)
  { id: 'bd-sylhet', divisionId: 'sylhet', cityEn: 'Sylhet', cityBn: 'সিলেট', cityAr: 'سيلهيت', latitude: 24.8949, longitude: 91.8687 },
  { id: 'bd-habiganj', divisionId: 'sylhet', cityEn: 'Habiganj', cityBn: 'হবিগঞ্জ', cityAr: 'هابيغانج', latitude: 24.3749, longitude: 91.4155 },
  { id: 'bd-moulvibazar', divisionId: 'sylhet', cityEn: 'Moulvibazar', cityBn: 'মৌলভীবাজার', cityAr: 'مولفيبازار', latitude: 24.4829, longitude: 91.7774 },
  { id: 'bd-sunamganj', divisionId: 'sylhet', cityEn: 'Sunamganj', cityBn: 'সুনামগঞ্জ', cityAr: 'سونامغانج', latitude: 25.0658, longitude: 91.395 },

  // 7. Rangpur Division (8 districts)
  { id: 'bd-rangpur', divisionId: 'rangpur', cityEn: 'Rangpur', cityBn: 'রংপুর', cityAr: 'رانغبور', latitude: 25.7439, longitude: 89.2752 },
  { id: 'bd-dinajpur', divisionId: 'rangpur', cityEn: 'Dinajpur', cityBn: 'দিনাজপুর', cityAr: 'ديناجبور', latitude: 25.6279, longitude: 88.6332 },
  { id: 'bd-gaibandha', divisionId: 'rangpur', cityEn: 'Gaibandha', cityBn: 'গাইবান্ধা', cityAr: 'غايباندا', latitude: 25.3288, longitude: 89.5281 },
  { id: 'bd-kurigram', divisionId: 'rangpur', cityEn: 'Kurigram', cityBn: 'কুড়িগ্রাম', cityAr: 'كوريغرام', latitude: 25.8054, longitude: 89.6362 },
  { id: 'bd-lalmonirhat', divisionId: 'rangpur', cityEn: 'Lalmonirhat', cityBn: 'লালমনিরহাট', cityAr: 'لالمونيرهات', latitude: 25.9923, longitude: 89.2847 },
  { id: 'bd-nilphamari', divisionId: 'rangpur', cityEn: 'Nilphamari', cityBn: 'নীলফামারী', cityAr: 'نيلفاماري', latitude: 25.9318, longitude: 88.856 },
  { id: 'bd-panchagarh', divisionId: 'rangpur', cityEn: 'Panchagarh', cityBn: 'পঞ্চগড়', cityAr: 'بانتشاغار', latitude: 26.3411, longitude: 88.5542 },
  { id: 'bd-thakurgaon', divisionId: 'rangpur', cityEn: 'Thakurgaon', cityBn: 'ঠাকুরগাঁও', cityAr: 'ثاكورغاون', latitude: 26.0337, longitude: 88.4617 },

  // 8. Mymensingh Division (4 districts)
  { id: 'bd-mymensingh', divisionId: 'mymensingh', cityEn: 'Mymensingh', cityBn: 'ময়মনসিংহ', cityAr: 'ميمينسينغ', latitude: 24.7471, longitude: 90.4203 },
  { id: 'bd-jamalpur', divisionId: 'mymensingh', cityEn: 'Jamalpur', cityBn: 'জামালপুর', cityAr: 'جامالبور', latitude: 24.9375, longitude: 89.9378 },
  { id: 'bd-netrokona', divisionId: 'mymensingh', cityEn: 'Netrokona', cityBn: 'নেত্রকোণা', cityAr: 'نيتروكونا', latitude: 24.8703, longitude: 90.7279 },
  { id: 'bd-sherpur', divisionId: 'mymensingh', cityEn: 'Sherpur', cityBn: 'শেরপুর', cityAr: 'شيربور', latitude: 25.0205, longitude: 90.0153 },
];

const DIVISION_MAP = new Map<string, BangladeshDivision>(
  BANGLADESH_DIVISIONS.map((div) => [div.id, div])
);

export const BANGLADESH_DISTRICTS: PrayerLocation[] = DISTRICT_SEEDS.map((d) => {
  const div = DIVISION_MAP.get(d.divisionId)!;
  return {
    id: d.id,
    countryCode: 'BD',
    countryEn: 'Bangladesh',
    countryBn: 'বাংলাদেশ',
    countryAr: 'بنغلاديش',
    cityEn: d.cityEn,
    cityBn: d.cityBn,
    cityAr: d.cityAr,
    divisionId: div.id,
    divisionEn: div.nameEn,
    divisionBn: div.nameBn,
    divisionAr: div.nameAr,
    latitude: d.latitude,
    longitude: d.longitude,
    timezone: 'Asia/Dhaka',
  };
});

export const DEFAULT_DHAKA_LOCATION: PrayerLocation = BANGLADESH_DISTRICTS[0];
