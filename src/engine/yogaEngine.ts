/**
 * Parashari Yoga & Dosha Detection Engine (A62) — Update v0.9
 *
 * Deterministic classical detector operating on D1 Rashi with D9 Navamsha cross-checks:
 * - Pancha Mahapurusha (Ruchaka, Bhadra, Hamsa, Malavya, Shasha)
 * - Lunar Yogas (Gajakesari, Sunapha, Anapha, Durudhara, Kemadruma + Bhanga, Chandra Adhi, Vasumati)
 * - Solar Yogas (Veshi, Vashi, Ubhayachari, Budhaditya)
 * - Raja, Dhana & Parivartana (Kendra-Trikona, Dharma-Karmadhipati, Yogakaraka, Vipareeta
 *   Harsha/Sarala/Vimala, Maha/Khala/Dainya Parivartana, Lakshmi, Amala, Vargottama)
 * - Neechabhanga Raja Yoga (all 5 classical cancellation conditions including D9 exaltation)
 * - Doshas (Kuja/Mangal Dosha from Lagna/Moon/Venus with Bhanga checks, Kala Sarpa Yoga)
 *
 * 100% deterministic client-side TypeScript. Zero AI/external API calls.
 */

import {
  ClassicalPlanetId,
  RASHI_LORDS,
  UchchadiInfo,
  computeUchchadiMap,
} from './kundaleeAnalysis';
import {
  ChartCalculationResult,
  PlanetId,
  PlanetPosition,
  RASHI_NAMES,
  normalize360,
} from './suryaSiddhanta';
import { computeVargaSign } from './vargas';

export type YogaCategory =
  | 'Mahapurusha'
  | 'Raja & Dhana'
  | 'Lunar & Solar'
  | 'Neechabhanga'
  | 'Doshas';

export type YogaStatus = 'Strong' | 'Active' | 'Cancelled';

export interface YogaItem {
  id: string;
  name: string;
  sanskrit?: string;
  category: YogaCategory;
  status: YogaStatus;
  planets: PlanetId[];
  houses: number[];
  trigger: string;
}

export interface YogaDetectionResult {
  yogas: YogaItem[];
  countsByCategory: Record<YogaCategory, number>;
  countsByStatus: Record<YogaStatus, number>;
  vargottamaBodies: Array<{ label: string; signName: string; house: number }>;
  totalDetected: number;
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

const OWN_SIGNS: Record<ClassicalPlanetId, ReadonlyArray<number>> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

const EXALTATION_SIGN: Record<ClassicalPlanetId, number> = {
  Sun: 0, // Aries
  Moon: 1, // Taurus
  Mars: 9, // Capricorn
  Mercury: 5, // Virgo
  Jupiter: 3, // Cancer
  Venus: 11, // Pisces
  Saturn: 6, // Libra
};

const DEBILITATION_SIGN: Record<ClassicalPlanetId, number> = {
  Sun: 6, // Libra
  Moon: 7, // Scorpio
  Mars: 3, // Cancer
  Mercury: 11, // Pisces
  Jupiter: 9, // Capricorn
  Venus: 5, // Virgo
  Saturn: 0, // Aries
};

/** Planet exalted in a given sign index (0..11), or null if none */
const SIGN_EXALTED_PLANET: Record<number, ClassicalPlanetId | null> = {
  0: 'Sun',
  1: 'Moon',
  2: null,
  3: 'Jupiter',
  4: null,
  5: 'Mercury',
  6: 'Saturn',
  7: null,
  8: null,
  9: 'Mars',
  10: null,
  11: 'Venus',
};

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);
const DUSTHANA_HOUSES = new Set([6, 8, 12]);
const UPACHAYA_HOUSES = new Set([3, 6, 10, 11]);

const KALA_SARPA_NAMES: ReadonlyArray<string> = [
  'Ananta',
  'Kulika',
  'Vasuki',
  'Shankhapala',
  'Padma',
  'Mahapadma',
  'Takshaka',
  'Karkotaka',
  'Shankhachuda',
  'Ghataka',
  'Vishadhara',
  'Sheshanaga',
];

function houseFrom(baseSign: number, targetSign: number): number {
  return ((targetSign - baseSign + 12) % 12) + 1;
}

function isOwnOrExalted(id: ClassicalPlanetId, signIndex: number): boolean {
  return OWN_SIGNS[id].includes(signIndex) || EXALTATION_SIGN[id] === signIndex;
}

/** Classical Parashari whole-sign full aspect from planet `src` to `targetSign`. */
function hasGrahaAspect(
  srcId: PlanetId,
  srcSign: number,
  targetSign: number
): boolean {
  const h = houseFrom(srcSign, targetSign);
  if (h === 7) return true;
  if (srcId === 'Mars' && (h === 4 || h === 8)) return true;
  if (srcId === 'Jupiter' && (h === 5 || h === 9)) return true;
  if (srcId === 'Saturn' && (h === 3 || h === 10)) return true;
  return false;
}

function isMutualAspect(
  pA: PlanetPosition,
  pB: PlanetPosition
): boolean {
  return (
    hasGrahaAspect(pA.id, pA.signIndex, pB.signIndex) &&
    hasGrahaAspect(pB.id, pB.signIndex, pA.signIndex)
  );
}

function formatHouses(houses: number[]): string {
  const uniq = Array.from(new Set(houses)).sort((a, b) => a - b);
  return uniq.map((h) => `H${h}`).join(', ');
}

function isWaxingMoon(sunLon: number, moonLon: number): boolean {
  const diff = normalize360(moonLon - sunLon);
  return diff >= 72 && diff <= 288;
}

export function computeParashariYogas(
  chart: ChartCalculationResult,
  existingUchchadi?: Record<PlanetId, UchchadiInfo>
): YogaDetectionResult {
  const uchchadi = existingUchchadi ?? computeUchchadiMap(chart.planets);
  const lagnaSign = chart.ascendant.signIndex;

  const byId = {} as Record<PlanetId, PlanetPosition>;
  for (const p of chart.planets) {
    byId[p.id] = p;
  }

  const classicalPlanets = CLASSICAL_SEVEN.map((id) => byId[id]);
  const sun = byId.Sun;
  const moon = byId.Moon;
  const mars = byId.Mars;
  const mercury = byId.Mercury;
  const jupiter = byId.Jupiter;
  const venus = byId.Venus;
  const saturn = byId.Saturn;
  const rahu = byId.Rahu;
  const ketu = byId.Ketu;

  const houseOf = (id: PlanetId) => houseFrom(lagnaSign, byId[id].signIndex);

  // D9 Navamsha signs for Vargottama & Neechabhanga cross-checks
  const ascD9Sign = computeVargaSign(chart.ascendant.longitude, 'D9').signIndex;
  const d9SignOf = {} as Record<PlanetId, number>;
  for (const p of chart.planets) {
    d9SignOf[p.id] = computeVargaSign(p.longitude, 'D9').signIndex;
  }

  // Whole-sign house lords (1..12) from Lagna
  const houseLord: Record<number, ClassicalPlanetId> = {};
  const housesOwnedBy: Record<ClassicalPlanetId, number[]> = {
    Sun: [],
    Moon: [],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
  };
  for (let h = 1; h <= 12; h++) {
    const signIdx = (lagnaSign + h - 1) % 12;
    const lord = RASHI_LORDS[signIdx];
    houseLord[h] = lord;
    housesOwnedBy[lord].push(h);
  }

  // Natural benefics & malefics for Lunar/Amala checks
  const moonIsWaxing = isWaxingMoon(sun.longitude, moon.longitude);
  const maleficIds: PlanetId[] = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];
  if (!moonIsWaxing) maleficIds.push('Moon');

  const mercuryWithMaleficOnly =
    chart.planets.some((p) => p.id !== 'Mercury' && p.signIndex === mercury.signIndex && maleficIds.includes(p.id)) &&
    !chart.planets.some(
      (p) =>
        (p.id === 'Jupiter' || p.id === 'Venus' || (p.id === 'Moon' && moonIsWaxing)) &&
        p.signIndex === mercury.signIndex
    );

  const naturalBeneficIds: ClassicalPlanetId[] = ['Jupiter', 'Venus'];
  if (!mercuryWithMaleficOnly) naturalBeneficIds.push('Mercury');
  if (moonIsWaxing) naturalBeneficIds.push('Moon');

  const yogas: YogaItem[] = [];

  // -------------------------------------------------------------------------
  // 1. PANCHA MAHAPURUSHA YOGAS
  // -------------------------------------------------------------------------
  const mahapurushaSpec: ReadonlyArray<{
    planet: ClassicalPlanetId;
    name: string;
    sanskrit: string;
  }> = [
    { planet: 'Mars', name: 'Ruchaka Yoga', sanskrit: 'Ruchaka Mahapurusha' },
    { planet: 'Mercury', name: 'Bhadra Yoga', sanskrit: 'Bhadra Mahapurusha' },
    { planet: 'Jupiter', name: 'Hamsa Yoga', sanskrit: 'Hamsa Mahapurusha' },
    { planet: 'Venus', name: 'Malavya Yoga', sanskrit: 'Malavya Mahapurusha' },
    { planet: 'Saturn', name: 'Shasha Yoga', sanskrit: 'Shasha Mahapurusha' },
  ];

  for (const spec of mahapurushaSpec) {
    const p = byId[spec.planet];
    const h = houseOf(spec.planet);
    if (KENDRA_HOUSES.has(h) && isOwnOrExalted(spec.planet, p.signIndex)) {
      const isEx = EXALTATION_SIGN[spec.planet] === p.signIndex;
      const isComb = uchchadi[spec.planet].isCombust;
      const isVarg = d9SignOf[spec.planet] === p.signIndex;
      const status: YogaStatus = !isComb && (isEx || isVarg || uchchadi[spec.planet].baseCode >= 7)
        ? 'Strong'
        : 'Active';
      yogas.push({
        id: `mp-${spec.planet.toLowerCase()}`,
        name: spec.name,
        sanskrit: spec.sanskrit,
        category: 'Mahapurusha',
        status,
        planets: [spec.planet],
        houses: [h],
        trigger: `${spec.planet} in Kendra H${h} (${RASHI_NAMES[p.signIndex].en}) in ${isEx ? 'exaltation' : 'own sign'}${isVarg ? ', Vargottama' : ''}${isComb ? ' (combust)' : ''}.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 2. LUNAR YOGAS (Gajakesari, Sunapha/Anapha/Durudhara/Kemadruma, Chandra Adhi, Vasumati)
  // -------------------------------------------------------------------------
  // Gajakesari: Jupiter in Kendra (1, 4, 7, 10) from Moon
  const jupFromMoon = houseFrom(moon.signIndex, jupiter.signIndex);
  if (KENDRA_HOUSES.has(jupFromMoon)) {
    const jupWeak =
      jupiter.signIndex === DEBILITATION_SIGN.Jupiter || uchchadi.Jupiter.isCombust;
    const status: YogaStatus =
      !jupWeak && uchchadi.Jupiter.baseCode >= 5 ? 'Strong' : 'Active';
    yogas.push({
      id: 'lunar-gajakesari',
      name: 'Gajakesari Yoga',
      sanskrit: 'Gajakesari',
      category: 'Lunar & Solar',
      status,
      planets: ['Jupiter', 'Moon'],
      houses: [houseOf('Moon'), houseOf('Jupiter')],
      trigger: `Jupiter in ${jupFromMoon}th (Kendra) from Moon (${RASHI_NAMES[jupiter.signIndex].en} from ${RASHI_NAMES[moon.signIndex].en})${jupWeak ? ', tempered by debilitation/combustion' : ''}.`,
    });
  }

  // Sunapha, Anapha, Durudhara, Kemadruma (5 non-luminary classical planets)
  const fiveNonLuminaries: ClassicalPlanetId[] = [
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
  ];
  const in2ndFromMoon = fiveNonLuminaries.filter(
    (id) => houseFrom(moon.signIndex, byId[id].signIndex) === 2
  );
  const in12thFromMoon = fiveNonLuminaries.filter(
    (id) => houseFrom(moon.signIndex, byId[id].signIndex) === 12
  );

  if (in2ndFromMoon.length > 0 && in12thFromMoon.length > 0) {
    const hasBenefic = [...in2ndFromMoon, ...in12thFromMoon].some((id) =>
      naturalBeneficIds.includes(id)
    );
    yogas.push({
      id: 'lunar-durudhara',
      name: 'Durudhara Yoga',
      sanskrit: 'Durudhara',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Moon', ...in2ndFromMoon, ...in12thFromMoon],
      houses: [
        houseOf('Moon'),
        ...in2ndFromMoon.map(houseOf),
        ...in12thFromMoon.map(houseOf),
      ],
      trigger: `Moon flanked on both sides: ${in2ndFromMoon.join(', ')} in 2nd and ${in12thFromMoon.join(', ')} in 12th from Moon.`,
    });
  } else if (in2ndFromMoon.length > 0) {
    const hasBenefic = in2ndFromMoon.some((id) => naturalBeneficIds.includes(id));
    yogas.push({
      id: 'lunar-sunapha',
      name: 'Sunapha Yoga',
      sanskrit: 'Sunapha',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Moon', ...in2ndFromMoon],
      houses: [houseOf('Moon'), ...in2ndFromMoon.map(houseOf)],
      trigger: `${in2ndFromMoon.join(', ')} placed in the 2nd sign from Moon (${RASHI_NAMES[(moon.signIndex + 1) % 12].en}).`,
    });
  } else if (in12thFromMoon.length > 0) {
    const hasBenefic = in12thFromMoon.some((id) => naturalBeneficIds.includes(id));
    yogas.push({
      id: 'lunar-anapha',
      name: 'Anapha Yoga',
      sanskrit: 'Anapha',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Moon', ...in12thFromMoon],
      houses: [houseOf('Moon'), ...in12thFromMoon.map(houseOf)],
      trigger: `${in12thFromMoon.join(', ')} placed in the 12th sign from Moon (${RASHI_NAMES[(moon.signIndex + 11) % 12].en}).`,
    });
  } else {
    // Kemadruma + automatic Kemadruma Bhanga cancellation checks
    const bhangaReasons: string[] = [];
    const kendraFromLagnaPlanets = classicalPlanets.filter(
      (p) => p.id !== 'Moon' && KENDRA_HOUSES.has(houseFrom(lagnaSign, p.signIndex))
    );
    if (kendraFromLagnaPlanets.length > 0) {
      bhangaReasons.push(
        `${kendraFromLagnaPlanets.map((p) => p.id).join('/')} in Kendra from Lagna`
      );
    }
    const kendraFromMoonPlanets = classicalPlanets.filter(
      (p) => p.id !== 'Moon' && KENDRA_HOUSES.has(houseFrom(moon.signIndex, p.signIndex))
    );
    if (kendraFromMoonPlanets.length > 0) {
      bhangaReasons.push(
        `${kendraFromMoonPlanets.map((p) => p.id).join('/')} in Kendra from Moon`
      );
    }
    const conjunctMoon = classicalPlanets.filter(
      (p) => p.id !== 'Moon' && p.signIndex === moon.signIndex
    );
    if (conjunctMoon.length > 0) {
      bhangaReasons.push(`Moon conjoined with ${conjunctMoon.map((p) => p.id).join('/')}`);
    }
    if (hasGrahaAspect('Jupiter', jupiter.signIndex, moon.signIndex)) {
      bhangaReasons.push('Jupiter aspects Moon');
    }

    const cancelled = bhangaReasons.length > 0;
    yogas.push({
      id: 'lunar-kemadruma',
      name: cancelled ? 'Kemadruma Yoga (Bhanga)' : 'Kemadruma Yoga',
      sanskrit: cancelled ? 'Kemadruma Bhanga' : 'Kemadruma',
      category: 'Lunar & Solar',
      status: cancelled ? 'Cancelled' : 'Active',
      planets: ['Moon'],
      houses: [houseOf('Moon')],
      trigger: cancelled
        ? `No planets in 2nd/12th from Moon, but cancelled via ${bhangaReasons.slice(0, 2).join(' & ')}.`
        : `No classical planets (Mars–Saturn) occupy the 2nd or 12th signs from Moon with no Kendra cancellation.`,
    });
  }

  // Chandra Adhi Yoga: Mercury, Jupiter, Venus in 6th, 7th, 8th from Moon
  const adhiBenefics: ClassicalPlanetId[] = ['Mercury', 'Jupiter', 'Venus'];
  const adhiMatches = adhiBenefics.filter((id) => {
    const hFromMoon = houseFrom(moon.signIndex, byId[id].signIndex);
    return hFromMoon === 6 || hFromMoon === 7 || hFromMoon === 8;
  });
  if (adhiMatches.length >= 2) {
    const maleficsIn678 = (['Sun', 'Mars', 'Saturn'] as ClassicalPlanetId[]).some((id) => {
      const hFromMoon = houseFrom(moon.signIndex, byId[id].signIndex);
      return hFromMoon === 6 || hFromMoon === 7 || hFromMoon === 8;
    });
    yogas.push({
      id: 'lunar-chandra-adhi',
      name: 'Chandra Adhi Yoga',
      sanskrit: 'Chandra Adhi',
      category: 'Lunar & Solar',
      status: adhiMatches.length === 3 && !maleficsIn678 ? 'Strong' : 'Active',
      planets: ['Moon', ...adhiMatches],
      houses: [houseOf('Moon'), ...adhiMatches.map(houseOf)],
      trigger: `Benefics ${adhiMatches.join(', ')} occupy houses ${adhiMatches
        .map((id) => `${houseFrom(moon.signIndex, byId[id].signIndex)}th`)
        .join('/')} from Moon${maleficsIn678 ? ' (mixed with malefics)' : ' (pure)'}.`,
    });
  }

  // Vasumati Yoga: Natural benefics (Mercury, Jupiter, Venus) in Upachaya (3, 6, 10, 11) from Lagna or Moon
  const coreBenefics: ClassicalPlanetId[] = ['Mercury', 'Jupiter', 'Venus'];
  const upachayaFromLagna = coreBenefics.filter((id) =>
    UPACHAYA_HOUSES.has(houseFrom(lagnaSign, byId[id].signIndex))
  );
  const upachayaFromMoon = coreBenefics.filter((id) =>
    UPACHAYA_HOUSES.has(houseFrom(moon.signIndex, byId[id].signIndex))
  );
  if (upachayaFromLagna.length === 3 || upachayaFromMoon.length === 3) {
    const refs: string[] = [];
    if (upachayaFromLagna.length === 3) refs.push('Lagna');
    if (upachayaFromMoon.length === 3) refs.push('Moon');
    yogas.push({
      id: 'lunar-vasumati',
      name: 'Vasumati Yoga',
      sanskrit: 'Vasumati',
      category: 'Lunar & Solar',
      status: 'Strong',
      planets: [...coreBenefics],
      houses: coreBenefics.map(houseOf),
      trigger: `All three natural benefics (Mercury, Jupiter, Venus) occupy Upachaya houses (3/6/10/11) from ${refs.join(' & ')}.`,
    });
  } else if (
    (upachayaFromLagna.includes('Jupiter') && upachayaFromLagna.includes('Venus')) ||
    (upachayaFromMoon.includes('Jupiter') && upachayaFromMoon.includes('Venus'))
  ) {
    const fromMoonOnly = !(
      upachayaFromLagna.includes('Jupiter') && upachayaFromLagna.includes('Venus')
    );
    yogas.push({
      id: 'lunar-vasumati-partial',
      name: 'Vasumati Yoga (Partial)',
      sanskrit: 'Vasumati',
      category: 'Lunar & Solar',
      status: 'Active',
      planets: ['Jupiter', 'Venus'],
      houses: [houseOf('Jupiter'), houseOf('Venus')],
      trigger: `Jupiter and Venus occupy Upachaya houses (3/6/10/11) from ${fromMoonOnly ? 'Moon' : 'Lagna'}.`,
    });
  }

  // -------------------------------------------------------------------------
  // 3. SOLAR YOGAS (Veshi, Vashi, Ubhayachari, Budhaditya)
  // -------------------------------------------------------------------------
  const in2ndFromSun = fiveNonLuminaries.filter(
    (id) => houseFrom(sun.signIndex, byId[id].signIndex) === 2
  );
  const in12thFromSun = fiveNonLuminaries.filter(
    (id) => houseFrom(sun.signIndex, byId[id].signIndex) === 12
  );

  if (in2ndFromSun.length > 0 && in12thFromSun.length > 0) {
    const hasBenefic = [...in2ndFromSun, ...in12thFromSun].some((id) =>
      naturalBeneficIds.includes(id)
    );
    yogas.push({
      id: 'solar-ubhayachari',
      name: 'Ubhayachari Yoga',
      sanskrit: 'Ubhayachari',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Sun', ...in2ndFromSun, ...in12thFromSun],
      houses: [
        houseOf('Sun'),
        ...in2ndFromSun.map(houseOf),
        ...in12thFromSun.map(houseOf),
      ],
      trigger: `Sun flanked by ${in2ndFromSun.join(', ')} in 2nd and ${in12thFromSun.join(', ')} in 12th from Sun.`,
    });
  } else if (in2ndFromSun.length > 0) {
    const hasBenefic = in2ndFromSun.some((id) => naturalBeneficIds.includes(id));
    yogas.push({
      id: 'solar-veshi',
      name: 'Veshi Yoga',
      sanskrit: 'Veshi',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Sun', ...in2ndFromSun],
      houses: [houseOf('Sun'), ...in2ndFromSun.map(houseOf)],
      trigger: `${in2ndFromSun.join(', ')} placed in the 2nd sign from Sun (${RASHI_NAMES[(sun.signIndex + 1) % 12].en}).`,
    });
  } else if (in12thFromSun.length > 0) {
    const hasBenefic = in12thFromSun.some((id) => naturalBeneficIds.includes(id));
    yogas.push({
      id: 'solar-vashi',
      name: 'Vashi Yoga',
      sanskrit: 'Vashi',
      category: 'Lunar & Solar',
      status: hasBenefic ? 'Strong' : 'Active',
      planets: ['Sun', ...in12thFromSun],
      houses: [houseOf('Sun'), ...in12thFromSun.map(houseOf)],
      trigger: `${in12thFromSun.join(', ')} placed in the 12th sign from Sun (${RASHI_NAMES[(sun.signIndex + 11) % 12].en}).`,
    });
  }

  // Budhaditya Yoga: Sun & Mercury in the same sign
  if (sun.signIndex === mercury.signIndex) {
    const h = houseOf('Sun');
    const arc = Math.abs(
      normalize360(mercury.longitude - sun.longitude + 180) - 180
    );
    const strongPos =
      (KENDRA_HOUSES.has(h) || TRIKONA_HOUSES.has(h) || h === 11) &&
      (arc >= 5 || isOwnOrExalted('Mercury', mercury.signIndex) || isOwnOrExalted('Sun', sun.signIndex));
    yogas.push({
      id: 'solar-budhaditya',
      name: 'Budhaditya Yoga',
      sanskrit: 'Budha-Aditya',
      category: 'Lunar & Solar',
      status: strongPos ? 'Strong' : 'Active',
      planets: ['Sun', 'Mercury'],
      houses: [h],
      trigger: `Sun & Mercury conjoined in H${h} (${RASHI_NAMES[sun.signIndex].en}), separation ${arc.toFixed(1)}°.`,
    });
  }

  // -------------------------------------------------------------------------
  // 4. RAJA, DHANA, PARIVARTANA, VIPAREETA, LAKSHMI, AMALA & VARGOTTAMA
  // -------------------------------------------------------------------------

  // Parivartana Yogas (all mutual sign exchanges among the 7 classical planets)
  const parivartanaPairs = new Set<string>();
  for (let i = 0; i < CLASSICAL_SEVEN.length; i++) {
    for (let j = i + 1; j < CLASSICAL_SEVEN.length; j++) {
      const a = CLASSICAL_SEVEN[i];
      const b = CLASSICAL_SEVEN[j];
      const aInB = OWN_SIGNS[b].includes(byId[a].signIndex);
      const bInA = OWN_SIGNS[a].includes(byId[b].signIndex);
      if (aInB && bInA) {
        const pairKey = [a, b].sort().join('-');
        parivartanaPairs.add(pairKey);

        const hA = houseOf(a);
        const hB = houseOf(b);
        const allOwned = [...housesOwnedBy[a], ...housesOwnedBy[b]];
        const hasDusthana = allOwned.some((h) => DUSTHANA_HOUSES.has(h));
        const hasThird = allOwned.includes(3);

        let pName = 'Maha Parivartana Yoga';
        let status: YogaStatus = 'Strong';
        if (hasDusthana) {
          pName = 'Dainya Parivartana Yoga';
          status = 'Active';
        } else if (hasThird) {
          pName = 'Khala Parivartana Yoga';
          status = 'Active';
        }

        yogas.push({
          id: `parivartana-${a.toLowerCase()}-${b.toLowerCase()}`,
          name: `${pName} (${a}–${b})`,
          sanskrit: 'Parivartana',
          category: 'Raja & Dhana',
          status,
          planets: [a, b],
          houses: [hA, hB],
          trigger: `Mutual sign exchange between ${a} in ${RASHI_NAMES[byId[a].signIndex].en} (H${hA}) and ${b} in ${RASHI_NAMES[byId[b].signIndex].en} (H${hB}).`,
        });
      }
    }
  }

  // Single-planet Yogakaraka (owns both a Kendra 4/7/10 and Trikona 5/9)
  for (const id of CLASSICAL_SEVEN) {
    const owned = housesOwnedBy[id];
    const hasK = owned.some((h) => h === 4 || h === 7 || h === 10);
    const hasT = owned.some((h) => h === 5 || h === 9);
    if (hasK && hasT) {
      const p = byId[id];
      const h = houseOf(id);
      const wellPlaced =
        !DUSTHANA_HOUSES.has(h) &&
        p.signIndex !== DEBILITATION_SIGN[id] &&
        !uchchadi[id].isCombust;
      yogas.push({
        id: `raja-yogakaraka-${id.toLowerCase()}`,
        name: `Yogakaraka (${id})`,
        sanskrit: 'Raja Yogakaraka',
        category: 'Raja & Dhana',
        status: wellPlaced && (KENDRA_HOUSES.has(h) || TRIKONA_HOUSES.has(h)) ? 'Strong' : 'Active',
        planets: [id],
        houses: [h],
        trigger: `${id} rules both Kendra & Trikona (${formatHouses(owned)}) and sits in H${h} (${RASHI_NAMES[p.signIndex].en}).`,
      });
    }
  }

  // Kendra-Trikona Raja Yogas (including Dharma-Karmadhipati 9L-10L)
  const kendraLords = [1, 4, 7, 10].map((h) => ({ house: h, lord: houseLord[h] }));
  const trikonaLords = [1, 5, 9].map((h) => ({ house: h, lord: houseLord[h] }));
  const rajaPairSeen = new Set<string>();

  // Prioritize Dharma-Karmadhipati (9L & 10L) first
  const lord9 = houseLord[9];
  const lord10 = houseLord[10];
  if (lord9 !== lord10) {
    const p9 = byId[lord9];
    const p10 = byId[lord10];
    const pairKey = [lord9, lord10].sort().join('-');
    const relation =
      p9.signIndex === p10.signIndex
        ? 'conjunction'
        : parivartanaPairs.has(pairKey)
          ? 'sign exchange'
          : isMutualAspect(p9, p10)
            ? 'mutual aspect'
            : null;
    if (relation) {
      rajaPairSeen.add(pairKey);
      const h9 = houseOf(lord9);
      const h10 = houseOf(lord10);
      const strong =
        !DUSTHANA_HOUSES.has(h9) &&
        !DUSTHANA_HOUSES.has(h10) &&
        !uchchadi[lord9].isCombust &&
        !uchchadi[lord10].isCombust;
      yogas.push({
        id: 'raja-dharma-karmadhipati',
        name: 'Dharma-Karmadhipati Raja Yoga',
        sanskrit: 'Dharma-Karmadhipati',
        category: 'Raja & Dhana',
        status: strong ? 'Strong' : 'Active',
        planets: [lord9, lord10],
        houses: [h9, h10],
        trigger: `9th lord ${lord9} (H${h9}) & 10th lord ${lord10} (H${h10}) linked by ${relation}.`,
      });
    }
  }

  for (const k of kendraLords) {
    for (const t of trikonaLords) {
      if (k.lord === t.lord) continue;
      if (k.house === 1 && t.house === 1) continue;
      const pairKey = [k.lord, t.lord].sort().join('-');
      if (rajaPairSeen.has(pairKey)) continue;

      const pK = byId[k.lord];
      const pT = byId[t.lord];
      const relation =
        pK.signIndex === pT.signIndex
          ? 'conjunction'
          : parivartanaPairs.has(pairKey)
            ? 'sign exchange'
            : isMutualAspect(pK, pT)
              ? 'mutual aspect'
              : null;

      if (relation) {
        rajaPairSeen.add(pairKey);
        const hK = houseOf(k.lord);
        const hT = houseOf(t.lord);
        const strong =
          (KENDRA_HOUSES.has(hK) || TRIKONA_HOUSES.has(hK)) &&
          !uchchadi[k.lord].isCombust &&
          !uchchadi[t.lord].isCombust;
        yogas.push({
          id: `raja-kt-${pairKey.toLowerCase()}`,
          name: `Kendra–Trikona Raja Yoga (${k.lord}–${t.lord})`,
          sanskrit: 'Parashari Raja Yoga',
          category: 'Raja & Dhana',
          status: strong ? 'Strong' : 'Active',
          planets: [k.lord, t.lord],
          houses: [hK, hT],
          trigger: `Kendra H${k.house} lord ${k.lord} & Trikona H${t.house} lord ${t.lord} form ${relation} in ${formatHouses([hK, hT])}.`,
        });
      }
    }
  }

  // Dhana Yogas (Wealth lords 2L & 11L linked with 1L/5L/9L or each other)
  const wealthHouses = [2, 11];
  const dhanaPartners = [1, 2, 5, 9, 11];
  const dhanaPairSeen = new Set<string>();
  for (const wH of wealthHouses) {
    for (const pH of dhanaPartners) {
      if (wH === pH) continue;
      const wL = houseLord[wH];
      const pL = houseLord[pH];
      if (wL === pL) continue;
      const pairKey = [wL, pL].sort().join('-');
      if (dhanaPairSeen.has(pairKey)) continue;
      const pA = byId[wL];
      const pB = byId[pL];
      const relation =
        pA.signIndex === pB.signIndex
          ? 'conjunction'
          : parivartanaPairs.has(pairKey)
            ? 'exchange'
            : isMutualAspect(pA, pB)
              ? 'mutual aspect'
              : null;
      if (relation) {
        dhanaPairSeen.add(pairKey);
        const hA = houseOf(wL);
        const hB = houseOf(pL);
        const goodPlacement = !DUSTHANA_HOUSES.has(hA) && !DUSTHANA_HOUSES.has(hB);
        yogas.push({
          id: `dhana-${pairKey.toLowerCase()}`,
          name: `Dhana Yoga (${wL}–${pL})`,
          sanskrit: 'Dhana Yoga',
          category: 'Raja & Dhana',
          status: goodPlacement && (wH === 2 && pH === 11 ? true : uchchadi[wL].baseCode >= 5) ? 'Strong' : 'Active',
          planets: [wL, pL],
          houses: [hA, hB],
          trigger: `H${wH} lord ${wL} & H${pH} lord ${pL} linked via ${relation} in ${formatHouses([hA, hB])}.`,
        });
      }
    }
  }

  // Vipareeta Raja Yogas: Harsha (6L), Sarala (8L), Vimala (12L) in Dusthanas (6, 8, 12)
  const vipareetaSpec: ReadonlyArray<{ house: number; name: string }> = [
    { house: 6, name: 'Harsha Vipareeta Raja Yoga' },
    { house: 8, name: 'Sarala Vipareeta Raja Yoga' },
    { house: 12, name: 'Vimala Vipareeta Raja Yoga' },
  ];
  for (const v of vipareetaSpec) {
    const lord = houseLord[v.house];
    const placedHouse = houseOf(lord);
    if (DUSTHANA_HOUSES.has(placedHouse)) {
      const strong =
        isOwnOrExalted(lord, byId[lord].signIndex) || !uchchadi[lord].isCombust;
      yogas.push({
        id: `vipareeta-${v.house}`,
        name: v.name,
        sanskrit: v.name.split(' ')[0],
        category: 'Raja & Dhana',
        status: strong && placedHouse === v.house ? 'Strong' : 'Active',
        planets: [lord],
        houses: [placedHouse],
        trigger: `${v.house}th lord ${lord} occupies Dusthana H${placedHouse} (${RASHI_NAMES[byId[lord].signIndex].en}).`,
      });
    }
  }

  // Lakshmi Yoga: 9th lord in own/exalted sign in Kendra/Trikona & strong Lagna lord
  const lagnaLord = houseLord[1];
  const h9Placed = houseOf(lord9);
  const h1Placed = houseOf(lagnaLord);
  const lord9Strong =
    isOwnOrExalted(lord9, byId[lord9].signIndex) &&
    (KENDRA_HOUSES.has(h9Placed) || TRIKONA_HOUSES.has(h9Placed));
  const lagnaLordStrong =
    (isOwnOrExalted(lagnaLord, byId[lagnaLord].signIndex) ||
      KENDRA_HOUSES.has(h1Placed) ||
      TRIKONA_HOUSES.has(h1Placed)) &&
    byId[lagnaLord].signIndex !== DEBILITATION_SIGN[lagnaLord] &&
    !DUSTHANA_HOUSES.has(h1Placed);

  if (lord9Strong && lagnaLordStrong) {
    yogas.push({
      id: 'raja-lakshmi',
      name: 'Lakshmi Yoga',
      sanskrit: 'Maha Lakshmi',
      category: 'Raja & Dhana',
      status: 'Strong',
      planets: lord9 === lagnaLord ? [lord9] : [lord9, lagnaLord],
      houses: [h9Placed, h1Placed],
      trigger: `9th lord ${lord9} in own/exalted sign in H${h9Placed} supported by strong Lagna lord ${lagnaLord} in H${h1Placed}.`,
    });
  }

  // Amala Yoga: Natural benefic in 10th from Lagna or Moon (unafflicted by malefics in that house)
  const lagna10Sign = (lagnaSign + 9) % 12;
  const moon10Sign = (moon.signIndex + 9) % 12;
  const beneficsInLagna10 = naturalBeneficIds.filter(
    (id) => byId[id].signIndex === lagna10Sign
  );
  const maleficsInLagna10 = maleficIds.filter(
    (id) => byId[id].signIndex === lagna10Sign
  );
  const beneficsInMoon10 = naturalBeneficIds.filter(
    (id) => byId[id].signIndex === moon10Sign
  );
  const maleficsInMoon10 = maleficIds.filter(
    (id) => byId[id].signIndex === moon10Sign
  );

  const amalaLagna = beneficsInLagna10.length > 0 && maleficsInLagna10.length === 0;
  const amalaMoon = beneficsInMoon10.length > 0 && maleficsInMoon10.length === 0;
  if (amalaLagna || amalaMoon) {
    const involved = Array.from(
      new Set([
        ...(amalaLagna ? beneficsInLagna10 : []),
        ...(amalaMoon ? beneficsInMoon10 : []),
      ])
    );
    const refs = [
      ...(amalaLagna ? ['Lagna'] : []),
      ...(amalaMoon ? ['Moon'] : []),
    ];
    yogas.push({
      id: 'raja-amala',
      name: 'Amala Yoga',
      sanskrit: 'Amala Kirti',
      category: 'Raja & Dhana',
      status: amalaLagna && amalaMoon ? 'Strong' : 'Active',
      planets: involved,
      houses: involved.map(houseOf),
      trigger: `Natural benefic(s) ${involved.join(', ')} occupy an unblemished 10th house from ${refs.join(' & ')}.`,
    });
  }

  // Vargottama Planets & Lagna (same sign in D1 & D9)
  const vargottamaBodies: Array<{ label: string; signName: string; house: number }> = [];
  if (ascD9Sign === lagnaSign) {
    vargottamaBodies.push({
      label: 'Lagna',
      signName: RASHI_NAMES[lagnaSign].en,
      house: 1,
    });
  }
  const vargottamaPlanets: PlanetId[] = [];
  for (const p of chart.planets) {
    if (d9SignOf[p.id] === p.signIndex) {
      vargottamaPlanets.push(p.id);
      vargottamaBodies.push({
        label: p.id,
        signName: RASHI_NAMES[p.signIndex].en,
        house: houseOf(p.id),
      });
    }
  }
  if (vargottamaBodies.length > 0) {
    yogas.push({
      id: 'special-vargottama',
      name: `Vargottama Strength (${vargottamaBodies.length})`,
      sanskrit: 'Vargottama Amsha',
      category: 'Raja & Dhana',
      status: 'Strong',
      planets: vargottamaPlanets,
      houses: vargottamaBodies.map((b) => b.house),
      trigger: `Identical D1 & D9 sign for ${vargottamaBodies
        .map((b) => `${b.label} (${b.signName})`)
        .join(', ')}.`,
    });
  }

  // -------------------------------------------------------------------------
  // 5. NEECHABHANGA RAJA YOGA (All 5 Classical Cancellation Conditions)
  // -------------------------------------------------------------------------
  for (const id of CLASSICAL_SEVEN) {
    const p = byId[id];
    if (p.signIndex !== DEBILITATION_SIGN[id]) continue;

    const debilSign = p.signIndex;
    const dispositor = RASHI_LORDS[debilSign];
    const exaltLordOfDebilSign = SIGN_EXALTED_PLANET[debilSign];
    const lordOfOwnExaltSign = RASHI_LORDS[EXALTATION_SIGN[id]];

    const conditions: string[] = [];

    // Cond 1: Dispositor in Kendra from Lagna or Moon
    const dispFromLagna = houseFrom(lagnaSign, byId[dispositor].signIndex);
    const dispFromMoon = houseFrom(moon.signIndex, byId[dispositor].signIndex);
    if (KENDRA_HOUSES.has(dispFromLagna) || KENDRA_HOUSES.has(dispFromMoon)) {
      conditions.push(
        `Dispositor ${dispositor} in Kendra from ${
          KENDRA_HOUSES.has(dispFromLagna) ? 'Lagna' : 'Moon'
        }`
      );
    }

    // Cond 2: Planet exalted in the debilitation sign is in Kendra from Lagna or Moon
    if (exaltLordOfDebilSign) {
      const exFromLagna = houseFrom(lagnaSign, byId[exaltLordOfDebilSign].signIndex);
      const exFromMoon = houseFrom(moon.signIndex, byId[exaltLordOfDebilSign].signIndex);
      if (KENDRA_HOUSES.has(exFromLagna) || KENDRA_HOUSES.has(exFromMoon)) {
        conditions.push(
          `Exaltation lord ${exaltLordOfDebilSign} in Kendra from ${
            KENDRA_HOUSES.has(exFromLagna) ? 'Lagna' : 'Moon'
          }`
        );
      }
    }

    // Cond 3: Dispositor aspects or conjoins the debilitated planet
    if (
      byId[dispositor].signIndex === debilSign ||
      hasGrahaAspect(dispositor, byId[dispositor].signIndex, debilSign)
    ) {
      conditions.push(`Dispositor ${dispositor} aspects/conjoins ${id}`);
    }

    // Cond 4: Debilitated planet is exalted in D9 Navamsha
    const isD9Exalted = d9SignOf[id] === EXALTATION_SIGN[id];
    if (isD9Exalted) {
      conditions.push(`${id} exalted in D9 Navamsha (${RASHI_NAMES[EXALTATION_SIGN[id]].en})`);
    }

    // Cond 5: Debilitated planet & dispositor (or exaltation lord) in mutual Kendra / sign exchange,
    // or lord of own exaltation sign in Kendra from Lagna/Moon
    const mutKendraDisp = KENDRA_HOUSES.has(
      houseFrom(debilSign, byId[dispositor].signIndex)
    );
    const exchangeWithDisp = OWN_SIGNS[id].includes(byId[dispositor].signIndex);
    const ownExLordInKendra =
      KENDRA_HOUSES.has(houseFrom(lagnaSign, byId[lordOfOwnExaltSign].signIndex)) ||
      KENDRA_HOUSES.has(houseFrom(moon.signIndex, byId[lordOfOwnExaltSign].signIndex));
    if (exchangeWithDisp) {
      conditions.push(`Mutual exchange with dispositor ${dispositor}`);
    } else if (mutKendraDisp) {
      conditions.push(`Mutual Kendra between ${id} & dispositor ${dispositor}`);
    } else if (ownExLordInKendra) {
      conditions.push(`Exaltation sign lord ${lordOfOwnExaltSign} in Kendra`);
    }

    const h = houseOf(id);
    if (conditions.length > 0) {
      const involved: PlanetId[] = [id];
      if (!involved.includes(dispositor)) involved.push(dispositor);
      if (exaltLordOfDebilSign && !involved.includes(exaltLordOfDebilSign)) {
        involved.push(exaltLordOfDebilSign);
      }
      yogas.push({
        id: `neechabhanga-${id.toLowerCase()}`,
        name: `Neechabhanga Raja Yoga (${id})`,
        sanskrit: 'Neechabhanga',
        category: 'Neechabhanga',
        status: conditions.length >= 2 || isD9Exalted ? 'Strong' : 'Active',
        planets: involved,
        houses: [h],
        trigger: `${id} debilitated in ${RASHI_NAMES[debilSign].en} (H${h}), cancelled (${conditions.length}/5): ${conditions.slice(0, 3).join('; ')}.`,
      });
    } else {
      yogas.push({
        id: `neecha-uncancelled-${id.toLowerCase()}`,
        name: `Debilitated ${id} (Unmitigated)`,
        sanskrit: 'Neecha Graha',
        category: 'Doshas',
        status: 'Active',
        planets: [id],
        houses: [h],
        trigger: `${id} debilitated in ${RASHI_NAMES[debilSign].en} (H${h}) without any of the 5 classical Neechabhanga conditions.`,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 6. DOSHA CHECKS (Kuja/Mangal Dosha + Bhanga, Kala Sarpa Yoga)
  // -------------------------------------------------------------------------
  const kujaHouses = new Set([1, 2, 4, 7, 8, 12]);
  const marsFromLagna = houseFrom(lagnaSign, mars.signIndex);
  const marsFromMoon = houseFrom(moon.signIndex, mars.signIndex);
  const marsFromVenus = houseFrom(venus.signIndex, mars.signIndex);

  const kujaRefs: string[] = [];
  if (kujaHouses.has(marsFromLagna)) kujaRefs.push(`H${marsFromLagna} from Lagna`);
  if (kujaHouses.has(marsFromMoon)) kujaRefs.push(`H${marsFromMoon} from Moon`);
  if (kujaHouses.has(marsFromVenus)) kujaRefs.push(`H${marsFromVenus} from Venus`);

  if (kujaRefs.length > 0) {
    const kujaBhanga: string[] = [];
    if (isOwnOrExalted('Mars', mars.signIndex)) {
      kujaBhanga.push(`Mars in ${EXALTATION_SIGN.Mars === mars.signIndex ? 'exaltation' : 'own sign'} (${RASHI_NAMES[mars.signIndex].en})`);
    }
    if (
      jupiter.signIndex === mars.signIndex ||
      hasGrahaAspect('Jupiter', jupiter.signIndex, mars.signIndex)
    ) {
      kujaBhanga.push('Jupiter aspects/conjoins Mars');
    }
    if (lagnaSign === 3 || lagnaSign === 4) {
      kujaBhanga.push(`Mars is Yogakaraka for ${RASHI_NAMES[lagnaSign].en} Lagna`);
    }
    if (mars.signIndex === 4 || mars.signIndex === 10) {
      kujaBhanga.push(`Mars in ${RASHI_NAMES[mars.signIndex].en} (classical sign exception)`);
    }
    // Specific house-sign classical exceptions
    if (
      (marsFromLagna === 2 && (mars.signIndex === 2 || mars.signIndex === 5)) ||
      (marsFromLagna === 12 && (mars.signIndex === 1 || mars.signIndex === 6)) ||
      (marsFromLagna === 4 && (mars.signIndex === 0 || mars.signIndex === 7)) ||
      (marsFromLagna === 7 && (mars.signIndex === 3 || mars.signIndex === 9)) ||
      (marsFromLagna === 8 && (mars.signIndex === 8 || mars.signIndex === 11))
    ) {
      kujaBhanga.push(`Classical house-sign exception (${RASHI_NAMES[mars.signIndex].en} in H${marsFromLagna})`);
    }

    const isCancelled = kujaBhanga.length > 0;
    const status: YogaStatus = isCancelled
      ? 'Cancelled'
      : kujaRefs.length === 3
        ? 'Strong'
        : 'Active';

    yogas.push({
      id: 'dosha-kuja',
      name: isCancelled ? 'Kuja / Mangal Dosha (Cancelled)' : 'Kuja / Mangal Dosha',
      sanskrit: 'Mangal Dosha',
      category: 'Doshas',
      status,
      planets: ['Mars'],
      houses: [marsFromLagna],
      trigger: isCancelled
        ? `Mars in ${kujaRefs.join(', ')}, mitigated by ${kujaBhanga.slice(0, 2).join(' & ')}.`
        : `Mars occupies ${kujaRefs.join(', ')} (${RASHI_NAMES[mars.signIndex].en}) without classical Bhanga cancellation.`,
    });
  }

  // Kala Sarpa Yoga: All 7 classical planets strictly hemmed on one side of Rahu–Ketu axis
  const rahuLon = normalize360(rahu.longitude);
  const ketuLon = normalize360(ketu.longitude);
  const arcRahuToKetu = normalize360(ketuLon - rahuLon); // ~180°
  const allInRahuToKetu = classicalPlanets.every((p) => {
    const rel = normalize360(p.longitude - rahuLon);
    return rel > 0.001 && rel < arcRahuToKetu - 0.001;
  });
  const allInKetuToRahu = classicalPlanets.every((p) => {
    const rel = normalize360(p.longitude - ketuLon);
    const arcKetuToRahu = normalize360(rahuLon - ketuLon);
    return rel > 0.001 && rel < arcKetuToRahu - 0.001;
  });

  if (allInRahuToKetu || allInKetuToRahu) {
    const rahuHouse = houseOf('Rahu');
    const ketuHouse = houseOf('Ketu');
    const ksName = KALA_SARPA_NAMES[(rahuHouse - 1) % 12];
    yogas.push({
      id: 'dosha-kala-sarpa',
      name: `${ksName} Kala Sarpa Yoga`,
      sanskrit: allInRahuToKetu ? 'Kala Sarpa (Udit)' : 'Kala Amrita / Reverse Axis',
      category: 'Doshas',
      status: 'Active',
      planets: ['Rahu', 'Ketu', ...CLASSICAL_SEVEN],
      houses: [rahuHouse, ketuHouse],
      trigger: `All 7 classical planets hemmed strictly on the ${
        allInRahuToKetu ? 'Rahu → Ketu' : 'Ketu → Rahu'
      } side of the H${rahuHouse}–H${ketuHouse} nodal axis.`,
    });
  }

  // Sort: Strong first, then Active, then Cancelled; stable category grouping
  const statusRank: Record<YogaStatus, number> = {
    Strong: 0,
    Active: 1,
    Cancelled: 2,
  };
  yogas.sort((a, b) => statusRank[a.status] - statusRank[b.status]);

  const countsByCategory: Record<YogaCategory, number> = {
    Mahapurusha: 0,
    'Raja & Dhana': 0,
    'Lunar & Solar': 0,
    Neechabhanga: 0,
    Doshas: 0,
  };
  const countsByStatus: Record<YogaStatus, number> = {
    Strong: 0,
    Active: 0,
    Cancelled: 0,
  };

  for (const y of yogas) {
    countsByCategory[y.category] += 1;
    countsByStatus[y.status] += 1;
  }

  return {
    yogas,
    countsByCategory,
    countsByStatus,
    vargottamaBodies,
    totalDetected: yogas.length,
  };
}
