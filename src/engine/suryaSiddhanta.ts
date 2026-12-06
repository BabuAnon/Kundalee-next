/**
 * Classical Surya Siddhanta Astronomical Engine (v0.2)
 * Pure deterministic TypeScript implementation (Zero external APIs).
 *
 * References:
 * - Surya Siddhanta (Chapters 1, 2, and 3; Rev. Ebenezer Burgess translation)
 * - Ch. 2 v. 46 Bhujantara Correction (Solar Manda Equation of Time)
 * - Ch. 2 vv. 60-63 Declination (Kranti) & Ascensional Difference (Charaphala) Sunrise/Sunset
 * - Makaranda Sarini / Ganesha Daivajna Bija Corrections
 * - Sripati Paddhati Bhava Chalita Cusps (Trisected Quadrants & Sandhis)
 * - Traditional Lanka / Ujjain Meridian (75° 46' E) Kaliyuga Epoch
 */

export type PlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type CalculationPreset = 'classical' | 'makaranda' | 'vinayjha';

export interface BirthInput {
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  utcOffset: number; // hours, e.g. 5.5 for IST
  latitude: number; // decimal degrees (+N, -S)
  longitude: number; // decimal degrees (+E, -W)
  locationName: string;
}

export interface BhaganaBijaConfig {
  sun: number;
  moon: number;
  mars: number;
  mercury: number; // Shighrochcha
  jupiter: number;
  venus: number; // Shighrochcha
  saturn: number;
  moonApogee: number;
  rahu: number; // Signed adjustment to -232,238
}

export interface AyanamshaConfig {
  zeroKaliYear: number; // Default 3600 (499 CE / Shaka 421)
  maxAmplitudeDeg: number; // Default 27°
  cyclesPerMahayuga: number; // Default 600 (54"/year)
  manualOffsetArcmin: number; // Fine-tuning offset in arcminutes
  obliquityDeg: number; // Default 24.0° (Surya Siddhanta Ch. 2 v. 28)
}

export interface SuryaSiddhantaConfig {
  preset: CalculationPreset;
  /** Ch. 2 v. 46 Bhujantara correction (Sun's Manda equation of time applied to planetary mean motions) */
  applyBhujantara: boolean;
  bhaganaBija: BhaganaBijaConfig;
  arcminOffsets: BhaganaBijaConfig;
  ayanamsha: AyanamshaConfig;
}

export interface PlanetPosition {
  id: PlanetId;
  abbr: string;
  sanskritName: string;
  meanLongitude: number; // Madhyama Graha (0-360°)
  longitude: number; // Spashta Graha (0-360° Sidereal)
  signIndex: number; // 0 = Aries .. 11 = Pisces
  signName: string;
  signSanskrit: string;
  degreeInSign: number; // 0-30°
  dailyMotion: number; // degrees per civil day
  isRetrograde: boolean; // Vakri
  nakshatraIndex: number; // 0-26
  nakshatraName: string;
  nakshatraLord: PlanetId;
  pada: number; // 1-4
  bhavaHouse: number; // 1-12 Sripati Bhava Chalita house
}

export interface SripatiBhavaCusp {
  house: number; // 1-12
  start: number; // Purva Sandhi (0-360° Sidereal)
  cusp: number; // Bhava Madhya (0-360° Sidereal)
  end: number; // Uttara Sandhi (0-360° Sidereal)
  signIndex: number;
  signName: string;
  degreeInSign: number;
}

export interface SolarEventsInfo {
  sunriseJDUT: number;
  sunsetJDUT: number;
  sunriseLocalTime: string; // HH:MM:SS
  sunsetLocalTime: string; // HH:MM:SS
  sunriseClockHours: number;
  sunsetClockHours: number;
  sunDeclinationDeg: number; // Kranti
  charaphalaMinutes: number; // Ascensional difference in minutes of time
  dayDurationHours: number;
  isBeforeSunrise: boolean;
}

export interface SpecialLagnaPoint {
  id: 'Gulika' | 'Pranapada';
  name: string;
  sanskritName: string;
  longitude: number;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  degreeInSign: number;
  nakshatraName: string;
  pada: number;
  rashiHouse: number;
  bhavaHouse: number;
  detailNote: string;
}

export interface ChartCalculationResult {
  input: BirthInput;
  config: SuryaSiddhantaConfig;
  julianDayUT: number;
  ahargana: number; // Civil days elapsed since Kaliyuga Epoch at Lanka
  kaliyugaYear: number;
  ayanamsha: number; // Sidereal-tropical offset in degrees
  obliquity: number;
  bhujantaraMinutes: number; // Applied Ch. 2 v. 46 solar equation of time in minutes (0 if disabled)
  deshantaraMinutes: number; // Longitudinal time diff from Ujjain (75°46'E)
  localMeanTimeHours: number;
  ramcTropical: number;
  ascendant: {
    longitude: number;
    signIndex: number;
    signName: string;
    signSanskrit: string;
    degreeInSign: number;
    nakshatraIndex: number;
    nakshatraName: string;
    pada: number;
  };
  mcLongitude: number; // Dashama Bhava (10th Cusp / Midheaven) Sidereal
  bhavaCusps: SripatiBhavaCusp[];
  solarEvents: SolarEventsInfo;
  specialLagnas: {
    gulika: SpecialLagnaPoint;
    pranapada: SpecialLagnaPoint;
  };
  planets: PlanetPosition[];
  panchanga: {
    tithiNumber: number; // 1-30
    tithiName: string;
    paksha: 'Shukla' | 'Krishna';
    tithiProgress: number; // 0-1
    yogaNumber: number; // 1-27
    yogaName: string;
    karanaNumber: number; // 1-60 (half-tithis)
    karanaName: string;
    ishtakalaGhatis: number;
    ishtakalaPalas: number;
    ishtakalaTotalGhatis: number;
    ishtakalaFormatted: string;
    vara: string;
    varaSanskrit: string;
    isPreSunriseVara: boolean;
    moonNakshatra: string;
    moonPada: number;
  };
}

// ---------------------------------------------------------------------------
// Fundamental Classical Surya Siddhanta Constants
// ---------------------------------------------------------------------------

/** Civil days in one Mahayuga (4,320,000 solar years) */
export const MAHAYUGA_CIVIL_DAYS = 1577917828;

/** Solar years in one Mahayuga */
export const MAHAYUGA_SOLAR_YEARS = 4320000;

/** Exact Surya Siddhanta sidereal solar year length in civil days (365.258756481...) */
export const SIDEREAL_SOLAR_YEAR_DAYS = MAHAYUGA_CIVIL_DAYS / MAHAYUGA_SOLAR_YEARS;

/** Lanka / Ujjain Prime Meridian: 75° 46' E */
export const LANKA_LONGITUDE_DEG = 75 + 46 / 60;

/**
 * Kaliyuga Epoch: Friday, February 18, 3102 BCE (Julian Calendar),
 * 00:00:00 Local Mean Time at Lanka / Ujjain Meridian (75° 46' E).
 */
export const KALIYUGA_EPOCH_JD_UT = 588465.5 - LANKA_LONGITUDE_DEG / 360;

/** Classical Bhaganas (Revolutions per Mahayuga) — Surya Siddhanta Ch. 1 */
export const CLASSICAL_BHAGANAS = {
  sun: 4320000,
  moon: 57753336,
  mars: 2296832,
  mercury: 17937060, // Shighrochcha
  jupiter: 364220,
  venus: 7022376, // Shighrochcha
  saturn: 146568,
  moonApogee: 488203, // Chandrochcha
  rahu: -232238, // Retrograde node
} as const;

const EPOCH_OFFSET_DEG = {
  moonApogee: 90.0,
  rahu: 180.0,
} as const;

const KALPA_ELAPSED_MAHAYUGAS_AT_KALI = 452.75;

const MANDOCCA_REVS_PER_KALPA = {
  sun: 387,
  mars: 204,
  mercury: 368,
  jupiter: 900,
  venus: 535,
  saturn: 39,
} as const;

const MANDA_EPICYCLE: Record<
  'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn',
  [number, number]
> = {
  sun: [14.0, 13 + 40 / 60],
  moon: [32.0, 31 + 40 / 60],
  mars: [75.0, 72.0],
  mercury: [30.0, 28.0],
  jupiter: [33.0, 32.0],
  venus: [12.0, 11.0],
  saturn: [49.0, 48.0],
};

const SHIGHRA_EPICYCLE: Record<
  'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn',
  [number, number]
> = {
  mars: [235.0, 232.0],
  mercury: [133.0, 132.0],
  jupiter: [70.0, 72.0],
  venus: [262.0, 260.0],
  saturn: [39.0, 40.0],
};

export const ZERO_BIJA: BhaganaBijaConfig = {
  sun: 0,
  moon: 0,
  mars: 0,
  mercury: 0,
  jupiter: 0,
  venus: 0,
  saturn: 0,
  moonApogee: 0,
  rahu: 0,
};

export const MAKARANDA_BIJA: BhaganaBijaConfig = {
  sun: 0,
  moon: -1,
  mars: 0,
  mercury: 16,
  jupiter: -8,
  venus: -12,
  saturn: 12,
  moonApogee: -4,
  rahu: -4,
};

/**
 * Vinay Jha's Kundalee (kundlee.dll) preset (v0.5.1):
 * Uses pure classical Surya Siddhanta Bhaganas (ZERO_BIJA) with exact Kalpa-scale Bija,
 * full Equation of Time (subEqOT), and kundlee.dll Manda/Shighra equations.
 * Any non-zero bhaganaBija / arcminOffsets entered in Bija Inspector remain live-applied on top.
 */
export const VINAY_JHA_BIJA: BhaganaBijaConfig = {
  ...ZERO_BIJA,
};

export const VINAY_JHA_AYANAMSHA_OFFSET_ARCMIN = 0;

export const PRESET_LABELS: Record<CalculationPreset, string> = {
  classical: 'Classical Surya Siddhanta',
  makaranda: 'Surya Siddhanta + Makaranda Bija',
  vinayjha: 'Vinay Jha (Kundalee)',
};

export const DEFAULT_AYANAMSHA_CONFIG: AyanamshaConfig = {
  zeroKaliYear: 3600, // 499 CE / Shaka 421
  maxAmplitudeDeg: 27.0,
  cyclesPerMahayuga: 600, // 54"/year
  manualOffsetArcmin: 0,
  obliquityDeg: 24.0,
};

export function createPresetConfig(preset: CalculationPreset): SuryaSiddhantaConfig {
  const bhaganaBija =
    preset === 'vinayjha'
      ? { ...VINAY_JHA_BIJA }
      : preset === 'makaranda'
        ? { ...MAKARANDA_BIJA }
        : { ...ZERO_BIJA };

  return {
    preset,
    applyBhujantara: preset === 'makaranda' || preset === 'vinayjha',
    bhaganaBija,
    arcminOffsets: { ...ZERO_BIJA },
    ayanamsha: {
      ...DEFAULT_AYANAMSHA_CONFIG,
      manualOffsetArcmin:
        preset === 'vinayjha' ? VINAY_JHA_AYANAMSHA_OFFSET_ARCMIN : 0,
    },
  };
}

// ---------------------------------------------------------------------------
// Classical Zodiac, Nakshatra, Tithi, and Planet Metadata
// ---------------------------------------------------------------------------

export const RASHI_NAMES = [
  { en: 'Aries', sa: 'Mesha', abbr: 'Ar' },
  { en: 'Taurus', sa: 'Vrishabha', abbr: 'Ta' },
  { en: 'Gemini', sa: 'Mithuna', abbr: 'Ge' },
  { en: 'Cancer', sa: 'Karka', abbr: 'Cn' },
  { en: 'Leo', sa: 'Simha', abbr: 'Le' },
  { en: 'Virgo', sa: 'Kanya', abbr: 'Vi' },
  { en: 'Libra', sa: 'Tula', abbr: 'Li' },
  { en: 'Scorpio', sa: 'Vrishchika', abbr: 'Sc' },
  { en: 'Sagittarius', sa: 'Dhanu', abbr: 'Sg' },
  { en: 'Capricorn', sa: 'Makara', abbr: 'Cp' },
  { en: 'Aquarius', sa: 'Kumbha', abbr: 'Aq' },
  { en: 'Pisces', sa: 'Meena', abbr: 'Pi' },
] as const;

export const NAKSHATRA_LIST: ReadonlyArray<{ name: string; lord: PlanetId }> = [
  { name: 'Ashwini', lord: 'Ketu' },
  { name: 'Bharani', lord: 'Venus' },
  { name: 'Krittika', lord: 'Sun' },
  { name: 'Rohini', lord: 'Moon' },
  { name: 'Mrigashirsha', lord: 'Mars' },
  { name: 'Ardra', lord: 'Rahu' },
  { name: 'Punarvasu', lord: 'Jupiter' },
  { name: 'Pushya', lord: 'Saturn' },
  { name: 'Ashlesha', lord: 'Mercury' },
  { name: 'Magha', lord: 'Ketu' },
  { name: 'Purva Phalguni', lord: 'Venus' },
  { name: 'Uttara Phalguni', lord: 'Sun' },
  { name: 'Hasta', lord: 'Moon' },
  { name: 'Chitra', lord: 'Mars' },
  { name: 'Swati', lord: 'Rahu' },
  { name: 'Vishakha', lord: 'Jupiter' },
  { name: 'Anuradha', lord: 'Saturn' },
  { name: 'Jyeshtha', lord: 'Mercury' },
  { name: 'Mula', lord: 'Ketu' },
  { name: 'Purva Ashadha', lord: 'Venus' },
  { name: 'Uttara Ashadha', lord: 'Sun' },
  { name: 'Shravana', lord: 'Moon' },
  { name: 'Dhanishtha', lord: 'Mars' },
  { name: 'Shatabhisha', lord: 'Rahu' },
  { name: 'Purva Bhadrapada', lord: 'Jupiter' },
  { name: 'Uttara Bhadrapada', lord: 'Saturn' },
  { name: 'Revati', lord: 'Mercury' },
];

const TITHI_NAMES = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima',
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasya',
] as const;

const VARA_NAMES = [
  { en: 'Monday', sa: 'Somavara' },
  { en: 'Tuesday', sa: 'Mangalavara' },
  { en: 'Wednesday', sa: 'Budhavara' },
  { en: 'Thursday', sa: 'Guruvara' },
  { en: 'Friday', sa: 'Shukravara' },
  { en: 'Saturday', sa: 'Shanivara' },
  { en: 'Sunday', sa: 'Ravivara' },
] as const;

export const YOGA_NAMES = [
  'Vishkambha',
  'Priti',
  'Ayushman',
  'Saubhagya',
  'Shobhana',
  'Atiganda',
  'Sukarma',
  'Dhriti',
  'Shula',
  'Ganda',
  'Vriddhi',
  'Dhruva',
  'Vyaghata',
  'Harshana',
  'Vajra',
  'Siddhi',
  'Vyatipata',
  'Variyan',
  'Parigha',
  'Shiva',
  'Siddha',
  'Sadhya',
  'Shubha',
  'Shukla',
  'Brahma',
  'Indra',
  'Vaidhriti',
] as const;

const MOVABLE_KARANAS = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Gara',
  'Vanija',
  'Vishti',
] as const;

function getKaranaName(halfTithiIndex: number): string {
  const idx = positiveMod(halfTithiIndex, 60);
  if (idx === 0) return 'Kimstughna';
  if (idx <= 56) return MOVABLE_KARANAS[(idx - 1) % 7];
  if (idx === 57) return 'Shakuni';
  if (idx === 58) return 'Chatushpada';
  return 'Naga';
}

/**
 * Classical BPHS Saturn Yamardha (1-indexed out of 8 day/night segments)
 * ordered by varaIndex (0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun).
 */
const GULIKA_DAY_YAMARDHA: ReadonlyArray<number> = [6, 5, 4, 3, 2, 1, 7];
const GULIKA_NIGHT_YAMARDHA: ReadonlyArray<number> = [2, 1, 7, 6, 5, 4, 3];

export const PLANET_META: Record<PlanetId, { abbr: string; sanskrit: string }> = {
  Sun: { abbr: 'Su', sanskrit: 'Surya' },
  Moon: { abbr: 'Mo', sanskrit: 'Chandra' },
  Mars: { abbr: 'Ma', sanskrit: 'Mangala' },
  Mercury: { abbr: 'Me', sanskrit: 'Budha' },
  Jupiter: { abbr: 'Ju', sanskrit: 'Guru' },
  Venus: { abbr: 'Ve', sanskrit: 'Shukra' },
  Saturn: { abbr: 'Sa', sanskrit: 'Shani' },
  Rahu: { abbr: 'Ra', sanskrit: 'Rahu' },
  Ketu: { abbr: 'Ke', sanskrit: 'Ketu' },
};

// ---------------------------------------------------------------------------
// Angular & Formatting Utilities
// ---------------------------------------------------------------------------

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function normalize360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function positiveMod(val: number, mod: number): number {
  const m = val % mod;
  return m < 0 ? m + mod : m;
}

export function shortestAngleDiff(a: number, b: number): number {
  let d = normalize360(a - b);
  if (d >= 180) d -= 360;
  return d;
}

export function formatDMS(deg: number, showSign = false): string {
  const isNeg = deg < 0;
  const abs = Math.abs(deg);
  let totalSeconds = Math.round(abs * 3600);
  const d = Math.floor(totalSeconds / 3600);
  totalSeconds -= d * 3600;
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds - m * 60;
  const prefix = isNeg ? '-' : showSign ? '+' : '';
  return `${prefix}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

export function formatDM(deg: number): string {
  const abs = Math.abs(deg);
  let totalMinutes = Math.round(abs * 60);
  const d = Math.floor(totalMinutes / 60) % 30;
  const m = totalMinutes % 60;
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'`;
}

export function formatClockHours(hours: number): string {
  const norm = positiveMod(hours, 24);
  let totalSeconds = Math.round(norm * 3600);
  if (totalSeconds >= 86400) totalSeconds = 0;
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Julian Day & Ahargana Calculations
// ---------------------------------------------------------------------------

export function dateToJulianDayUT(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  utcOffsetHours: number
): number {
  const decimalDayUT = day + (hour + minute / 60 + second / 3600 - utcOffsetHours) / 24;

  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }

  const isGregorian =
    year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)));

  let B = 0;
  if (isGregorian) {
    const A = Math.floor(y / 100);
    B = 2 - A + Math.floor(A / 4);
  }

  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    decimalDayUT +
    B -
    1524.5
  );
}

export function julianDayToDate(
  jdUT: number,
  utcOffsetHours = 0
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const jdLocal = jdUT + utcOffsetHours / 24 + 0.5;
  const Z = Math.floor(jdLocal);
  const F = jdLocal - Z;

  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }

  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);

  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;

  let totalSec = Math.round(F * 86400);
  if (totalSec >= 86400) {
    totalSec = 86399;
  }
  const hour = Math.floor(totalSec / 3600);
  const minute = Math.floor((totalSec % 3600) / 60);
  const second = totalSec % 60;

  return { year, month, day, hour, minute, second };
}

export function formatCivilDate(jdUT: number, utcOffsetHours = 0): string {
  const { year, month, day } = julianDayToDate(jdUT, utcOffsetHours);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const yStr = year <= 0 ? `${Math.abs(year - 1)} BCE` : String(year);
  return `${String(day).padStart(2, '0')} ${months[month - 1]} ${yStr}`;
}

export function parseBirthDateTime(dateStr: string, timeStr: string) {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const [hhStr, mmStr, ssStr] = timeStr.split(':');
  const year = parseInt(yStr, 10) || 2000;
  const month = Math.min(12, Math.max(1, parseInt(mStr, 10) || 1));
  const day = Math.min(31, Math.max(1, parseInt(dStr, 10) || 1));
  const hour = Math.min(23, Math.max(0, parseInt(hhStr, 10) || 0));
  const minute = Math.min(59, Math.max(0, parseInt(mmStr, 10) || 0));
  const second = Math.min(59, Math.max(0, parseInt(ssStr, 10) || 0));
  return { year, month, day, hour, minute, second };
}

export function computeAhargana(julianDayUT: number): number {
  return julianDayUT - KALIYUGA_EPOCH_JD_UT;
}

// ---------------------------------------------------------------------------
// Surya Siddhanta Ayanamsha (Ch. 3 vv. 9-10 Libration Model)
// ---------------------------------------------------------------------------

export function computeAyanamsha(ahargana: number, config: SuryaSiddhantaConfig): number {
  const { zeroKaliYear, maxAmplitudeDeg, cyclesPerMahayuga, manualOffsetArcmin } = config.ayanamsha;
  const kaliYears = (ahargana * MAHAYUGA_SOLAR_YEARS) / MAHAYUGA_CIVIL_DAYS;
  const elapsedFromZero = kaliYears - zeroKaliYear;

  const cycleFraction = positiveMod(
    (elapsedFromZero * cyclesPerMahayuga) / MAHAYUGA_SOLAR_YEARS,
    1.0
  );

  let ayanamshaDeg: number;
  if (cycleFraction < 0.25) {
    ayanamshaDeg = cycleFraction * 4 * maxAmplitudeDeg;
  } else if (cycleFraction < 0.5) {
    ayanamshaDeg = (0.5 - cycleFraction) * 4 * maxAmplitudeDeg;
  } else if (cycleFraction < 0.75) {
    ayanamshaDeg = -(cycleFraction - 0.5) * 4 * maxAmplitudeDeg;
  } else {
    ayanamshaDeg = -(1.0 - cycleFraction) * 4 * maxAmplitudeDeg;
  }

  return ayanamshaDeg + manualOffsetArcmin / 60;
}

// ---------------------------------------------------------------------------
// Mean Longitudes & Chapter 2 Epicycle Corrections (+ Bhujantara v. 46)
// ---------------------------------------------------------------------------

interface MeanSnapshot {
  sun: number;
  moon: number;
  mars: number;
  mercuryShighra: number;
  jupiter: number;
  venusShighra: number;
  saturn: number;
  moonApogee: number;
  rahu: number;
}

function computeMeanSnapshot(ahargana: number, config: SuryaSiddhantaConfig): MeanSnapshot {
  const { bhaganaBija, arcminOffsets } = config;
  const mahayugaFraction = ahargana / MAHAYUGA_CIVIL_DAYS;

  const meanDeg = (
    baseBhagana: number,
    bijaRev: number,
    arcminOffset: number,
    epochDeg = 0
  ): number => {
    const totalRevs = mahayugaFraction * (baseBhagana + bijaRev);
    const revFrac = positiveMod(totalRevs, 1.0);
    return normalize360(revFrac * 360 + epochDeg + arcminOffset / 60);
  };

  return {
    sun: meanDeg(CLASSICAL_BHAGANAS.sun, bhaganaBija.sun, arcminOffsets.sun),
    moon: meanDeg(CLASSICAL_BHAGANAS.moon, bhaganaBija.moon, arcminOffsets.moon),
    mars: meanDeg(CLASSICAL_BHAGANAS.mars, bhaganaBija.mars, arcminOffsets.mars),
    mercuryShighra: meanDeg(
      CLASSICAL_BHAGANAS.mercury,
      bhaganaBija.mercury,
      arcminOffsets.mercury
    ),
    jupiter: meanDeg(CLASSICAL_BHAGANAS.jupiter, bhaganaBija.jupiter, arcminOffsets.jupiter),
    venusShighra: meanDeg(CLASSICAL_BHAGANAS.venus, bhaganaBija.venus, arcminOffsets.venus),
    saturn: meanDeg(CLASSICAL_BHAGANAS.saturn, bhaganaBija.saturn, arcminOffsets.saturn),
    moonApogee: meanDeg(
      CLASSICAL_BHAGANAS.moonApogee,
      bhaganaBija.moonApogee,
      arcminOffsets.moonApogee,
      EPOCH_OFFSET_DEG.moonApogee
    ),
    rahu: meanDeg(
      CLASSICAL_BHAGANAS.rahu,
      bhaganaBija.rahu,
      arcminOffsets.rahu,
      EPOCH_OFFSET_DEG.rahu
    ),
  };
}

function computeMandocca(ahargana: number, revsPerKalpa: number): number {
  const kalpaFraction =
    (KALPA_ELAPSED_MAHAYUGAS_AT_KALI + ahargana / MAHAYUGA_CIVIL_DAYS) / 1000;
  return normalize360(positiveMod(kalpaFraction * revsPerKalpa, 1.0) * 360);
}

function mandaEquation(
  mandocca: number,
  planetLon: number,
  [cEven, cOdd]: [number, number]
): number {
  const kRad = normalize360(mandocca - planetLon) * DEG_TO_RAD;
  const sinK = Math.sin(kRad);
  const epicycle = cEven - (cEven - cOdd) * Math.abs(sinK);
  const sinPhala = (epicycle / 360) * sinK;
  return Math.asin(Math.max(-1, Math.min(1, sinPhala))) * RAD_TO_DEG;
}

function shighraEquation(
  shighrochcha: number,
  planetLon: number,
  [cEven, cOdd]: [number, number]
): number {
  const sRad = normalize360(shighrochcha - planetLon) * DEG_TO_RAD;
  const sinS = Math.sin(sRad);
  const cosS = Math.cos(sRad);
  const epicycle = cEven - (cEven - cOdd) * Math.abs(sinS);
  const r = epicycle / 360;
  const bhuja = r * sinS;
  const koti = r * cosS;
  return Math.atan2(bhuja, 1 + koti) * RAD_TO_DEG;
}

function computeTaraGrahaTrueLon(
  meanLon: number,
  shighrochcha: number,
  mandocca: number,
  mandaEpicycle: [number, number],
  shighraEpicycle: [number, number]
): number {
  const s1 = shighraEquation(shighrochcha, meanLon, shighraEpicycle);
  const l1 = normalize360(meanLon + 0.5 * s1);

  const m1 = mandaEquation(mandocca, l1, mandaEpicycle);
  const l2 = normalize360(l1 + 0.5 * m1);

  const m2 = mandaEquation(mandocca, l2, mandaEpicycle);
  const l3 = normalize360(meanLon + m2);

  const s2 = shighraEquation(shighrochcha, l3, shighraEpicycle);
  return normalize360(l3 + s2);
}

// ---------------------------------------------------------------------------
// Exact Vinay Jha (kundlee.dll) Kalpa-Scale Bija, subEqOT & Manda/Shighra
// ---------------------------------------------------------------------------

const KUNDALEE_SOLAR_YEAR_DAYS = 365.2587564814815;
const KUNDALEE_KALPA_YEARS_AT_KALI = 1955880000.0;
const KUNDALEE_KALPA_TOTAL_YEARS = 4320000000.0;
const KUNDALEE_BIJA_BASE_RATE = 7.8038006420282402e-10;
const KUNDALEE_BIJA_MARS_RATE = 7.1151017357437005e-10;
const KUNDALEE_E_SUN = 0.018984000805087001;
const KUNDALEE_MOON_APOGEE_REVS_PER_KALPA = 488203000;

/**
 * Exact Kalpa-scale Mandocca / Moon Apogee longitude for kundlee.dll:
 * ((kaliYears + 1955880000.0) / 4320000000.0) * revsPerKalpa * 360
 * Split into exact epoch fraction + Kali fraction to preserve full 53-bit IEEE-754 precision.
 */
function computeKundaleeKalpaLon(kaliYears: number, revsPerKalpa: number): number {
  const epochRevs =
    (KUNDALEE_KALPA_YEARS_AT_KALI / MAHAYUGA_SOLAR_YEARS) * (revsPerKalpa / 1000);
  const epochFrac = positiveMod(epochRevs, 1.0);
  const kaliRevs = (kaliYears / KUNDALEE_KALPA_TOTAL_YEARS) * revsPerKalpa;
  return normalize360(positiveMod(epochFrac + kaliRevs, 1.0) * 360);
}

/**
 * Exact kundlee.dll Full Equation of Time (`subEqOT`) in minutes.
 */
function computeKundaleeSubEqOTMinutes(
  ahargana: number,
  config: SuryaSiddhantaConfig
): number {
  const baseMean = computeMeanSnapshot(ahargana, config);
  const meanSun0 = baseMean.sun;
  const kaliYears = ahargana / KUNDALEE_SOLAR_YEAR_DAYS;
  const mandoccaSun = computeKundaleeKalpaLon(kaliYears, MANDOCCA_REVS_PER_KALPA.sun);
  const mandaKendraSun = normalize360(mandoccaSun - meanSun0);
  const ayanamsha = computeAyanamsha(ahargana, config);

  const L = normalize360(meanSun0 + ayanamsha) * DEG_TO_RAD;
  const M = mandaKendraSun * DEG_TO_RAD;
  const tan12 = Math.tan(12 * DEG_TO_RAD);
  const y = tan12 * tan12;
  const e = KUNDALEE_E_SUN;

  const eotRad =
    y * Math.sin(2 * L) -
    0.5 * y * y * Math.sin(4 * L) -
    2 * e * Math.sin(M) -
    1.25 * e * e * Math.sin(2 * M) +
    4 * e * y * Math.cos(2 * L) * Math.sin(M);

  return eotRad * RAD_TO_DEG * 4.0;
}

/** Exact kundlee.dll Solar Manda equation (`grahSurya`) */
function kundaleeGrahSuryaPhala(mandoccaSun: number, meanSun: number): number {
  const k = normalize360(mandoccaSun - meanSun);
  const sign = k > 180 ? -1 : 1;
  const kFold =
    k <= 90 ? k : k <= 180 ? 180 - k : k <= 270 ? k - 180 : 360 - k;
  const kRad = kFold * DEG_TO_RAD;
  const v27 = 1.0 - 1.0 / ((Math.PI * Math.PI * 8.0) / 9.0);
  const coeff =
    (1.0 / (1.0 - v27 * Math.cos(kRad))) *
      (13.962634015954601 - kFold * 0.00332582160003707) +
    (kFold * 2.0486228282198602) / 90.0 +
    4904.0543131795202;
  const sinPhala = (coeff * Math.sin(kRad)) / 129600.0;
  return (
    Math.atan2(sinPhala, Math.sqrt(Math.max(0, 1 - sinPhala * sinPhala))) *
    RAD_TO_DEG *
    sign
  );
}

/** Exact kundlee.dll Lunar Manda equation (`grahChandr`) */
function kundaleeGrahChandrPhala(moonApogee: number, meanMoon: number): number {
  const k = normalize360(moonApogee - meanMoon);
  const sign = k > 180 ? -1 : 1;
  const kFold =
    k <= 90 ? k : k <= 180 ? 180 - k : k <= 270 ? k - 180 : 360 - k;
  const kRad = Math.max(1e-15, kFold) * DEG_TO_RAD;
  const kShift = (kFold + 5.0464286310000004 * Math.sin(kRad)) * DEG_TO_RAD;
  const r = (32.0 - 0.33353099759089999 * Math.sin(kRad)) / 360.0;
  return (
    Math.atan((r * Math.sin(kShift)) / (1 + r * Math.cos(kShift))) *
    RAD_TO_DEG *
    sign
  );
}

/** Exact kundlee.dll Manda/Shighra epicycle helper for the 5 Tara Grahas */
function kundaleeEpicycleEq(
  target: number,
  current: number,
  cEven: number,
  cDiff: number,
  shiftDeg: number
): number {
  let delta = normalize360(target - current);
  let sign = 1;
  if (delta > 180) {
    delta = 360 - delta;
    sign = -1;
  }
  const k = Math.max(1e-14, delta);
  const kRad = k * DEG_TO_RAD;
  const kShiftRad = (k + shiftDeg * Math.sin(kRad)) * DEG_TO_RAD;
  const r = (cEven - cDiff * Math.sin(kRad)) / 360.0;
  return (
    Math.atan((r * Math.sin(kShiftRad)) / (1 + r * Math.cos(kShiftRad))) *
    RAD_TO_DEG *
    sign
  );
}

/**
 * Exact kundlee.dll Tara Graha Manda & Shighra parameter tables: [cEven, cDiff, shiftDeg].
 */
type TaraGrahaKey = 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';

const KUNDALEE_MANDA_PARAMS: Record<TaraGrahaKey, [number, number, number]> = {
  mars: [75, 3, 5.7697818168418697],
  mercury: [30, 2, 2.2305523354660699],
  jupiter: [33, 1, 2.5499262884089302],
  venus: [12, 1, 0.87549868181344703],
  saturn: [49, 1, 3.83131302495],
};

const KUNDALEE_SHIGHRA_PARAMS: Record<TaraGrahaKey, [number, number, number]> = {
  mars: [235, 3, 0],
  mercury: [133, 1, 0],
  jupiter: [70, -2, 0],
  venus: [262, 2, 0],
  saturn: [39, -1, 0],
};

function computeKundaleeTaraGraha(
  meanLon: number,
  shighrochcha: number,
  mandocca: number,
  mandaParams: [number, number, number],
  shighraParams: [number, number, number]
): number {
  const s1 = kundaleeEpicycleEq(
    shighrochcha,
    meanLon,
    shighraParams[0],
    shighraParams[1],
    shighraParams[2]
  );
  const l1 = normalize360(meanLon + 0.5 * s1);
  const m1 = kundaleeEpicycleEq(
    mandocca,
    l1,
    mandaParams[0],
    mandaParams[1],
    mandaParams[2]
  );
  const l2 = normalize360(l1 + 0.5 * m1);
  const m2 = kundaleeEpicycleEq(
    mandocca,
    l2,
    mandaParams[0],
    mandaParams[1],
    mandaParams[2]
  );
  const l3 = normalize360(meanLon + m2);
  const s2 = kundaleeEpicycleEq(
    shighrochcha,
    l3,
    shighraParams[0],
    shighraParams[1],
    shighraParams[2]
  );
  return normalize360(l3 + s2);
}

interface RawTrueLongitudes {
  mean: Record<PlanetId, number>;
  trueLon: Record<PlanetId, number>;
  bhujantaraDays: number;
}

/** Exact kundlee.dll EoT revolution ratios (degrees added per eotMinutes / 1440) */
const KUNDALEE_EOT_RATIO = {
  sun: 1.0,
  moon: 13.368827777777778,
  moonApogee: 0.1130099537037037,
  mars: 0.53167407407407408,
  mercuryShighra: 4.1520972222222223,
  jupiter: 0.084310185185185182,
  venusShighra: 1.6255500000000001,
  saturn: 0.033927777777777779,
  ketu: -0.053758796296296298,
} as const;

function computeVinayJhaTrueLongitudes(
  ahargana: number,
  config: SuryaSiddhantaConfig
): RawTrueLongitudes {
  const eotMinutes = config.applyBhujantara
    ? computeKundaleeSubEqOTMinutes(ahargana, config)
    : 0;
  const bhujantaraDays = eotMinutes / 1440.0;

  // Compute all base mean longitudes, Kalpa Bija, and Mandoccas at the UNSHIFTED ahargana
  const kaliYears = ahargana / KUNDALEE_SOLAR_YEAR_DAYS;
  const kalpaYears = kaliYears + KUNDALEE_KALPA_YEARS_AT_KALI;
  const bijaBase = kalpaYears * KUNDALEE_BIJA_BASE_RATE;
  const bijaMars = kalpaYears * KUNDALEE_BIJA_MARS_RATE;

  const rawMean = computeMeanSnapshot(ahargana, config);
  const { bhaganaBija, arcminOffsets } = config;
  const mahayugaFraction = ahargana / MAHAYUGA_CIVIL_DAYS;

  const meanSun = normalize360(rawMean.sun + bhujantaraDays * KUNDALEE_EOT_RATIO.sun);
  const meanMoon = normalize360(rawMean.moon + bhujantaraDays * KUNDALEE_EOT_RATIO.moon);
  const meanMars = normalize360(
    rawMean.mars + bijaMars + bhujantaraDays * KUNDALEE_EOT_RATIO.mars
  );
  const meanMercuryShighra = normalize360(
    rawMean.mercuryShighra +
      4 * bijaBase +
      bhujantaraDays * KUNDALEE_EOT_RATIO.mercuryShighra
  );
  const meanJupiter = normalize360(
    rawMean.jupiter - 2 * bijaBase + bhujantaraDays * KUNDALEE_EOT_RATIO.jupiter
  );
  const meanVenusShighra = normalize360(
    rawMean.venusShighra -
      3 * bijaBase +
      bhujantaraDays * KUNDALEE_EOT_RATIO.venusShighra
  );
  const meanSaturn = normalize360(
    rawMean.saturn + 3 * bijaBase + bhujantaraDays * KUNDALEE_EOT_RATIO.saturn
  );

  // Moon Apogee from Kalpa revolutions (488,203,000 per Kalpa) + Kalpa Bija (-1 * bijaBase) + EoT
  const moonApogeeKalpa = computeKundaleeKalpaLon(
    kaliYears,
    KUNDALEE_MOON_APOGEE_REVS_PER_KALPA
  );
  const moonApogeeManualShift =
    mahayugaFraction * bhaganaBija.moonApogee * 360 + arcminOffsets.moonApogee / 60;
  const moonApogee = normalize360(
    moonApogeeKalpa -
      bijaBase +
      moonApogeeManualShift +
      bhujantaraDays * KUNDALEE_EOT_RATIO.moonApogee
  );

  // Ketu: -1 * bijaBase + EoT; Rahu = normalize360(Ketu + 180)
  const rawKetu = normalize360(rawMean.rahu + 180);
  const trueKetu = normalize360(
    rawKetu - bijaBase + bhujantaraDays * KUNDALEE_EOT_RATIO.ketu
  );
  const trueRahu = normalize360(trueKetu + 180);

  // Exact Kalpa-scale Mandoccas at unshifted ahargana
  const mandoccaSun = computeKundaleeKalpaLon(kaliYears, MANDOCCA_REVS_PER_KALPA.sun);
  const mandoccaMars = computeKundaleeKalpaLon(kaliYears, MANDOCCA_REVS_PER_KALPA.mars);
  const mandoccaMercury = computeKundaleeKalpaLon(
    kaliYears,
    MANDOCCA_REVS_PER_KALPA.mercury
  );
  const mandoccaJupiter = computeKundaleeKalpaLon(
    kaliYears,
    MANDOCCA_REVS_PER_KALPA.jupiter
  );
  const mandoccaVenus = computeKundaleeKalpaLon(kaliYears, MANDOCCA_REVS_PER_KALPA.venus);
  const mandoccaSaturn = computeKundaleeKalpaLon(
    kaliYears,
    MANDOCCA_REVS_PER_KALPA.saturn
  );

  // Exact kundlee.dll Manda & Shighra equations (strictly via kundaleeEpicycleEq)
  const trueSun = normalize360(meanSun + kundaleeGrahSuryaPhala(mandoccaSun, meanSun));
  const trueMoon = normalize360(meanMoon + kundaleeGrahChandrPhala(moonApogee, meanMoon));

  const trueMars = computeKundaleeTaraGraha(
    meanMars,
    meanSun,
    mandoccaMars,
    KUNDALEE_MANDA_PARAMS.mars,
    KUNDALEE_SHIGHRA_PARAMS.mars
  );
  const trueJupiter = computeKundaleeTaraGraha(
    meanJupiter,
    meanSun,
    mandoccaJupiter,
    KUNDALEE_MANDA_PARAMS.jupiter,
    KUNDALEE_SHIGHRA_PARAMS.jupiter
  );
  const trueSaturn = computeKundaleeTaraGraha(
    meanSaturn,
    meanSun,
    mandoccaSaturn,
    KUNDALEE_MANDA_PARAMS.saturn,
    KUNDALEE_SHIGHRA_PARAMS.saturn
  );
  const trueMercury = computeKundaleeTaraGraha(
    meanSun,
    meanMercuryShighra,
    mandoccaMercury,
    KUNDALEE_MANDA_PARAMS.mercury,
    KUNDALEE_SHIGHRA_PARAMS.mercury
  );
  const trueVenus = computeKundaleeTaraGraha(
    meanSun,
    meanVenusShighra,
    mandoccaVenus,
    KUNDALEE_MANDA_PARAMS.venus,
    KUNDALEE_SHIGHRA_PARAMS.venus
  );

  return {
    mean: {
      Sun: meanSun,
      Moon: meanMoon,
      Mars: meanMars,
      Mercury: meanSun,
      Jupiter: meanJupiter,
      Venus: meanSun,
      Saturn: meanSaturn,
      Rahu: trueRahu,
      Ketu: trueKetu,
    },
    trueLon: {
      Sun: trueSun,
      Moon: trueMoon,
      Mars: trueMars,
      Mercury: trueMercury,
      Jupiter: trueJupiter,
      Venus: trueVenus,
      Saturn: trueSaturn,
      Rahu: trueRahu,
      Ketu: trueKetu,
    },
    bhujantaraDays,
  };
}

function computeAllTrueLongitudes(
  ahargana: number,
  config: SuryaSiddhantaConfig
): RawTrueLongitudes {
  if (config.preset === 'vinayjha') {
    return computeVinayJhaTrueLongitudes(ahargana, config);
  }

  // Textbook Classical / Makaranda Surya Siddhanta engine
  const baseMean = computeMeanSnapshot(ahargana, config);
  const mandoccaSun = computeMandocca(ahargana, MANDOCCA_REVS_PER_KALPA.sun);
  const sunMandaDeg = mandaEquation(mandoccaSun, baseMean.sun, MANDA_EPICYCLE.sun);

  // Ch. 2 v. 46 Bhujantara: apply solar Manda equation of time (mandaSunDeg / 360 days)
  // to all planetary mean motions when enabled
  const bhujantaraDays = config.applyBhujantara ? sunMandaDeg / 360 : 0;
  const effAhargana = ahargana + bhujantaraDays;
  const m = config.applyBhujantara ? computeMeanSnapshot(effAhargana, config) : baseMean;

  const mandoccaMars = computeMandocca(effAhargana, MANDOCCA_REVS_PER_KALPA.mars);
  const mandoccaMercury = computeMandocca(effAhargana, MANDOCCA_REVS_PER_KALPA.mercury);
  const mandoccaJupiter = computeMandocca(effAhargana, MANDOCCA_REVS_PER_KALPA.jupiter);
  const mandoccaVenus = computeMandocca(effAhargana, MANDOCCA_REVS_PER_KALPA.venus);
  const mandoccaSaturn = computeMandocca(effAhargana, MANDOCCA_REVS_PER_KALPA.saturn);

  const trueSun = normalize360(m.sun + mandaEquation(mandoccaSun, m.sun, MANDA_EPICYCLE.sun));
  const trueMoon = normalize360(
    m.moon + mandaEquation(m.moonApogee, m.moon, MANDA_EPICYCLE.moon)
  );

  const trueMars = computeTaraGrahaTrueLon(
    m.mars,
    m.sun,
    mandoccaMars,
    MANDA_EPICYCLE.mars,
    SHIGHRA_EPICYCLE.mars
  );
  const trueJupiter = computeTaraGrahaTrueLon(
    m.jupiter,
    m.sun,
    mandoccaJupiter,
    MANDA_EPICYCLE.jupiter,
    SHIGHRA_EPICYCLE.jupiter
  );
  const trueSaturn = computeTaraGrahaTrueLon(
    m.saturn,
    m.sun,
    mandoccaSaturn,
    MANDA_EPICYCLE.saturn,
    SHIGHRA_EPICYCLE.saturn
  );

  const trueMercury = computeTaraGrahaTrueLon(
    m.sun,
    m.mercuryShighra,
    mandoccaMercury,
    MANDA_EPICYCLE.mercury,
    SHIGHRA_EPICYCLE.mercury
  );
  const trueVenus = computeTaraGrahaTrueLon(
    m.sun,
    m.venusShighra,
    mandoccaVenus,
    MANDA_EPICYCLE.venus,
    SHIGHRA_EPICYCLE.venus
  );

  const trueRahu = m.rahu;
  const trueKetu = normalize360(m.rahu + 180);

  return {
    mean: {
      Sun: m.sun,
      Moon: m.moon,
      Mars: m.mars,
      Mercury: m.sun,
      Jupiter: m.jupiter,
      Venus: m.sun,
      Saturn: m.saturn,
      Rahu: m.rahu,
      Ketu: normalize360(m.rahu + 180),
    },
    trueLon: {
      Sun: trueSun,
      Moon: trueMoon,
      Mars: trueMars,
      Mercury: trueMercury,
      Jupiter: trueJupiter,
      Venus: trueVenus,
      Saturn: trueSaturn,
      Rahu: trueRahu,
      Ketu: trueKetu,
    },
    bhujantaraDays,
  };
}

/**
 * Fast exact Sidereal Sun longitude at any Julian Day UT under the active Surya Siddhanta config.
 * Bit-identical to calculateBirthChart's Sun calculation, used for sub-second Varshaphala/Masapravesha root-finding.
 */
export function computeTrueSunLongitudeAtJD(
  julianDayUT: number,
  config: SuryaSiddhantaConfig
): number {
  const ahargana = computeAhargana(julianDayUT);

  if (config.preset === 'vinayjha') {
    const eotMinutes = config.applyBhujantara
      ? computeKundaleeSubEqOTMinutes(ahargana, config)
      : 0;
    const bhujantaraDays = eotMinutes / 1440.0;
    const kaliYears = ahargana / KUNDALEE_SOLAR_YEAR_DAYS;
    const rawMean = computeMeanSnapshot(ahargana, config);
    const meanSun = normalize360(rawMean.sun + bhujantaraDays * KUNDALEE_EOT_RATIO.sun);
    const mandoccaSun = computeKundaleeKalpaLon(kaliYears, MANDOCCA_REVS_PER_KALPA.sun);
    return normalize360(meanSun + kundaleeGrahSuryaPhala(mandoccaSun, meanSun));
  }

  const baseMean = computeMeanSnapshot(ahargana, config);
  const mandoccaSun = computeMandocca(ahargana, MANDOCCA_REVS_PER_KALPA.sun);
  const sunMandaDeg = mandaEquation(mandoccaSun, baseMean.sun, MANDA_EPICYCLE.sun);
  const bhujantaraDays = config.applyBhujantara ? sunMandaDeg / 360 : 0;
  const effAhargana = ahargana + bhujantaraDays;
  const m = config.applyBhujantara ? computeMeanSnapshot(effAhargana, config) : baseMean;
  return normalize360(m.sun + mandaEquation(mandoccaSun, m.sun, MANDA_EPICYCLE.sun));
}

/**
 * Lightweight read-only helper returning exact Sidereal True Sun & Moon longitudes
 * at any Julian Day UT under the active Surya Siddhanta config.
 */
export function computeTrueSunMoonAtJD(
  julianDayUT: number,
  config: SuryaSiddhantaConfig
): { sunLon: number; moonLon: number } {
  const raw = computeAllTrueLongitudes(computeAhargana(julianDayUT), config);
  return { sunLon: raw.trueLon.Sun, moonLon: raw.trueLon.Moon };
}


// ---------------------------------------------------------------------------
// Surya Siddhanta Local Sunrise & Sunset (Kranti + Charaphala, Ch. 2 vv. 60-63)
// ---------------------------------------------------------------------------

/**
 * Computes local Sunrise and Sunset on the birth civil date using Surya Siddhanta
 * obliquity (24°), Solar Declination (Kranti), Ascensional Difference (Charaphala),
 * and Solar Right Ascension equation of time.
 */
export function computeLocalSunriseSunset(
  year: number,
  month: number,
  day: number,
  utcOffset: number,
  latitudeDeg: number,
  longitudeDeg: number,
  birthJDUT: number,
  config: SuryaSiddhantaConfig
): SolarEventsInfo {
  const epsRad = config.ayanamsha.obliquityDeg * DEG_TO_RAD;
  const safeLat = Math.max(-65.5, Math.min(65.5, latitudeDeg));
  const latRad = safeLat * DEG_TO_RAD;
  const clockFromLmtHours = utcOffset - longitudeDeg / 15;
  const midnightLocalJDUT = dateToJulianDayUT(year, month, day, 0, 0, 0, utcOffset);

  const evaluateAtClockHour = (approxHour: number) => {
    const jd = midnightLocalJDUT + approxHour / 24;
    const ahargana = computeAhargana(jd);
    const ayanamsha = computeAyanamsha(ahargana, config);
    const raw = computeAllTrueLongitudes(ahargana, config);

    const sayanaSun = normalize360(raw.trueLon.Sun + ayanamsha);
    const meanSunTropical = normalize360(raw.mean.Sun + ayanamsha);
    const sayanaRad = sayanaSun * DEG_TO_RAD;

    // Surya Siddhanta Kranti (Declination): sin(delta) = sin(sayanaSun) * sin(eps)
    const sinDelta = Math.sin(sayanaRad) * Math.sin(epsRad);
    const deltaRad = Math.asin(Math.max(-1, Math.min(1, sinDelta)));

    // Surya Siddhanta Charaphala (Ascensional Difference): sin(chara) = tan(lat) * tan(delta)
    const sinChara = Math.max(-0.9995, Math.min(0.9995, Math.tan(latRad) * Math.tan(deltaRad)));
    const charaDeg = Math.asin(sinChara) * RAD_TO_DEG;
    const charaHours = charaDeg / 15;

    // Solar Right Ascension for exact Apparent-to-Mean Solar Time conversion
    const alphaSun = normalize360(
      Math.atan2(Math.sin(sayanaRad) * Math.cos(epsRad), Math.cos(sayanaRad)) * RAD_TO_DEG
    );
    const eotHours = shortestAngleDiff(alphaSun, meanSunTropical) / 15;

    return {
      sunriseHours: 6 - charaHours + eotHours + clockFromLmtHours,
      sunsetHours: 18 + charaHours + eotHours + clockFromLmtHours,
      declinationDeg: deltaRad * RAD_TO_DEG,
      charaMinutes: charaHours * 60,
    };
  };

  // Two-pass fixed-point iteration for Sunrise and Sunset on the local civil day
  let srEst = evaluateAtClockHour(6.0);
  srEst = evaluateAtClockHour(srEst.sunriseHours);

  let ssEst = evaluateAtClockHour(18.0);
  ssEst = evaluateAtClockHour(ssEst.sunsetHours);

  const sunriseJDUT = midnightLocalJDUT + srEst.sunriseHours / 24;
  const sunsetJDUT = midnightLocalJDUT + ssEst.sunsetHours / 24;
  const dayDurationHours = (sunsetJDUT - sunriseJDUT) * 24;

  return {
    sunriseJDUT,
    sunsetJDUT,
    sunriseLocalTime: formatClockHours(srEst.sunriseHours),
    sunsetLocalTime: formatClockHours(ssEst.sunsetHours),
    sunriseClockHours: srEst.sunriseHours,
    sunsetClockHours: ssEst.sunsetHours,
    sunDeclinationDeg: srEst.declinationDeg,
    charaphalaMinutes: srEst.charaMinutes,
    dayDurationHours,
    isBeforeSunrise: birthJDUT < sunriseJDUT,
  };
}

// ---------------------------------------------------------------------------
// Sidereal Lagna, MC (Dashama Bhava), and Sripati Bhava Chalita Cusps
// ---------------------------------------------------------------------------

export function computeSiderealLagnaAndMC(
  ahargana: number,
  meanSunSidereal: number,
  ayanamsha: number,
  latitudeDeg: number,
  longitudeDeg: number,
  obliquityDeg: number
): {
  lagna: number;
  mc: number;
  ramcTropical: number;
  localMeanTimeHours: number;
  deshantaraMinutes: number;
} {
  const deltaLonDeg = longitudeDeg - LANKA_LONGITUDE_DEG;
  const deshantaraMinutes = deltaLonDeg * 4;

  const lankaDayFraction = positiveMod(ahargana, 1.0);
  const localDayFraction = positiveMod(lankaDayFraction + deltaLonDeg / 360, 1.0);
  const localMeanTimeHours = localDayFraction * 24;
  const lmtDeg = localDayFraction * 360;

  const meanSunTropical = normalize360(meanSunSidereal + ayanamsha);
  const ramcTropical = normalize360(meanSunTropical + lmtDeg + 180);

  const ramcRad = ramcTropical * DEG_TO_RAD;
  const epsRad = obliquityDeg * DEG_TO_RAD;
  const safeLat = Math.max(-65.5, Math.min(65.5, latitudeDeg));
  const latRad = safeLat * DEG_TO_RAD;

  // Ascendant (Eastern Horizon)
  const yAsc = Math.cos(ramcRad);
  const xAsc = -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  const ascTropical = normalize360(Math.atan2(yAsc, xAsc) * RAD_TO_DEG);
  const lagna = normalize360(ascTropical - ayanamsha);

  // Dashama Bhava / Midheaven (MC) from RAMC: tan(MC) = tan(RAMC) / cos(eps)
  const mcTropical = normalize360(
    Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad)) * RAD_TO_DEG
  );
  const mc = normalize360(mcTropical - ayanamsha);

  return {
    lagna,
    mc,
    ramcTropical,
    localMeanTimeHours,
    deshantaraMinutes,
  };
}

/**
 * Exact kundlee.dll C10_Lagna quadrant rising-time helper (in minutes).
 */
function lagnaRiseQuad(latDeg: number, thetaDeg: number, charaSign: number): number {
  const dQ = RAD_TO_DEG;
  const sinTheta = Math.sin(thetaDeg / dQ);
  const sinDec = sinTheta * Math.sin(24.0 / dQ);
  const decDeg =
    Math.atan(sinDec / Math.sqrt(Math.max(1e-15, 1.0 - sinDec * sinDec))) * dQ;
  const tanProd = Math.max(
    -0.999999999999999,
    Math.min(0.999999999999999, Math.tan(decDeg / dQ) * Math.tan(latDeg / dQ))
  );
  const charaMin =
    charaSign *
    4.0 *
    dQ *
    Math.atan(tanProd / Math.sqrt(Math.max(1e-15, 1.0 - tanProd * tanProd)));
  const raArg = (sinTheta * Math.cos(24.0 / dQ)) / Math.cos((24.0 * sinTheta) / dQ);
  const raMin =
    raArg >= 1
      ? 360.0
      : raArg <= -1
        ? -360.0
        : 4.0 * dQ * Math.atan(raArg / Math.sqrt(Math.max(1e-15, 1.0 - raArg * raArg)));
  return raMin + charaMin;
}

/**
 * Exact kundlee.dll C10_Lagna cumulative rising time on [0, 360] degrees (returns [0, 1440] minutes).
 */
function lagnaRiseAt(latDeg: number, angleDeg: number): number {
  if (angleDeg <= 90) {
    return lagnaRiseQuad(latDeg, angleDeg, -1);
  }
  if (angleDeg <= 180) {
    return (
      lagnaRiseQuad(latDeg, 90, -1) +
      lagnaRiseQuad(latDeg, 90, 1) -
      lagnaRiseQuad(latDeg, 180 - angleDeg, 1)
    );
  }
  if (angleDeg <= 270) {
    return (
      lagnaRiseQuad(latDeg, 90, -1) +
      lagnaRiseQuad(latDeg, 90, 1) +
      lagnaRiseQuad(latDeg, angleDeg - 180, 1)
    );
  }
  return 1440.0 - Math.abs(lagnaRiseQuad(latDeg, angleDeg, -1));
}

/**
 * Sripati Paddhati Bhava Chalita Cusps (Bhava Madhya & Sandhis).
 * Trisects the quadrants between Lagna (1), IC (4), Descendant (7), and MC (10),
 * then establishes each Bhava's span from Purva Sandhi to Uttara Sandhi.
 */
export function computeSripatiBhavaCusps(
  lagna: number,
  mc: number
): SripatiBhavaCusp[] {
  const c1 = normalize360(lagna);
  const c7 = normalize360(c1 + 180);
  const c10 = normalize360(mc);
  const c4 = normalize360(c10 + 180);

  // Arc from MC (10th) forward along zodiac to Lagna (1st)
  const arc10to1 = normalize360(c1 - c10);
  // Arc from Lagna (1st) forward along zodiac to IC (4th)
  const arc1to4 = normalize360(c4 - c1);

  const cusps: number[] = new Array(12);
  cusps[0] = c1; // House 1 (Lagna)
  cusps[1] = normalize360(c1 + arc1to4 / 3); // House 2
  cusps[2] = normalize360(c1 + (2 * arc1to4) / 3); // House 3
  cusps[3] = c4; // House 4 (IC)
  cusps[4] = normalize360(c4 + arc10to1 / 3); // House 5 (opposite 11)
  cusps[5] = normalize360(c4 + (2 * arc10to1) / 3); // House 6 (opposite 12)
  cusps[6] = c7; // House 7 (Descendant)
  cusps[7] = normalize360(cusps[1] + 180); // House 8
  cusps[8] = normalize360(cusps[2] + 180); // House 9
  cusps[9] = c10; // House 10 (MC / Dashama)
  cusps[10] = normalize360(c10 + arc10to1 / 3); // House 11
  cusps[11] = normalize360(c10 + (2 * arc10to1) / 3); // House 12

  return cusps.map((cusp, idx) => {
    const prev = cusps[(idx + 11) % 12];
    const next = cusps[(idx + 1) % 12];
    const start = normalize360(prev + normalize360(cusp - prev) / 2);
    const end = normalize360(cusp + normalize360(next - cusp) / 2);
    const signIndex = Math.floor(cusp / 30) % 12;

    return {
      house: idx + 1,
      start,
      cusp,
      end,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      degreeInSign: cusp % 30,
    };
  });
}

export function findBhavaHouse(longitude: number, cusps: SripatiBhavaCusp[]): number {
  const norm = normalize360(longitude);
  for (const b of cusps) {
    const span = normalize360(b.end - b.start);
    const offset = normalize360(norm - b.start);
    if (offset < span) {
      return b.house;
    }
  }
  return 1;
}

// ---------------------------------------------------------------------------
// Nakshatra & Full Birth Chart Calculation Entry Point
// ---------------------------------------------------------------------------

export function getNakshatraInfo(longitude: number) {
  const norm = normalize360(longitude);
  const nakSpan = 360 / 27;
  const nakshatraIndex = Math.floor(norm / nakSpan) % 27;
  const offsetInNak = norm - nakshatraIndex * nakSpan;
  const pada = Math.min(4, Math.floor(offsetInNak / (nakSpan / 4)) + 1);
  const meta = NAKSHATRA_LIST[nakshatraIndex];
  return {
    nakshatraIndex,
    nakshatraName: meta.name,
    nakshatraLord: meta.lord,
    pada,
  };
}

export function calculateBirthChart(
  input: BirthInput,
  config: SuryaSiddhantaConfig
): ChartCalculationResult {
  const { year, month, day, hour, minute, second } = parseBirthDateTime(
    input.date,
    input.time
  );
  const julianDayUT = dateToJulianDayUT(
    year,
    month,
    day,
    hour,
    minute,
    second,
    input.utcOffset
  );

  const ahargana = computeAhargana(julianDayUT);
  const kaliyugaYear = (ahargana * MAHAYUGA_SOLAR_YEARS) / MAHAYUGA_CIVIL_DAYS;
  const ayanamsha = computeAyanamsha(ahargana, config);

  const nowPositions = computeAllTrueLongitudes(ahargana, config);

  const dt = 0.02;
  const prevPositions = computeAllTrueLongitudes(ahargana - dt, config);
  const nextPositions = computeAllTrueLongitudes(ahargana + dt, config);

  // Base Sidereal Lagna & MC
  const angles = computeSiderealLagnaAndMC(
    ahargana,
    nowPositions.mean.Sun,
    ayanamsha,
    input.latitude,
    input.longitude,
    config.ayanamsha.obliquityDeg
  );

  // Local Sunrise & Sunset (Kranti + Charaphala)
  const solarEvents = computeLocalSunriseSunset(
    year,
    month,
    day,
    input.utcOffset,
    input.latitude,
    input.longitude,
    julianDayUT,
    config
  );

  // Exact Ishtakala (elapsed time since effective Vedic local sunrise in Ghatis & Palas; 1 day = 60 Ghatis)
  // and day/night span for Saturn's Yamardha (Gulika Lagna).
  let effectiveSunriseJD = solarEvents.sunriseJDUT;
  let isDayBirth =
    julianDayUT >= solarEvents.sunriseJDUT && julianDayUT < solarEvents.sunsetJDUT;
  let gulikaSpanStartJD = solarEvents.sunriseJDUT;
  let gulikaSpanEndJD = solarEvents.sunsetJDUT;

  if (solarEvents.isBeforeSunrise) {
    // Birth occurred in the pre-sunrise night belonging to the previous civil day
    const prevDate = julianDayToDate(julianDayUT - 1, input.utcOffset);
    const prevSolar = computeLocalSunriseSunset(
      prevDate.year,
      prevDate.month,
      prevDate.day,
      input.utcOffset,
      input.latitude,
      input.longitude,
      julianDayUT,
      config
    );
    effectiveSunriseJD = prevSolar.sunriseJDUT;
    isDayBirth = false;
    gulikaSpanStartJD = prevSolar.sunsetJDUT;
    gulikaSpanEndJD = solarEvents.sunriseJDUT;
  } else if (julianDayUT >= solarEvents.sunsetJDUT) {
    // Birth occurred after sunset; night runs from today's sunset to next day's local sunrise
    const nextDate = julianDayToDate(julianDayUT + 1, input.utcOffset);
    const nextSolar = computeLocalSunriseSunset(
      nextDate.year,
      nextDate.month,
      nextDate.day,
      input.utcOffset,
      input.latitude,
      input.longitude,
      julianDayUT,
      config
    );
    isDayBirth = false;
    gulikaSpanStartJD = solarEvents.sunsetJDUT;
    gulikaSpanEndJD = nextSolar.sunriseJDUT;
  }

  const ishtakalaDays = Math.max(0, julianDayUT - effectiveSunriseJD);
  const ishtakalaTotalGhatis = ishtakalaDays * 60;
  let ishtakalaGhatis = Math.floor(ishtakalaTotalGhatis);
  let ishtakalaPalas = Math.round((ishtakalaTotalGhatis - ishtakalaGhatis) * 60);
  if (ishtakalaPalas >= 60) {
    ishtakalaGhatis += 1;
    ishtakalaPalas -= 60;
  }
  const ishtakalaFormatted = `${String(ishtakalaGhatis).padStart(2, '0')} Gh ${String(
    ishtakalaPalas
  ).padStart(2, '0')} Pa`;

  // Exact C10_Lagna rising-time solver for vinayjha preset (|latitude| <= 66°)
  let finalLagna = angles.lagna;
  if (config.preset === 'vinayjha' && Math.abs(input.latitude) <= 66) {
    const trueSunSunrise = computeTrueSunLongitudeAtJD(effectiveSunriseJD, config);
    const ayanDriftPerGhati = 0.015 / 365.258756481482 / 60.0;
    const sayanaSunriseSun = normalize360(
      trueSunSunrise + ayanamsha - ayanDriftPerGhati * ishtakalaTotalGhatis
    );
    const elapsedMin = positiveMod(ishtakalaTotalGhatis * 24.0, 1440.0);
    const tTarget = positiveMod(
      lagnaRiseAt(input.latitude, sayanaSunriseSun) + elapsedMin,
      1440.0
    );

    let lo = 0.0;
    let hi = 360.0;
    for (let iter = 0; iter < 80; iter++) {
      const mid = 0.5 * (lo + hi);
      if (lagnaRiseAt(input.latitude, mid) < tTarget) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const theta = 0.5 * (lo + hi);
    const sunMotion = normalize360(nowPositions.trueLon.Sun - trueSunSunrise);
    finalLagna = normalize360(theta - ayanamsha + sunMotion);
  }

  // Sripati Bhava Chalita Cusps using finalLagna
  const bhavaCusps = computeSripatiBhavaCusps(finalLagna, angles.mc);

  const planetOrder: PlanetId[] = [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ];

  const planets: PlanetPosition[] = planetOrder.map((id) => {
    const lon = nowPositions.trueLon[id];
    const meanLon = nowPositions.mean[id];
    const dailyMotion =
      shortestAngleDiff(nextPositions.trueLon[id], prevPositions.trueLon[id]) / (2 * dt);
    const signIndex = Math.floor(lon / 30) % 12;
    const degreeInSign = lon % 30;
    const nak = getNakshatraInfo(lon);
    const meta = PLANET_META[id];
    const bhavaHouse = findBhavaHouse(lon, bhavaCusps);

    return {
      id,
      abbr: meta.abbr,
      sanskritName: meta.sanskrit,
      meanLongitude: meanLon,
      longitude: lon,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      signSanskrit: RASHI_NAMES[signIndex].sa,
      degreeInSign,
      dailyMotion,
      isRetrograde: dailyMotion < 0,
      nakshatraIndex: nak.nakshatraIndex,
      nakshatraName: nak.nakshatraName,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      bhavaHouse,
    };
  });

  const ascSignIndex = Math.floor(finalLagna / 30) % 12;
  const ascNak = getNakshatraInfo(finalLagna);

  // Panchanga: Tithi, 27 Nitya Yogas, 60 Karanas & True Sunrise-to-Sunrise Vedic Vara
  const elongation = normalize360(nowPositions.trueLon.Moon - nowPositions.trueLon.Sun);
  const tithiFloat = elongation / 12;
  const tithiIndex = Math.floor(tithiFloat) % 30;
  const tithiNumber = tithiIndex + 1;
  const paksha: 'Shukla' | 'Krishna' = tithiNumber <= 15 ? 'Shukla' : 'Krishna';

  const yogaSum = normalize360(nowPositions.trueLon.Sun + nowPositions.trueLon.Moon);
  const yogaIndex = Math.floor(yogaSum / (360 / 27)) % 27;
  const yogaNumber = yogaIndex + 1;
  const yogaName = YOGA_NAMES[yogaIndex];

  const halfTithiIndex = Math.floor(elongation / 6) % 60;
  const karanaNumber = halfTithiIndex + 1;
  const karanaName = getKaranaName(halfTithiIndex);

  // Local civil day number (0 = Mon ... 6 = Sun). If birth is before local sunrise,
  // Vedic Vara belongs to the previous civil day!
  const civilDayNumber = Math.floor(julianDayUT + input.utcOffset / 24 + 0.5);
  const vedicDayNumber = solarEvents.isBeforeSunrise ? civilDayNumber - 1 : civilDayNumber;
  const varaIndex = positiveMod(vedicDayNumber, 7);
  const moonObj = planets[1];

  // Special Lagna 1: Gulika Lagna (Sidereal Ascendant at end of Saturn's Yamardha portion)
  const gulikaYamardha = isDayBirth
    ? GULIKA_DAY_YAMARDHA[varaIndex]
    : GULIKA_NIGHT_YAMARDHA[varaIndex];
  const gulikaDurationDays = Math.max(0.05, gulikaSpanEndJD - gulikaSpanStartJD);
  const gulikaJDUT = gulikaSpanStartJD + (gulikaYamardha / 8) * gulikaDurationDays;
  const gulikaAhargana = computeAhargana(gulikaJDUT);
  const gulikaAyanamsha = computeAyanamsha(gulikaAhargana, config);
  const gulikaRaw = computeAllTrueLongitudes(gulikaAhargana, config);
  const gulikaAngles = computeSiderealLagnaAndMC(
    gulikaAhargana,
    gulikaRaw.mean.Sun,
    gulikaAyanamsha,
    input.latitude,
    input.longitude,
    config.ayanamsha.obliquityDeg
  );
  const gulikaLon = gulikaAngles.lagna;
  const gulikaSignIdx = Math.floor(gulikaLon / 30) % 12;
  const gulikaNak = getNakshatraInfo(gulikaLon);
  const gulikaClockDate = julianDayToDate(gulikaJDUT, input.utcOffset);
  const gulikaTimeStr = `${String(gulikaClockDate.hour).padStart(2, '0')}:${String(
    gulikaClockDate.minute
  ).padStart(2, '0')}:${String(gulikaClockDate.second).padStart(2, '0')}`;

  const gulika: SpecialLagnaPoint = {
    id: 'Gulika',
    name: 'Gulika Lagna',
    sanskritName: 'Gulika (Mandi-Putra)',
    longitude: gulikaLon,
    signIndex: gulikaSignIdx,
    signName: RASHI_NAMES[gulikaSignIdx].en,
    signSanskrit: RASHI_NAMES[gulikaSignIdx].sa,
    degreeInSign: gulikaLon % 30,
    nakshatraName: gulikaNak.nakshatraName,
    pada: gulikaNak.pada,
    rashiHouse: ((gulikaSignIdx - ascSignIndex + 12) % 12) + 1,
    bhavaHouse: findBhavaHouse(gulikaLon, bhavaCusps),
    detailNote: `${isDayBirth ? 'Day' : 'Night'} Yamardha #${gulikaYamardha}/8 (${gulikaTimeStr})`,
  };

  // Special Lagna 2: Pranapada Lagna (BPHS Ch. 3 vv. 71-74)
  // Convert Ishtakala to Vighatis (Palas), divide by 15 -> Rashis (30° each) = ishtakalaTotalGhatis * 120°
  // Add to Sun's longitude: +0° if Sun in Movable, +240° (9th) if Fixed, +120° (5th) if Dual.
  const sunLon = nowPositions.trueLon.Sun;
  const sunSignIdx = Math.floor(sunLon / 30) % 12;
  const sunModality = sunSignIdx % 3;
  const modalityOffset = sunModality === 0 ? 0 : sunModality === 1 ? 240 : 120;
  const ishtakalaVighatis = ishtakalaTotalGhatis * 60;
  const pranapadaLon = normalize360(sunLon + modalityOffset + (ishtakalaVighatis / 15) * 30);
  const pranapadaSignIdx = Math.floor(pranapadaLon / 30) % 12;
  const pranapadaNak = getNakshatraInfo(pranapadaLon);
  const modalityLabel =
    sunModality === 0
      ? 'Movable (Sun +0°)'
      : sunModality === 1
        ? 'Fixed (Sun +240°)'
        : 'Dual (Sun +120°)';

  const pranapada: SpecialLagnaPoint = {
    id: 'Pranapada',
    name: 'Pranapada Lagna',
    sanskritName: 'Pranapada',
    longitude: pranapadaLon,
    signIndex: pranapadaSignIdx,
    signName: RASHI_NAMES[pranapadaSignIdx].en,
    signSanskrit: RASHI_NAMES[pranapadaSignIdx].sa,
    degreeInSign: pranapadaLon % 30,
    nakshatraName: pranapadaNak.nakshatraName,
    pada: pranapadaNak.pada,
    rashiHouse: ((pranapadaSignIdx - ascSignIndex + 12) % 12) + 1,
    bhavaHouse: findBhavaHouse(pranapadaLon, bhavaCusps),
    detailNote: `${ishtakalaVighatis.toFixed(1)} Vighatis · ${modalityLabel}`,
  };

  return {
    input,
    config,
    julianDayUT,
    ahargana,
    kaliyugaYear,
    ayanamsha,
    obliquity: config.ayanamsha.obliquityDeg,
    bhujantaraMinutes: nowPositions.bhujantaraDays * 1440,
    deshantaraMinutes: angles.deshantaraMinutes,
    localMeanTimeHours: angles.localMeanTimeHours,
    ramcTropical: angles.ramcTropical,
    ascendant: {
      longitude: finalLagna,
      signIndex: ascSignIndex,
      signName: RASHI_NAMES[ascSignIndex].en,
      signSanskrit: RASHI_NAMES[ascSignIndex].sa,
      degreeInSign: finalLagna % 30,
      nakshatraIndex: ascNak.nakshatraIndex,
      nakshatraName: ascNak.nakshatraName,
      pada: ascNak.pada,
    },
    mcLongitude: angles.mc,
    bhavaCusps,
    solarEvents,
    specialLagnas: {
      gulika,
      pranapada,
    },
    planets,
    panchanga: {
      tithiNumber,
      tithiName: TITHI_NAMES[tithiIndex],
      paksha,
      tithiProgress: tithiFloat - Math.floor(tithiFloat),
      yogaNumber,
      yogaName,
      karanaNumber,
      karanaName,
      ishtakalaGhatis,
      ishtakalaPalas,
      ishtakalaTotalGhatis,
      ishtakalaFormatted,
      vara: VARA_NAMES[varaIndex].en,
      varaSanskrit: VARA_NAMES[varaIndex].sa,
      isPreSunriseVara: solarEvents.isBeforeSunrise,
      moonNakshatra: moonObj.nakshatraName,
      moonPada: moonObj.pada,
    },
  };
}

export function estimateBijaArcminShift(ahargana: number, bijaRevs: number): number {
  const mahayugaFraction = ahargana / MAHAYUGA_CIVIL_DAYS;
  return mahayugaFraction * bijaRevs * 360 * 60;
}
