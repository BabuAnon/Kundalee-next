/**
 * Advanced Kundalee Analytical Module (v0.5a)
 * - Complete Parashari Shodashvarga Presiding Devatas (D2..D60, including all 60 BPHS Shashtiamsha Deities)
 * - Vargottama & Pushkara Tracker (D1=D9 Vargottama, 24 Pushkara Navamshas, 12 Pushkara Bhagas ±1°)
 * - 4-Type Sambandh Matrix (Parivartana, Bhavesha-Drishti >30 Virupas, Yuti in Sripati Bhava, Mutual Full Drishti)
 * - Arudha Padas (A1-A12, AL & UL) with classical 1st/7th exception (+10 shift) and Aquarius/Scorpio dual-lordship check
 *
 * 100% deterministic client-side TypeScript (Zero external/AI APIs).
 */

import {
  ClassicalPlanetId,
  DrishtiMatrixData,
  FriendshipLevel,
  RASHI_LORDS,
} from './kundaleeAnalysis';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  normalize360,
  shortestAngleDiff,
} from './suryaSiddhanta';
import { VargaId, computeVargaSign } from './vargas';

// ---------------------------------------------------------------------------
// 1. Shodashvarga Presiding Devatas (BPHS Ch. 6)
// ---------------------------------------------------------------------------

export type DevataVargaId = Exclude<VargaId, 'D1'>;

export const DEVATA_VARGA_IDS: ReadonlyArray<DevataVargaId> = [
  'D2',
  'D3',
  'D4',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
];

export interface ShashtiamshaDeity {
  number: number; // 1..60
  name: string;
  nature: 'Benefic' | 'Malefic';
}

/**
 * All 60 Classical Shashtiamsha (D60) Presiding Deities — BPHS Ch. 6 vv. 35-39
 * Applied in forward order (1..60) for Odd signs and reverse order (60..1) for Even signs.
 */
export const SHASHTIAMSHA_DEITIES: ReadonlyArray<ShashtiamshaDeity> = [
  { number: 1, name: 'Ghora', nature: 'Malefic' },
  { number: 2, name: 'Rakshasa', nature: 'Malefic' },
  { number: 3, name: 'Deva', nature: 'Benefic' },
  { number: 4, name: 'Kubera', nature: 'Benefic' },
  { number: 5, name: 'Yaksha', nature: 'Benefic' },
  { number: 6, name: 'Kinnara', nature: 'Benefic' },
  { number: 7, name: 'Bhrashta', nature: 'Malefic' },
  { number: 8, name: 'Kulaghna', nature: 'Malefic' },
  { number: 9, name: 'Garala', nature: 'Malefic' },
  { number: 10, name: 'Vahni', nature: 'Malefic' },
  { number: 11, name: 'Maya', nature: 'Malefic' },
  { number: 12, name: 'Purishaka', nature: 'Malefic' },
  { number: 13, name: 'Apampati', nature: 'Benefic' },
  { number: 14, name: 'Marutwan', nature: 'Benefic' },
  { number: 15, name: 'Kala', nature: 'Malefic' },
  { number: 16, name: 'Sarpa', nature: 'Malefic' },
  { number: 17, name: 'Amrita', nature: 'Benefic' },
  { number: 18, name: 'Indu', nature: 'Benefic' },
  { number: 19, name: 'Mridu', nature: 'Benefic' },
  { number: 20, name: 'Komala', nature: 'Benefic' },
  { number: 21, name: 'Heramba', nature: 'Benefic' },
  { number: 22, name: 'Brahma', nature: 'Benefic' },
  { number: 23, name: 'Vishnu', nature: 'Benefic' },
  { number: 24, name: 'Maheshwara', nature: 'Benefic' },
  { number: 25, name: 'Deva', nature: 'Benefic' },
  { number: 26, name: 'Ardra', nature: 'Benefic' },
  { number: 27, name: 'Kalinasha', nature: 'Benefic' },
  { number: 28, name: 'Kshitishwara', nature: 'Benefic' },
  { number: 29, name: 'Kamalakara', nature: 'Benefic' },
  { number: 30, name: 'Gulika', nature: 'Malefic' },
  { number: 31, name: 'Mrityu', nature: 'Malefic' },
  { number: 32, name: 'Kala', nature: 'Malefic' },
  { number: 33, name: 'Davagni', nature: 'Malefic' },
  { number: 34, name: 'Ghora', nature: 'Malefic' },
  { number: 35, name: 'Yama', nature: 'Malefic' },
  { number: 36, name: 'Kantaka', nature: 'Malefic' },
  { number: 37, name: 'Sudha', nature: 'Benefic' },
  { number: 38, name: 'Amrita', nature: 'Benefic' },
  { number: 39, name: 'Purnachandra', nature: 'Benefic' },
  { number: 40, name: 'Vishadagdha', nature: 'Malefic' },
  { number: 41, name: 'Kulanasha', nature: 'Malefic' },
  { number: 42, name: 'Vamshakshaya', nature: 'Malefic' },
  { number: 43, name: 'Utpata', nature: 'Malefic' },
  { number: 44, name: 'Kala', nature: 'Malefic' },
  { number: 45, name: 'Saumya', nature: 'Benefic' },
  { number: 46, name: 'Komala', nature: 'Benefic' },
  { number: 47, name: 'Shitala', nature: 'Benefic' },
  { number: 48, name: 'Karaladamshtra', nature: 'Malefic' },
  { number: 49, name: 'Chandramukhi', nature: 'Benefic' },
  { number: 50, name: 'Praveena', nature: 'Benefic' },
  { number: 51, name: 'Kalapavaka', nature: 'Malefic' },
  { number: 52, name: 'Dandayudha', nature: 'Malefic' },
  { number: 53, name: 'Nirmala', nature: 'Benefic' },
  { number: 54, name: 'Shubha', nature: 'Benefic' },
  { number: 55, name: 'Ashubha', nature: 'Malefic' },
  { number: 56, name: 'Atishitala', nature: 'Benefic' },
  { number: 57, name: 'Sudha', nature: 'Benefic' },
  { number: 58, name: 'Bhramana', nature: 'Malefic' },
  { number: 59, name: 'Indurekha', nature: 'Benefic' },
  { number: 60, name: 'Payaswini', nature: 'Benefic' },
];

const D3_DEITIES = ['Narada', 'Agastya', 'Durvasa'] as const;
const D4_DEITIES = ['Sanaka', 'Sanandana', 'Sanatana', 'Sanatkumara'] as const;
const D7_DEITIES = [
  'Kshara',
  'Kshira',
  'Dadhi',
  'Ajya',
  'Ikshurasa',
  'Madya',
  'Shuddhajala',
] as const;
const D9_GANAS_MOVABLE = ['Deva', 'Nara', 'Rakshasa'] as const;
const D9_GANAS_FIXED = ['Rakshasa', 'Nara', 'Deva'] as const;
const D9_GANAS_DUAL = ['Nara', 'Rakshasa', 'Deva'] as const;
const D10_DIKPALAS = [
  'Indra',
  'Agni',
  'Yama',
  'Rakshasa',
  'Varuna',
  'Vayu',
  'Kubera',
  'Ishana',
  'Brahma',
  'Ananta',
] as const;
const D12_DEITIES = ['Ganesha', 'Ashwini Kumara', 'Yama', 'Sarpa'] as const;
const D16_DEITIES = ['Brahma', 'Vishnu', 'Shiva', 'Surya'] as const;
const D20_ODD_DEITIES = [
  'Kali',
  'Gauri',
  'Jaya',
  'Lakshmi',
  'Vijaya',
  'Vimala',
  'Sati',
  'Tara',
  'Jwalamukhi',
  'Shweta',
  'Lalita',
  'Bagalamukhi',
  'Pratyangira',
  'Shachi',
  'Raudri',
  'Bhavani',
  'Varada',
  'Jaya',
  'Tripura',
  'Sumukhi',
] as const;
const D20_EVEN_DEITIES = [
  'Daya',
  'Medha',
  'Chhinnamasta',
  'Pishachini',
  'Dhumavati',
  'Matangi',
  'Bala',
  'Bhadra',
  'Aruna',
  'Anala',
  'Pingala',
  'Chhuchhuka',
  'Ghora',
  'Varahi',
  'Vaishnavi',
  'Sita',
  'Bhuvaneshi',
  'Bhairavi',
  'Mangala',
  'Aparajita',
] as const;
const D24_DEITIES = [
  'Skanda',
  'Parshudhara',
  'Anala',
  'Vishwakarma',
  'Bhaga',
  'Mitra',
  'Maya',
  'Antaka',
  'Vrishadhwaja',
  'Govinda',
  'Madana',
  'Bhima',
] as const;
const D27_DEITIES = [
  'Ashwini Kumara',
  'Yama',
  'Agni',
  'Brahma',
  'Chandra',
  'Rudra',
  'Aditi',
  'Brihaspati',
  'Sarpa',
  'Pitris',
  'Bhaga',
  'Aryaman',
  'Savitri',
  'Tvashta',
  'Vayu',
  'Indragni',
  'Mitra',
  'Indra',
  'Nirriti',
  'Apas',
  'Vishwadeva',
  'Vishnu',
  'Vasu',
  'Varuna',
  'Aja Ekapada',
  'Ahirbudhnya',
  'Pushan',
] as const;
const D40_DEITIES = [
  'Vishnu',
  'Chandra',
  'Marichi',
  'Tvashta',
  'Dhata',
  'Shiva',
  'Ravi',
  'Yama',
  'Yaksha',
  'Gandharva',
  'Kala',
  'Varuna',
] as const;
const D45_MOVABLE = ['Brahma', 'Shiva', 'Vishnu'] as const;
const D45_FIXED = ['Shiva', 'Vishnu', 'Brahma'] as const;
const D45_DUAL = ['Vishnu', 'Brahma', 'Shiva'] as const;

export interface VargaDevataCell {
  vargaId: DevataVargaId;
  deity: string;
  signName: string;
  signAbbr: string;
  partNumber: number; // 1-indexed division part
  nature?: 'Benefic' | 'Malefic'; // populated for D60
}

export interface BodyDevataRow {
  bodyId: 'Lagna' | PlanetId;
  abbr: string;
  label: string;
  signName: string;
  devatas: Record<DevataVargaId, VargaDevataCell>;
}

export function getVargaDevata(
  longitude: number,
  vargaId: DevataVargaId
): VargaDevataCell {
  const norm = normalize360(longitude);
  const rashi = Math.floor(norm / 30) % 12;
  const isOddSign = rashi % 2 === 0; // Aries(0)=1st=odd
  const modality = rashi % 3; // 0=Movable, 1=Fixed, 2=Dual
  const v = computeVargaSign(norm, vargaId);
  const part = v.partIndex;
  const signMeta = RASHI_NAMES[v.signIndex];

  let deity = '';
  let nature: 'Benefic' | 'Malefic' | undefined;

  switch (vargaId) {
    case 'D2':
      // Solar Hora (Leo = 4) -> Deva; Lunar Hora (Cancer = 3) -> Pitris
      deity = v.signIndex === 4 ? 'Deva' : 'Pitris';
      break;

    case 'D3':
      deity = D3_DEITIES[part % 3];
      break;

    case 'D4':
      deity = D4_DEITIES[part % 4];
      break;

    case 'D7': {
      const idx = isOddSign ? part : 6 - part;
      deity = D7_DEITIES[idx % 7];
      break;
    }

    case 'D9': {
      const cycle =
        modality === 0
          ? D9_GANAS_MOVABLE
          : modality === 1
            ? D9_GANAS_FIXED
            : D9_GANAS_DUAL;
      deity = cycle[part % 3];
      break;
    }

    case 'D10': {
      const idx = isOddSign ? part : 9 - part;
      deity = D10_DIKPALAS[idx % 10];
      break;
    }

    case 'D12':
      deity = D12_DEITIES[part % 4];
      break;

    case 'D16': {
      const idx = isOddSign ? part : 15 - part;
      deity = D16_DEITIES[idx % 4];
      break;
    }

    case 'D20':
      deity = isOddSign ? D20_ODD_DEITIES[part % 20] : D20_EVEN_DEITIES[part % 20];
      break;

    case 'D24': {
      const idx = isOddSign ? part : 23 - part;
      deity = D24_DEITIES[idx % 12];
      break;
    }

    case 'D27':
      deity = D27_DEITIES[part % 27];
      break;

    case 'D30': {
      // BPHS Ch. 6 v. 52: Mars->Agni, Saturn->Vayu, Jupiter->Indra, Mercury->Kubera, Venus->Varuna
      const lord = RASHI_LORDS[v.signIndex];
      deity =
        lord === 'Mars'
          ? 'Agni'
          : lord === 'Saturn'
            ? 'Vayu'
            : lord === 'Jupiter'
              ? 'Indra'
              : lord === 'Mercury'
                ? 'Kubera'
                : 'Varuna';
      break;
    }

    case 'D40':
      deity = D40_DEITIES[part % 12];
      break;

    case 'D45': {
      const cycle =
        modality === 0 ? D45_MOVABLE : modality === 1 ? D45_FIXED : D45_DUAL;
      deity = cycle[part % 3];
      break;
    }

    case 'D60': {
      const idx = isOddSign ? part : 59 - part;
      const entry = SHASHTIAMSHA_DEITIES[idx];
      deity = entry.name;
      nature = entry.nature;
      break;
    }
  }

  return {
    vargaId,
    deity,
    signName: signMeta.en,
    signAbbr: signMeta.abbr,
    partNumber: part + 1,
    nature,
  };
}

// ---------------------------------------------------------------------------
// 2. Vargottama & Pushkara Tracker (Navamsha + Bhaga)
// ---------------------------------------------------------------------------

/** Exact Pushkara Bhaga degree within each Rashi (0 = Aries .. 11 = Pisces) */
export const PUSHKARA_BHAGA_DEGREES: ReadonlyArray<number> = [
  21, // Aries
  14, // Taurus
  18, // Gemini
  8, // Cancer
  19, // Leo
  9, // Virgo
  24, // Libra
  11, // Scorpio
  23, // Sagittarius
  14, // Capricorn
  19, // Aquarius
  9, // Pisces
];

/**
 * The 24 Pushkara Navamshas by sign element (0-indexed Navamsha padas within a sign):
 * - Fire (Ar, Le, Sg): 7th (20°00'-23°20') & 9th (26°40'-30°00') -> partIndex 6, 8
 * - Earth (Ta, Vi, Cp): 3rd (6°40'-10°00') & 5th (13°20'-16°40') -> partIndex 2, 4
 * - Air (Ge, Li, Aq): 6th (16°40'-20°00') & 8th (23°20'-26°40') -> partIndex 5, 7
 * - Water (Cn, Sc, Pi): 1st (0°00'-3°20') & 3rd (6°40'-10°00') -> partIndex 0, 2
 */
const PUSHKARA_NAVAMSHA_PARTS_BY_ELEMENT: ReadonlyArray<readonly [number, number]> = [
  [6, 8], // Fire
  [2, 4], // Earth
  [5, 7], // Air
  [0, 2], // Water
];

export interface VargottamaPushkaraEntry {
  bodyId: 'Lagna' | PlanetId;
  abbr: string;
  label: string;
  signIndex: number;
  signName: string;
  degreeInSign: number;
  d9SignName: string;
  isVargottama: boolean;
  isPushkaraNavamsha: boolean;
  isPushkaraBhaga: boolean;
  pushkaraBhagaTargetDeg: number;
  pushkaraBhagaOrbDeg: number;
  hasAnyHighlight: boolean;
}

function evaluateVargottamaPushkara(
  bodyId: 'Lagna' | PlanetId,
  abbr: string,
  label: string,
  longitude: number
): VargottamaPushkaraEntry {
  const norm = normalize360(longitude);
  const signIndex = Math.floor(norm / 30) % 12;
  const degreeInSign = norm % 30;
  const d9 = computeVargaSign(norm, 'D9');

  const isVargottama = signIndex === d9.signIndex;

  const element = signIndex % 4;
  const [p1, p2] = PUSHKARA_NAVAMSHA_PARTS_BY_ELEMENT[element];
  const isPushkaraNavamsha = d9.partIndex === p1 || d9.partIndex === p2;

  const targetDeg = PUSHKARA_BHAGA_DEGREES[signIndex];
  const orbDeg = Math.abs(degreeInSign - targetDeg);
  const isPushkaraBhaga = orbDeg <= 1.0;

  return {
    bodyId,
    abbr,
    label,
    signIndex,
    signName: RASHI_NAMES[signIndex].en,
    degreeInSign,
    d9SignName: RASHI_NAMES[d9.signIndex].en,
    isVargottama,
    isPushkaraNavamsha,
    isPushkaraBhaga,
    pushkaraBhagaTargetDeg: targetDeg,
    pushkaraBhagaOrbDeg: orbDeg,
    hasAnyHighlight: isVargottama || isPushkaraNavamsha || isPushkaraBhaga,
  };
}

// ---------------------------------------------------------------------------
// 3. 4-Type Sambandh Matrix (Parivartana, Bhavesha-Drishti, Yuti, Mutual Drishti)
// ---------------------------------------------------------------------------

export interface ParivartanaSambandh {
  planetA: ClassicalPlanetId;
  planetB: ClassicalPlanetId;
  signA: string;
  signB: string;
  houseA: number;
  houseB: number;
  category: 'Maha Yoga' | 'Kahala / Dainya' | 'Parivartana';
}

export interface BhaveshaDrishtiSambandh {
  lord: PlanetId;
  occupant: PlanetId;
  signName: string;
  virupas: number;
  friendship: FriendshipLevel;
  isCoLord: boolean;
}

export interface YutiSambandh {
  bhavaHouse: number;
  planetA: PlanetId;
  planetB: PlanetId;
  separationDeg: number;
  sameRashi: boolean;
}

export interface MutualDrishtiSambandh {
  planetA: PlanetId;
  planetB: PlanetId;
  virupasAToB: number;
  virupasBToA: number;
  isFullMutual: boolean; // Both >= 45 Virupas
}

export interface SambandhAnalysis {
  parivartana: ParivartanaSambandh[];
  bhaveshaDrishti: BhaveshaDrishtiSambandh[];
  yuti: YutiSambandh[];
  mutualDrishti: MutualDrishtiSambandh[];
}

const CLASSICAL_SET = new Set<PlanetId>([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

function computeSambandhAnalysis(
  chart: ChartCalculationResult,
  drishti: DrishtiMatrixData
): SambandhAnalysis {
  const planets = chart.planets;
  const parivartana: ParivartanaSambandh[] = [];
  const bhaveshaDrishti: BhaveshaDrishtiSambandh[] = [];
  const yuti: YutiSambandh[] = [];
  const mutualDrishti: MutualDrishtiSambandh[] = [];

  // 1. Parivartana (Sign Exchange between two classical planets)
  const classicalPlanets = planets.filter((p) => CLASSICAL_SET.has(p.id));
  for (let i = 0; i < classicalPlanets.length; i++) {
    for (let j = i + 1; j < classicalPlanets.length; j++) {
      const a = classicalPlanets[i];
      const b = classicalPlanets[j];
      const lordOfA = RASHI_LORDS[a.signIndex];
      const lordOfB = RASHI_LORDS[b.signIndex];
      if (lordOfA === b.id && lordOfB === a.id) {
        const dusthana = (h: number) => h === 6 || h === 8 || h === 12;
        const category =
          dusthana(a.bhavaHouse) || dusthana(b.bhavaHouse)
            ? 'Kahala / Dainya'
            : 'Maha Yoga';
        parivartana.push({
          planetA: a.id as ClassicalPlanetId,
          planetB: b.id as ClassicalPlanetId,
          signA: a.signName,
          signB: b.signName,
          houseA: a.bhavaHouse,
          houseB: b.bhavaHouse,
          category,
        });
      }
    }
  }

  // 2. Bhavesha-Drishti (Sign lord aspecting an occupant of its sign with > 30 Virupas)
  for (const occ of planets) {
    const primaryLord = RASHI_LORDS[occ.signIndex];
    if (primaryLord !== occ.id) {
      const cell = drishti.grahaToGraha[primaryLord]?.[occ.id];
      if (cell && cell.virupas > 30) {
        bhaveshaDrishti.push({
          lord: primaryLord,
          occupant: occ.id,
          signName: occ.signName,
          virupas: cell.virupas,
          friendship: cell.friendship,
          isCoLord: false,
        });
      }
    }
    // Check classical Kundalee node co-lordship (Rahu -> Aquarius, Ketu -> Scorpio)
    const coLord: PlanetId | null =
      occ.signIndex === 10 ? 'Rahu' : occ.signIndex === 7 ? 'Ketu' : null;
    if (coLord && coLord !== occ.id) {
      const cell = drishti.grahaToGraha[coLord]?.[occ.id];
      if (cell && cell.virupas > 30) {
        bhaveshaDrishti.push({
          lord: coLord,
          occupant: occ.id,
          signName: occ.signName,
          virupas: cell.virupas,
          friendship: cell.friendship,
          isCoLord: true,
        });
      }
    }
  }
  bhaveshaDrishti.sort((a, b) => b.virupas - a.virupas);

  // 3. Yuti (Planets sharing the same Sripati Bhava house)
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      if (a.bhavaHouse === b.bhavaHouse) {
        yuti.push({
          bhavaHouse: a.bhavaHouse,
          planetA: a.id,
          planetB: b.id,
          separationDeg: Math.abs(shortestAngleDiff(a.longitude, b.longitude)),
          sameRashi: a.signIndex === b.signIndex,
        });
      }
    }
  }
  yuti.sort((a, b) => a.bhavaHouse - b.bhavaHouse || a.separationDeg - b.separationDeg);

  // 4. Mutual Full Drishti (Both planets casting > 30 Virupas onto each other)
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      const vAB = drishti.grahaToGraha[a.id]?.[b.id]?.virupas ?? 0;
      const vBA = drishti.grahaToGraha[b.id]?.[a.id]?.virupas ?? 0;
      if (vAB > 30 && vBA > 30) {
        mutualDrishti.push({
          planetA: a.id,
          planetB: b.id,
          virupasAToB: vAB,
          virupasBToA: vBA,
          isFullMutual: vAB >= 45 && vBA >= 45,
        });
      }
    }
  }
  mutualDrishti.sort(
    (a, b) => b.virupasAToB + b.virupasBToA - (a.virupasAToB + a.virupasBToA)
  );

  return {
    parivartana,
    bhaveshaDrishti,
    yuti,
    mutualDrishti,
  };
}

// ---------------------------------------------------------------------------
// 4. Arudha Padas (A1–A12, AL & UL) — BPHS Ch. 29 / Jaimini Sutras
// ---------------------------------------------------------------------------

const ARUDHA_META: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'AL', name: 'Arudha Lagna (A1)' },
  { code: 'A2', name: 'Dhana Pada' },
  { code: 'A3', name: 'Vikrama Pada' },
  { code: 'A4', name: 'Matri / Sukha Pada' },
  { code: 'A5', name: 'Mantra / Putra Pada' },
  { code: 'A6', name: 'Roga / Shatru Pada' },
  { code: 'A7', name: 'Dara Pada' },
  { code: 'A8', name: 'Mrityu Pada' },
  { code: 'A9', name: 'Bhagya Pada' },
  { code: 'A10', name: 'Rajya / Karma Pada' },
  { code: 'A11', name: 'Labha Pada' },
  { code: 'UL', name: 'Upapada Lagna (A12)' },
];

export interface ArudhaPadaInfo {
  house: number; // 1..12
  code: string; // AL, A2..A11, UL
  name: string;
  houseSignName: string;
  lord: PlanetId;
  lordSignName: string;
  arudhaSignIndex: number;
  arudhaSignName: string;
  arudhaHouseFromLagna: number; // 1..12
  exceptionApplied: boolean;
  note: string;
}

/**
 * Determine stronger lord for dual-ruled signs (Aquarius: Saturn vs Rahu; Scorpio: Mars vs Ketu)
 * per classical Jaimini strength hierarchy:
 * 1. If one sits in the own sign and the other doesn't, the one outside is preferred for Arudha.
 * 2. Planet with more co-occupants in its Rashi.
 * 3. Higher degree in sign.
 */
function pickDualSignLord(
  signIndex: number,
  primary: ClassicalPlanetId,
  coLord: 'Rahu' | 'Ketu',
  planets: PlanetPosition[]
): PlanetId {
  const p1 = planets.find((p) => p.id === primary)!;
  const p2 = planets.find((p) => p.id === coLord)!;

  const p1InOwn = p1.signIndex === signIndex;
  const p2InOwn = p2.signIndex === signIndex;
  if (p1InOwn && !p2InOwn) return coLord;
  if (p2InOwn && !p1InOwn) return primary;

  const count1 = planets.filter((p) => p.signIndex === p1.signIndex).length;
  const count2 = planets.filter((p) => p.signIndex === p2.signIndex).length;
  if (count1 !== count2) return count1 > count2 ? primary : coLord;

  return p1.degreeInSign >= p2.degreeInSign ? primary : coLord;
}

export function computeArudhaPadas(chart: ChartCalculationResult): ArudhaPadaInfo[] {
  const ascSign = chart.ascendant.signIndex;
  const result: ArudhaPadaInfo[] = [];

  for (let h = 1; h <= 12; h++) {
    const houseSign = (ascSign + h - 1) % 12;
    let lord: PlanetId = RASHI_LORDS[houseSign];
    if (houseSign === 10) {
      lord = pickDualSignLord(10, 'Saturn', 'Rahu', chart.planets);
    } else if (houseSign === 7) {
      lord = pickDualSignLord(7, 'Mars', 'Ketu', chart.planets);
    }

    const lordPlanet = chart.planets.find((p) => p.id === lord)!;
    const lordSign = lordPlanet.signIndex;

    const stepsFromHouseToLord = (lordSign - houseSign + 12) % 12;
    const rawArudhaSign = (lordSign + stepsFromHouseToLord) % 12;

    // Classical BPHS / Jaimini Exception:
    // Arudha cannot fall in the 1st or 7th sign from the original Bhava;
    // when it does, count 10th from that raw position (+9 signs).
    const isSameAsHouse = rawArudhaSign === houseSign;
    const isSeventhFromHouse = rawArudhaSign === (houseSign + 6) % 12;
    const exceptionApplied = isSameAsHouse || isSeventhFromHouse;
    const arudhaSignIndex = exceptionApplied
      ? (rawArudhaSign + 9) % 12
      : rawArudhaSign;

    const arudhaHouseFromLagna = ((arudhaSignIndex - ascSign + 12) % 12) + 1;
    const meta = ARUDHA_META[h - 1];

    result.push({
      house: h,
      code: meta.code,
      name: meta.name,
      houseSignName: RASHI_NAMES[houseSign].en,
      lord,
      lordSignName: RASHI_NAMES[lordSign].en,
      arudhaSignIndex,
      arudhaSignName: RASHI_NAMES[arudhaSignIndex].en,
      arudhaHouseFromLagna,
      exceptionApplied,
      note: exceptionApplied
        ? `1st/7th exception (+10 shift applied from ${RASHI_NAMES[rawArudhaSign].en})`
        : `${stepsFromHouseToLord + 1} signs from H${h} to ${lord}, projected equally`,
    });
  }

  return result;
}

// ---------------------------------------------------------------------------
// Combined Entry Point for Deep Analysis Tab
// ---------------------------------------------------------------------------

export interface AdvancedKundaleeResult {
  devataRows: BodyDevataRow[];
  vargottamaPushkara: VargottamaPushkaraEntry[];
  sambandh: SambandhAnalysis;
  arudhaPadas: ArudhaPadaInfo[];
}

export function computeAdvancedKundalee(
  chart: ChartCalculationResult,
  drishti: DrishtiMatrixData
): AdvancedKundaleeResult {
  const bodies: Array<{
    bodyId: 'Lagna' | PlanetId;
    abbr: string;
    label: string;
    longitude: number;
    signName: string;
  }> = [
    {
      bodyId: 'Lagna',
      abbr: 'Asc',
      label: 'Lagna',
      longitude: chart.ascendant.longitude,
      signName: chart.ascendant.signName,
    },
    ...chart.planets.map((p) => ({
      bodyId: p.id as 'Lagna' | PlanetId,
      abbr: PLANET_META[p.id].abbr,
      label: p.id,
      longitude: p.longitude,
      signName: p.signName,
    })),
  ];

  const devataRows: BodyDevataRow[] = bodies.map((b) => {
    const devatas = {} as Record<DevataVargaId, VargaDevataCell>;
    for (const vId of DEVATA_VARGA_IDS) {
      devatas[vId] = getVargaDevata(b.longitude, vId);
    }
    return {
      bodyId: b.bodyId,
      abbr: b.abbr,
      label: b.label,
      signName: b.signName,
      devatas,
    };
  });

  const vargottamaPushkara = bodies.map((b) =>
    evaluateVargottamaPushkara(b.bodyId, b.abbr, b.label, b.longitude)
  );

  const sambandh = computeSambandhAnalysis(chart, drishti);
  const arudhaPadas = computeArudhaPadas(chart);

  return {
    devataRows,
    vargottamaPushkara,
    sambandh,
    arudhaPadas,
  };
}
