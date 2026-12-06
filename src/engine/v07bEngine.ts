/**
 * Kundalee Next v0.7b Analytical Engine
 *
 * Implements the remaining Milestone 1 classical Kundalee modules:
 * - A. Exact `A11_Gulik` Gulika, Mandi, Pranapada, 5 Dhuma-family Aprakash Grahas
 *      & 4 Time-Portion Upagrahas (Kala, Mrityu, Ardhaprahara, Yamaghantaka)
 * - B. Exact `A54_ShodhanAshtakvarg` (Trikona Shodhana, Ekadhipatya Shodhana,
 *      Rashi/Graha/Shodhya Pinda Sadhana & `Proc_94_1` Nakshatra/Rashi Triggers)
 * - C. Planetary Avasthas (`A31_Avasthaadi`: Baladi, Jagradadi, Deeptadi)
 * - D. 12-House Argala & Virodhargala (`frmArgala`) for Lagna, Moon & Arudha Lagna
 * - E. Classical Ayu (`A10_Aayu`: Pindayu with Haranas, Nisargayu & Amsayu)
 *
 * 100% deterministic client-side TypeScript (Zero AI API calls).
 * Does NOT modify any planetary position math in `suryaSiddhanta.ts`.
 */

import { computeArudhaPadas } from './advancedKundalee';
import { ASHTAKAVARGA_PLANETS, AshtakavargaResult } from './ashtakavarga';
import { CLASSICAL_PLANETS, DEBILITATION_LONGITUDES } from './balaEngine';
import {
  ClassicalPlanetId,
  RASHI_LORDS,
  UchchadiInfo,
  computeSphutaDrishtiVirupas,
  computeUchchadiMap,
  getNaisargikaScore,
  getTatkalikaScore,
} from './kundaleeAnalysis';
import {
  ChartCalculationResult,
  NAKSHATRA_LIST,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  computeAhargana,
  computeAyanamsha,
  computeTrueSunLongitudeAtJD,
  findBhavaHouse,
  getNakshatraInfo,
  normalize360,
  positiveMod,
  shortestAngleDiff,
} from './suryaSiddhanta';
import { computeVargaSign } from './vargas';

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

const VARA_TO_SUNDAY_ZERO: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

// ===========================================================================
// A. EXACT `A11_Gulik` GULIKA, MANDI, PRANAPADA & UPAGRAHAS
// ===========================================================================

export type UpagrahaGroup = 'special' | 'dhuma' | 'time';

export interface UpagrahaPoint {
  id: string;
  name: string;
  sanskritName: string;
  group: UpagrahaGroup;
  rulingPlanet: string;
  longitude: number;
  signIndex: number;
  signName: string;
  signSanskrit: string;
  degreeInSign: number;
  nakshatraIndex: number;
  nakshatraName: string;
  nakshatraLord: PlanetId;
  pada: number;
  rashiHouse: number;
  bhavaHouse: number;
  ghatisFromSunrise: number | null;
  formulaNote: string;
}

export interface UpagrahaSuiteResult {
  weekdayIndex: number; // Sun=0..Sat=6
  weekdayName: string;
  isDayBirth: boolean;
  dinamanaGhatis: number;
  ratrimanaGhatis: number;
  portionGhatis: number;
  gulikaGhatis: number;
  mandiGhatis: number;
  points: UpagrahaPoint[];
  gulika: UpagrahaPoint;
  mandi: UpagrahaPoint;
  pranapada: UpagrahaPoint;
}

/**
 * Exact `C10_Lagna` quadrant rising-time helper (in minutes), mirrored read-only
 * from `suryaSiddhanta.ts` so `A11_Gulik` uses identical rising times.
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
  const raArg =
    (sinTheta * Math.cos(24.0 / dQ)) / Math.cos((24.0 * sinTheta) / dQ);
  const raMin =
    raArg >= 1
      ? 360.0
      : raArg <= -1
        ? -360.0
        : 4.0 *
          dQ *
          Math.atan(raArg / Math.sqrt(Math.max(1e-15, 1.0 - raArg * raArg)));
  return raMin + charaMin;
}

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

function createLagnaAtGhatisSolver(chart: ChartCalculationResult): (ghatis: number) => number {
  const effectiveSunriseJD =
    chart.julianDayUT - chart.panchanga.ishtakalaTotalGhatis / 60.0;
  const sunriseAhargana = computeAhargana(effectiveSunriseJD);
  const ayanSunrise = computeAyanamsha(sunriseAhargana, chart.config);
  const trueSunSunrise = computeTrueSunLongitudeAtJD(
    effectiveSunriseJD,
    chart.config
  );
  const sayanaSunriseSun = normalize360(trueSunSunrise + ayanSunrise);
  const lat = Math.max(-65.5, Math.min(65.5, chart.input.latitude));
  const tSunrise = lagnaRiseAt(lat, sayanaSunriseSun);
  const ayanDriftPerGhati = 0.015 / 365.258756481482 / 60.0;

  return (ghatisAfterSunrise: number): number => {
    const elapsedMin = positiveMod(ghatisAfterSunrise * 24.0, 1440.0);
    const tTarget = positiveMod(tSunrise + elapsedMin, 1440.0);

    let lo = 0.0;
    let hi = 360.0;
    for (let iter = 0; iter < 80; iter++) {
      const mid = 0.5 * (lo + hi);
      if (lagnaRiseAt(lat, mid) < tTarget) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const tropicalAsc = 0.5 * (lo + hi);
    const ayanAtMoment = ayanSunrise + ayanDriftPerGhati * ghatisAfterSunrise;
    const sunAtMoment = computeTrueSunLongitudeAtJD(
      effectiveSunriseJD + ghatisAfterSunrise / 60.0,
      chart.config
    );
    const sunMotion = normalize360(sunAtMoment - trueSunSunrise);
    return normalize360(tropicalAsc - ayanAtMoment + sunMotion);
  };
}

function makeUpagrahaPoint(
  chart: ChartCalculationResult,
  id: string,
  name: string,
  sanskritName: string,
  group: UpagrahaGroup,
  rulingPlanet: string,
  longitude: number,
  ghatisFromSunrise: number | null,
  formulaNote: string
): UpagrahaPoint {
  const norm = normalize360(longitude);
  const signIndex = Math.floor(norm / 30) % 12;
  const nak = getNakshatraInfo(norm);
  const rashiHouse = ((signIndex - chart.ascendant.signIndex + 12) % 12) + 1;
  const bhavaHouse = findBhavaHouse(norm, chart.bhavaCusps);

  return {
    id,
    name,
    sanskritName,
    group,
    rulingPlanet,
    longitude: norm,
    signIndex,
    signName: RASHI_NAMES[signIndex].en,
    signSanskrit: RASHI_NAMES[signIndex].sa,
    degreeInSign: norm % 30,
    nakshatraIndex: nak.nakshatraIndex,
    nakshatraName: nak.nakshatraName,
    nakshatraLord: nak.nakshatraLord,
    pada: nak.pada,
    rashiHouse,
    bhavaHouse,
    ghatisFromSunrise,
    formulaNote,
  };
}

export function computeUpagrahaSuite(
  chart: ChartCalculationResult
): UpagrahaSuiteResult {
  const w = VARA_TO_SUNDAY_ZERO[chart.panchanga.vara] ?? 0;
  const rawDayHours =
    chart.solarEvents.sunsetClockHours - chart.solarEvents.sunriseClockHours;
  const dayHours =
    rawDayHours > 0 ? rawDayHours : chart.solarEvents.dayDurationHours;
  const dinamanaGhatis = dayHours * 2.5;
  const ratrimanaGhatis = 60 - dinamanaGhatis;

  const isDayBirth =
    chart.julianDayUT >= chart.solarEvents.sunriseJDUT &&
    chart.julianDayUT < chart.solarEvents.sunsetJDUT;

  const portionGhatis = isDayBirth ? dinamanaGhatis / 8 : ratrimanaGhatis / 8;
  const solveLagna = createLagnaAtGhatisSolver(chart);

  // Helper for exact 1/8th-part time-of-day Upagraha (p: Sun=0..Sat=6)
  const portionIndexForLord = (p: number): number => {
    if (isDayBirth) {
      return ((p - w + 7) % 7) + 1;
    }
    const nightStart = (w + 4) % 7;
    return ((p - nightStart + 7) % 7) + 1;
  };

  const ghatisForEndOfPortion = (idx1to7: number): number =>
    isDayBirth
      ? (dinamanaGhatis / 8) * idx1to7
      : dinamanaGhatis + (ratrimanaGhatis / 8) * idx1to7;

  // Exact A11_Gulik Gulika & Mandi
  const gulikaIdx = isDayBirth ? 7 - w : 7 - ((w + 4) % 7);
  const gulikaGhatis = ghatisForEndOfPortion(gulikaIdx);
  const mandiGhatis = gulikaGhatis - portionGhatis;

  const gulika = makeUpagrahaPoint(
    chart,
    'Gulika',
    'Gulika',
    'Gulika (A11_Gulik)',
    'special',
    'Saturn',
    solveLagna(gulikaGhatis),
    gulikaGhatis,
    isDayBirth
      ? `Day Saturn portion #${gulikaIdx}/8 end (${gulikaGhatis.toFixed(2)} Gh)`
      : `Night Saturn portion #${gulikaIdx}/8 end (${gulikaGhatis.toFixed(2)} Gh)`
  );

  const mandi = makeUpagrahaPoint(
    chart,
    'Mandi',
    'Mandi',
    'Mandi (Start of Saturn Portion)',
    'special',
    'Saturn',
    solveLagna(mandiGhatis),
    mandiGhatis,
    `Start of Saturn portion #${gulikaIdx}/8 (${mandiGhatis.toFixed(2)} Gh)`
  );

  // Exact Pranapada
  const sun = chart.planets[0];
  const vighatisDiv15 = chart.panchanga.ishtakalaTotalGhatis * 4;
  const sunModality = sun.signIndex % 3; // 0=Movable, 1=Fixed, 2=Dual
  const modalityOffset = sunModality === 0 ? 0 : sunModality === 1 ? 240 : 120;
  const modalityLabel =
    sunModality === 0
      ? 'Movable (+0°)'
      : sunModality === 1
        ? 'Fixed (+240°)'
        : 'Dual (+120°)';
  const pranapadaLon = normalize360(
    sun.longitude + modalityOffset + vighatisDiv15 * 30
  );

  const pranapada = makeUpagrahaPoint(
    chart,
    'Pranapada',
    'Pranapada',
    'Pranapada Lagna',
    'special',
    'Sun + Ishtakala',
    pranapadaLon,
    chart.panchanga.ishtakalaTotalGhatis,
    `Sun + ${modalityLabel} + (${vighatisDiv15.toFixed(2)} × 30°)`
  );

  // 5 Dhuma-family Aprakash Grahas from True Sun
  const dhumaLon = normalize360(sun.longitude + 133 + 20 / 60);
  const vyatipataLon = normalize360(360 - dhumaLon);
  const pariveshaLon = normalize360(vyatipataLon + 180);
  const indrachapaLon = normalize360(360 - pariveshaLon);
  const upaketuLon = normalize360(indrachapaLon + 16 + 40 / 60);

  const dhuma = makeUpagrahaPoint(
    chart,
    'Dhuma',
    'Dhuma',
    'Dhooma (Smoke)',
    'dhuma',
    'Mars-like',
    dhumaLon,
    null,
    'True Sun + 133° 20′'
  );
  const vyatipata = makeUpagrahaPoint(
    chart,
    'Vyatipata',
    'Vyatipata',
    'Vyatipata (Calamity)',
    'dhuma',
    'Rahu-like',
    vyatipataLon,
    null,
    '360° − Dhuma'
  );
  const parivesha = makeUpagrahaPoint(
    chart,
    'Parivesha',
    'Parivesha',
    'Parivesha (Halo)',
    'dhuma',
    'Moon-like',
    pariveshaLon,
    null,
    'Vyatipata + 180°'
  );
  const indrachapa = makeUpagrahaPoint(
    chart,
    'Indrachapa',
    'Indrachapa',
    'Indrachapa / Kodanda',
    'dhuma',
    'Venus-like',
    indrachapaLon,
    null,
    '360° − Parivesha'
  );
  const upaketu = makeUpagrahaPoint(
    chart,
    'Upaketu',
    'Upaketu',
    'Upaketu / Sikhi',
    'dhuma',
    'Ketu-like',
    upaketuLon,
    null,
    'Indrachapa + 16° 40′'
  );

  // 4 Time-portion (1/8th) Upagrahas: Kala (Sun), Mrityu (Mars), Ardhaprahara (Mercury), Yamaghantaka (Jupiter)
  const timeUpagrahaDefs: Array<{
    id: string;
    name: string;
    sanskrit: string;
    lord: string;
    lordIdx: number;
  }> = [
    { id: 'Kala', name: 'Kala', sanskrit: 'Kala (Son of Sun)', lord: 'Sun', lordIdx: 0 },
    { id: 'Mrityu', name: 'Mrityu', sanskrit: 'Mrityu (Son of Mars)', lord: 'Mars', lordIdx: 2 },
    {
      id: 'Ardhaprahara',
      name: 'Ardhaprahara',
      sanskrit: 'Ardhaprahara (Son of Mercury)',
      lord: 'Mercury',
      lordIdx: 3,
    },
    {
      id: 'Yamaghantaka',
      name: 'Yamaghantaka',
      sanskrit: 'Yamaghantaka (Son of Jupiter)',
      lord: 'Jupiter',
      lordIdx: 4,
    },
  ];

  const timePoints = timeUpagrahaDefs.map((def) => {
    const pIdx = portionIndexForLord(def.lordIdx);
    const gh = ghatisForEndOfPortion(pIdx);
    return makeUpagrahaPoint(
      chart,
      def.id,
      def.name,
      def.sanskrit,
      'time',
      def.lord,
      solveLagna(gh),
      gh,
      `${isDayBirth ? 'Day' : 'Night'} ${def.lord} portion #${pIdx}/8 (${gh.toFixed(2)} Gh)`
    );
  });

  const points: UpagrahaPoint[] = [
    gulika,
    mandi,
    pranapada,
    ...timePoints,
    dhuma,
    vyatipata,
    parivesha,
    indrachapa,
    upaketu,
  ];

  return {
    weekdayIndex: w,
    weekdayName: chart.panchanga.vara,
    isDayBirth,
    dinamanaGhatis,
    ratrimanaGhatis,
    portionGhatis,
    gulikaGhatis,
    mandiGhatis,
    points,
    gulika,
    mandi,
    pranapada,
  };
}

// ===========================================================================
// B. EXACT `A54_ShodhanAshtakvarg` (TRIKONA, EKADHIPATYA & PINDA SADHANA)
// ===========================================================================

/** Exact A54 Rashi Gunakaras (Aries..Pisces) */
export const A54_RASHI_GUNAKARAS: ReadonlyArray<number> = [
  7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12,
];

/** Exact A54 Graha Gunakaras (Sun..Saturn) */
export const A54_GRAHA_GUNAKARAS: Record<ClassicalPlanetId, number> = {
  Sun: 5,
  Moon: 5,
  Mars: 8,
  Mercury: 5,
  Jupiter: 10,
  Venus: 7,
  Saturn: 5,
};

export interface PindaTriggerSet {
  houseFromPlanet: 9 | 10 | 11;
  targetSignIndex: number;
  targetSignName: string;
  reducedBindu: number;
  product: number;
  nakshatraIndices: [number, number, number]; // 0..26
  nakshatraNames: [string, string, string];
  rashiIndices: [number, number, number]; // 0..11
  rashiNames: [string, string, string];
  isDirectFallback: boolean;
}

export interface A54PlanetPindaRow {
  planetId: ClassicalPlanetId;
  abbr: string;
  natalSignIndex: number;
  natalSignName: string;
  trikonaBav: number[];
  trikonaTotal: number;
  ekadhipatyaBav: number[];
  ekadhipatyaTotal: number;
  rashiPinda: number;
  grahaPinda: number;
  shodhyaPinda: number;
  /** Primary & trinal Nakshatras from Shodhya Pinda % 27 */
  baseNakshatras: [string, string, string];
  /** Primary & trinal Rashis from Shodhya Pinda % 12 */
  baseRashis: [string, string, string];
  /** Proc_94_1 multiplied triggers for 9th, 10th, and 11th houses from the planet */
  houseTriggers: [PindaTriggerSet, PindaTriggerSet, PindaTriggerSet];
}

export interface A54ShodhanaResult {
  planets: A54PlanetPindaRow[];
  trikonaSav: number[];
  trikonaSavTotal: number;
  ekadhipatyaSav: number[];
  ekadhipatyaSavTotal: number;
  totalShodhyaPinda: number;
}

function buildTrinalTriggers(value: number): {
  nakIndices: [number, number, number];
  nakNames: [string, string, string];
  rashiIndices: [number, number, number];
  rashiNames: [string, string, string];
} {
  // Classical 1-based remainder: mod 27 (0 -> 27th = Revati idx 26), mod 12 (0 -> 12th = Pisces idx 11)
  const nak1 = positiveMod(value - 1, 27);
  const nak2 = (nak1 + 9) % 27;
  const nak3 = (nak1 + 18) % 27;

  const r1 = positiveMod(value - 1, 12);
  const r2 = (r1 + 4) % 12;
  const r3 = (r1 + 8) % 12;

  return {
    nakIndices: [nak1, nak2, nak3],
    nakNames: [
      NAKSHATRA_LIST[nak1].name,
      NAKSHATRA_LIST[nak2].name,
      NAKSHATRA_LIST[nak3].name,
    ],
    rashiIndices: [r1, r2, r3],
    rashiNames: [
      RASHI_NAMES[r1].en,
      RASHI_NAMES[r2].en,
      RASHI_NAMES[r3].en,
    ],
  };
}

export function computeA54ShodhanaAshtakavarga(
  chart: ChartCalculationResult,
  ashtakavarga: AshtakavargaResult
): A54ShodhanaResult {
  const planetSign = {} as Record<ClassicalPlanetId, number>;

  for (const p of chart.planets) {
    if ((ASHTAKAVARGA_PLANETS as ReadonlyArray<string>).includes(p.id)) {
      const cid = p.id as ClassicalPlanetId;
      planetSign[cid] = ashtakavarga.planetSigns?.[cid] ?? p.signIndex;
    }
  }

  const trikonaSav = new Array<number>(12).fill(0);
  const ekadhipatyaSav = new Array<number>(12).fill(0);

  const planets: A54PlanetPindaRow[] = ASHTAKAVARGA_PLANETS.map((pid) => {
    // Consume canonical Trikona & Ekadhipatya Shodhana BAVs directly from ashtakavarga.ts
    const trikona = [...ashtakavarga.trikona.bav[pid]];
    const eka = [...ashtakavarga.ekadhipatya.bav[pid]];

    for (let s = 0; s < 12; s++) {
      trikonaSav[s] += trikona[s];
      ekadhipatyaSav[s] += eka[s];
    }

    const trikonaTotal = trikona.reduce((a, b) => a + b, 0);
    const ekadhipatyaTotal = eka.reduce((a, b) => a + b, 0);

    // Step 3: Exact A54 Pinda Sadhana
    let rashiPinda = 0;
    for (let s = 0; s < 12; s++) {
      rashiPinda += eka[s] * A54_RASHI_GUNAKARAS[s];
    }

    let grahaPinda = 0;
    for (const gp of ASHTAKAVARGA_PLANETS) {
      grahaPinda += eka[planetSign[gp]] * A54_GRAHA_GUNAKARAS[gp];
    }

    const shodhyaPinda = rashiPinda + grahaPinda;
    const baseTriggers = buildTrinalTriggers(Math.max(1, shodhyaPinda));

    // Step 4: Proc_94_1 Pinda Triggers for 9th, 10th, and 11th houses from planet
    const pSign = planetSign[pid];
    const makeHouseTrigger = (offsetHouse: 9 | 10 | 11): PindaTriggerSet => {
      const targetSignIndex = (pSign + offsetHouse - 1) % 12;
      const reducedBindu = eka[targetSignIndex];
      const product = reducedBindu * shodhyaPinda;
      const isDirectFallback = product <= 0;
      const effectiveVal = isDirectFallback
        ? Math.max(1, shodhyaPinda)
        : product;
      const tr = buildTrinalTriggers(effectiveVal);
      return {
        houseFromPlanet: offsetHouse,
        targetSignIndex,
        targetSignName: RASHI_NAMES[targetSignIndex].en,
        reducedBindu,
        product,
        nakshatraIndices: tr.nakIndices,
        nakshatraNames: tr.nakNames,
        rashiIndices: tr.rashiIndices,
        rashiNames: tr.rashiNames,
        isDirectFallback,
      };
    };

    return {
      planetId: pid,
      abbr: PLANET_META[pid].abbr,
      natalSignIndex: pSign,
      natalSignName: RASHI_NAMES[pSign].en,
      trikonaBav: trikona,
      trikonaTotal,
      ekadhipatyaBav: eka,
      ekadhipatyaTotal,
      rashiPinda,
      grahaPinda,
      shodhyaPinda,
      baseNakshatras: baseTriggers.nakNames,
      baseRashis: baseTriggers.rashiNames,
      houseTriggers: [
        makeHouseTrigger(9),
        makeHouseTrigger(10),
        makeHouseTrigger(11),
      ],
    };
  });

  return {
    planets,
    trikonaSav,
    trikonaSavTotal: trikonaSav.reduce((a, b) => a + b, 0),
    ekadhipatyaSav,
    ekadhipatyaSavTotal: ekadhipatyaSav.reduce((a, b) => a + b, 0),
    totalShodhyaPinda: planets.reduce((acc, p) => acc + p.shodhyaPinda, 0),
  };
}

// ===========================================================================
// C. PLANETARY AVASTHAS (`A31_Avasthaadi`)
// ===========================================================================

export type BaladiAvastha = 'Bala' | 'Kumara' | 'Yuva' | 'Vriddha' | 'Mrita';
export type JagradadiAvastha = 'Jagrat' | 'Swapna' | 'Sushupta';
export type DeeptadiAvastha =
  | 'Deepta'
  | 'Swastha'
  | 'Pramudita'
  | 'Shaanta'
  | 'Deena'
  | 'Duhkhita'
  | 'Vikala'
  | 'Khala'
  | 'Kopee';

export interface PlanetAvasthaRow {
  planetId: PlanetId;
  abbr: string;
  signName: string;
  degreeInSign: number;
  isOddSign: boolean;
  dignityLabel: string;
  isCombust: boolean;
  baladi: BaladiAvastha;
  baladiStrengthNote: string;
  jagradadi: JagradadiAvastha;
  jagradadiNote: string;
  /** Primary Deeptadi state (first active state) */
  deeptadi: DeeptadiAvastha;
  /** All independently applicable Deeptadi tags (Devachandra Jha, Sudha 46.3–6 / A31_Avasthaadi) */
  deeptadiStates: DeeptadiAvastha[];
  deeptadiNote: string;
}

const BALADI_ODD: ReadonlyArray<BaladiAvastha> = [
  'Bala',
  'Kumara',
  'Yuva',
  'Vriddha',
  'Mrita',
];
const BALADI_EVEN: ReadonlyArray<BaladiAvastha> = [
  'Mrita',
  'Vriddha',
  'Yuva',
  'Kumara',
  'Bala',
];

const BALADI_NOTES: Record<BaladiAvastha, string> = {
  Bala: 'Infant · ~25% result',
  Kumara: 'Adolescent · ~50% result',
  Yuva: 'Youth / Prime · 100% result',
  Vriddha: 'Aged · Minimal result',
  Mrita: 'Dormant · Negligible result',
};

const JAGRADADI_NOTES: Record<JagradadiAvastha, string> = {
  Jagrat: 'Awake · Full fruition',
  Swapna: 'Dreaming · Moderate fruition',
  Sushupta: 'Asleep · Subdued fruition',
};

const DEEPTADI_NOTES: Record<DeeptadiAvastha, string> = {
  Deepta: 'Exaltation sign',
  Swastha: 'Own / Moolatrikona sign',
  Pramudita: 'Great Friend sign',
  Shaanta: 'Friend sign',
  Deena: 'Neutral sign',
  Duhkhita: 'Enemy sign / Malefic-Enemy Drishti',
  Vikala: 'Malefic Bhava conjunction',
  Khala: 'Malefic sign (Khala-griha)',
  Kopee: 'Combust (Asta)',
};

const CLASSICAL_GRAHA_SET = new Set<PlanetId>([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

const NATURAL_MALEFIC_RASHI_LORDS = new Set<PlanetId>(['Sun', 'Mars', 'Saturn']);

export function computePlanetaryAvasthas(
  chart: ChartCalculationResult,
  uchchadiMap?: Record<PlanetId, UchchadiInfo>
): PlanetAvasthaRow[] {
  const uchchadi = uchchadiMap ?? computeUchchadiMap(chart.planets);
  const benefics = getBeneficClassification(chart);
  const signMap = {} as Record<PlanetId, number>;
  for (const pl of chart.planets) {
    signMap[pl.id] = pl.signIndex;
  }

  const compoundScore = (from: PlanetId, to: PlanetId): number =>
    from === to
      ? 0
      : getNaisargikaScore(from, to) +
        getTatkalikaScore(signMap[from], signMap[to]);

  return chart.planets.map((p) => {
    const u = uchchadi[p.id];
    const isOddSign = p.signIndex % 2 === 0; // Aries=0 (1st, odd)
    const band = Math.min(4, Math.floor(p.degreeInSign / 6));
    const baladi = isOddSign ? BALADI_ODD[band] : BALADI_EVEN[band];

    // Jagradadi from dignity (Vinay Jha 9-to-1 scale: 9=Exalted, 8=Moolatrikona, 7=Own, 6=Adhimitra, 5=Mitra, 4=Sama, 3=Shatru, 2=Adhishatru, 1=Debilitated)
    let jagradadi: JagradadiAvastha;
    if (u.baseCode >= 7) {
      jagradadi = 'Jagrat';
    } else if (u.baseCode >= 4) {
      jagradadi = 'Swapna';
    } else {
      jagradadi = 'Sushupta';
    }

    // Independent Multi-Tag Deeptadi Evaluation (Devachandra Jha, Sudha 46.3–6 / A31_Avasthaadi)
    const deeptadiStates: DeeptadiAvastha[] = [];
    const signLord = RASHI_LORDS[p.signIndex];

    // 1–6. Dignity-based states (note Moon in Taurus Moolatrikona is in its Exaltation sign -> Deepta)
    const isMoonInExaltSign = p.id === 'Moon' && p.signIndex === 1;
    if (u.baseCode === 9 || isMoonInExaltSign) {
      deeptadiStates.push('Deepta');
    } else if (u.baseCode === 7 || (u.baseCode === 8 && signLord === p.id)) {
      deeptadiStates.push('Swastha');
    } else if (u.baseCode === 6) {
      deeptadiStates.push('Pramudita');
    } else if (u.baseCode === 5) {
      deeptadiStates.push('Shaanta');
    } else if (u.baseCode === 4) {
      deeptadiStates.push('Deena');
    }

    // Duhkhita: in enemy/great-enemy/debilitated sign OR aspected by a classical malefic enemy (aspector -> target < 0)
    const aspectedByMaleficEnemy = chart.planets.some(
      (other) =>
        other.id !== p.id &&
        CLASSICAL_GRAHA_SET.has(other.id) &&
        !benefics.has(other.id) &&
        compoundScore(other.id, p.id) < 0 &&
        computeSphutaDrishtiVirupas(other.id, other.longitude, p.longitude) > 0
    );
    if (u.baseCode <= 3 || aspectedByMaleficEnemy) {
      deeptadiStates.push('Duhkhita');
    }

    // Vikala: conjunct a malefic (dynamic beneficence including afflicted Mercury) in the same Sripati Bhava
    const conjunctMaleficInBhava = chart.planets.some(
      (other) =>
        other.id !== p.id &&
        other.bhavaHouse === p.bhavaHouse &&
        !benefics.has(other.id)
    );
    if (conjunctMaleficInBhava) {
      deeptadiStates.push('Vikala');
    }

    // Khala: placed in a natural malefic's Rashi (Sun/Mars/Saturn = Khala-griha) or debilitated
    if (NATURAL_MALEFIC_RASHI_LORDS.has(signLord) || u.baseCode === 1) {
      deeptadiStates.push('Khala');
    }

    // Kopee: combust (Asta)
    if (u.isCombust) {
      deeptadiStates.push('Kopee');
    }

    if (deeptadiStates.length === 0) {
      deeptadiStates.push('Deena');
    }

    const deeptadi = deeptadiStates[0];
    const deeptadiNote = deeptadiStates.map((s) => DEEPTADI_NOTES[s]).join(' · ');

    return {
      planetId: p.id,
      abbr: PLANET_META[p.id].abbr,
      signName: p.signName,
      degreeInSign: p.degreeInSign,
      isOddSign,
      dignityLabel: u.dignityLabel,
      isCombust: u.isCombust,
      baladi,
      baladiStrengthNote: BALADI_NOTES[baladi],
      jagradadi,
      jagradadiNote: JAGRADADI_NOTES[jagradadi],
      deeptadi,
      deeptadiStates,
      deeptadiNote,
    };
  });
}

// ---------------------------------------------------------------------------
// C2. LAJJITADI AVASTHAS (`modAvasthaLajjitadi` — All 9 Grahas in D1)
// ---------------------------------------------------------------------------

export type LajjitadiState =
  | 'Lajjita'
  | 'Garvita'
  | 'Kshudhita'
  | 'Trishita'
  | 'Mudita'
  | 'Kshobhita';

export interface LajjitadiEntry {
  state: LajjitadiState;
  label: string;
}

export interface LajjitadiRow {
  planetId: PlanetId;
  abbr: string;
  signName: string;
  bhavaHouse: number;
  entries: LajjitadiEntry[];
  summary: string;
}

const WATERY_SIGN_SET = new Set<number>([3, 7, 11]); // Cancer, Scorpio, Pisces

export function computeLajjitadiAvasthas(
  chart: ChartCalculationResult,
  uchchadiMap?: Record<PlanetId, UchchadiInfo>
): LajjitadiRow[] {
  const uchchadi = uchchadiMap ?? computeUchchadiMap(chart.planets);
  const benefics = getBeneficClassification(chart);
  const signMap = {} as Record<PlanetId, number>;
  for (const p of chart.planets) {
    signMap[p.id] = p.signIndex;
  }

  const compoundScore = (from: PlanetId, to: PlanetId): number =>
    from === to
      ? 0
      : getNaisargikaScore(from, to) +
        getTatkalikaScore(signMap[from], signMap[to]);

  return chart.planets.map((p) => {
    const u = uchchadi[p.id];
    const coOccupants = chart.planets.filter(
      (other) => other.id !== p.id && other.bhavaHouse === p.bhavaHouse
    );
    const aspectors = chart.planets.filter(
      (other) =>
        other.id !== p.id &&
        computeSphutaDrishtiVirupas(other.id, other.longitude, p.longitude) > 0
    );

    const signLord = RASHI_LORDS[p.signIndex];
    const dispositorScore =
      signLord === p.id ? 0 : compoundScore(p.id, signLord);

    const conjunctEnemy = coOccupants.some(
      (o) => compoundScore(p.id, o.id) < 0
    );
    const conjunctFriend = coOccupants.some(
      (o) => compoundScore(p.id, o.id) > 0
    );
    const conjunctSaturn = coOccupants.some((o) => o.id === 'Saturn');
    const conjunctSun = coOccupants.some((o) => o.id === 'Sun');

    const aspectedByEnemy = aspectors.some(
      (o) => compoundScore(p.id, o.id) < 0
    );
    // Phalit.exe modAvasthaLajjitadi parity for Kshobhita: strictly aspector -> target compound enemy/great enemy
    const aspectedByEnemyFromAspector = aspectors.some(
      (o) => compoundScore(o.id, p.id) < 0
    );
    const aspectedByFriend = aspectors.some(
      (o) => compoundScore(p.id, o.id) > 0
    );
    const aspectedByNaturalBenefic = aspectors.some((o) =>
      benefics.has(o.id)
    );
    const conjunctOrAspectedByJupiter =
      coOccupants.some((o) => o.id === 'Jupiter') ||
      aspectors.some((o) => o.id === 'Jupiter');

    const entries: LajjitadiEntry[] = [];

    // 1. Lajjita: in 5th Bhava with co-occupant(s)
    if (p.bhavaHouse === 5 && coOccupants.length > 0) {
      entries.push({
        state: 'Lajjita',
        label: `Lajjita (${coOccupants.map((o) => o.id).join(', ')})`,
      });
    }

    // 2. Garvita: Exalted / Moolatrikona (baseCode 8 or 9) or Ketu in Scorpio
    if (
      u.baseCode === 8 ||
      u.baseCode === 9 ||
      (p.id === 'Ketu' && p.signIndex === 7)
    ) {
      entries.push({ state: 'Garvita', label: 'Garvita' });
    }

    // 3. Kshudhita: enemy dispositor + conjunct or aspected by enemy (note Shani intensification)
    if (
      signLord !== p.id &&
      dispositorScore < 0 &&
      (conjunctEnemy || aspectedByEnemy)
    ) {
      entries.push({
        state: 'Kshudhita',
        label: conjunctSaturn
          ? 'Kshudhita (intensified by Shani)'
          : 'Kshudhita',
      });
    }

    // 4. Trishita: watery sign (Cancer/Scorpio/Pisces) + aspected by enemy + no natural benefic aspect
    if (
      WATERY_SIGN_SET.has(p.signIndex) &&
      aspectedByEnemy &&
      !aspectedByNaturalBenefic
    ) {
      entries.push({ state: 'Trishita', label: 'Trishita' });
    }

    // 5. Mudita: friendly dispositor OR conjunct/aspected by friend OR conjunct/aspected by Jupiter
    if (
      (signLord !== p.id && dispositorScore > 0) ||
      conjunctFriend ||
      aspectedByFriend ||
      conjunctOrAspectedByJupiter
    ) {
      entries.push({ state: 'Mudita', label: 'Mudita' });
    }

    // 6. Kshobhita: conjunct Sun + aspected (>0 V Sphuta Drishti) by a planet whose aspector->target score is Enemy/Great Enemy (<0)
    if (conjunctSun && aspectedByEnemyFromAspector) {
      entries.push({ state: 'Kshobhita', label: 'Kshobhita' });
    }

    return {
      planetId: p.id,
      abbr: PLANET_META[p.id].abbr,
      signName: p.signName,
      bhavaHouse: p.bhavaHouse,
      entries,
      summary:
        entries.length > 0 ? entries.map((e) => e.label).join(' · ') : '—',
    };
  });
}

// ---------------------------------------------------------------------------
// C3. SHAYANADI AVASTHAS (`modAvasthaShayana` — 12 States & 5 V/D/C Substates)
// ---------------------------------------------------------------------------

export type ShayanadiStateName =
  | 'Shayana'
  | 'Upavesha'
  | 'Netrapaani'
  | 'Prakaashana'
  | 'Gamana'
  | 'Aagamana'
  | 'Sabhaanivaasa'
  | 'Aagama'
  | 'Bhojana'
  | 'Nrityalipsaa'
  | 'Kautuka'
  | 'Nidraa';

export type ShayanadiSubCode = 'V' | 'D' | 'C' | '—';

export interface ShayanadiRow {
  planetId: PlanetId;
  abbr: string;
  planetIndex: number; // 1..9
  nakshatraNumber: number; // 1..27
  d9SignNumber: number; // 1..12
  stateIndex: number; // 1..12
  stateName: ShayanadiStateName;
  stateMeaning: string;
  cheshtaSubstates: [
    ShayanadiSubCode,
    ShayanadiSubCode,
    ShayanadiSubCode,
    ShayanadiSubCode,
    ShayanadiSubCode,
  ];
}

const SHAYANADI_STATES: ReadonlyArray<{
  name: ShayanadiStateName;
  meaning: string;
}> = [
  { name: 'Shayana', meaning: 'Resting / Reclining' },
  { name: 'Upavesha', meaning: 'Seated / Settled' },
  { name: 'Netrapaani', meaning: 'Hand to Eyes / Watchful' },
  { name: 'Prakaashana', meaning: 'Shining / Radiating' },
  { name: 'Gamana', meaning: 'Going / Moving Out' },
  { name: 'Aagamana', meaning: 'Returning / Arriving' },
  { name: 'Sabhaanivaasa', meaning: 'In Assembly / Court' },
  { name: 'Aagama', meaning: 'Acquiring / Gaining' },
  { name: 'Bhojana', meaning: 'Dining / Experiencing' },
  { name: 'Nrityalipsaa', meaning: 'Desire to Dance / Joyful' },
  { name: 'Kautuka', meaning: 'Eager / Enthusiastic' },
  { name: 'Nidraa', meaning: 'Sleeping / Dormant' },
];

const SHAYANADI_GRAHA_CONSTANT: Partial<Record<PlanetId, number>> = {
  Sun: 5,
  Moon: 2,
  Mars: 2,
  Mercury: 3,
  Jupiter: 5,
  Venus: 3,
  Saturn: 3,
  Rahu: 4,
};

const SHAYANADI_SUB_CODES: ReadonlyArray<'V' | 'D' | 'C'> = ['V', 'D', 'C'];

export function computeShayanadiAvasthas(
  chart: ChartCalculationResult
): ShayanadiRow[] {
  const moon = chart.planets[1];
  const nMoon = 1 + Math.floor((normalize360(moon.longitude) * 3) / 40);
  const wholeGhatis = Math.floor(chart.panchanga.ishtakalaTotalGhatis);
  const lagnaSign = chart.ascendant.signIndex + 1;

  return chart.planets.map((p, idx) => {
    const planetIndex = idx + 1; // Sun=1..Ketu=9
    const nakshatraNumber = 1 + Math.floor((normalize360(p.longitude) * 3) / 40);
    const d9SignNumber = computeVargaSign(p.longitude, 'D9').signIndex + 1;

    const rawA =
      (nakshatraNumber * planetIndex * d9SignNumber +
        nMoon +
        wholeGhatis +
        lagnaSign) %
      12;
    const stateIndex = rawA === 0 ? 12 : rawA;
    const stateMeta = SHAYANADI_STATES[stateIndex - 1];

    const kp = SHAYANADI_GRAHA_CONSTANT[p.id];
    const cheshtaSubstates: [
      ShayanadiSubCode,
      ShayanadiSubCode,
      ShayanadiSubCode,
      ShayanadiSubCode,
      ShayanadiSubCode,
    ] =
      kp === undefined
        ? ['—', '—', '—', '—', '—']
        : ([1, 2, 3, 4, 5].map((s) => {
            const sub = (((stateIndex * stateIndex + s) % 12) + kp) % 3;
            return SHAYANADI_SUB_CODES[sub];
          }) as [
            ShayanadiSubCode,
            ShayanadiSubCode,
            ShayanadiSubCode,
            ShayanadiSubCode,
            ShayanadiSubCode,
          ]);

    return {
      planetId: p.id,
      abbr: PLANET_META[p.id].abbr,
      planetIndex,
      nakshatraNumber,
      d9SignNumber,
      stateIndex,
      stateName: stateMeta.name,
      stateMeaning: stateMeta.meaning,
      cheshtaSubstates,
    };
  });
}

// ===========================================================================
// D. 12-HOUSE ARGALA & VIRODHARGALA (`frmArgala`)
// ===========================================================================

export type ArgalaReferencePoint = 'lagna' | 'moon' | 'arudha';

export type ArgalaNetStatus =
  | 'None'
  | 'Shubha Unobstructed'
  | 'Papa Unobstructed'
  | 'Mixed Unobstructed'
  | 'Neutralized'
  | 'Obstructed';

export interface ArgalaPairAnalysis {
  kind: '2nd/12th' | '4th/10th' | '11th/3rd' | '5th/9th';
  label: string;
  isPrimary: boolean;
  argalaSignIndex: number;
  argalaSignAbbr: string;
  virodhaSignIndex: number;
  virodhaSignAbbr: string;
  shubhaArgala: PlanetId[];
  papaArgala: PlanetId[];
  virodhaPlanets: PlanetId[];
  netStatus: ArgalaNetStatus;
  hasVipareetaArgala: boolean; // 3+ malefics in 3rd house
  hasKetuReverseNote: boolean;
}

export interface HouseArgalaRow {
  house: number; // 1..12 from selected reference
  signIndex: number;
  signName: string;
  signAbbr: string;
  occupants: PlanetId[];
  dhana2_12: ArgalaPairAnalysis;
  sukha4_10: ArgalaPairAnalysis;
  labha11_3: ArgalaPairAnalysis;
  putra5_9: ArgalaPairAnalysis;
  unobstructedShubhaCount: number;
  unobstructedPapaCount: number;
}

export interface ArgalaAnalysisResult {
  reference: ArgalaReferencePoint;
  referenceSignIndex: number;
  referenceSignName: string;
  referenceLabel: string;
  ketuReverseNote: string;
  rows: HouseArgalaRow[];
}

function getBeneficClassification(chart: ChartCalculationResult): Set<PlanetId> {
  const sun = chart.planets[0];
  const moon = chart.planets[1];
  const mars = chart.planets[2];
  const merc = chart.planets[3];
  const jup = chart.planets[4];
  const ven = chart.planets[5];
  const sat = chart.planets[6];

  const isWaxingMoon = normalize360(moon.longitude - sun.longitude) < 180;
  const sunMercDiff = Math.abs(
    ((merc.longitude - sun.longitude + 540) % 360) - 180
  );
  const isMercCombust = sunMercDiff <= (merc.isRetrograde ? 12 : 14);
  const isMercWithSun =
    sun.signIndex === merc.signIndex ||
    sun.bhavaHouse === merc.bhavaHouse ||
    isMercCombust;
  const mercWithOtherMalefic =
    mars.signIndex === merc.signIndex ||
    sat.signIndex === merc.signIndex ||
    (!isWaxingMoon && moon.signIndex === merc.signIndex);
  const mercWithBenefic =
    jup.signIndex === merc.signIndex ||
    ven.signIndex === merc.signIndex ||
    (isWaxingMoon && moon.signIndex === merc.signIndex);
  const isMercBenefic = isMercWithSun
    ? false
    : !mercWithOtherMalefic || mercWithBenefic;

  const benefics = new Set<PlanetId>(['Jupiter', 'Venus']);
  if (isWaxingMoon) benefics.add('Moon');
  if (isMercBenefic) benefics.add('Mercury');
  return benefics;
}

export function computeArgalaAnalysis(
  chart: ChartCalculationResult,
  reference: ArgalaReferencePoint = 'lagna'
): ArgalaAnalysisResult {
  let baseSign: number;
  let referenceLabel: string;

  if (reference === 'moon') {
    baseSign = chart.planets[1].signIndex;
    referenceLabel = `Chandra Lagna (${RASHI_NAMES[baseSign].en})`;
  } else if (reference === 'arudha') {
    const arudhas = computeArudhaPadas(chart);
    baseSign = arudhas[0].arudhaSignIndex;
    referenceLabel = `Arudha Lagna AL (${RASHI_NAMES[baseSign].en})`;
  } else {
    baseSign = chart.ascendant.signIndex;
    referenceLabel = `Janma Lagna (${RASHI_NAMES[baseSign].en})`;
  }

  const benefics = getBeneficClassification(chart);
  const planetsBySign: Record<number, PlanetId[]> = {};
  for (let s = 0; s < 12; s++) planetsBySign[s] = [];
  for (const p of chart.planets) {
    planetsBySign[p.signIndex].push(p.id);
  }

  const analyzePair = (
    houseSign: number,
    argalaOffset: number, // 0-based shift (e.g. 2nd house = +1)
    virodhaOffset: number,
    kind: ArgalaPairAnalysis['kind'],
    label: string,
    isPrimary: boolean
  ): ArgalaPairAnalysis => {
    const argalaSignIndex = (houseSign + argalaOffset) % 12;
    const virodhaSignIndex = (houseSign + virodhaOffset) % 12;
    const argalaPlanets = planetsBySign[argalaSignIndex];
    const virodhaPlanets = planetsBySign[virodhaSignIndex];

    const shubhaArgala = argalaPlanets.filter((p) => benefics.has(p));
    const papaArgala = argalaPlanets.filter((p) => !benefics.has(p));

    // Special 3rd-house Vipareeta Argala check (3+ malefics in 3rd house)
    const maleficsInVirodha = virodhaPlanets.filter((p) => !benefics.has(p));
    const hasVipareetaArgala =
      kind === '11th/3rd' && maleficsInVirodha.length >= 3;

    const hasKetuReverseNote =
      argalaPlanets.includes('Ketu') || virodhaPlanets.includes('Ketu');

    let netStatus: ArgalaNetStatus;
    if (argalaPlanets.length === 0) {
      netStatus = hasVipareetaArgala ? 'Papa Unobstructed' : 'None';
    } else if (argalaPlanets.length > virodhaPlanets.length) {
      if (shubhaArgala.length > 0 && papaArgala.length === 0) {
        netStatus = 'Shubha Unobstructed';
      } else if (papaArgala.length > 0 && shubhaArgala.length === 0) {
        netStatus = 'Papa Unobstructed';
      } else {
        netStatus = 'Mixed Unobstructed';
      }
    } else if (argalaPlanets.length === virodhaPlanets.length) {
      netStatus = 'Neutralized';
    } else {
      netStatus = 'Obstructed';
    }

    return {
      kind,
      label,
      isPrimary,
      argalaSignIndex,
      argalaSignAbbr: RASHI_NAMES[argalaSignIndex].abbr,
      virodhaSignIndex,
      virodhaSignAbbr: RASHI_NAMES[virodhaSignIndex].abbr,
      shubhaArgala,
      papaArgala,
      virodhaPlanets,
      netStatus,
      hasVipareetaArgala,
      hasKetuReverseNote,
    };
  };

  const rows: HouseArgalaRow[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIndex = (baseSign + h - 1) % 12;
    const dhana2_12 = analyzePair(signIndex, 1, 11, '2nd/12th', 'Dhana', true);
    const sukha4_10 = analyzePair(signIndex, 3, 9, '4th/10th', 'Sukha', true);
    const labha11_3 = analyzePair(signIndex, 10, 2, '11th/3rd', 'Labha', true);
    const putra5_9 = analyzePair(signIndex, 4, 8, '5th/9th', 'Putra', false);

    const pairs = [dhana2_12, sukha4_10, labha11_3, putra5_9];
    let unobstructedShubhaCount = 0;
    let unobstructedPapaCount = 0;
    for (const pr of pairs) {
      if (pr.netStatus === 'Shubha Unobstructed') unobstructedShubhaCount++;
      if (pr.netStatus === 'Papa Unobstructed') unobstructedPapaCount++;
    }

    rows.push({
      house: h,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      signAbbr: RASHI_NAMES[signIndex].abbr,
      occupants: planetsBySign[signIndex],
      dhana2_12,
      sukha4_10,
      labha11_3,
      putra5_9,
      unobstructedShubhaCount,
      unobstructedPapaCount,
    });
  }

  return {
    reference,
    referenceSignIndex: baseSign,
    referenceSignName: RASHI_NAMES[baseSign].en,
    referenceLabel,
    ketuReverseNote:
      'Ketu moves anti-zodiacally; per BPHS Ch. 31, Ketu’s Argala & Virodhargala reverse roles (12th, 10th & 3rd act as Ketu’s primary Argala).',
    rows,
  };
}

// ===========================================================================
// E. CLASSICAL AYU MODULE (`A10_Aayu`: Pindayu, Nisargayu, Amsayu)
// ===========================================================================

export const PINDAYU_MAX_YEARS: Record<ClassicalPlanetId, number> = {
  Sun: 19,
  Moon: 25,
  Mars: 15,
  Mercury: 12,
  Jupiter: 15,
  Venus: 21,
  Saturn: 20,
};

export const NISARGAYU_MAX_YEARS: Record<ClassicalPlanetId, number> = {
  Sun: 20,
  Moon: 1,
  Mars: 2,
  Mercury: 9,
  Jupiter: 18,
  Venus: 20,
  Saturn: 50,
};

export interface AyuPlanetContribution {
  bodyId: ClassicalPlanetId | 'Lagna';
  abbr: string;
  pindayuRaw: number;
  pindayuFinal: number;
  nisargayuRaw: number;
  nisargayuFinal: number;
  amsayuRaw: number;
  amsayuMultiplier: number;
  amsayuFinal: number;
  haranasApplied: string[];
}

export interface ClassicalAyuResult {
  rows: AyuPlanetContribution[];
  pindayuBeforeKrurodaya: number;
  pindayuTotal: number;
  nisargayuTotal: number;
  amsayuBeforeKrurodaya: number;
  amsayuTotal: number;
  krurodayaApplied: boolean;
  krurodayaReductionYears: number;
  krurodayaNote: string;
  dominantMethodHint: string;
  referenceNote: string;
}

function getChakrapataRetentionFactor(
  rashiHouse: number,
  isMalefic: boolean
): { factor: number; label: string | null } {
  // Visible hemisphere (houses 7..12 from Lagna)
  if (rashiHouse < 7 || rashiHouse > 12) {
    return { factor: 1, label: null };
  }
  const maleficLossMap: Record<number, number> = {
    12: 1,
    11: 1 / 2,
    10: 1 / 3,
    9: 1 / 4,
    8: 1 / 5,
    7: 1 / 6,
  };
  const baseLoss = maleficLossMap[rashiHouse] ?? 0;
  const loss = isMalefic ? baseLoss : baseLoss / 2;
  const label = `Chakrapata H${rashiHouse} (−${Math.round(loss * 100)}%)`;
  return { factor: Math.max(0, 1 - loss), label };
}

export function computeClassicalAyu(
  chart: ChartCalculationResult,
  uchchadiMap?: Record<PlanetId, UchchadiInfo>
): ClassicalAyuResult {
  const uchchadi = uchchadiMap ?? computeUchchadiMap(chart.planets);
  const ascSign = chart.ascendant.signIndex;
  const benefics = getBeneficClassification(chart);

  const planetById = {} as Record<ClassicalPlanetId, PlanetPosition>;
  for (const p of chart.planets) {
    if ((CLASSICAL_PLANETS as ReadonlyArray<string>).includes(p.id)) {
      planetById[p.id as ClassicalPlanetId] = p;
    }
  }

  const rows: AyuPlanetContribution[] = CLASSICAL_PLANETS.map((pid) => {
    const p = planetById[pid];
    const u = uchchadi[pid];
    const isMalefic = !benefics.has(pid);
    const debilLon = DEBILITATION_LONGITUDES[pid];
    const distFromDebil = Math.abs(shortestAngleDiff(p.longitude, debilLon)); // 0..180
    const uchchaFraction = 0.5 + 0.5 * (distFromDebil / 180); // 0.5 at debil .. 1.0 at exalt

    const rashiHouse = ((p.signIndex - ascSign + 12) % 12) + 1;
    const signLord = RASHI_LORDS[p.signIndex];
    const isNaturalEnemySign =
      signLord !== pid && getNaisargikaScore(pid, signLord) < 0;

    // 1. Pindayu raw & Haranas
    const pindayuRaw = PINDAYU_MAX_YEARS[pid] * uchchaFraction;
    const nisargayuRaw = NISARGAYU_MAX_YEARS[pid] * uchchaFraction;

    // 2. Amsayu raw (total Navamshas mod 12) & Bharana multiplier
    const totalNavamshas = p.longitude / (30 / 9);
    const amsayuRaw = totalNavamshas % 12;
    const d9Sign = computeVargaSign(p.longitude, 'D9').signIndex;
    const d3Sign = computeVargaSign(p.longitude, 'D3').signIndex;
    const isOwnD1 = RASHI_LORDS[p.signIndex] === pid;
    const isOwnD9 = RASHI_LORDS[d9Sign] === pid;
    const isOwnD3 = RASHI_LORDS[d3Sign] === pid;
    const isVargottama = p.signIndex === d9Sign;

    let amsayuMultiplier = 1;
    if (u.baseCode === 9 || p.isRetrograde) {
      amsayuMultiplier = 3;
    } else if (isOwnD1 || isOwnD9 || isOwnD3 || isVargottama) {
      amsayuMultiplier = 2;
    }

    // Apply sequential BPHS Haranas
    const haranasApplied: string[] = [];
    let retention = 1.0;

    // (a) Shatrukshetra Harana (-1/3): natural enemy's sign (Mars exempt if retrograde, exalted planets exempt)
    if (isNaturalEnemySign && !(pid === 'Mars' && p.isRetrograde) && u.baseCode !== 9) {
      retention *= 2 / 3;
      haranasApplied.push('Shatrukshetra (−⅓)');
    }

    // (b) Astangata (Combustion) Harana (-1/2): Venus & Saturn exempt per BPHS Ch. 43 v. 17
    if (u.isCombust && pid !== 'Venus' && pid !== 'Saturn') {
      retention *= 0.5;
      haranasApplied.push('Astangata (−½)');
    }

    // (c) Chakrapata (Visible-half) Harana
    const chakra = getChakrapataRetentionFactor(rashiHouse, isMalefic);
    if (chakra.label) {
      retention *= chakra.factor;
      haranasApplied.push(chakra.label);
    }

    return {
      bodyId: pid,
      abbr: PLANET_META[pid].abbr,
      pindayuRaw,
      pindayuFinal: pindayuRaw * retention,
      nisargayuRaw,
      nisargayuFinal: nisargayuRaw * retention,
      amsayuRaw,
      amsayuMultiplier,
      amsayuFinal: amsayuRaw * amsayuMultiplier * retention,
      haranasApplied,
    };
  });

  // Lagna contribution (BPHS Ch. 43: completed signs + degrees in Pindayu, Navamshas mod 12 in Amsayu)
  const lagnaPinda = chart.ascendant.signIndex + chart.ascendant.degreeInSign / 30;
  const lagnaNisarga = (chart.ascendant.degreeInSign / 30) * 1;
  const lagnaAmsa = (chart.ascendant.longitude / (30 / 9)) % 12;

  rows.push({
    bodyId: 'Lagna',
    abbr: 'Asc',
    pindayuRaw: lagnaPinda,
    pindayuFinal: lagnaPinda,
    nisargayuRaw: lagnaNisarga,
    nisargayuFinal: lagnaNisarga,
    amsayuRaw: lagnaAmsa,
    amsayuMultiplier: 1,
    amsayuFinal: lagnaAmsa,
    haranasApplied: [],
  });

  const pindayuBeforeKrurodaya = rows.reduce((s, r) => s + r.pindayuFinal, 0);
  const nisargayuTotal = rows.reduce((s, r) => s + r.nisargayuFinal, 0);
  const amsayuBeforeKrurodaya = rows.reduce((s, r) => s + r.amsayuFinal, 0);

  // (d) Krurodaya Harana: natural malefic in 1st house (Lagna)
  const lagnaMalefics = CLASSICAL_PLANETS.filter(
    (pid) => !benefics.has(pid) && planetById[pid].signIndex === ascSign
  );
  const lagnaBenefics = CLASSICAL_PLANETS.filter(
    (pid) =>
      benefics.has(pid) &&
      (planetById[pid].signIndex === ascSign ||
        planetById[pid].signIndex === (ascSign + 6) % 12)
  );

  let krurodayaApplied = false;
  let krurodayaFactor = 0;
  let krurodayaNote = 'No natural malefic occupies Lagna (Krurodaya not triggered).';

  if (lagnaMalefics.length > 0) {
    krurodayaApplied = true;
    const lagnaArcFraction = chart.ascendant.degreeInSign / 30; // 0..1
    const rawLossFrac = (lagnaArcFraction / 12); // proportional Navamsha/Rashi fraction
    krurodayaFactor = lagnaBenefics.length > 0 ? rawLossFrac / 2 : rawLossFrac;
    krurodayaNote = `Malefic in Lagna (${lagnaMalefics.join(', ')}) triggers Krurodaya Harana${
      lagnaBenefics.length > 0
        ? ` (halved by benefic influence of ${lagnaBenefics.join(', ')})`
        : ''
    }.`;
  }

  const krurodayaReductionYears = pindayuBeforeKrurodaya * krurodayaFactor;
  const pindayuTotal = Math.max(0, pindayuBeforeKrurodaya - krurodayaReductionYears);
  const amsayuTotal = Math.max(
    0,
    amsayuBeforeKrurodaya * (1 - krurodayaFactor)
  );

  // Classical BPHS guidance on dominant Ayurdaya method
  const sunHouse = ((planetById.Sun.signIndex - ascSign + 12) % 12) + 1;
  const moonHouse = ((planetById.Moon.signIndex - ascSign + 12) % 12) + 1;
  let dominantMethodHint: string;
  if (sunHouse === 1 || sunHouse === 10) {
    dominantMethodHint = 'Classical BPHS prefers Pindayu when the Sun is strongest.';
  } else if (moonHouse === 1 || moonHouse === 4 || moonHouse === 7) {
    dominantMethodHint = 'Classical BPHS prefers Nisargayu when the Moon is strongest.';
  } else {
    dominantMethodHint = 'Classical BPHS prefers Amsayu when Lagna is strongest.';
  }

  return {
    rows,
    pindayuBeforeKrurodaya,
    pindayuTotal,
    nisargayuTotal,
    amsayuBeforeKrurodaya,
    amsayuTotal,
    krurodayaApplied,
    krurodayaReductionYears,
    krurodayaNote,
    dominantMethodHint,
    referenceNote:
      'Classical Parashari mathematical reference (BPHS Ch. 43 / A10_Aayu) provided strictly for traditional Jyotisha study and comparative computation, not medical or lifespan prediction.',
  };
}

// ===========================================================================
// Combined Entry Point for v0.7b Modules
// ===========================================================================

export interface V07bAnalysisBundle {
  upagrahas: UpagrahaSuiteResult;
  a54Shodhana: A54ShodhanaResult;
  avasthas: PlanetAvasthaRow[];
  lajjitadi: LajjitadiRow[];
  shayanadi: ShayanadiRow[];
  ayu: ClassicalAyuResult;
}

export function computeV07bAnalysis(
  chart: ChartCalculationResult,
  ashtakavarga: AshtakavargaResult,
  uchchadiMap?: Record<PlanetId, UchchadiInfo>
): V07bAnalysisBundle {
  const uchchadi = uchchadiMap ?? computeUchchadiMap(chart.planets);
  return {
    upagrahas: computeUpagrahaSuite(chart),
    a54Shodhana: computeA54ShodhanaAshtakavarga(chart, ashtakavarga),
    avasthas: computePlanetaryAvasthas(chart, uchchadi),
    lajjitadi: computeLajjitadiAvasthas(chart, uchchadi),
    shayanadi: computeShayanadiAvasthas(chart),
    ayu: computeClassicalAyu(chart, uchchadi),
  };
}
