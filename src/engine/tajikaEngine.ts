/**
 * Surya Siddhanta Tajika Varshaphala & A73 True-Sun Sub-Period Engine — Update v1.1
 *
 * - Exact Surya Siddhanta Solar Return (Varsha Pravesh) via iterative True-Sun solver (1e-7 deg precision)
 * - Exact A73_VarshPratyantar True-Sun Masa (30°) -> Pratyantara (2.5°) -> Sookshma (0°12'30") grid
 * - Muntha, Pancha-Vargiya Bala (0–20 Vishwa Bala), Panchadhikari & Varshesha
 * - Orb-based Tajika Yogas (Ithasala, Ishrafa, Kamboola, Nakta, Yamaya)
 * - Mudda Dasha (MD -> AD -> PD) & Patyayini Dasha (MD -> AD)
 * - 20 Classical Tajika Sahamas (Day/Night formulas with arc-check +30° rule)
 *
 * Reuses frozen suryaSiddhanta.ts calculations. 100% client-side TypeScript, ZERO AI API calls.
 */

import {
  ClassicalPlanetId,
  RASHI_LORDS,
  getNaisargikaScore,
} from './kundaleeAnalysis';
import {
  BirthInput,
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  RASHI_NAMES,
  SuryaSiddhantaConfig,
  calculateBirthChart,
  computeTrueSunLongitudeAtJD,
  formatDMS,
  julianDayToDate,
  normalize360,
  shortestAngleDiff,
} from './suryaSiddhanta';
import { computeVargaSign } from './vargas';

export const TAJIKA_SOLAR_YEAR_DAYS = 365.258756481482;
export const DAYS_PER_SOLAR_DEG = 1.014607656893;

const CLASSICAL_SEVEN: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

export interface TajikaLocation {
  locationName: string;
  latitude: number;
  longitude: number;
  utcOffset: number;
}

// ===========================================================================
// Exact True-Sun Iterative Solver (1e-7 degree precision)
// ===========================================================================

export function solveTrueSunJD(
  targetSunLon: number,
  initialJDGuess: number,
  config: SuryaSiddhantaConfig
): { jdUT: number; residualDeg: number; iterations: number } {
  const target = normalize360(targetSunLon);
  let jd = initialJDGuess;
  let residual = 999;
  let iterations = 0;

  for (let i = 0; i < 30; i++) {
    iterations = i + 1;
    const sunLon = computeTrueSunLongitudeAtJD(jd, config);
    residual = shortestAngleDiff(target, sunLon);
    if (Math.abs(residual) <= 1e-7) {
      break;
    }
    jd += residual * DAYS_PER_SOLAR_DEG;
  }

  return { jdUT: jd, residualDeg: residual, iterations };
}

export function formatJDToLocalDateTime(
  jdUT: number,
  utcOffsetHours: number
): { date: string; time: string; display: string } {
  const d = julianDayToDate(jdUT, utcOffsetHours);
  const yyyy = String(d.year).padStart(4, '0');
  const mm = String(d.month).padStart(2, '0');
  const dd = String(d.day).padStart(2, '0');
  const hh = String(d.hour).padStart(2, '0');
  const mi = String(d.minute).padStart(2, '0');
  const ss = String(d.second).padStart(2, '0');
  const date = `${yyyy}-${mm}-${dd}`;
  const time = `${hh}:${mi}:${ss}`;
  return { date, time, display: `${date} ${time}` };
}

export function castChartAtJD(
  jdUT: number,
  location: TajikaLocation,
  config: SuryaSiddhantaConfig,
  label: string
): ChartCalculationResult {
  const local = formatJDToLocalDateTime(jdUT, location.utcOffset);
  const input: BirthInput = {
    name: label,
    date: local.date,
    time: local.time,
    utcOffset: location.utcOffset,
    latitude: location.latitude,
    longitude: location.longitude,
    locationName: location.locationName,
  };
  return calculateBirthChart(input, config);
}

export function getDefaultCompletedYears(natalChart: ChartCalculationResult): number {
  const now = new Date();
  const [by, bm, bd] = natalChart.input.date.split('-').map(Number);
  if (!by || !bm || !bd) return 0;
  let age = now.getFullYear() - by;
  const nowM = now.getMonth() + 1;
  const nowD = now.getDate();
  if (nowM < bm || (nowM === bm && nowD < bd)) {
    age -= 1;
  }
  return Math.max(0, age);
}

// ===========================================================================
// A73 True-Sun Astronomical Sub-Periods (Masa -> Pratyantara -> Sookshma)
// ===========================================================================

export interface A73MasaItem {
  masaNumber: number; // 1..12
  targetSunLon: number;
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
  munthaSignIndex: number;
  munthaSignName: string;
}

export interface A73SookshmaCell {
  sookshmaNumber: number; // 1..12
  targetSunLon: number;
  jdUT: number;
  display: string;
  shortDate: string;
  shortTime: string;
}

export interface A73PratyantaraRow {
  pratyantaraNumber: number; // 1..12
  targetSunLon: number;
  startJD: number;
  endJD: number;
  startDisplay: string;
  shortDate: string;
  shortTime: string;
  sookshmas: A73SookshmaCell[]; // 12 cells (index 0 = same instant as Pratyantara start)
}

export interface A73MasaGridResult {
  masa: A73MasaItem;
  pratyantaras: A73PratyantaraRow[]; // 12 rows x 12 sookshmas
}

export function computeA73Masas(
  natalSunLon: number,
  varshaPraveshJD: number,
  nextVarshaPraveshJD: number,
  yearMunthaSignIndex: number,
  utcOffset: number,
  config: SuryaSiddhantaConfig
): A73MasaItem[] {
  const masaStarts: Array<{ jdUT: number; targetLon: number }> = [];
  for (let m = 0; m < 12; m++) {
    const targetLon = normalize360(natalSunLon + m * 30);
    if (m === 0) {
      masaStarts.push({ jdUT: varshaPraveshJD, targetLon });
    } else {
      const prevJD = masaStarts[m - 1].jdUT;
      const guess = prevJD + 30 * DAYS_PER_SOLAR_DEG;
      const solved = solveTrueSunJD(targetLon, guess, config);
      masaStarts.push({ jdUT: solved.jdUT, targetLon });
    }
  }

  return masaStarts.map((item, idx) => {
    const endJD = idx < 11 ? masaStarts[idx + 1].jdUT : nextVarshaPraveshJD;
    const startFmt = formatJDToLocalDateTime(item.jdUT, utcOffset);
    const endFmt = formatJDToLocalDateTime(endJD, utcOffset);
    const munthaSignIndex = (yearMunthaSignIndex + idx) % 12;
    return {
      masaNumber: idx + 1,
      targetSunLon: item.targetLon,
      startJD: item.jdUT,
      endJD,
      startDisplay: startFmt.display,
      endDisplay: endFmt.display,
      durationDays: endJD - item.jdUT,
      munthaSignIndex,
      munthaSignName: RASHI_NAMES[munthaSignIndex].en,
    };
  });
}

export function computeA73MasaGrid(
  masa: A73MasaItem,
  utcOffset: number,
  config: SuryaSiddhantaConfig
): A73MasaGridResult {
  const pratyantaraDegStep = 2.5; // 30 / 12
  const sookshmaDegStep = 2.5 / 12; // 0.208333333° = 0° 12' 30"

  const pratyantaraStarts: Array<{ jdUT: number; targetLon: number }> = [];
  for (let p = 0; p < 12; p++) {
    const targetLon = normalize360(masa.targetSunLon + p * pratyantaraDegStep);
    if (p === 0) {
      pratyantaraStarts.push({ jdUT: masa.startJD, targetLon });
    } else {
      const guess = pratyantaraStarts[p - 1].jdUT + pratyantaraDegStep * DAYS_PER_SOLAR_DEG;
      const solved = solveTrueSunJD(targetLon, guess, config);
      pratyantaraStarts.push({ jdUT: solved.jdUT, targetLon });
    }
  }

  const pratyantaras: A73PratyantaraRow[] = pratyantaraStarts.map((pItem, pIdx) => {
    const endJD = pIdx < 11 ? pratyantaraStarts[pIdx + 1].jdUT : masa.endJD;
    const pFmt = formatJDToLocalDateTime(pItem.jdUT, utcOffset);

    const sookshmas: A73SookshmaCell[] = [];
    let runningJD = pItem.jdUT;
    for (let s = 0; s < 12; s++) {
      const sTarget = normalize360(pItem.targetLon + s * sookshmaDegStep);
      let sJD: number;
      if (s === 0) {
        sJD = pItem.jdUT;
      } else {
        const solved = solveTrueSunJD(
          sTarget,
          runningJD + sookshmaDegStep * DAYS_PER_SOLAR_DEG,
          config
        );
        sJD = solved.jdUT;
      }
      runningJD = sJD;
      const sFmt = formatJDToLocalDateTime(sJD, utcOffset);
      sookshmas.push({
        sookshmaNumber: s + 1,
        targetSunLon: sTarget,
        jdUT: sJD,
        display: sFmt.display,
        shortDate: sFmt.date.slice(5), // MM-DD
        shortTime: sFmt.time.slice(0, 5), // HH:MM
      });
    }

    return {
      pratyantaraNumber: pIdx + 1,
      targetSunLon: pItem.targetLon,
      startJD: pItem.jdUT,
      endJD,
      startDisplay: pFmt.display,
      shortDate: pFmt.date.slice(5),
      shortTime: pFmt.time.slice(0, 5),
      sookshmas,
    };
  });

  return { masa, pratyantaras };
}

// ===========================================================================
// C. MUNTHA, PANCHA-VARGIYA BALA (0–20 VISHWA BALA) & VARSHESHA
// ===========================================================================

const DEBILITATION_LON: Record<ClassicalPlanetId, number> = {
  Sun: 190,
  Moon: 213,
  Mars: 118,
  Mercury: 345,
  Jupiter: 275,
  Venus: 177,
  Saturn: 20,
};

/**
 * Classical Tajika Neelakanthi Egyptian/Tajika Hadda (Terms) bounds per sign (0=Aries..11=Pisces).
 * Each entry is [endDegreeExclusive, lord].
 */
const TAJIKA_HADDA_BOUNDS: ReadonlyArray<ReadonlyArray<[number, ClassicalPlanetId]>> = [
  // Aries
  [[6, 'Jupiter'], [12, 'Venus'], [20, 'Mercury'], [25, 'Mars'], [30, 'Saturn']],
  // Taurus
  [[8, 'Venus'], [14, 'Mercury'], [22, 'Jupiter'], [27, 'Saturn'], [30, 'Mars']],
  // Gemini
  [[6, 'Mercury'], [12, 'Jupiter'], [17, 'Venus'], [24, 'Mars'], [30, 'Saturn']],
  // Cancer
  [[7, 'Mars'], [13, 'Venus'], [19, 'Mercury'], [26, 'Jupiter'], [30, 'Saturn']],
  // Leo
  [[6, 'Jupiter'], [11, 'Venus'], [18, 'Saturn'], [24, 'Mercury'], [30, 'Mars']],
  // Virgo
  [[7, 'Mercury'], [17, 'Venus'], [21, 'Jupiter'], [28, 'Mars'], [30, 'Saturn']],
  // Libra
  [[6, 'Saturn'], [14, 'Mercury'], [21, 'Jupiter'], [28, 'Venus'], [30, 'Mars']],
  // Scorpio
  [[7, 'Mars'], [11, 'Venus'], [19, 'Mercury'], [24, 'Jupiter'], [30, 'Saturn']],
  // Sagittarius
  [[12, 'Jupiter'], [17, 'Venus'], [21, 'Mercury'], [26, 'Saturn'], [30, 'Mars']],
  // Capricorn
  [[7, 'Mercury'], [14, 'Jupiter'], [22, 'Venus'], [26, 'Saturn'], [30, 'Mars']],
  // Aquarius
  [[7, 'Mercury'], [13, 'Venus'], [20, 'Jupiter'], [25, 'Mars'], [30, 'Saturn']],
  // Pisces
  [[12, 'Venus'], [16, 'Jupiter'], [19, 'Mercury'], [28, 'Mars'], [30, 'Saturn']],
];

function getHaddaLord(signIndex: number, degInSign: number): ClassicalPlanetId {
  const bounds = TAJIKA_HADDA_BOUNDS[signIndex % 12];
  for (const [endDeg, lord] of bounds) {
    if (degInSign < endDeg) return lord;
  }
  return bounds[bounds.length - 1][1];
}

function getTajikaRelationScore(
  planet: ClassicalPlanetId,
  signLord: ClassicalPlanetId,
  maxPoints: number
): number {
  if (planet === signLord) return maxPoints;
  const nat = getNaisargikaScore(planet, signLord);
  if (nat > 0) return maxPoints * 0.75; // Friend
  if (nat === 0) return maxPoints * 0.5; // Neutral
  return maxPoints * 0.25; // Enemy
}

export type VishwaBalaTier = 'Poorna' | 'Madhyama' | 'Alpa' | 'Heena';

export interface PanchaVargiyaBalaRow {
  planetId: ClassicalPlanetId;
  abbr: string;
  signName: string;
  degreeInSign: number;
  houseInVarsha: number;
  kshetraBala: number; // 0..30
  uchchaBala: number; // 0..20
  haddaBala: number; // 0..15
  haddaLord: ClassicalPlanetId;
  drekkanaBala: number; // 0..10
  navamshaBala: number; // 0..5
  totalFivePart: number; // 0..80
  vishwaBala: number; // 0..20 (totalFivePart / 4)
  tier: VishwaBalaTier;
}

export interface MunthaAnalysis {
  signIndex: number;
  signName: string;
  signSanskrit: string;
  houseInVarsha: number; // 1..12
  lord: ClassicalPlanetId;
  lordHouseInVarsha: number;
  favorability: 'Favorable' | 'Moderate' | 'Challenging';
  favorabilityNote: string;
}

export interface PanchadhikariItem {
  role: string;
  sanskritRole: string;
  lord: ClassicalPlanetId;
  houseInVarsha: number;
  signName: string;
  vishwaBala: number;
  tier: VishwaBalaTier;
  aspectsVarshaLagna: boolean;
  aspectLabel: string;
  isVarshesha: boolean;
}

export interface VarsheshaSelection {
  lord: ClassicalPlanetId;
  vishwaBala: number;
  tier: VishwaBalaTier;
  selectedFromRole: string;
  reason: string;
}

const TRI_RASHI_DAY: ReadonlyArray<ClassicalPlanetId> = [
  'Sun', 'Venus', 'Saturn', 'Venus', 'Jupiter', 'Moon',
  'Mercury', 'Mars', 'Saturn', 'Mars', 'Jupiter', 'Moon',
];

const TRI_RASHI_NIGHT: ReadonlyArray<ClassicalPlanetId> = [
  'Jupiter', 'Moon', 'Mercury', 'Mars', 'Sun', 'Venus',
  'Saturn', 'Venus', 'Jupiter', 'Moon', 'Mercury', 'Mars',
];

function getTajikaAspectToLagna(houseInVarsha: number): { hasAspect: boolean; label: string } {
  if (houseInVarsha === 1) return { hasAspect: true, label: 'Conjunction (H1)' };
  if (houseInVarsha === 7) return { hasAspect: true, label: 'Opposition (H7)' };
  if (houseInVarsha === 5 || houseInVarsha === 9) {
    return { hasAspect: true, label: `Trine (H${houseInVarsha}, friendly)` };
  }
  if (houseInVarsha === 3 || houseInVarsha === 11) {
    return { hasAspect: true, label: `Sextile (H${houseInVarsha}, friendly)` };
  }
  if (houseInVarsha === 4 || houseInVarsha === 10) {
    return { hasAspect: true, label: `Square (H${houseInVarsha}, inimical)` };
  }
  return { hasAspect: false, label: `No Tajika Aspect (H${houseInVarsha})` };
}

export function computePanchaVargiyaBala(
  varshaChart: ChartCalculationResult
): Record<ClassicalPlanetId, PanchaVargiyaBalaRow> {
  const ascSign = varshaChart.ascendant.signIndex;
  const out = {} as Record<ClassicalPlanetId, PanchaVargiyaBalaRow>;

  for (const pid of CLASSICAL_SEVEN) {
    const p = varshaChart.planets.find((x) => x.id === pid)!;
    const houseInVarsha = ((p.signIndex - ascSign + 12) % 12) + 1;

    // 1. Kshetra Bala (max 30)
    const signLord = RASHI_LORDS[p.signIndex];
    const kshetraBala = getTajikaRelationScore(pid, signLord, 30);

    // 2. Uchcha Bala (distFromDebil / 9, max 20)
    const distFromDebil = Math.abs(shortestAngleDiff(p.longitude, DEBILITATION_LON[pid]));
    const uchchaBala = distFromDebil / 9;

    // 3. Hadda Bala (max 15)
    const haddaLord = getHaddaLord(p.signIndex, p.degreeInSign);
    const haddaBala = getTajikaRelationScore(pid, haddaLord, 15);

    // 4. Drekkana Bala (max 10)
    const d3Sign = computeVargaSign(p.longitude, 'D3').signIndex;
    const drekkanaBala = getTajikaRelationScore(pid, RASHI_LORDS[d3Sign], 10);

    // 5. Navamsha Bala (max 5)
    const d9Sign = computeVargaSign(p.longitude, 'D9').signIndex;
    const navamshaBala = getTajikaRelationScore(pid, RASHI_LORDS[d9Sign], 5);

    const totalFivePart = kshetraBala + uchchaBala + haddaBala + drekkanaBala + navamshaBala;
    const vishwaBala = totalFivePart / 4;

    let tier: VishwaBalaTier;
    if (vishwaBala >= 15) tier = 'Poorna';
    else if (vishwaBala >= 10) tier = 'Madhyama';
    else if (vishwaBala >= 5) tier = 'Alpa';
    else tier = 'Heena';

    out[pid] = {
      planetId: pid,
      abbr: p.abbr,
      signName: p.signName,
      degreeInSign: p.degreeInSign,
      houseInVarsha,
      kshetraBala,
      uchchaBala,
      haddaBala,
      haddaLord,
      drekkanaBala,
      navamshaBala,
      totalFivePart,
      vishwaBala,
      tier,
    };
  }

  return out;
}

// ===========================================================================
// D. TAJIKA YOGAS (ORB-BASED: ITHASALA, ISHRAFA, KAMBOOLA, NAKTA, YAMAYA)
// ===========================================================================

export const DEEPTAMSHA_ORBS: Record<ClassicalPlanetId, number> = {
  Sun: 15,
  Moon: 12,
  Mars: 8,
  Mercury: 7,
  Jupiter: 9,
  Venus: 7,
  Saturn: 9,
};

/** Mean relative speed rank (higher = faster planet) for Tajika applying/separating logic */
const MEAN_SPEED_RANK: Record<ClassicalPlanetId, number> = {
  Moon: 7,
  Mercury: 6,
  Venus: 5,
  Sun: 4,
  Mars: 3,
  Jupiter: 2,
  Saturn: 1,
};

export type TajikaYogaType = 'Ithasala' | 'Ishrafa' | 'Kamboola' | 'Nakta' | 'Yamaya';

export interface TajikaYogaItem {
  id: string;
  type: TajikaYogaType;
  planets: ClassicalPlanetId[];
  aspectName: string;
  orbDiffDeg: number;
  maxOrbDeg: number;
  quality: 'Auspicious' | 'Mixed' | 'Separating';
  summary: string;
}

function getPairTajikaAspect(signA: number, signB: number): {
  isTajikaAspect: boolean;
  name: string;
  harmonious: boolean;
} {
  const diff = ((signB - signA + 12) % 12) + 1;
  if (diff === 1) return { isTajikaAspect: true, name: 'Conjunction (1/1)', harmonious: true };
  if (diff === 7) return { isTajikaAspect: true, name: 'Opposition (1/7)', harmonious: false };
  if (diff === 5 || diff === 9) return { isTajikaAspect: true, name: 'Trine (5/9)', harmonious: true };
  if (diff === 3 || diff === 11) return { isTajikaAspect: true, name: 'Sextile (3/11)', harmonious: true };
  if (diff === 4 || diff === 10) return { isTajikaAspect: true, name: 'Square (4/10)', harmonious: false };
  return { isTajikaAspect: false, name: 'No Aspect', harmonious: false };
}

export function computeTajikaYogas(varshaChart: ChartCalculationResult): TajikaYogaItem[] {
  const byId = {} as Record<ClassicalPlanetId, (typeof varshaChart.planets)[number]>;
  for (const pid of CLASSICAL_SEVEN) {
    byId[pid] = varshaChart.planets.find((p) => p.id === pid)!;
  }

  const yogas: TajikaYogaItem[] = [];
  const directIthasalaPairs: Array<{ a: ClassicalPlanetId; b: ClassicalPlanetId; aspect: string; orb: number; maxOrb: number }> = [];
  const directRelationMap = new Map<string, 'Ithasala' | 'Ishrafa'>();

  for (let i = 0; i < CLASSICAL_SEVEN.length; i++) {
    for (let j = i + 1; j < CLASSICAL_SEVEN.length; j++) {
      const idA = CLASSICAL_SEVEN[i];
      const idB = CLASSICAL_SEVEN[j];
      const pA = byId[idA];
      const pB = byId[idB];

      const asp = getPairTajikaAspect(pA.signIndex, pB.signIndex);
      if (!asp.isTajikaAspect) continue;

      const maxOrb = (DEEPTAMSHA_ORBS[idA] + DEEPTAMSHA_ORBS[idB]) / 2;
      const degDiff = Math.abs(pA.degreeInSign - pB.degreeInSign);
      if (degDiff > maxOrb) continue;

      // Determine faster & slower planet (prefer actual |dailyMotion|, fallback to mean rank)
      const speedA = Math.abs(pA.dailyMotion);
      const speedB = Math.abs(pB.dailyMotion);
      const aIsFaster =
        Math.abs(speedA - speedB) > 0.02
          ? speedA > speedB
          : MEAN_SPEED_RANK[idA] > MEAN_SPEED_RANK[idB];
      const faster = aIsFaster ? pA : pB;
      const slower = aIsFaster ? pB : pA;

      // Applying (Ithasala) if faster planet is behind slower planet in degree-in-sign (direct),
      // or moving toward slower planet if retrograde
      const isApplying = faster.isRetrograde
        ? faster.degreeInSign > slower.degreeInSign
        : faster.degreeInSign < slower.degreeInSign;

      const pairKey = [idA, idB].sort().join('-');
      if (isApplying) {
        directRelationMap.set(pairKey, 'Ithasala');
        directIthasalaPairs.push({
          a: faster.id as ClassicalPlanetId,
          b: slower.id as ClassicalPlanetId,
          aspect: asp.name,
          orb: degDiff,
          maxOrb,
        });
        yogas.push({
          id: `ithasala-${pairKey.toLowerCase()}`,
          type: 'Ithasala',
          planets: [faster.id as ClassicalPlanetId, slower.id as ClassicalPlanetId],
          aspectName: asp.name,
          orbDiffDeg: degDiff,
          maxOrbDeg: maxOrb,
          quality: asp.harmonious ? 'Auspicious' : 'Mixed',
          summary: `${faster.id} (${faster.degreeInSign.toFixed(1)}°) applies to ${slower.id} (${slower.degreeInSign.toFixed(1)}°) via ${asp.name} within ${degDiff.toFixed(2)}° (orb ${maxOrb.toFixed(1)}°).`,
        });
      } else {
        directRelationMap.set(pairKey, 'Ishrafa');
        yogas.push({
          id: `ishrafa-${pairKey.toLowerCase()}`,
          type: 'Ishrafa',
          planets: [faster.id as ClassicalPlanetId, slower.id as ClassicalPlanetId],
          aspectName: asp.name,
          orbDiffDeg: degDiff,
          maxOrbDeg: maxOrb,
          quality: 'Separating',
          summary: `${faster.id} (${faster.degreeInSign.toFixed(1)}°) separates from ${slower.id} (${slower.degreeInSign.toFixed(1)}°) in ${asp.name} (${degDiff.toFixed(2)}° past exact).`,
        });
      }
    }
  }

  // Kamboola Yoga: Ithasala between two planets where Moon is also in Ithasala with one of them
  const moonIthasalaPartners = new Set<ClassicalPlanetId>();
  for (const p of directIthasalaPairs) {
    if (p.a === 'Moon') moonIthasalaPartners.add(p.b);
    if (p.b === 'Moon') moonIthasalaPartners.add(p.a);
  }
  for (const p of directIthasalaPairs) {
    if (p.a === 'Moon' || p.b === 'Moon') continue;
    if (moonIthasalaPartners.has(p.a) || moonIthasalaPartners.has(p.b)) {
      const linked = moonIthasalaPartners.has(p.a) ? p.a : p.b;
      yogas.push({
        id: `kamboola-${p.a.toLowerCase()}-${p.b.toLowerCase()}`,
        type: 'Kamboola',
        planets: ['Moon', p.a, p.b],
        aspectName: p.aspect,
        orbDiffDeg: p.orb,
        maxOrbDeg: p.maxOrb,
        quality: 'Auspicious',
        summary: `Moon reinforces the ${p.a}–${p.b} Ithasala via applying aspect to ${linked} (classical Kamboola completion).`,
      });
    }
  }

  // Nakta & Yamaya (Translation of light):
  // If A & B are NOT directly in Ithasala/Ishrafa, check if a third planet C translates light
  // (C is faster than both -> Nakta; C is slower than both -> Yamaya) by separating from one and applying to the other.
  let translationCount = 0;
  for (let i = 0; i < CLASSICAL_SEVEN.length && translationCount < 6; i++) {
    for (let j = i + 1; j < CLASSICAL_SEVEN.length && translationCount < 6; j++) {
      const a = CLASSICAL_SEVEN[i];
      const b = CLASSICAL_SEVEN[j];
      const pairKey = [a, b].sort().join('-');
      if (directRelationMap.has(pairKey)) continue;

      for (const c of CLASSICAL_SEVEN) {
        if (c === a || c === b) continue;
        const relCA = directRelationMap.get([c, a].sort().join('-'));
        const relCB = directRelationMap.get([c, b].sort().join('-'));
        if (!relCA || !relCB || relCA === relCB) continue;

        const isNakta = MEAN_SPEED_RANK[c] > MEAN_SPEED_RANK[a] && MEAN_SPEED_RANK[c] > MEAN_SPEED_RANK[b];
        const isYamaya = MEAN_SPEED_RANK[c] < MEAN_SPEED_RANK[a] && MEAN_SPEED_RANK[c] < MEAN_SPEED_RANK[b];
        if (!isNakta && !isYamaya) continue;

        const fromP = relCA === 'Ishrafa' ? a : b;
        const toP = relCA === 'Ithasala' ? a : b;
        const type: TajikaYogaType = isNakta ? 'Nakta' : 'Yamaya';
        yogas.push({
          id: `${type.toLowerCase()}-${c.toLowerCase()}-${pairKey.toLowerCase()}`,
          type,
          planets: [c, fromP, toP],
          aspectName: 'Translation of Light',
          orbDiffDeg: Math.abs(byId[c].degreeInSign - byId[toP].degreeInSign),
          maxOrbDeg: (DEEPTAMSHA_ORBS[c] + DEEPTAMSHA_ORBS[toP]) / 2,
          quality: 'Auspicious',
          summary: `${c} (${isNakta ? 'faster' : 'slower'} mediator) transfers light from ${fromP} (Ishrafa) to ${toP} (Ithasala).`,
        });
        translationCount++;
        break;
      }
    }
  }

  return yogas;
}

// ===========================================================================
// E. MUDDA DASHA (MD -> AD -> PD) & PATYAYINI DASHA (MD -> AD)
// ===========================================================================

const VIM_ORDER_LIST: ReadonlyArray<{ lord: PlanetId; years: number }> = [
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
];

/** Exact Mudda start-lord map from rem = ((natalMoonNak1Based + completedYears - 2) % 9 + 9) % 9 */
const MUDDA_START_BY_REM: Record<number, PlanetId> = {
  1: 'Sun',
  2: 'Moon',
  3: 'Mars',
  4: 'Rahu',
  5: 'Jupiter',
  6: 'Saturn',
  7: 'Mercury',
  8: 'Ketu',
  0: 'Venus',
};

export interface MuddaPratyantardasha {
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
}

export interface MuddaAntardashaItem {
  lord: PlanetId;
  abbr: string;
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
  pratyantardashas: MuddaPratyantardasha[];
}

export interface MuddaMahadashaItem {
  lord: PlanetId;
  abbr: string;
  vimYears: number;
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
  antardashas: MuddaAntardashaItem[];
}

export interface MuddaAnnualResult {
  startLord: PlanetId;
  remainderCode: number;
  yearSpanDays: number;
  mahadashas: MuddaMahadashaItem[];
}

export function computeMuddaDasha(
  natalChart: ChartCalculationResult,
  completedYears: number,
  varshaPraveshJD: number,
  yearSpanDays: number,
  utcOffset: number
): MuddaAnnualResult {
  const natalMoonNak1Based = natalChart.planets[1].nakshatraIndex + 1; // 1..27
  const rem = (((natalMoonNak1Based + completedYears - 2) % 9) + 9) % 9;
  const startLord = MUDDA_START_BY_REM[rem];
  const startIdx = VIM_ORDER_LIST.findIndex((x) => x.lord === startLord);

  const mahadashas: MuddaMahadashaItem[] = [];
  let cursorMD = varshaPraveshJD;

  for (let i = 0; i < 9; i++) {
    const mdItem = VIM_ORDER_LIST[(startIdx + i) % 9];
    const mdDays = (mdItem.years / 120) * yearSpanDays;
    const mdStart = cursorMD;
    const mdEnd = cursorMD + mdDays;

    const mdBaseIdx = (startIdx + i) % 9;
    const antardashas: MuddaAntardashaItem[] = [];
    let cursorAD = mdStart;

    for (let j = 0; j < 9; j++) {
      const adItem = VIM_ORDER_LIST[(mdBaseIdx + j) % 9];
      const adDays = (adItem.years / 120) * mdDays;
      const adStart = cursorAD;
      const adEnd = cursorAD + adDays;

      const adBaseIdx = (mdBaseIdx + j) % 9;
      const pratyantardashas: MuddaPratyantardasha[] = [];
      let cursorPD = adStart;

      for (let k = 0; k < 9; k++) {
        const pdItem = VIM_ORDER_LIST[(adBaseIdx + k) % 9];
        const pdDays = (pdItem.years / 120) * adDays;
        const pdStart = cursorPD;
        const pdEnd = cursorPD + pdDays;
        pratyantardashas.push({
          lord: pdItem.lord,
          abbr: PLANET_META[pdItem.lord].abbr,
          startJD: pdStart,
          endJD: pdEnd,
          startDisplay: formatJDToLocalDateTime(pdStart, utcOffset).display,
          endDisplay: formatJDToLocalDateTime(pdEnd, utcOffset).display,
          durationDays: pdDays,
        });
        cursorPD = pdEnd;
      }

      antardashas.push({
        lord: adItem.lord,
        abbr: PLANET_META[adItem.lord].abbr,
        startJD: adStart,
        endJD: adEnd,
        startDisplay: formatJDToLocalDateTime(adStart, utcOffset).display,
        endDisplay: formatJDToLocalDateTime(adEnd, utcOffset).display,
        durationDays: adDays,
        pratyantardashas,
      });
      cursorAD = adEnd;
    }

    mahadashas.push({
      lord: mdItem.lord,
      abbr: PLANET_META[mdItem.lord].abbr,
      vimYears: mdItem.years,
      startJD: mdStart,
      endJD: mdEnd,
      startDisplay: formatJDToLocalDateTime(mdStart, utcOffset).display,
      endDisplay: formatJDToLocalDateTime(mdEnd, utcOffset).display,
      durationDays: mdDays,
      antardashas,
    });
    cursorMD = mdEnd;
  }

  return {
    startLord,
    remainderCode: rem,
    yearSpanDays,
    mahadashas,
  };
}

export type PatyayiniBodyId = ClassicalPlanetId | 'Lagna';

export interface PatyayiniAntardashaItem {
  bodyId: PatyayiniBodyId;
  abbr: string;
  weightDeg: number;
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
}

export interface PatyayiniMahadashaItem {
  bodyId: PatyayiniBodyId;
  abbr: string;
  signName: string;
  krishnamshaDeg: number; // degreeInSign
  patyamshaDeg: number; // k[0] or k[i] - k[i-1]
  startJD: number;
  endJD: number;
  startDisplay: string;
  endDisplay: string;
  durationDays: number;
  antardashas: PatyayiniAntardashaItem[];
}

export interface PatyayiniResult {
  maxKrishnamshaDeg: number;
  yearSpanDays: number;
  mahadashas: PatyayiniMahadashaItem[];
}

export function computePatyayiniDasha(
  varshaChart: ChartCalculationResult,
  varshaPraveshJD: number,
  yearSpanDays: number,
  utcOffset: number
): PatyayiniResult {
  const entries: Array<{
    bodyId: PatyayiniBodyId;
    abbr: string;
    signName: string;
    krishnamshaDeg: number;
  }> = [
    {
      bodyId: 'Lagna',
      abbr: 'Asc',
      signName: varshaChart.ascendant.signName,
      krishnamshaDeg: varshaChart.ascendant.degreeInSign,
    },
    ...CLASSICAL_SEVEN.map((pid) => {
      const p = varshaChart.planets.find((x) => x.id === pid)!;
      return {
        bodyId: pid as PatyayiniBodyId,
        abbr: p.abbr,
        signName: p.signName,
        krishnamshaDeg: p.degreeInSign,
      };
    }),
  ];

  // Sort ascending by degreeInSign (Krishnamshas)
  entries.sort((a, b) => a.krishnamshaDeg - b.krishnamshaDeg);
  const maxK = Math.max(0.0001, entries[entries.length - 1].krishnamshaDeg);

  // Compute Patyamshas: k[0], k[i] - k[i-1]
  const rawList = entries.map((e, idx) => ({
    ...e,
    patyamshaDeg: idx === 0 ? e.krishnamshaDeg : Math.max(0, e.krishnamshaDeg - entries[idx - 1].krishnamshaDeg),
  }));

  const mahadashas: PatyayiniMahadashaItem[] = [];
  let cursorMD = varshaPraveshJD;

  for (let i = 0; i < rawList.length; i++) {
    const md = rawList[i];
    const mdDays = (md.patyamshaDeg / maxK) * yearSpanDays;
    const mdStart = cursorMD;
    const mdEnd = cursorMD + mdDays;

    // Classical Patyayini Antardashas: proportional to the remaining/all bodies starting from md
    const adOrder = [...rawList.slice(i), ...rawList.slice(0, i)];
    const totalWeight = adOrder.reduce((sum, x) => sum + x.patyamshaDeg, 0) || maxK;

    const antardashas: PatyayiniAntardashaItem[] = [];
    let cursorAD = mdStart;
    for (const sub of adOrder) {
      const adDays = (sub.patyamshaDeg / totalWeight) * mdDays;
      const adStart = cursorAD;
      const adEnd = cursorAD + adDays;
      antardashas.push({
        bodyId: sub.bodyId,
        abbr: sub.abbr,
        weightDeg: sub.patyamshaDeg,
        startJD: adStart,
        endJD: adEnd,
        startDisplay: formatJDToLocalDateTime(adStart, utcOffset).display,
        endDisplay: formatJDToLocalDateTime(adEnd, utcOffset).display,
        durationDays: adDays,
      });
      cursorAD = adEnd;
    }

    mahadashas.push({
      bodyId: md.bodyId,
      abbr: md.abbr,
      signName: md.signName,
      krishnamshaDeg: md.krishnamshaDeg,
      patyamshaDeg: md.patyamshaDeg,
      startJD: mdStart,
      endJD: mdEnd,
      startDisplay: formatJDToLocalDateTime(mdStart, utcOffset).display,
      endDisplay: formatJDToLocalDateTime(mdEnd, utcOffset).display,
      durationDays: mdDays,
      antardashas,
    });
    cursorMD = mdEnd;
  }

  return {
    maxKrishnamshaDeg: maxK,
    yearSpanDays,
    mahadashas,
  };
}

// ===========================================================================
// F. 20 CLASSICAL TAJIKA SAHAMAS (DAY / NIGHT FORMULAS + 30° ARC RULE)
// ===========================================================================

export interface SahamaItem {
  index: number;
  name: string;
  signification: string;
  formulaLabel: string;
  longitude: number;
  signIndex: number;
  signName: string;
  degreeInSign: number;
  houseInVarsha: number;
  lord: ClassicalPlanetId;
  added30ArcRule: boolean;
}

export function compute20TajikaSahamas(
  varshaChart: ChartCalculationResult,
  isDayReturn: boolean
): SahamaItem[] {
  const asc = varshaChart.ascendant.longitude;
  const ascSign = varshaChart.ascendant.signIndex;
  const pLon = (id: ClassicalPlanetId) =>
    varshaChart.planets.find((p) => p.id === id)!.longitude;

  const sun = pLon('Sun');
  const moon = pLon('Moon');
  const mars = pLon('Mars');
  const mercury = pLon('Mercury');
  const jupiter = pLon('Jupiter');
  const venus = pLon('Venus');
  const saturn = pLon('Saturn');
  const cusp = (house1to12: number) =>
    varshaChart.bhavaCusps[house1to12 - 1]?.cusp ?? normalize360(asc + (house1to12 - 1) * 30);

  const calcSahama = (
    A: number,
    B: number,
    C: number = asc
  ): { lon: number; added30: boolean } => {
    const arcBtoA = normalize360(A - B);
    const arcBtoC = normalize360(C - B);
    // Add 30° if C (Asc) does not lie in the zodiacal arc from B to A
    const cInsideArc = arcBtoA > 0 && arcBtoC <= arcBtoA;
    const added30 = !cInsideArc;
    const lon = normalize360(A - B + C + (added30 ? 30 : 0));
    return { lon, added30 };
  };

  // Compute Punya first since Yashas, Mitra, Mahatmya, Gaurava, Samartha reference it
  const punyaRes = isDayReturn ? calcSahama(moon, sun) : calcSahama(sun, moon);
  const punya = punyaRes.lon;
  const lagnaLord = RASHI_LORDS[ascSign];
  const lagnaLordLon = pLon(lagnaLord);

  const specs: ReadonlyArray<{
    name: string;
    signification: string;
    dayFormula: [number, number, string];
    nightFormula: [number, number, string];
  }> = [
    {
      name: 'Punya Sahama',
      signification: 'Fortune, Merit & Well-Being',
      dayFormula: [moon, sun, 'Moon − Sun + Asc'],
      nightFormula: [sun, moon, 'Sun − Moon + Asc'],
    },
    {
      name: 'Vidya Sahama',
      signification: 'Education, Wisdom & Scholarship',
      dayFormula: [sun, moon, 'Sun − Moon + Asc'],
      nightFormula: [moon, sun, 'Moon − Sun + Asc'],
    },
    {
      name: 'Yashas Sahama',
      signification: 'Fame, Recognition & Honor',
      dayFormula: [jupiter, punya, 'Jupiter − Punya + Asc'],
      nightFormula: [punya, jupiter, 'Punya − Jupiter + Asc'],
    },
    {
      name: 'Mitra Sahama',
      signification: 'Friends, Allies & Patronage',
      dayFormula: [jupiter, punya, 'Jupiter − Punya + Venus'],
      nightFormula: [punya, jupiter, 'Punya − Jupiter + Venus'],
    },
    {
      name: 'Mahatmya Sahama',
      signification: 'Greatness, Magnanimity & Influence',
      dayFormula: [punya, mars, 'Punya − Mars + Asc'],
      nightFormula: [mars, punya, 'Mars − Punya + Asc'],
    },
    {
      name: 'Asha Sahama',
      signification: 'Hopes, Wishes & Fulfillment',
      dayFormula: [saturn, mars, 'Saturn − Mars + Asc'],
      nightFormula: [mars, saturn, 'Mars − Saturn + Asc'],
    },
    {
      name: 'Samartha Sahama',
      signification: 'Enterprise, Capability & Mastery',
      dayFormula: [mars, lagnaLordLon, 'Mars − Lagna Lord + Asc'],
      nightFormula: [lagnaLordLon, mars, 'Lagna Lord − Mars + Asc'],
    },
    {
      name: 'Bhratri Sahama',
      signification: 'Siblings, Co-Workers & Courage',
      dayFormula: [jupiter, saturn, 'Jupiter − Saturn + Asc'],
      nightFormula: [jupiter, saturn, 'Jupiter − Saturn + Asc'],
    },
    {
      name: 'Gaurava Sahama',
      signification: 'Respect, Esteem & Dignity',
      dayFormula: [jupiter, moon, 'Jupiter − Moon + Sun'],
      nightFormula: [moon, jupiter, 'Moon − Jupiter + Sun'],
    },
    {
      name: 'Pitri Sahama',
      signification: 'Father, Mentors & Authority',
      dayFormula: [saturn, sun, 'Saturn − Sun + Asc'],
      nightFormula: [sun, saturn, 'Sun − Saturn + Asc'],
    },
    {
      name: 'Rajya Sahama',
      signification: 'Status, Leadership & Kingdom',
      dayFormula: [saturn, sun, 'Saturn − Sun + Asc (Day) / MC'],
      nightFormula: [sun, saturn, 'Sun − Saturn + Asc (Night)'],
    },
    {
      name: 'Matri Sahama',
      signification: 'Mother, Home & Emotional Nurture',
      dayFormula: [moon, venus, 'Moon − Venus + Asc'],
      nightFormula: [venus, moon, 'Venus − Moon + Asc'],
    },
    {
      name: 'Putra Sahama',
      signification: 'Progeny, Creativity & Speculation',
      dayFormula: [jupiter, moon, 'Jupiter − Moon + Asc'],
      nightFormula: [jupiter, moon, 'Jupiter − Moon + Asc'],
    },
    {
      name: 'Jeeva Sahama',
      signification: 'Vitality, Life Force & Longevity',
      dayFormula: [saturn, jupiter, 'Saturn − Jupiter + Asc'],
      nightFormula: [jupiter, saturn, 'Jupiter − Saturn + Asc'],
    },
    {
      name: 'Karma Sahama',
      signification: 'Career, Action & Vocation',
      dayFormula: [mars, mercury, 'Mars − Mercury + Asc'],
      nightFormula: [mercury, mars, 'Mercury − Mars + Asc'],
    },
    {
      name: 'Roga Sahama',
      signification: 'Health Vulnerabilities & Illness',
      dayFormula: [asc, moon, 'Asc − Moon + Asc'],
      nightFormula: [asc, moon, 'Asc − Moon + Asc'],
    },
    {
      name: 'Kali Sahama',
      signification: 'Strife, Misfortune & Friction',
      dayFormula: [jupiter, mars, 'Jupiter − Mars + Asc'],
      nightFormula: [mars, jupiter, 'Mars − Jupiter + Asc'],
    },
    {
      name: 'Shastra Sahama',
      signification: 'Scriptures, Technical & Deep Knowledge',
      dayFormula: [jupiter, saturn, 'Jupiter − Saturn + Mercury'],
      nightFormula: [saturn, jupiter, 'Saturn − Jupiter + Mercury'],
    },
    {
      name: 'Bandhu Sahama',
      signification: 'Relatives, Kinship & Community',
      dayFormula: [mercury, moon, 'Mercury − Moon + Asc'],
      nightFormula: [moon, mercury, 'Moon − Mercury + Asc'],
    },
    {
      name: 'Vivaha Sahama',
      signification: 'Marriage, Partnerships & Union',
      dayFormula: [venus, saturn, 'Venus − Saturn + Asc'],
      nightFormula: [venus, saturn, 'Venus − Saturn + Asc'],
    },
  ];

  // Special C overrides for Mitra (+Venus), Gaurava (+Sun), Rajya (+MC/H10 in day), Shastra (+Mercury)
  const customC: Record<string, number> = {
    'Mitra Sahama': venus,
    'Gaurava Sahama': sun,
    'Rajya Sahama': isDayReturn ? cusp(10) : asc,
    'Shastra Sahama': mercury,
  };

  return specs.map((sp, idx) => {
    const [A, B, formulaLabel] = isDayReturn ? sp.dayFormula : sp.nightFormula;
    const C = customC[sp.name] ?? asc;
    const res = sp.name === 'Punya Sahama' ? punyaRes : calcSahama(A, B, C);
    const signIndex = Math.floor(res.lon / 30) % 12;
    const degreeInSign = res.lon % 30;
    const houseInVarsha = ((signIndex - ascSign + 12) % 12) + 1;
    return {
      index: idx + 1,
      name: sp.name,
      signification: sp.signification,
      formulaLabel,
      longitude: res.lon,
      signIndex,
      signName: RASHI_NAMES[signIndex].en,
      degreeInSign,
      houseInVarsha,
      lord: RASHI_LORDS[signIndex],
      added30ArcRule: res.added30,
    };
  });
}

// ===========================================================================
// Master Tajika Varshaphala Entry Point
// ===========================================================================

export interface TajikaVarshaphalaBundle {
  completedYears: number;
  runningYearNumber: number;
  natalSunLon: number;
  varshaPraveshJD: number;
  nextVarshaPraveshJD: number;
  yearSpanDays: number;
  convergenceResidualArcsec: number;
  varshaPraveshDisplay: string;
  varshaPraveshDate: string;
  varshaPraveshTime: string;
  location: TajikaLocation;
  isDayReturn: boolean;
  varshaChart: ChartCalculationResult;
  muntha: MunthaAnalysis;
  panchaVargiyaBala: Record<ClassicalPlanetId, PanchaVargiyaBalaRow>;
  panchadhikari: PanchadhikariItem[];
  varshesha: VarsheshaSelection;
  tajikaYogas: TajikaYogaItem[];
  a73Masas: A73MasaItem[];
  muddaDasha: MuddaAnnualResult;
  patyayiniDasha: PatyayiniResult;
  sahamas: SahamaItem[];
}

export function computeTajikaVarshaphala(
  natalChart: ChartCalculationResult,
  completedYears: number,
  config: SuryaSiddhantaConfig,
  customLocation?: TajikaLocation
): TajikaVarshaphalaBundle {
  const safeAge = Math.max(0, Math.round(completedYears));
  const natalSunLon = natalChart.planets[0].longitude;
  const location: TajikaLocation = customLocation ?? {
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  };

  // A. Exact Surya Siddhanta Solar Return (Varsha Pravesh)
  const jdGuess = natalChart.julianDayUT + safeAge * TAJIKA_SOLAR_YEAR_DAYS;
  const solvedCurrent =
    safeAge === 0
      ? { jdUT: natalChart.julianDayUT, residualDeg: 0, iterations: 0 }
      : solveTrueSunJD(natalSunLon, jdGuess, config);

  const nextGuess = solvedCurrent.jdUT + TAJIKA_SOLAR_YEAR_DAYS;
  const solvedNext = solveTrueSunJD(natalSunLon, nextGuess, config);

  const varshaPraveshJD = solvedCurrent.jdUT;
  const nextVarshaPraveshJD = solvedNext.jdUT;
  const yearSpanDays = nextVarshaPraveshJD - varshaPraveshJD;
  const praveshFmt = formatJDToLocalDateTime(varshaPraveshJD, location.utcOffset);

  const varshaChart = castChartAtJD(
    varshaPraveshJD,
    location,
    config,
    `Varsha Year ${safeAge + 1} (${praveshFmt.date})`
  );

  // Day vs Night return using sunrise/sunset of return chart
  const isDayReturn =
    varshaPraveshJD >= varshaChart.solarEvents.sunriseJDUT &&
    varshaPraveshJD < varshaChart.solarEvents.sunsetJDUT;

  // C. Muntha, Pancha-Vargiya Bala, Panchadhikari & Varshesha
  const munthaSignIndex = (natalChart.ascendant.signIndex + safeAge) % 12;
  const munthaHouseInVarsha =
    ((munthaSignIndex - varshaChart.ascendant.signIndex + 12) % 12) + 1;
  const munthaLord = RASHI_LORDS[munthaSignIndex];
  const munthaLordPlanet = varshaChart.planets.find((p) => p.id === munthaLord)!;
  const munthaLordHouseInVarsha =
    ((munthaLordPlanet.signIndex - varshaChart.ascendant.signIndex + 12) % 12) + 1;

  let favorability: MunthaAnalysis['favorability'];
  let favorabilityNote: string;
  if (munthaHouseInVarsha === 9 || munthaHouseInVarsha === 10 || munthaHouseInVarsha === 11) {
    favorability = 'Favorable';
    favorabilityNote = `Muntha in H${munthaHouseInVarsha} (9/10/11) — peak annual growth, status & gains.`;
  } else if (
    munthaHouseInVarsha === 1 ||
    munthaHouseInVarsha === 2 ||
    munthaHouseInVarsha === 3 ||
    munthaHouseInVarsha === 5
  ) {
    favorability = 'Moderate';
    favorabilityNote = `Muntha in H${munthaHouseInVarsha} (1/2/3/5) — steady progress, initiative & support.`;
  } else {
    favorability = 'Challenging';
    favorabilityNote = `Muntha in H${munthaHouseInVarsha} (4/6/7/8/12) — requires patience, vigilance & remedial care.`;
  }

  const muntha: MunthaAnalysis = {
    signIndex: munthaSignIndex,
    signName: RASHI_NAMES[munthaSignIndex].en,
    signSanskrit: RASHI_NAMES[munthaSignIndex].sa,
    houseInVarsha: munthaHouseInVarsha,
    lord: munthaLord,
    lordHouseInVarsha: munthaLordHouseInVarsha,
    favorability,
    favorabilityNote,
  };

  const panchaVargiyaBala = computePanchaVargiyaBala(varshaChart);

  const birthLagnaLord = RASHI_LORDS[natalChart.ascendant.signIndex];
  const varshaLagnaLord = RASHI_LORDS[varshaChart.ascendant.signIndex];
  const triRashiLord = isDayReturn
    ? TRI_RASHI_DAY[varshaChart.ascendant.signIndex]
    : TRI_RASHI_NIGHT[varshaChart.ascendant.signIndex];
  const dinRatriLord: ClassicalPlanetId = isDayReturn ? 'Sun' : 'Moon';

  const rawCandidates: Array<{ role: string; sanskritRole: string; lord: ClassicalPlanetId }> = [
    { role: 'Birth Lagna Lord', sanskritRole: 'Janma Lagnesha', lord: birthLagnaLord },
    { role: 'Varsha Lagna Lord', sanskritRole: 'Varsha Lagnesha', lord: varshaLagnaLord },
    { role: 'Muntha Lord', sanskritRole: 'Munthesha', lord: munthaLord },
    { role: 'Tri-Rashi Lord', sanskritRole: 'Tri-Rashi Pati', lord: triRashiLord },
    { role: 'Din-Ratri Lord', sanskritRole: isDayReturn ? 'Dina Pati (Sun)' : 'Ratri Pati (Moon)', lord: dinRatriLord },
  ];

  const candidateRows = rawCandidates.map((c) => {
    const pvb = panchaVargiyaBala[c.lord];
    const asp = getTajikaAspectToLagna(pvb.houseInVarsha);
    return {
      role: c.role,
      sanskritRole: c.sanskritRole,
      lord: c.lord,
      houseInVarsha: pvb.houseInVarsha,
      signName: pvb.signName,
      vishwaBala: pvb.vishwaBala,
      tier: pvb.tier,
      aspectsVarshaLagna: asp.hasAspect,
      aspectLabel: asp.label,
      isVarshesha: false,
    };
  });

  // Select Varshesha: highest Vishwa Bala candidate having Tajika aspect to Varsha Lagna
  const aspecting = candidateRows
    .filter((c) => c.aspectsVarshaLagna)
    .sort((a, b) => b.vishwaBala - a.vishwaBala);

  let chosenCandidate: PanchadhikariItem;
  let selectionReason: string;
  if (aspecting.length > 0) {
    chosenCandidate = aspecting[0];
    selectionReason = `Highest Vishwa Bala (${chosenCandidate.vishwaBala.toFixed(2)} / 20 · ${chosenCandidate.tier}) among Panchadhikaris with Tajika aspect (${chosenCandidate.aspectLabel}) to Varsha Lagna.`;
  } else {
    // Fallback to Muntha Lord if >= 5 Vishwa Bala, else highest Vishwa Bala overall
    const munthaCand = candidateRows[2];
    const highestOverall = [...candidateRows].sort((a, b) => b.vishwaBala - a.vishwaBala)[0];
    chosenCandidate = munthaCand.vishwaBala >= 5 ? munthaCand : highestOverall;
    selectionReason = `No Panchadhikari casts a direct Tajika aspect to Varsha Lagna; classical fallback selects ${chosenCandidate.role} (${chosenCandidate.lord}, ${chosenCandidate.vishwaBala.toFixed(2)} VB).`;
  }

  for (const row of candidateRows) {
    if (row.lord === chosenCandidate.lord) {
      row.isVarshesha = true;
    }
  }

  const varshesha: VarsheshaSelection = {
    lord: chosenCandidate.lord,
    vishwaBala: chosenCandidate.vishwaBala,
    tier: chosenCandidate.tier,
    selectedFromRole: chosenCandidate.role,
    reason: selectionReason,
  };

  // B, D, E, F
  const a73Masas = computeA73Masas(
    natalSunLon,
    varshaPraveshJD,
    nextVarshaPraveshJD,
    munthaSignIndex,
    location.utcOffset,
    config
  );
  const tajikaYogas = computeTajikaYogas(varshaChart);
  const muddaDasha = computeMuddaDasha(
    natalChart,
    safeAge,
    varshaPraveshJD,
    yearSpanDays,
    location.utcOffset
  );
  const patyayiniDasha = computePatyayiniDasha(
    varshaChart,
    varshaPraveshJD,
    yearSpanDays,
    location.utcOffset
  );
  const sahamas = compute20TajikaSahamas(varshaChart, isDayReturn);

  return {
    completedYears: safeAge,
    runningYearNumber: safeAge + 1,
    natalSunLon,
    varshaPraveshJD,
    nextVarshaPraveshJD,
    yearSpanDays,
    convergenceResidualArcsec: Math.abs(solvedCurrent.residualDeg) * 3600,
    varshaPraveshDisplay: praveshFmt.display,
    varshaPraveshDate: praveshFmt.date,
    varshaPraveshTime: praveshFmt.time,
    location,
    isDayReturn,
    varshaChart,
    muntha,
    panchaVargiyaBala,
    panchadhikari: candidateRows,
    varshesha,
    tajikaYogas,
    a73Masas,
    muddaDasha,
    patyayiniDasha,
    sahamas,
  };
}

export function formatDurationDaysCompact(days: number): string {
  if (days >= 1) {
    const whole = Math.floor(days);
    const hrs = Math.round((days - whole) * 24);
    return hrs > 0 ? `${whole}d ${hrs}h` : `${whole}d`;
  }
  const totalHours = days * 24;
  if (totalHours >= 1) {
    const h = Math.floor(totalHours);
    const m = Math.round((totalHours - h) * 60);
    return `${h}h ${m}m`;
  }
  return `${Math.round(totalHours * 60)}m`;
}

export function formatSunDeg(lon: number): string {
  const s = Math.floor(normalize360(lon) / 30) % 12;
  const d = normalize360(lon) % 30;
  return `${RASHI_NAMES[s].abbr} ${formatDMS(d)}`;
}

// ===========================================================================
// Pure Parashari Multi-Level Solar Returns: VPC -> MPC -> PPC (Non-Tajik)
// Vinay Jha's Phalit.exe v9.6.3 A73 workflow (Bhava Chalita + Sudarshana)
// ===========================================================================

export interface ParashariSolarReturnBundle {
  completedYears: number;
  runningYearNumber: number;
  natalSunLon: number;
  varshaPraveshJD: number;
  nextVarshaPraveshJD: number;
  yearSpanDays: number;
  convergenceResidualArcsec: number;
  varshaPraveshDisplay: string;
  varshaPraveshDate: string;
  varshaPraveshTime: string;
  location: TajikaLocation;
  isDayReturn: boolean;
  vpcChart: ChartCalculationResult;
  /** 12 Maasa Pravesha Chakras (MPC): Sun = natalSun + k * 30° (k = 0..11) */
  mpcs: A73MasaItem[];
}

export function computeParashariSolarReturns(
  natalChart: ChartCalculationResult,
  completedYears: number,
  config: SuryaSiddhantaConfig,
  customLocation?: TajikaLocation
): ParashariSolarReturnBundle {
  const safeAge = Math.max(0, Math.round(completedYears));
  const natalSunLon = natalChart.planets[0].longitude;
  const location: TajikaLocation = customLocation ?? {
    locationName: natalChart.input.locationName,
    latitude: natalChart.input.latitude,
    longitude: natalChart.input.longitude,
    utcOffset: natalChart.input.utcOffset,
  };

  // 1. VPC (Varsha Pravesha Chakra): Sun returns to exact natalSun (+0°)
  const jdGuess = natalChart.julianDayUT + safeAge * TAJIKA_SOLAR_YEAR_DAYS;
  const solvedCurrent =
    safeAge === 0
      ? { jdUT: natalChart.julianDayUT, residualDeg: 0, iterations: 0 }
      : solveTrueSunJD(natalSunLon, jdGuess, config);

  const nextGuess = solvedCurrent.jdUT + TAJIKA_SOLAR_YEAR_DAYS;
  const solvedNext = solveTrueSunJD(natalSunLon, nextGuess, config);

  const varshaPraveshJD = solvedCurrent.jdUT;
  const nextVarshaPraveshJD = solvedNext.jdUT;
  const yearSpanDays = nextVarshaPraveshJD - varshaPraveshJD;
  const praveshFmt = formatJDToLocalDateTime(varshaPraveshJD, location.utcOffset);

  const vpcChart = castChartAtJD(
    varshaPraveshJD,
    location,
    config,
    `VPC Year ${safeAge + 1} (${praveshFmt.date})`
  );

  const isDayReturn =
    varshaPraveshJD >= vpcChart.solarEvents.sunriseJDUT &&
    varshaPraveshJD < vpcChart.solarEvents.sunsetJDUT;

  // 2. 12 MPCs (Maasa Pravesha Chakras): Sun = natalSun + k * 30° (k = 0..11)
  const mpcs = computeA73Masas(
    natalSunLon,
    varshaPraveshJD,
    nextVarshaPraveshJD,
    (natalChart.ascendant.signIndex + safeAge) % 12,
    location.utcOffset,
    config
  );

  return {
    completedYears: safeAge,
    runningYearNumber: safeAge + 1,
    natalSunLon,
    varshaPraveshJD,
    nextVarshaPraveshJD,
    yearSpanDays,
    convergenceResidualArcsec: Math.abs(solvedCurrent.residualDeg) * 3600,
    varshaPraveshDisplay: praveshFmt.display,
    varshaPraveshDate: praveshFmt.date,
    varshaPraveshTime: praveshFmt.time,
    location,
    isDayReturn,
    vpcChart,
    mpcs,
  };
}

