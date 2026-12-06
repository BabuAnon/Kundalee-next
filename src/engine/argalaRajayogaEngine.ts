/**
 * Kundalee Next v1.7 — Parashari Argala, Badhaka & Kendresh–Trikonesh Rajayoga Engine
 *
 * Implements:
 * 1. Interactive Parashari Argala & Virodhargala calculator from any House (H1–H12)
 *    or Graha (Su–Ke), covering all 4 classical pairs:
 *    - Dhana Argala (2nd) vs Virodhargala (12th)
 *    - Sukha Argala (4th) vs Virodhargala (10th)
 *    - Labha Argala (11th) vs Virodhargala (3rd) — with 3+ malefic Viparita Argala flag
 *    - Putra / Secondary Argala (5th) vs Virodhargala (9th)
 * 2. Badhaka Sthana & Badhakesh analysis by Lagna modality (Movable=11th, Fixed=9th, Dual=7th).
 * 3. Kendresh–Trikonesh Rajayoga & Yogakaraka detector via Conjunction (Bhava/Rashi),
 *    Mutual Sphuta Drishti (60-virupa scale), and Parivartana (mutual sign exchange).
 *
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import {
  ClassicalPlanetId,
  RASHI_LORDS,
  computeSphutaDrishtiVirupas,
} from './kundaleeAnalysis';
import {
  ChartCalculationResult,
  PLANET_META,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  normalize360,
} from './suryaSiddhanta';

export type ArgalaReferenceKey =
  | 'H1'
  | 'H2'
  | 'H3'
  | 'H4'
  | 'H5'
  | 'H6'
  | 'H7'
  | 'H8'
  | 'H9'
  | 'H10'
  | 'H11'
  | 'H12'
  | PlanetId;

export type NaturalPlanetNature = 'Benefic' | 'Malefic';

export interface ArgalaOccupant {
  id: PlanetId;
  abbr: string;
  isRetrograde: boolean;
  nature: NaturalPlanetNature;
}

export type ArgalaNetStatus =
  | 'Unobstructed'
  | 'Prevailing'
  | 'Obstructed'
  | 'Balanced'
  | 'Viparita Argala'
  | 'Inactive';

export interface ArgalaPairRow {
  id: 'dhana' | 'sukha' | 'labha' | 'putra';
  name: string;
  argalaOffset: number; // 2, 4, 11, 5
  virodhaOffset: number; // 12, 10, 3, 9
  argalaHouseFromLagna: number; // 1..12
  virodhaHouseFromLagna: number; // 1..12
  argalaSignIndex: number;
  argalaSignName: string;
  argalaSignAbbr: string;
  virodhaSignIndex: number;
  virodhaSignName: string;
  virodhaSignAbbr: string;
  argalaPlanets: ArgalaOccupant[];
  virodhaPlanets: ArgalaOccupant[];
  argalaCount: number;
  virodhaCount: number;
  argalaBeneficCount: number;
  argalaMaleficCount: number;
  virodhaMaleficCount: number;
  isViparitaArgala: boolean;
  polarityLabel: 'Shubha Argala' | 'Papa Argala' | 'Mixed Argala' | 'Viparita (3+ Malefics)' | '—';
  status: ArgalaNetStatus;
  summary: string;
}

export interface ArgalaAnalysisResult {
  referenceKey: ArgalaReferenceKey;
  referenceLabel: string;
  referenceSignIndex: number;
  referenceSignName: string;
  referenceHouseFromLagna: number;
  pairs: ArgalaPairRow[];
  prevailingCount: number;
  obstructedCount: number;
}

export type LagnaModality = 'Movable' | 'Fixed' | 'Dual';

export interface BadhakaAnalysisResult {
  lagnaSignIndex: number;
  lagnaSignName: string;
  modality: LagnaModality;
  badhakaHouse: 11 | 9 | 7;
  badhakaSignIndex: number;
  badhakaSignName: string;
  badhakaSignAbbr: string;
  badhakesh: ClassicalPlanetId;
  badhakeshAbbr: string;
  badhakeshPlacedSignIndex: number;
  badhakeshPlacedSignName: string;
  badhakeshPlacedRashiHouse: number;
  badhakeshPlacedBhavaHouse: number;
  badhakeshIsRetrograde: boolean;
  occupantsInRashi: Array<{ id: PlanetId; abbr: string; isRetrograde: boolean }>;
  occupantsInBhava: Array<{ id: PlanetId; abbr: string; isRetrograde: boolean }>;
}

export type RajayogaConnectionType =
  | 'Conjunction'
  | 'Mutual Aspect'
  | 'Parivartana';

export interface RajayogaConnection {
  planetA: ClassicalPlanetId;
  planetB: ClassicalPlanetId;
  abbrA: string;
  abbrB: string;
  rolesA: string;
  rolesB: string;
  connections: RajayogaConnectionType[];
  conjunctionScope?: 'Rashi & Bhava' | 'Sripati Bhava' | 'Rashi Sign';
  aspectVirupasAB?: number;
  aspectVirupasBA?: number;
  detail: string;
}

export interface RajayogaAnalysisResult {
  kendraLords: Array<{
    house: 1 | 4 | 7 | 10;
    signName: string;
    lord: ClassicalPlanetId;
    abbr: string;
  }>;
  trikonaLords: Array<{
    house: 1 | 5 | 9;
    signName: string;
    lord: ClassicalPlanetId;
    abbr: string;
  }>;
  /** Single planet owning both a non-Lagna Kendra (4/7/10) and a non-Lagna Trikona (5/9) */
  yogakarakas: Array<{
    lord: ClassicalPlanetId;
    abbr: string;
    kendraHouses: number[];
    trikonaHouses: number[];
    placedSignName: string;
    placedBhavaHouse: number;
  }>;
  lagnaLord: ClassicalPlanetId;
  connections: RajayogaConnection[];
}

export interface BadhakaRajayogaResult {
  badhaka: BadhakaAnalysisResult;
  rajayoga: RajayogaAnalysisResult;
}

const CLASSICAL_SEVEN: ReadonlyArray<ClassicalPlanetId> = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const ARGALA_PAIR_SPECS: ReadonlyArray<{
  id: ArgalaPairRow['id'];
  name: string;
  argalaOffset: number;
  virodhaOffset: number;
}> = [
  { id: 'dhana', name: 'Dhana Argala', argalaOffset: 2, virodhaOffset: 12 },
  { id: 'sukha', name: 'Sukha Argala', argalaOffset: 4, virodhaOffset: 10 },
  { id: 'labha', name: 'Labha Argala', argalaOffset: 11, virodhaOffset: 3 },
  { id: 'putra', name: 'Putra / Secondary Argala', argalaOffset: 5, virodhaOffset: 9 },
];

/**
 * Determine natural Parashari Benefic vs Malefic status for Argala evaluation.
 * - Jupiter, Venus: Natural Benefic
 * - Moon: Benefic when waxing (Shukla Paksha: Moon-Sun in 0..180°), else Malefic
 * - Mercury: Benefic unless conjunct solely with malefics without benefic association
 * - Sun, Mars, Saturn, Rahu, Ketu: Natural Malefic
 */
function classifyNaturalNature(
  planet: PlanetPosition,
  allPlanets: PlanetPosition[]
): NaturalPlanetNature {
  if (planet.id === 'Jupiter' || planet.id === 'Venus') return 'Benefic';
  if (
    planet.id === 'Sun' ||
    planet.id === 'Mars' ||
    planet.id === 'Saturn' ||
    planet.id === 'Rahu' ||
    planet.id === 'Ketu'
  ) {
    return 'Malefic';
  }
  if (planet.id === 'Moon') {
    const sun = allPlanets.find((p) => p.id === 'Sun');
    if (!sun) return 'Benefic';
    const phase = normalize360(planet.longitude - sun.longitude);
    return phase < 180 ? 'Benefic' : 'Malefic';
  }
  // Mercury: benefic unless associated with malefics and no benefic in same sign
  const sameSignOthers = allPlanets.filter(
    (other) => other.id !== 'Mercury' && other.signIndex === planet.signIndex
  );
  const hasNaturalBeneficCompanion = sameSignOthers.some(
    (o) => o.id === 'Jupiter' || o.id === 'Venus'
  );
  const hasMaleficCompanion = sameSignOthers.some(
    (o) =>
      o.id === 'Sun' ||
      o.id === 'Mars' ||
      o.id === 'Saturn' ||
      o.id === 'Rahu' ||
      o.id === 'Ketu'
  );
  if (hasMaleficCompanion && !hasNaturalBeneficCompanion) {
    return 'Malefic';
  }
  return 'Benefic';
}

/**
 * Compute Parashari Argala & Virodhargala for any chosen House (H1–H12) or Graha (Su–Ke).
 */
export function computeArgalaForReference(
  chart: ChartCalculationResult,
  referenceKey: ArgalaReferenceKey = 'H1'
): ArgalaAnalysisResult {
  const ascSign = chart.ascendant.signIndex;
  let referenceSignIndex = ascSign;
  let referenceHouseFromLagna = 1;
  let referenceLabel = `H1 · Lagna (${RASHI_NAMES[ascSign].en})`;

  if (referenceKey.startsWith('H')) {
    const hNum = Math.max(1, Math.min(12, parseInt(referenceKey.slice(1), 10) || 1));
    referenceHouseFromLagna = hNum;
    referenceSignIndex = (ascSign + hNum - 1) % 12;
    referenceLabel =
      hNum === 1
        ? `H1 · Lagna (${RASHI_NAMES[referenceSignIndex].en})`
        : `H${hNum} (${RASHI_NAMES[referenceSignIndex].en})`;
  } else {
    const targetPlanet = chart.planets.find((p) => p.id === referenceKey);
    if (targetPlanet) {
      referenceSignIndex = targetPlanet.signIndex;
      referenceHouseFromLagna = ((referenceSignIndex - ascSign + 12) % 12) + 1;
      referenceLabel = `${targetPlanet.id} (${targetPlanet.signName}, H${referenceHouseFromLagna})`;
    }
  }

  const natureMap = {} as Record<PlanetId, NaturalPlanetNature>;
  for (const p of chart.planets) {
    natureMap[p.id] = classifyNaturalNature(p, chart.planets);
  }

  const planetsInSign = (signIdx: number): ArgalaOccupant[] =>
    chart.planets
      .filter((p) => p.signIndex === signIdx)
      .map((p) => ({
        id: p.id,
        abbr: p.abbr,
        isRetrograde: p.isRetrograde,
        nature: natureMap[p.id],
      }));

  let prevailingCount = 0;
  let obstructedCount = 0;

  const pairs: ArgalaPairRow[] = ARGALA_PAIR_SPECS.map((spec) => {
    const argalaSignIndex = (referenceSignIndex + spec.argalaOffset - 1) % 12;
    const virodhaSignIndex = (referenceSignIndex + spec.virodhaOffset - 1) % 12;
    const argalaHouseFromLagna = ((argalaSignIndex - ascSign + 12) % 12) + 1;
    const virodhaHouseFromLagna = ((virodhaSignIndex - ascSign + 12) % 12) + 1;

    const argalaPlanets = planetsInSign(argalaSignIndex);
    const virodhaPlanets = planetsInSign(virodhaSignIndex);

    const argalaCount = argalaPlanets.length;
    const virodhaCount = virodhaPlanets.length;
    const argalaBeneficCount = argalaPlanets.filter((p) => p.nature === 'Benefic').length;
    const argalaMaleficCount = argalaPlanets.filter((p) => p.nature === 'Malefic').length;
    const virodhaMaleficCount = virodhaPlanets.filter((p) => p.nature === 'Malefic').length;

    // Classical BPHS Ch. 31: 3 or more malefics in the 3rd house form Viparita Argala
    const isViparitaArgala = spec.virodhaOffset === 3 && virodhaMaleficCount >= 3;

    let status: ArgalaNetStatus = 'Inactive';
    let summary = 'No planets in Argala sign';

    if (isViparitaArgala) {
      status = 'Viparita Argala';
      prevailingCount += 1;
      summary = `${virodhaMaleficCount} malefics in 3rd form Viparita Argala (overrides obstruction)`;
    } else if (argalaCount === 0) {
      status = 'Inactive';
      summary =
        virodhaCount > 0
          ? `Empty ${spec.argalaOffset}th (${virodhaCount} in ${spec.virodhaOffset}th)`
          : 'Unoccupied pair';
    } else if (virodhaCount === 0) {
      status = 'Unobstructed';
      prevailingCount += 1;
      summary = `${argalaCount} vs 0 — Unobstructed Argala`;
    } else if (argalaCount > virodhaCount) {
      status = 'Prevailing';
      prevailingCount += 1;
      summary = `${argalaCount} vs ${virodhaCount} — Argala prevails`;
    } else if (argalaCount < virodhaCount) {
      status = 'Obstructed';
      obstructedCount += 1;
      summary = `${argalaCount} vs ${virodhaCount} — Virodhargala obstructs`;
    } else {
      status = 'Balanced';
      summary = `${argalaCount} vs ${virodhaCount} — Equal count (compare Bala)`;
    }

    let polarityLabel: ArgalaPairRow['polarityLabel'] = '—';
    if (isViparitaArgala) {
      polarityLabel = 'Viparita (3+ Malefics)';
    } else if (argalaCount > 0) {
      if (argalaBeneficCount > 0 && argalaMaleficCount === 0) {
        polarityLabel = 'Shubha Argala';
      } else if (argalaMaleficCount > 0 && argalaBeneficCount === 0) {
        polarityLabel = 'Papa Argala';
      } else {
        polarityLabel = 'Mixed Argala';
      }
    }

    return {
      id: spec.id,
      name: spec.name,
      argalaOffset: spec.argalaOffset,
      virodhaOffset: spec.virodhaOffset,
      argalaHouseFromLagna,
      virodhaHouseFromLagna,
      argalaSignIndex,
      argalaSignName: RASHI_NAMES[argalaSignIndex].en,
      argalaSignAbbr: RASHI_NAMES[argalaSignIndex].abbr,
      virodhaSignIndex,
      virodhaSignName: RASHI_NAMES[virodhaSignIndex].en,
      virodhaSignAbbr: RASHI_NAMES[virodhaSignIndex].abbr,
      argalaPlanets,
      virodhaPlanets,
      argalaCount,
      virodhaCount,
      argalaBeneficCount,
      argalaMaleficCount,
      virodhaMaleficCount,
      isViparitaArgala,
      polarityLabel,
      status,
      summary,
    };
  });

  return {
    referenceKey,
    referenceLabel,
    referenceSignIndex,
    referenceSignName: RASHI_NAMES[referenceSignIndex].en,
    referenceHouseFromLagna,
    pairs,
    prevailingCount,
    obstructedCount,
  };
}

/**
 * Compute Badhaka Sthana / Badhakesh and Kendresh–Trikonesh Rajayoga connections.
 */
export function computeBadhakaAndRajayoga(
  chart: ChartCalculationResult
): BadhakaRajayogaResult {
  const ascSign = chart.ascendant.signIndex;
  const planetById = Object.fromEntries(
    chart.planets.map((p) => [p.id, p])
  ) as Record<PlanetId, PlanetPosition>;

  // 1. BADHAKA ANALYSIS BY LAGNA MODALITY
  const mod = ascSign % 3;
  const modality: LagnaModality =
    mod === 0 ? 'Movable' : mod === 1 ? 'Fixed' : 'Dual';
  const badhakaHouse: 11 | 9 | 7 = mod === 0 ? 11 : mod === 1 ? 9 : 7;
  const badhakaSignIndex = (ascSign + badhakaHouse - 1) % 12;
  const badhakesh = RASHI_LORDS[badhakaSignIndex];
  const badhakeshPlanet = planetById[badhakesh];
  const badhakeshPlacedRashiHouse =
    ((badhakeshPlanet.signIndex - ascSign + 12) % 12) + 1;

  const occupantsInRashi = chart.planets
    .filter((p) => p.signIndex === badhakaSignIndex)
    .map((p) => ({ id: p.id, abbr: p.abbr, isRetrograde: p.isRetrograde }));

  const occupantsInBhava = chart.planets
    .filter((p) => p.bhavaHouse === badhakaHouse)
    .map((p) => ({ id: p.id, abbr: p.abbr, isRetrograde: p.isRetrograde }));

  const badhaka: BadhakaAnalysisResult = {
    lagnaSignIndex: ascSign,
    lagnaSignName: RASHI_NAMES[ascSign].en,
    modality,
    badhakaHouse,
    badhakaSignIndex,
    badhakaSignName: RASHI_NAMES[badhakaSignIndex].en,
    badhakaSignAbbr: RASHI_NAMES[badhakaSignIndex].abbr,
    badhakesh,
    badhakeshAbbr: PLANET_META[badhakesh].abbr,
    badhakeshPlacedSignIndex: badhakeshPlanet.signIndex,
    badhakeshPlacedSignName: badhakeshPlanet.signName,
    badhakeshPlacedRashiHouse,
    badhakeshPlacedBhavaHouse: badhakeshPlanet.bhavaHouse,
    badhakeshIsRetrograde: badhakeshPlanet.isRetrograde,
    occupantsInRashi,
    occupantsInBhava,
  };

  // 2. KENDRESH–TRIKONESH RAJAYOGA & YOGAKARAKA
  const kendraHouses: ReadonlyArray<1 | 4 | 7 | 10> = [1, 4, 7, 10];
  const trikonaHouses: ReadonlyArray<1 | 5 | 9> = [1, 5, 9];

  const kendraLords = kendraHouses.map((house) => {
    const sIdx = (ascSign + house - 1) % 12;
    const lord = RASHI_LORDS[sIdx];
    return {
      house,
      signName: RASHI_NAMES[sIdx].en,
      lord,
      abbr: PLANET_META[lord].abbr,
    };
  });

  const trikonaLords = trikonaHouses.map((house) => {
    const sIdx = (ascSign + house - 1) % 12;
    const lord = RASHI_LORDS[sIdx];
    return {
      house,
      signName: RASHI_NAMES[sIdx].en,
      lord,
      abbr: PLANET_META[lord].abbr,
    };
  });

  const lagnaLord = RASHI_LORDS[ascSign];

  // Track Kendra & Trikona houses owned by each classical planet
  const ownedKendra: Record<ClassicalPlanetId, number[]> = {
    Sun: [],
    Moon: [],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
  };
  const ownedTrikona: Record<ClassicalPlanetId, number[]> = {
    Sun: [],
    Moon: [],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
  };

  for (const k of kendraLords) ownedKendra[k.lord].push(k.house);
  for (const t of trikonaLords) ownedTrikona[t.lord].push(t.house);

  // Classical Yogakaraka: single planet owning a Kendra (4/7/10) AND a Trikona (5/9)
  const yogakarakas = CLASSICAL_SEVEN.filter((lord) => {
    const hasNonLagnaKendra = ownedKendra[lord].some((h) => h !== 1);
    const hasNonLagnaTrikona = ownedTrikona[lord].some((h) => h !== 1);
    return hasNonLagnaKendra && hasNonLagnaTrikona;
  }).map((lord) => {
    const p = planetById[lord];
    return {
      lord,
      abbr: PLANET_META[lord].abbr,
      kendraHouses: ownedKendra[lord],
      trikonaHouses: ownedTrikona[lord],
      placedSignName: p.signName,
      placedBhavaHouse: p.bhavaHouse,
    };
  });

  const formatRoleTag = (lord: ClassicalPlanetId): string => {
    const parts: string[] = [];
    if (ownedKendra[lord].length > 0) {
      parts.push(`K${ownedKendra[lord].join('/')}`);
    }
    if (ownedTrikona[lord].length > 0) {
      parts.push(`T${ownedTrikona[lord].join('/')}`);
    }
    return parts.join('·');
  };

  const connections: RajayogaConnection[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < CLASSICAL_SEVEN.length; i++) {
    for (let j = i + 1; j < CLASSICAL_SEVEN.length; j++) {
      const a = CLASSICAL_SEVEN[i];
      const b = CLASSICAL_SEVEN[j];

      const isKendraTrikonaPair =
        (ownedKendra[a].length > 0 && ownedTrikona[b].length > 0) ||
        (ownedTrikona[a].length > 0 && ownedKendra[b].length > 0);
      if (!isKendraTrikonaPair) continue;

      const pairKey = `${a}-${b}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const pA = planetById[a];
      const pB = planetById[b];

      const connTypes: RajayogaConnectionType[] = [];
      const details: string[] = [];

      // 1. Conjunction (same Sripati Bhava or same Rashi sign)
      const sameRashi = pA.signIndex === pB.signIndex;
      const sameBhava = pA.bhavaHouse === pB.bhavaHouse;
      let conjunctionScope: RajayogaConnection['conjunctionScope'];
      if (sameRashi || sameBhava) {
        connTypes.push('Conjunction');
        if (sameRashi && sameBhava) {
          conjunctionScope = 'Rashi & Bhava';
          details.push(`Conjunct in ${pA.signName} (Bhava H${pA.bhavaHouse})`);
        } else if (sameBhava) {
          conjunctionScope = 'Sripati Bhava';
          details.push(`Conjunct in Sripati Bhava H${pA.bhavaHouse}`);
        } else {
          conjunctionScope = 'Rashi Sign';
          details.push(`Conjunct in ${pA.signName} Rashi`);
        }
      }

      // 2. Mutual Aspect (both cast positive Sphuta Drishti on 0..60 virupa scale)
      const vAB = computeSphutaDrishtiVirupas(a, pA.longitude, pB.longitude);
      const vBA = computeSphutaDrishtiVirupas(b, pB.longitude, pA.longitude);
      let aspectVirupasAB: number | undefined;
      let aspectVirupasBA: number | undefined;
      if (vAB > 0 && vBA > 0) {
        connTypes.push('Mutual Aspect');
        aspectVirupasAB = vAB;
        aspectVirupasBA = vBA;
        details.push(
          `Mutual Drishti (${vAB.toFixed(1)} ↔ ${vBA.toFixed(1)} virupas)`
        );
      }

      // 3. Parivartana (mutual sign exchange)
      const isParivartana =
        RASHI_LORDS[pA.signIndex] === b && RASHI_LORDS[pB.signIndex] === a;
      if (isParivartana) {
        connTypes.push('Parivartana');
        details.push(`Sign Exchange (${pA.signName} ↔ ${pB.signName})`);
      }

      if (connTypes.length > 0) {
        connections.push({
          planetA: a,
          planetB: b,
          abbrA: PLANET_META[a].abbr,
          abbrB: PLANET_META[b].abbr,
          rolesA: formatRoleTag(a),
          rolesB: formatRoleTag(b),
          connections: connTypes,
          conjunctionScope,
          aspectVirupasAB,
          aspectVirupasBA,
          detail: details.join(' · '),
        });
      }
    }
  }

  return {
    badhaka,
    rajayoga: {
      kendraLords,
      trikonaLords,
      yogakarakas,
      lagnaLord,
      connections,
    },
  };
}
