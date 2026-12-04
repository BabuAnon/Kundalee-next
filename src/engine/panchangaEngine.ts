/**
 * Surya Siddhanta Complete Panchanga & Muhurta Engine (Panc01 Refined) — Update v1.1
 *
 * - Two-Pass Local Sunrise & Sunset (current civil day + next civil day)
 * - Five Limbs (Tithi, Vara, Nakshatra, Yoga, Karana) with exact local transition times via bisection
 * - Daily Muhurta & Inauspicious Windows (Brahma Muhurta, Abhijit Muhurta, Rahu Kaal, Yamaganda, Gulika Kaal)
 * - 8 Day + 8 Night Choghadiya Table with Auspicious / Neutral / Inauspicious tags
 * - 24 Planetary Horas (Sunrise to Next Sunrise) in Chaldean order
 *
 * Reuses frozen suryaSiddhanta.ts calculations. 100% client-side TypeScript, ZERO AI API calls.
 */

import { ClassicalPlanetId } from './kundaleeAnalysis';
import {
  BirthInput,
  NAKSHATRA_LIST,
  PlanetId,
  SuryaSiddhantaConfig,
  YOGA_NAMES,
  calculateBirthChart,
  computeLocalSunriseSunset,
  dateToJulianDayUT,
  julianDayToDate,
  normalize360,
} from './suryaSiddhanta';

export interface PanchangaLocationInput {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  utcOffset: number;
  latitude: number;
  longitude: number;
  locationName: string;
}

const TITHI_NAMES_15: ReadonlyArray<string> = [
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
];

const TITHI_DEITIES_15: ReadonlyArray<string> = [
  'Agni (Fire)',
  'Brahma (Creator)',
  'Gauri / Parvati',
  'Ganesha',
  'Naga (Serpents)',
  'Kartikeya',
  'Surya (Sun)',
  'Shiva / Rudra',
  'Durga',
  'Yama / Dharma',
  'Vishwadevas',
  'Vishnu',
  'Kamadeva',
  'Shiva',
  'Chandra (Purnima) / Pitris (Amavasya)',
];

const MOVABLE_KARANAS: ReadonlyArray<string> = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Garaja',
  'Vanija',
  'Vishti (Bhadra)',
];

const WEEKDAY_INFO: ReadonlyArray<{
  en: string;
  sanskrit: string;
  lord: ClassicalPlanetId;
}> = [
  { en: 'Sunday', sanskrit: 'Ravivara', lord: 'Sun' },
  { en: 'Monday', sanskrit: 'Somavara', lord: 'Moon' },
  { en: 'Tuesday', sanskrit: 'Mangalavara', lord: 'Mars' },
  { en: 'Wednesday', sanskrit: 'Budhavara', lord: 'Mercury' },
  { en: 'Thursday', sanskrit: 'Guruvara', lord: 'Jupiter' },
  { en: 'Friday', sanskrit: 'Shukravara', lord: 'Venus' },
  { en: 'Saturday', sanskrit: 'Shanivara', lord: 'Saturn' },
];

export interface LimbDetail {
  index: number;
  name: string;
  subDetail: string;
  extraDetail: string;
  progressPct: number;
  endJD: number;
  endTimeLabel: string; // e.g. "18:42" or "02:15 (+1d)"
  nextName: string;
}

export interface MuhurtaWindow {
  id: string;
  name: string;
  sanskrit: string;
  kind: 'Auspicious' | 'Inauspicious';
  startJD: number;
  endJD: number;
  startLabel: string;
  endLabel: string;
  durationMinutes: number;
  isActiveNow: boolean;
  note: string;
}

export type ChoghadiyaQuality = 'Auspicious' | 'Neutral' | 'Inauspicious';

export interface ChoghadiyaSlot {
  index: number; // 1..8
  period: 'Day' | 'Night';
  name: 'Amrit' | 'Shubh' | 'Labh' | 'Char' | 'Rog' | 'Kaal' | 'Udveg';
  lord: ClassicalPlanetId;
  quality: ChoghadiyaQuality;
  startJD: number;
  endJD: number;
  startLabel: string;
  endLabel: string;
  isActiveNow: boolean;
}

export interface PlanetaryHoraSlot {
  horaNumber: number; // 1..24
  period: 'Day' | 'Night';
  lord: ClassicalPlanetId;
  startJD: number;
  endJD: number;
  startLabel: string;
  endLabel: string;
  isActiveNow: boolean;
}

export interface PanchangaResult {
  input: PanchangaLocationInput;
  selectedJD: number;
  vedicWeekdayIndex: number; // 0=Sun..6=Sat (sunrise-to-sunrise)
  sunriseJD: number;
  sunsetJD: number;
  nextSunriseJD: number;
  sunriseLabel: string;
  sunsetLabel: string;
  nextSunriseLabel: string;
  dinamanaHours: number;
  ratrimanaHours: number;
  sunSignName: string;
  moonSignName: string;
  tithi: LimbDetail & { paksha: 'Shukla' | 'Krishna'; deity: string };
  vara: {
    weekdayIndex: number;
    name: string;
    sanskrit: string;
    lord: ClassicalPlanetId;
    note: string;
  };
  nakshatra: LimbDetail & { pada: number; lord: PlanetId };
  yoga: LimbDetail;
  karana: LimbDetail;
  muhurtas: MuhurtaWindow[];
  dayChoghadiya: ChoghadiyaSlot[];
  nightChoghadiya: ChoghadiyaSlot[];
  horas: PlanetaryHoraSlot[];
}

function addDaysToCivilDate(
  year: number,
  month: number,
  day: number,
  deltaDays: number
): { year: number; month: number; day: number } {
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

function formatLocalHHMM(
  jdUT: number,
  utcOffset: number,
  baseDateStr: string
): string {
  const d = julianDayToDate(jdUT, utcOffset);
  const hh = String(d.hour).padStart(2, '0');
  const mm = String(d.minute).padStart(2, '0');
  const dStr = `${String(d.year).padStart(4, '0')}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
  if (dStr === baseDateStr) return `${hh}:${mm}`;
  if (dStr > baseDateStr) return `${hh}:${mm} (+1d)`;
  return `${hh}:${mm} (-1d)`;
}

function getTithiName(tithi1to30: number): {
  name: string;
  paksha: 'Shukla' | 'Krishna';
  deity: string;
} {
  const paksha: 'Shukla' | 'Krishna' = tithi1to30 <= 15 ? 'Shukla' : 'Krishna';
  const idx = (tithi1to30 - 1) % 15;
  let name = TITHI_NAMES_15[idx];
  if (tithi1to30 === 30) name = 'Amavasya';
  let deity = TITHI_DEITIES_15[idx];
  if (tithi1to30 === 15) deity = 'Chandra (Moon)';
  if (tithi1to30 === 30) deity = 'Pitris (Ancestors)';
  return { name: `${paksha} ${name}`, paksha, deity };
}

function getKaranaName(karana1to60: number): string {
  if (karana1to60 === 1) return 'Kimstughna (Fixed)';
  if (karana1to60 === 58) return 'Shakuni (Fixed)';
  if (karana1to60 === 59) return 'Chatushpada (Fixed)';
  if (karana1to60 === 60) return 'Naga (Fixed)';
  return MOVABLE_KARANAS[(karana1to60 - 2) % 7];
}

function evaluateSunMoonAtJD(
  jdUT: number,
  loc: PanchangaLocationInput,
  config: SuryaSiddhantaConfig
): { sunLon: number; moonLon: number } {
  const d = julianDayToDate(jdUT, loc.utcOffset);
  const input: BirthInput = {
    name: 'Panchanga Sample',
    date: `${String(d.year).padStart(4, '0')}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`,
    time: `${String(d.hour).padStart(2, '0')}:${String(d.minute).padStart(2, '0')}:${String(d.second).padStart(2, '0')}`,
    utcOffset: loc.utcOffset,
    latitude: loc.latitude,
    longitude: loc.longitude,
    locationName: loc.locationName,
  };
  const c = calculateBirthChart(input, config);
  return {
    sunLon: c.planets[0].longitude,
    moonLon: c.planets[1].longitude,
  };
}

/**
 * Exact bisection root-finder for Panchanga limb transition times (precision < 30 seconds).
 * `evalIndex(jd)` returns the integer limb index at `jd`.
 */
function findLimbEndJD(
  startJD: number,
  currentIdx: number,
  approxSpanDays: number,
  evalIndex: (jd: number) => number
): number {
  let lo = startJD;
  let hi = startJD + Math.max(0.05, approxSpanDays * 0.5);

  // Expand upper bracket until limb index changes (up to +2.2 days safely)
  let step = Math.max(0.08, approxSpanDays * 0.45);
  let guard = 0;
  while (evalIndex(hi) === currentIdx && guard < 12) {
    lo = hi;
    hi += step;
    step *= 1.15;
    guard++;
  }

  // Bisect to < 0.0003 days (~25 seconds)
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    if (evalIndex(mid) === currentIdx) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return hi;
}

// Rahu Kaal, Yamaganda, Gulika Kaal 1-based eighth-of-day indices by weekday (0=Sun..6=Sat)
const RAHU_KAAL_SEGMENT: ReadonlyArray<number> = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_SEGMENT: ReadonlyArray<number> = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_KAAL_SEGMENT: ReadonlyArray<number> = [7, 6, 5, 4, 3, 2, 1];

// Classical Choghadiya definitions
type ChoghadiyaName = ChoghadiyaSlot['name'];
const CHOGHADIYA_META: Record<
  ChoghadiyaName,
  { lord: ClassicalPlanetId; quality: ChoghadiyaQuality }
> = {
  Amrit: { lord: 'Moon', quality: 'Auspicious' },
  Shubh: { lord: 'Jupiter', quality: 'Auspicious' },
  Labh: { lord: 'Mercury', quality: 'Auspicious' },
  Char: { lord: 'Venus', quality: 'Neutral' },
  Rog: { lord: 'Mars', quality: 'Inauspicious' },
  Kaal: { lord: 'Saturn', quality: 'Inauspicious' },
  Udveg: { lord: 'Sun', quality: 'Inauspicious' },
};

const DAY_CHOGHADIYA_CYCLE: ReadonlyArray<ChoghadiyaName> = [
  'Udveg',
  'Char',
  'Labh',
  'Amrit',
  'Kaal',
  'Shubh',
  'Rog',
];
const DAY_CHOGHADIYA_START: ReadonlyArray<number> = [0, 3, 6, 2, 5, 1, 4]; // Sun..Sat

const NIGHT_CHOGHADIYA_CYCLE: ReadonlyArray<ChoghadiyaName> = [
  'Shubh',
  'Amrit',
  'Char',
  'Rog',
  'Kaal',
  'Labh',
  'Udveg',
];
const NIGHT_CHOGHADIYA_START: ReadonlyArray<number> = [0, 2, 4, 6, 1, 3, 5]; // Sun..Sat

// Chaldean order for 24 Planetary Horas
const CHALDEAN_ORDER: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Saturn',
  'Jupiter',
  'Mars',
];

export function computePanchangaAndMuhurta(
  input: PanchangaLocationInput,
  config: SuryaSiddhantaConfig
): PanchangaResult {
  const [y, m, d] = input.date.split('-').map(Number);
  const [hh, mi, ss] = input.time.split(':').map(Number);
  const year = y || 2026;
  const month = m || 1;
  const day = d || 1;
  const hour = hh || 0;
  const minute = mi || 0;
  const second = ss || 0;

  const selectedJD = dateToJulianDayUT(
    year,
    month,
    day,
    hour,
    minute,
    second,
    input.utcOffset
  );

  // Two-Pass Sunrise/Sunset for current date, previous date (if before sunrise), and next date
  const todaySolar = computeLocalSunriseSunset(
    year,
    month,
    day,
    input.utcOffset,
    input.latitude,
    input.longitude,
    selectedJD,
    config
  );

  let sunriseJD = todaySolar.sunriseJDUT;
  let sunsetJD = todaySolar.sunsetJDUT;
  let vedicCivilDate = { year, month, day };

  if (selectedJD < todaySolar.sunriseJDUT) {
    // Before local sunrise: Vedic day belongs to previous sunrise
    const prev = addDaysToCivilDate(year, month, day, -1);
    const prevSolar = computeLocalSunriseSunset(
      prev.year,
      prev.month,
      prev.day,
      input.utcOffset,
      input.latitude,
      input.longitude,
      selectedJD,
      config
    );
    sunriseJD = prevSolar.sunriseJDUT;
    sunsetJD = prevSolar.sunsetJDUT;
    vedicCivilDate = prev;
  }

  const nextCivil = addDaysToCivilDate(
    vedicCivilDate.year,
    vedicCivilDate.month,
    vedicCivilDate.day,
    1
  );
  const nextSolar = computeLocalSunriseSunset(
    nextCivil.year,
    nextCivil.month,
    nextCivil.day,
    input.utcOffset,
    input.latitude,
    input.longitude,
    selectedJD,
    config
  );
  const nextSunriseJD = nextSolar.sunriseJDUT;

  const dinamanaDays = sunsetJD - sunriseJD;
  const ratrimanaDays = nextSunriseJD - sunsetJD;
  const dinamanaHours = dinamanaDays * 24;
  const ratrimanaHours = ratrimanaDays * 24;

  // Vedic weekday (0=Sun..6=Sat) based on the active sunrise civil date
  const vedicWeekdayIndex = new Date(
    Date.UTC(vedicCivilDate.year, vedicCivilDate.month - 1, vedicCivilDate.day)
  ).getUTCDay();
  const weekdayDef = WEEKDAY_INFO[vedicWeekdayIndex];

  // Current chart at selected time
  const baseChart = calculateBirthChart(
    {
      name: 'Panchanga Instant',
      date: input.date,
      time: input.time,
      utcOffset: input.utcOffset,
      latitude: input.latitude,
      longitude: input.longitude,
      locationName: input.locationName,
    },
    config
  );

  const sunLon = baseChart.planets[0].longitude;
  const moonLon = baseChart.planets[1].longitude;

  // 1. Tithi (1..30)
  const tithiVal = normalize360(moonLon - sunLon) / 12;
  const tithiIdx = Math.floor(tithiVal) + 1;
  const tithiProg = (tithiVal - Math.floor(tithiVal)) * 100;
  const tithiEndJD = findLimbEndJD(selectedJD, tithiIdx, 0.98 * (1 - tithiProg / 100), (jd) => {
    const s = evaluateSunMoonAtJD(jd, input, config);
    return Math.floor(normalize360(s.moonLon - s.sunLon) / 12) + 1;
  });
  const tithiInfo = getTithiName(tithiIdx);
  const nextTithiInfo = getTithiName((tithiIdx % 30) + 1);

  // 2. Nakshatra (0..26)
  const nakVal = moonLon / (360 / 27);
  const nakIdx = Math.floor(nakVal) % 27;
  const nakProg = (nakVal - Math.floor(nakVal)) * 100;
  const nakPada = Math.min(4, Math.floor(((nakVal - Math.floor(nakVal)) * 4)) + 1);
  const nakEndJD = findLimbEndJD(selectedJD, nakIdx, 1.01 * (1 - nakProg / 100), (jd) => {
    const s = evaluateSunMoonAtJD(jd, input, config);
    return Math.floor(s.moonLon / (360 / 27)) % 27;
  });
  const nakDef = NAKSHATRA_LIST[nakIdx];
  const nextNakDef = NAKSHATRA_LIST[(nakIdx + 1) % 27];

  // 3. Yoga (0..26)
  const yogaVal = normalize360(sunLon + moonLon) / (360 / 27);
  const yogaIdx = Math.floor(yogaVal) % 27;
  const yogaProg = (yogaVal - Math.floor(yogaVal)) * 100;
  const yogaEndJD = findLimbEndJD(selectedJD, yogaIdx, 0.94 * (1 - yogaProg / 100), (jd) => {
    const s = evaluateSunMoonAtJD(jd, input, config);
    return Math.floor(normalize360(s.sunLon + s.moonLon) / (360 / 27)) % 27;
  });

  // 4. Karana (1..60)
  const karanaVal = normalize360(moonLon - sunLon) / 6;
  const karanaIdx = Math.floor(karanaVal) + 1;
  const karanaProg = (karanaVal - Math.floor(karanaVal)) * 100;
  const karanaEndJD = findLimbEndJD(selectedJD, karanaIdx, 0.49 * (1 - karanaProg / 100), (jd) => {
    const s = evaluateSunMoonAtJD(jd, input, config);
    return Math.floor(normalize360(s.moonLon - s.sunLon) / 6) + 1;
  });
  const karanaName = getKaranaName(karanaIdx);
  const nextKaranaName = getKaranaName((karanaIdx % 60) + 1);

  // Daily Muhurta & Inauspicious Windows
  const dayEighth = dinamanaDays / 8;
  const brahmaStart = sunriseJD - 96 / 1440;
  const brahmaEnd = sunriseJD - 48 / 1440;
  const abhijitStart = sunriseJD + (7 / 15) * dinamanaDays;
  const abhijitEnd = sunriseJD + (8 / 15) * dinamanaDays;

  const rahuSeg = RAHU_KAAL_SEGMENT[vedicWeekdayIndex];
  const rahuStart = sunriseJD + (rahuSeg - 1) * dayEighth;
  const rahuEnd = sunriseJD + rahuSeg * dayEighth;

  const yamaSeg = YAMAGANDA_SEGMENT[vedicWeekdayIndex];
  const yamaStart = sunriseJD + (yamaSeg - 1) * dayEighth;
  const yamaEnd = sunriseJD + yamaSeg * dayEighth;

  const gulikaSeg = GULIKA_KAAL_SEGMENT[vedicWeekdayIndex];
  const gulikaStart = sunriseJD + (gulikaSeg - 1) * dayEighth;
  const gulikaEnd = sunriseJD + gulikaSeg * dayEighth;

  const makeMuhurta = (
    id: string,
    name: string,
    sanskrit: string,
    kind: 'Auspicious' | 'Inauspicious',
    startJD: number,
    endJD: number,
    note: string
  ): MuhurtaWindow => ({
    id,
    name,
    sanskrit,
    kind,
    startJD,
    endJD,
    startLabel: formatLocalHHMM(startJD, input.utcOffset, input.date),
    endLabel: formatLocalHHMM(endJD, input.utcOffset, input.date),
    durationMinutes: Math.round((endJD - startJD) * 1440),
    isActiveNow: selectedJD >= startJD && selectedJD < endJD,
    note,
  });

  const muhurtas: MuhurtaWindow[] = [
    makeMuhurta(
      'brahma',
      'Brahma Muhurta',
      'Brāhma Muhūrta',
      'Auspicious',
      brahmaStart,
      brahmaEnd,
      '96 to 48 min before sunrise — ideal for meditation, study & sankalpa.'
    ),
    makeMuhurta(
      'abhijit',
      'Abhijit Muhurta',
      'Abhijit Muhūrta',
      'Auspicious',
      abhijitStart,
      abhijitEnd,
      vedicWeekdayIndex === 3
        ? 'Middle 1/15th of Dinamana (traditionally avoided for north travel on Wednesdays).'
        : 'Middle 1/15th of Dinamana — universally auspicious midday Muhurta.'
    ),
    makeMuhurta(
      'rahu',
      'Rahu Kaal',
      'Rāhu Kāla',
      'Inauspicious',
      rahuStart,
      rahuEnd,
      `Segment #${rahuSeg}/8 of Dinamana for ${weekdayDef.en} — avoid initiating new ventures.`
    ),
    makeMuhurta(
      'yamaganda',
      'Yamaganda Kaal',
      'Yamagaṇḍa',
      'Inauspicious',
      yamaStart,
      yamaEnd,
      `Segment #${yamaSeg}/8 of Dinamana for ${weekdayDef.en} — inauspicious for journeys & beginnings.`
    ),
    makeMuhurta(
      'gulika',
      'Gulika Kaal',
      'Gulika Kāla',
      'Inauspicious',
      gulikaStart,
      gulikaEnd,
      `Segment #${gulikaSeg}/8 of Dinamana for ${weekdayDef.en} — Saturn's portion (repeats outcomes).`
    ),
  ];

  // 8 Day + 8 Night Choghadiyas
  const dayChoghadiya: ChoghadiyaSlot[] = [];
  const dayStartIdx = DAY_CHOGHADIYA_START[vedicWeekdayIndex];
  for (let i = 0; i < 8; i++) {
    const name = DAY_CHOGHADIYA_CYCLE[(dayStartIdx + i) % 7];
    const meta = CHOGHADIYA_META[name];
    const sJD = sunriseJD + i * dayEighth;
    const eJD = sunriseJD + (i + 1) * dayEighth;
    dayChoghadiya.push({
      index: i + 1,
      period: 'Day',
      name,
      lord: meta.lord,
      quality: meta.quality,
      startJD: sJD,
      endJD: eJD,
      startLabel: formatLocalHHMM(sJD, input.utcOffset, input.date),
      endLabel: formatLocalHHMM(eJD, input.utcOffset, input.date),
      isActiveNow: selectedJD >= sJD && selectedJD < eJD,
    });
  }

  const nightEighth = ratrimanaDays / 8;
  const nightChoghadiya: ChoghadiyaSlot[] = [];
  const nightStartIdx = NIGHT_CHOGHADIYA_START[vedicWeekdayIndex];
  for (let i = 0; i < 8; i++) {
    const name = NIGHT_CHOGHADIYA_CYCLE[(nightStartIdx + i) % 7];
    const meta = CHOGHADIYA_META[name];
    const sJD = sunsetJD + i * nightEighth;
    const eJD = sunsetJD + (i + 1) * nightEighth;
    nightChoghadiya.push({
      index: i + 1,
      period: 'Night',
      name,
      lord: meta.lord,
      quality: meta.quality,
      startJD: sJD,
      endJD: eJD,
      startLabel: formatLocalHHMM(sJD, input.utcOffset, input.date),
      endLabel: formatLocalHHMM(eJD, input.utcOffset, input.date),
      isActiveNow: selectedJD >= sJD && selectedJD < eJD,
    });
  }

  // 24 Planetary Horas (12 Day + 12 Night in Chaldean order starting from Vara lord)
  const dayHoraLen = dinamanaDays / 12;
  const nightHoraLen = ratrimanaDays / 12;
  const startChaldeanIdx = CHALDEAN_ORDER.indexOf(weekdayDef.lord);
  const horas: PlanetaryHoraSlot[] = [];

  for (let h = 0; h < 24; h++) {
    const isDay = h < 12;
    const sJD = isDay ? sunriseJD + h * dayHoraLen : sunsetJD + (h - 12) * nightHoraLen;
    const eJD = isDay ? sunriseJD + (h + 1) * dayHoraLen : sunsetJD + (h - 11) * nightHoraLen;
    const lord = CHALDEAN_ORDER[(startChaldeanIdx + h) % 7];
    horas.push({
      horaNumber: h + 1,
      period: isDay ? 'Day' : 'Night',
      lord,
      startJD: sJD,
      endJD: eJD,
      startLabel: formatLocalHHMM(sJD, input.utcOffset, input.date),
      endLabel: formatLocalHHMM(eJD, input.utcOffset, input.date),
      isActiveNow: selectedJD >= sJD && selectedJD < eJD,
    });
  }

  return {
    input,
    selectedJD,
    vedicWeekdayIndex,
    sunriseJD,
    sunsetJD,
    nextSunriseJD,
    sunriseLabel: formatLocalHHMM(sunriseJD, input.utcOffset, input.date),
    sunsetLabel: formatLocalHHMM(sunsetJD, input.utcOffset, input.date),
    nextSunriseLabel: formatLocalHHMM(nextSunriseJD, input.utcOffset, input.date),
    dinamanaHours,
    ratrimanaHours,
    sunSignName: baseChart.planets[0].signName,
    moonSignName: baseChart.planets[1].signName,
    tithi: {
      index: tithiIdx,
      name: tithiInfo.name,
      subDetail: `${tithiInfo.paksha} Paksha · #${tithiIdx}/30`,
      extraDetail: `Deity: ${tithiInfo.deity}`,
      progressPct: tithiProg,
      endJD: tithiEndJD,
      endTimeLabel: formatLocalHHMM(tithiEndJD, input.utcOffset, input.date),
      nextName: nextTithiInfo.name,
      paksha: tithiInfo.paksha,
      deity: tithiInfo.deity,
    },
    vara: {
      weekdayIndex: vedicWeekdayIndex,
      name: weekdayDef.en,
      sanskrit: weekdayDef.sanskrit,
      lord: weekdayDef.lord,
      note:
        selectedJD < todaySolar.sunriseJDUT
          ? `Pre-sunrise instant — Vedic day continues as ${weekdayDef.en} until ${formatLocalHHMM(todaySolar.sunriseJDUT, input.utcOffset, input.date)}`
          : `Sunrise-to-sunrise Vedic day ruled by ${weekdayDef.lord}`,
    },
    nakshatra: {
      index: nakIdx + 1,
      name: nakDef.name,
      subDetail: `Pada ${nakPada} · Lord: ${nakDef.lord}`,
      extraDetail: `Nakshatra #${nakIdx + 1}/27`,
      progressPct: nakProg,
      endJD: nakEndJD,
      endTimeLabel: formatLocalHHMM(nakEndJD, input.utcOffset, input.date),
      nextName: nextNakDef.name,
      pada: nakPada,
      lord: nakDef.lord,
    },
    yoga: {
      index: yogaIdx + 1,
      name: YOGA_NAMES[yogaIdx],
      subDetail: `Nitya Yoga #${yogaIdx + 1}/27`,
      extraDetail: `Sun + Moon combined sidereal arc`,
      progressPct: yogaProg,
      endJD: yogaEndJD,
      endTimeLabel: formatLocalHHMM(yogaEndJD, input.utcOffset, input.date),
      nextName: YOGA_NAMES[(yogaIdx + 1) % 27],
    },
    karana: {
      index: karanaIdx,
      name: karanaName,
      subDetail: `Half-Tithi #${karanaIdx}/60`,
      extraDetail: karanaName.includes('Vishti')
        ? 'Bhadra Karana — avoid auspicious beginnings'
        : 'Active half-tithi segment',
      progressPct: karanaProg,
      endJD: karanaEndJD,
      endTimeLabel: formatLocalHHMM(karanaEndJD, input.utcOffset, input.date),
      nextName: nextKaranaName,
    },
    muhurtas,
    dayChoghadiya,
    nightChoghadiya,
    horas,
  };
}
