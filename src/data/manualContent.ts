/**
 * Kundalee Next v1.8 — Exhaustive Built-in Reference & Predictive Manual
 *
 * Pure Vinay Jha (Phalit.exe v9.6.3) Surya Siddhanta Operating Doctrine,
 * Tab-by-Tab Technical & Interpretive Reference, Domain Prediction Playbooks,
 * and Golden Verification Benchmark.
 *
 * 100% offline structured TypeScript content. Zero external fetches or AI APIs.
 */

export type ManualCalloutVariant = 'rule' | 'warning' | 'parity';

export type ManualBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'list'; items: ReadonlyArray<string> }
  | { type: 'ordered'; items: ReadonlyArray<string> }
  | {
      type: 'callout';
      variant: ManualCalloutVariant;
      title: string;
      text: string;
    }
  | {
      type: 'table';
      caption?: string;
      headers: ReadonlyArray<string>;
      rows: ReadonlyArray<ReadonlyArray<string>>;
    };

export interface ManualSection {
  id: string;
  partId: 'part-1' | 'part-2' | 'part-3' | 'part-4';
  code: string;
  title: string;
  shortTitle: string;
  summary: string;
  keywords: ReadonlyArray<string>;
  blocks: ReadonlyArray<ManualBlock>;
}

export interface ManualPart {
  id: 'part-1' | 'part-2' | 'part-3' | 'part-4';
  roman: string;
  title: string;
  subtitle: string;
}

export const MANUAL_PARTS: ReadonlyArray<ManualPart> = [
  {
    id: 'part-1',
    roman: 'PART I',
    title: 'Parashari Operating Doctrine',
    subtitle: 'Pure Vinay Jha Standard, Predictive Workflows & Dignity Hierarchy',
  },
  {
    id: 'part-2',
    roman: 'PART II',
    title: 'Tab-by-Tab Operations & Predictive Reference',
    subtitle: 'All 13 Modules: Math, Controls, Interpretive Rules & Pitfalls',
  },
  {
    id: 'part-3',
    roman: 'PART III',
    title: 'Domain Prediction Playbooks',
    subtitle: '5 Step-by-Step Operational Checklists for Real Readings',
  },
  {
    id: 'part-4',
    roman: 'PART IV',
    title: 'Technical Architecture, Benchmark & Troubleshooting',
    subtitle: 'Offline PWA Design, 1986 Patna Golden Parity Table & Scope Notes',
  },
];

/** Exact contextual `?` deep-link targets for all 10 major workspace tabs */
export const TAB_TO_MANUAL_SECTION: Record<string, string> = {
  natal: 'mod-natal',
  vargas: 'mod-vargas',
  dashas: 'mod-dashas',
  shadbala: 'mod-shadbala',
  ashtakavarga: 'mod-ashtakavarga',
  upagraha: 'mod-upagraha',
  gochar: 'mod-gochar-sbc',
  varshaphala: 'mod-varshaphala',
  deep: 'mod-deep-reference',
  matching: 'mod-matching',
};

export const MANUAL_SECTIONS: ReadonlyArray<ManualSection> = [
  // ==========================================================================
  // PART I — PARASHARI OPERATING DOCTRINE (VINAY JHA STANDARD)
  // ==========================================================================
  {
    id: 'pure-vinay-jha-contract',
    partId: 'part-1',
    code: 'I.1',
    title: 'The Pure Vinay Jha Contract',
    shortTitle: 'Pure Vinay Jha Contract',
    summary:
      'Why Kundalee Next locks exclusively to Phalit.exe v9.6.3 Surya Siddhanta constants and excludes Drik/Lahiri, Tajik, Sitaram Jha Vargas, K.N. Rao Chara Dasha, and Medini modules.',
    keywords: [
      'vinay jha',
      'phalit.exe',
      'kundlee.dll',
      'surya siddhanta',
      'drik',
      'lahiri',
      'tajik',
      'muntha',
      'sahamas',
      'sitaram jha',
      'kn rao',
      'medini',
      'excluded',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Kundalee Next is engineered as an uncompromising, mathematically locked implementation of Vinay Jha’s Kundalee (Phalit.exe v9.6.3 / kundlee.dll) methodology. Mixing incompatible astronomical engines, ayanamsha conventions, divisional chart schemes, or dasha clocks inside a single reading produces contradictory cusps, shifted Nakshatra boundaries, and false Dasha transitions. To eliminate hybrid distortion, every non-Parashari preset and contradictory school has been permanently removed from this workstation.',
      },
      {
        type: 'table',
        caption: 'Excluded Schools vs. Locked Pure Vinay Jha Equivalents',
        headers: ['Excluded Module / Convention', 'Why Excluded', 'Locked Kundalee Next Standard'],
        rows: [
          [
            'Drik Ganita / Swiss Ephemeris / Lahiri Chitrapaksha',
            'Modern topocentric/geocentric Drik longitudes diverge from Surya Siddhanta planetary longitudes by 0.5°–3°+, altering Lagna cusps, D9–D60 boundaries, and Vimshottari balance dates.',
            'Surya Siddhanta (kundlee.dll) with Bhujantara ON, 24.0° obliquity, Lanka meridian 75°46\'E, and 0" ephemeris parity on the 1986 Patna benchmark.',
          ],
          [
            'Tajik Varshaphala (Muntha, Varshesh, Mudda, Patyayini, Sahamas, 16 Tajika Yogas)',
            'Tajik is a Perso-Arabic horary/annual system with separate planetary aspects and annual lords that contradicts Parashari Solar Return judgment.',
            'Pure Parashari Solar Returns: VPC (Varsha Pravesh), MPC (Masa Pravesh), PPC (Pratyantara Pravesh), and A73 Sookshma Pravesh evaluated strictly with Parashari rules.',
          ],
          [
            'Sitaram Jha / Modern Forward Even-Sign Vargas & Modern D60',
            'Forward-counting even signs destroys BPHS/Ancient symmetry and produces wrong D9, D10, D12, D30, and D60 placements compared to Phalit.exe.',
            'Locked Ancient (even-sign reversal) + Arsha D60 across all 16 Shodashavargas and D1–D60.',
          ],
          [
            'K.N. Rao Chara Dasha & 365.25-Day Julian Vimshottari',
            'K.N. Rao’s fixed-count Chara Dasha differs from Jaimini/Vinay Jha’s 144-year modCharaJha formula; Gregorian/365.25d Vimshottari drifts by months from True Tithi.',
            'True Tithi Vimshottari (360 true lunar tithis/year via modTrueTithi) + modCharaJha (144-year Surya Solar clock).',
          ],
          [
            'Medini / Mundane Maps & South/East Indian Chart Grids',
            'Non-natal geopolitical mapping and duplicate chart geometries dilute focus from Kashi North Indian Sripati Bhava interpretation.',
            'Locked Kashi North Indian diamond chart centered on Sripati Bhava Chalita + D1 Rashi.',
          ],
        ],
      },
      {
        type: 'callout',
        variant: 'rule',
        title: 'Single-Engine Consistency Rule',
        text: 'Never compare a Surya Siddhanta Dasha onset date or D60 deity computed in Kundalee Next against a Lahiri/Drik chart cast in another program. Every chart, Varga, Dasha timestamp, Solar Return, and Ashtakavarga bindu inside Kundalee Next shares one unified astronomical clock.',
      },
    ],
  },
  {
    id: 'two-predictive-workflows',
    partId: 'part-1',
    code: 'I.2',
    title: 'The Two Predictive Workflows (Shortcut vs. Standard)',
    shortTitle: 'Two Predictive Workflows',
    summary:
      'When to use the Shortcut Parashari Method (default for unrectified birth times) vs. the Standard Parashari DAC hierarchy (when birth time is rectified to the exact second).',
    keywords: [
      'shortcut parashari',
      'standard parashari',
      'workflow',
      'dac',
      'dashaa aarambha chakra',
      'rectification',
      'birth time',
      'precision',
      'sudarshana',
      'vpc',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Vinay Jha divides real-world Parashari prediction into two distinct operational workflows depending on one critical variable: whether the native’s birth time has been verified and rectified to the exact second.',
      },
      {
        type: 'subheading',
        text: '1. Shortcut Parashari Method (Default Workflow)',
      },
      {
        type: 'paragraph',
        text: 'Use the Shortcut Parashari Method whenever the birth time comes from a hospital record, family memory, or is only accurate within ±2 to ±15 minutes. This method relies on slower-moving structures that remain stable across small birth-time errors:',
      },
      {
        type: 'ordered',
        items: [
          'Establish static natal promise in D1 (Sripati Bhava Chalita + D1 Rashi) and the relevant domain Varga (e.g., D10 for career, D9 for marriage, D24 for education, D30 for disease).',
          'Check the 3-Ring Divisional Sudarshana Chakra (SC) for that domain Varga to verify whether Year (Gold), Month (Blue), and Day (Green) progressions activate supportive houses across at least 2 of the 3 rings (Lagna, Chandra, Surya).',
          'Inspect the active True Tithi Vimshottari chain (MD → AD → PD) for functional lordship, Sripati Bhava placement, and Uchchadi dignity.',
          'Overlay the active Parashari Solar Return chain (VPC annual → MPC monthly → PPC ~2.5-day) to test whether the natal promise is currently unlocked or suppressed.',
          'Validate bindu support in Divisional Ashtakavarga (SAV ≥ 28 buffer; running lord’s BAV ≥ 5) and confirm transit triggers in Gochar & SBC.',
        ],
      },
      {
        type: 'subheading',
        text: '2. Standard Parashari Method (High-Precision DAC Hierarchy)',
      },
      {
        type: 'paragraph',
        text: 'When the birth time is rectified to the exact second (using known past events), unlock the full Dashaa Aarambha Chakra (DAC) hierarchy directly from the Dashas tab. Every Vimshottari period (MD, AD, PD, SD, PrD) is cast as a complete Surya Siddhanta chart at its exact True Tithi onset Julian Day:',
      },
      {
        type: 'ordered',
        items: [
          'Cast the Mahadasha (MD) DAC to see the multi-year macro environment and the MD lord’s condition at onset.',
          'Cast the Antardasha (AD) DAC to judge the sub-period trajectory (months to ~3 years).',
          'Cast the Pratyantardasha (PD) DAC for event manifestation windows (weeks to months).',
          'Inspect Sookshma (SD) and Prana (PrD) DACs only after verifying that MD, AD, and PD DAC Lagnas match historical milestones.',
        ],
      },
      {
        type: 'callout',
        variant: 'warning',
        title: 'Birth-Time Sensitivity of Deep DAC Cusps',
        text: 'A 1-minute error in birth time shifts the Moon’s True Tithi balance slightly, which translates into minutes or hours of shift in future AD/PD onset times—completely rotating the DAC Lagna and Sripati Bhava cusps! Rule: If birth time is unrectified, trust planetary signs and Rashi combinations in MD/AD DAC, NOT Lagna-dependent houses in PD/SD/PrD DAC. Always fall back to the Shortcut Parashari Method until rectified.',
      },
    ],
  },
  {
    id: 'short-term-dominance',
    partId: 'part-1',
    code: 'I.3',
    title: 'Rule of Short-Term Dominance',
    shortTitle: 'Short-Term Dominance',
    summary:
      'How shorter operational charts (VPC, MPC, PPC, AD/PD DAC) override, filter, or temporarily suppress natal promise during their active window.',
    keywords: [
      'short-term dominance',
      'override',
      'suppress',
      'natal promise',
      'vpc',
      'mpc',
      'ppc',
      'ad',
      'pd',
      'dac',
      'timing',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'A classic beginner error is treating the natal chart (D1) as a constant, uniform broadcast across the native’s entire life. In Vinay Jha’s Parashari framework, the natal chart defines the lifetime ceiling and underlying potential (static promise), while active short-term charts hold operational veto power over what manifests right now.',
      },
      {
        type: 'table',
        caption: 'Hierarchical Override Order (Macro Ceiling → Micro Trigger)',
        headers: ['Layer', 'Time Horizon', 'Operational Role'],
        rows: [
          ['Natal D1 + Domain Varga', 'Lifetime', 'Defines total capacity, permanent Yogas, and baseline karma ceiling.'],
          ['Vimshottari MD + MD DAC', '6–20 Years', 'Selects which natal houses and Yogas are switched ON for the current life chapter.'],
          ['Vimshottari AD + AD DAC', 'Months–3.2 Yrs', 'Overrides MD tone; an afflicted AD inside a glorious MD produces tangible setbacks.'],
          ['VPC (Annual Solar Return) + SC Year Ring', '1 Solar Year', 'Gates whether the running MD/AD promise can deliver during this specific year of life.'],
          ['MPC (Monthly) + Vimshottari PD + SC Month Ring', '~30 Days', 'Controls month-by-month momentum, reversals, promotions, and acute flare-ups.'],
          ['PPC (~2.5d) + A73 Sookshma (~5h) + SC Day + Gochar/SBC', 'Hours–Days', 'Pinpoints the exact date of contract signing, exam result, accident, or medical onset.'],
        ],
      },
      {
        type: 'callout',
        variant: 'rule',
        title: 'The Four Interaction Outcomes',
        text: '(1) Strong Natal + Strong Short-Term = Peak delivery, effortless achievement. (2) Strong Natal + Weak Short-Term = Temporary suppression, delay, or missed opportunity during that window. (3) Weak Natal + Strong Short-Term = Real but bounded relief or modest gains capped by natal ceiling. (4) Weak Natal + Weak Short-Term = Acute crisis, loss, or breakdown.',
      },
    ],
  },
  {
    id: 'beneficence-lordship-dignity',
    partId: 'part-1',
    code: 'I.4',
    title: 'Beneficence, Lordship & Dignity Hierarchy',
    shortTitle: 'Beneficence & Dignity',
    summary:
      'Exact house placement order, functional lordship order, Uchchadi dignity scale, and the critical interaction law governing exalted malefics and Viparita Rajayoga.',
    keywords: [
      'beneficence',
      'lordship',
      'dignity',
      'uchchadi',
      'house placement',
      'functional malefic',
      'maraka',
      'viparita rajayoga',
      'exalted 6L',
      'trishadaya',
      'trika',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Before reading any Dasha, Varga, or Solar Return, every planet must be classified along three independent axes: (1) House Placement (where it sits in Sripati Bhava), (2) Functional Lordship (which Bhavas it rules), and (3) Primary Dignity (Uchchadi Sanketa). Never confuse dignity (power) with beneficence (intent).',
      },
      {
        type: 'subheading',
        text: '1. House Placement Beneficence Order (Best → Worst)',
      },
      {
        type: 'table',
        headers: ['Tier', 'Houses (Best → Worst)', 'Operational Meaning'],
        rows: [
          ['Trikona + Lagna (Primary Benefic)', '1 → 9 → 5', 'Lagna (1) anchors vitality & self; 9th gives Dharma/fortune; 5th gives intellect/merit/mantra.'],
          ['Kendra (Supportive Action)', '10 → 4 → 7', '10th drives Karma/rank; 4th secures domestic peace & property; 7th drives partnerships & public dealings.'],
          ['Upachaya / Neutral-Mixed', '3 → 11 → 2', '3rd demands effort/courage; 11th yields gains/desires (also Trishadaya); 2nd sustains wealth/family (also Maraka).'],
          ['Dusthana / Trika (Increasingly Malefic)', '6 → 8 → 12', '6th brings conflict/debt/disease; 8th brings sudden upheaval/chronic illness; 12th brings loss/isolation/expenditure.'],
        ],
      },
      {
        type: 'subheading',
        text: '2. Functional House Lordship Order',
      },
      {
        type: 'list',
        items: [
          'Functional Benefics (Best → Good): 1L → 9L → 5L → 10L → 4L → 7L. (Note: 1L is always supremely benefic as both Kendra and Trikona lord.)',
          'Functional Malefics (Increasingly Difficult): 2L → 8L → 12L → 3L → 6L → 11L (Trishadaya lords 3L, 6L, 11L are prime functional malefics in Parashari doctrine).',
          'Dual Financial vs. Maraka Role: 2H and 11H are primary houses of accumulated wealth and income, yet 2H and 7H simultaneously function as Maraka (health-sapping/longevity-ending) houses when longevity is exhausted.',
        ],
      },
      {
        type: 'subheading',
        text: '3. Primary Dignity (Uchchadi Sanketa 9-to-1 Scale)',
      },
      {
        type: 'paragraph',
        text: 'Vinay Jha’s Kundalee encodes planetary sign dignity on a 9-to-1 numerical scale (adding +10 when Asta/Combust, e.g., 15 = Combust Mitra): 9 Exalted (Uchcha) > 8 Moolatrikona > 7 Own Sign (Swakshetra) > 6 Great Friend (Adhimitra) > 5 Friend (Mitra) > 4 Neutral (Sama) > 3 Enemy (Shatru) > 2 Bitter Enemy (Adhishatru) > 1 Debilitated (Neecha).',
      },
      {
        type: 'callout',
        variant: 'warning',
        title: 'Critical Interaction Rule: Dignity Amplifies Functional Nature',
        text: 'Exaltation NEVER converts a functional malefic into a benefic—it gives it maximum ammunition to execute its malefic portfolio! (1) An exalted 6L or 11L becomes severely malefic for health, litigation, or enemies. (2) An exalted planet placed inside 6H harms health/peace unless buffered. (3) Conversely, a debilitated or weak Dusthana lord (6L/8L/12L) placed inside 6H, 8H, or 12H triggers Viparita Rajayoga—turning adversity or rivals’ downfall into unexpected rescue and rise.',
      },
    ],
  },

  // ==========================================================================
  // PART II — EXHAUSTIVE TAB-BY-TAB OPERATIONS & PREDICTIVE REFERENCE
  // ==========================================================================
  {
    id: 'mod-sidebar',
    partId: 'part-2',
    code: 'II.1',
    title: 'Left Sidebar — Surya Siddhanta Engine & Location',
    shortTitle: 'Sidebar & Engine',
    summary:
      'Birth data entry, offline 225-city atlas, Vinay Jha (kundlee.dll) astronomical readouts, Bhujantara toggle, Ahargana, Ishtakala, and Barhaspatya Samvatsara.',
    keywords: [
      'sidebar',
      'kundlee.dll',
      'bhujantara',
      'deshantara',
      'obliquity',
      '24.0',
      'charaphala',
      'ahargana',
      'kaliyuga',
      'ishtakala',
      'ghati',
      'pala',
      'barhaspatya',
      'samvatsara',
      'jupiter year',
      'city lookup',
      '225 cities',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Computes the complete Surya Siddhanta planetary state locked to Vinay Jha’s kundlee.dll constants: Kaliyuga Ahargana (elapsed civil days since 18 Feb 3102 BCE 00:00 Ujjain mean sunrise), Deshantara longitude correction relative to Lanka/Ujjain meridian (75°46\'E), Charaphala ascensional difference using classical 24.0° obliquity, Bhujantara (Ch. 2 v. 46 equation of time for Sun’s manda phala), local True Sunrise, Ishtakala in Ghatis and Palas (1 day = 60 Ghatis, 1 Ghati = 24 minutes), Kaliyuga Year, and the 60-year Barhaspatya Samvatsara (Jupiter Year, Surya Siddhanta Ch. 1 v. 55 reckoned from Vijaya #27 at Kaliyuga epoch).',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Name, Date (YYYY-MM-DD), Time (HH:MM:SS 24-hour): Primary birth inputs; changing any field recalculates all charts deterministically in < 5 ms.',
          'Location Lookup (225 Offline Cities): Type any Indian or world city (e.g., Patna, Varanasi, Mumbai, London) to auto-fill Latitude, Longitude, and UTC Offset with zero internet connection.',
          'Manual Latitude (°N positive / °S negative), Longitude (°E positive / °W negative), and UTC Offset (hours, e.g., 5.5 for IST): Override for towns not in the atlas or historical DST offsets.',
          'Bhujantara (Ch. 2 v. 46) Toggle: Defaults ON to match Phalit.exe v9.6.3 exactly. Toggling OFF shows raw unadjusted Surya Siddhanta longitudes for astronomical research.',
          'Bija & Constants Inspector (Top-right gold button): Opens the modal showing exact Mahayuga Bhaganas, Bija corrections, and ayanamsha parameters.',
          'Save Chart / Saved Charts Drawer: Saves the active record to browser localStorage or loads/exports JSON backups.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Verify Ishtakala (Ghati/Pala) and Local Sunrise immediately: if the native was born between midnight and sunrise, the Vedic Vara (weekday) belongs to the previous civil day.',
          'Check Barhaspatya Samvatsara (Jupiter Year #1 Prabhava through #60 Akshaya) for traditional birth panchanga attribution and long-term auspiciousness.',
          'Confirm UTC Offset explicitly for historical Indian dates (e.g., War Time 1942–1945 was UTC+6.5; standard IST is UTC+5.5) and Western DST births.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Entering 12-hour AM/PM times without converting to 24-hour format (e.g., entering 11:30 instead of 23:30 shifts Lagna by 180°).',
          'Using negative longitude for Eastern hemisphere cities (Patna is +85.20°E, New York is −74.00°W).',
          'Forgetting to turn Bhujantara back ON before comparing against Phalit.exe benchmarks.',
        ],
      },
    ],
  },
  {
    id: 'mod-natal',
    partId: 'part-2',
    code: 'II.2',
    title: 'Natal Tab — Sripati Bhava, Bhavesha & Sphuta Drishti',
    shortTitle: 'Natal Tab',
    summary:
      'Sripati Bhava Chalita vs. D1 Rashi, shifted (*) planets, Bhava-Madhya lords with skipped/duplicated signs, 60-Virupa Sphuta Drishti, and the Planetary Table.',
    keywords: [
      'natal',
      'sripati',
      'bhava chalita',
      'rashi',
      'shifted',
      'bhavesha',
      'bhava madhya',
      'skipped sign',
      'sphuta drishti',
      'virupas',
      '30 virupas',
      'panchadha maitri',
      'uchchadi',
      'vargottama',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Casts the Kashi North Indian Sripati Bhava Chalita chart (unequal trisected quadrants between Ascendant/Lagna, IC, Descendant, and MC with Purva/Uttara Sandhis), the D1 Rashi chart, all 16 Shodashavarga previews, True Bhava-Madhya Bhavesha lordship (including Rahu co-lordship of Aquarius and Ketu co-lordship of Scorpio), the full 60-Virupa Parashari Sphuta Drishti matrix color-coded by Panchadha Maitri (5-fold compound friendship), and the Planetary Table with Uchchadi Sanketa, Nakshatra/Pada, Jaimini 7-Karaka tags, and Vargottama badges.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Single vs. D1 + Compare Toggle: Side-by-side mode pins D1 Rashi on the left and Sripati Bhava Chalita (or any selected Varga) on the right.',
          'Chart Selector Bar: Switch instantly between Sripati Bhava Chalita (Primary), D1, D9, D10, D60, or open Shodashvarga (+12) dropdown for D2–D45.',
          'Inspect 12 Cusps Toggle: Expands the complete Sripati cusp table showing Purva Sandhi (Start), Bhava Madhya (Cusp), Sign, Bhavesha, and Uttara Sandhi (End).',
          'Cross-Highlight Hover: Hovering any planet in the chart, Bhavesha strip, Drishti matrix, or Planetary Table highlights that planet across all Natal views simultaneously.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Shifted Planets (*): When a planet’s Sripati Bhava differs from its Rashi house (marked with an asterisk *), it delivers house-placement results for its Sripati Bhava while retaining its Rashi sign dignity (Uchchadi) and Rashi lordship.',
          'True Bhava-Madhya Lords: If a sign is skipped (intercepted) so no Bhava-Madhya falls inside it, its ruler owns 0 houses (flagged amber) and acts mainly through karakatwa and placement. Conversely, a planet ruling 2 or 3 cusps dominates those domains.',
          'Sphuta Drishti Threshold (> 30 Virupas): Treat aspects strictly above 30.0 Virupas (out of 60) as clearly operative; 45–60 Virupas are full-force aspects. Modulate every aspect by Panchadha Maitri color: a 55-Virupa aspect from an Adhimitra heals/boosts, while a 55-Virupa aspect from an Adhishatru obstructs or damages.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Reading house placement exclusively from whole-sign D1 while ignoring a planet shifted (*) into an adjacent Dusthana (6/8/12) or Kendra in Sripati Bhava Chalita.',
          'Counting sign-based aspects that fall near 0–15 Virupas in exact Sphuta Drishti as full aspects.',
          'Assuming a planet’s Rashi dignity changes when it shifts Bhava—dignity always stays tied to the sidereal Rashi sign.',
        ],
      },
    ],
  },
  {
    id: 'mod-vargas',
    partId: 'part-2',
    code: 'II.3',
    title: 'Vargas Tab — D1–D60, Deities, Intra-Varga Longitudes & Vargottama',
    shortTitle: 'Vargas (D1–D60)',
    summary:
      'Complete 16-Varga domain matrix, Ancient even-sign reversal + Arsha D60, Varga Deities (D2–D60), Intra-Varga longitudes for Sandhi checks, and Vargottama/Multi-Varga Amshas.',
    keywords: [
      'vargas',
      'd1',
      'd2',
      'd3',
      'd4',
      'd7',
      'd9',
      'd10',
      'd12',
      'd16',
      'd20',
      'd24',
      'd27',
      'd30',
      'd40',
      'd45',
      'd60',
      'ancient',
      'arsha',
      'deities',
      'ayurvedic',
      'dosha',
      'pitta',
      'vata',
      'kapha',
      'intra-varga',
      'sandhi',
      'vargottama',
      'parijatamsha',
      'karakamsha',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Computes all 60 divisional charts (D1–D60) strictly under Vinay Jha’s locked Ancient (even-sign reversal p_eff = N + 1 − p) and Arsha D60 formulas, along with Karakamsha Lagna (KL), Varga Uchchadi dignity, Varga Sphuta Drishti, Varga Panchadha Maitri, all 15 deity-bearing Varga Deities (including all 60 BPHS Shashtiamsha deities #1 Ghora through #60 Indurekha), exact Intra-Varga planetary longitudes (0°00\'00"–29°59\'59" + Nakshatra/Pada), and Vargottama / Dashavarga (Parijatamsha..Sridhamamsha) & Shodashavarga (Bhedakamsha..Shri Vallabhamsha) dignity counts.',
      },
      {
        type: 'table',
        caption: 'Complete 16 Shodashavarga Domain & Key House Matrix',
        headers: ['Varga', 'Sanskrit', 'Primary Domain', 'Key Houses to Inspect'],
        rows: [
          ['D1', 'Rashi', 'Physical body, general destiny, overall longevity', '1H, 9H, 10H, 8H'],
          ['D2', 'Hora', 'Liquid wealth, sustenance, financial reserves', '2H, 11H, Leo (Devas) vs Cancer (Pitris)'],
          ['D3', 'Drekkana', 'Siblings, courage, initiative, 22nd Drekkana health', '3H, 11H, 1H, 8H'],
          ['D4', 'Chaturthamsha', 'Fixed assets, real estate, residence, destiny/fortune', '4H, 9H, 11H, 12H'],
          ['D7', 'Saptamsha', 'Children, progeny, creative lineage', '5H, 9H, 1H, 7H'],
          ['D9', 'Navamsha', 'Marriage, spouse, Dharma, inner strength of all planets', '7H, 1H, 9H, 4H, 12H'],
          ['D10', 'Dashamsha', 'Career, authority, promotion, public karma', '10H, 1H, 9H, 6H, 11H'],
          ['D12', 'Dwadashamsha', 'Parents, ancestry, hereditary karmic debt', '4H (Mother), 9H/10H (Father), 8H'],
          ['D16', 'Shodashamsha', 'Vehicles, comforts, domestic bliss, accidents', '4H, 1H, 8H, 12H'],
          ['D20', 'Vimshamsha', 'Spiritual progress, Upasana, Ishta Devata', '1H, 5H, 9H, 12H'],
          ['D24', 'Chaturvimshamsha', 'Formal education, degrees, competitive exams, scholarship', '4H, 5H, 9H, 1H'],
          ['D27', 'Saptavimshamsha', 'Physical stamina, nervous resilience, hidden vulnerabilities', '1H, 6H, 8H, 3H'],
          ['D30', 'Trimshamsha', 'Disease, misfortune, Pancha-Tattva Ayurvedic Doshas, crises', '1H, 6H, 8H, 12H'],
          ['D40', 'Khavedamsha', 'Maternal heritage, auspicious/inauspicious karmic undercurrents', '1H, 4H, 9H, 8H'],
          ['D45', 'Akshavedamsha', 'Paternal heritage, character integrity, subtle dharma', '1H, 9H, 10H, 8H'],
          ['D60', 'Shashtiamsha', 'Past-life karma, twin differentiation, supreme final tie-breaker', '1H, 9H, 10H, 8H + Deity (B)/(M)'],
        ],
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Quick Varga Selector & D1–D60 Number Picker: Jump to any of the 16 Shodashavargas or dial any arbitrary division up to D60.',
          'Sub-Tabs: Switch between Positions & Uchchadi, Intra-Varga Longitudes (also shown compactly beside D2–D60 charts), Varga Deities (D2–D60), Vargottama & Multi-Varga, Sphuta Drishti, and Panchadha Maitri.',
          'Vargottama Summary Strip: Immediately flags Lagna and planets occupying identical signs in D1 and Ancient D9.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Ancient Reversal Principle: On even signs, counting runs backward (p_eff = N + 1 − p). Never manually verify against forward-counting apps.',
          'D9 Deities: Uses (effectivePada − 1) % 3 uniformly (0 Deva, 1 Manushya, 2 Rakshasa). Deva grants graceful, self-sustaining harmony; Manushya requires effort; Rakshasa brings intensity, friction, or unorthodox drive.',
          'D12 Deities: Sarpa or Yama deities on the 4th/9th lords or Moon/Sun indicate severe parental health burdens, separation, or ancestral friction.',
          'D30 Pancha-Tattva Ayurvedic Doshas (Medical Diagnosis): Odd signs 0–5° Agni (Pitta/inflammation/fever), 5–10° Vayu (Vata/nerves/joints/wind), 10–18° Indra (Akasha/space/sensory), 18–25° Kubera (Prithvi/structural/bone/tissue), 25–30° Varuna (Jala/Kapha/fluids/mucus). Even signs reverse cleanly: 0–5° Varuna, 5–10° Kubera, 10–18° Indra, 18–25° Vayu, 25–30° Agni.',
          'D60 Final Veto: A planet strong in D1/D9/D10 but sitting in a fiercely Malefic (M) D60 deity (e.g., Ghora, Rakshasa, Bhrashta, Kulaghna, Garala, Kala, Sarpa) suffers hidden sabotage or collapse; a Benefic (B) D60 deity (e.g., Amrita, Deva, Indu, Mridu, Komala, Purnachandra) rescues even a battered D1 planet.',
          'Intra-Varga Longitudes: Watch for divisional Sandhi (0°00\'–1°00\' or 29°00\'–30°00\' inside a Varga sign), where a planet’s divisional results destabilize, and check tight intra-varga conjunctions (< 5°) within D9/D10.',
          'Vargottama & Multi-Varga Dignity: Vargottama (D1 = Ancient D9) locks consistency across youth and maturity. Planets achieving 4+ own/exalted/moolatrikona vargas (Gopuramsha, Simhasanamsha, Paravatamsha, Devalokamsha) sustain high achievement through adverse transits.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Relying on D60 Lagna or fast-moving D60 planets when birth time has > 1 minute of uncertainty (D60 Lagna changes sign every ~2 minutes).',
          'Reading a divisional chart in isolation without verifying whether the D1 chart promises the event.',
        ],
      },
    ],
  },
  {
    id: 'mod-dashas',
    partId: 'part-2',
    code: 'II.4',
    title: 'Dashas Tab — Vimshottari, Chara, Khara Drekkana & DAC',
    shortTitle: 'Dashas & DAC',
    summary:
      'True Tithi Vimshottari (360 lunar tithis/yr), modCharaJha (144y Surya Solar clock), Khara Drekkana & 64th Navamsha crisis triggers, and the non-destructive DAC onset modal.',
    keywords: [
      'dashas',
      'vimshottari',
      'true tithi',
      'modtruetithi',
      'chara dasha',
      'modcharajha',
      '144 years',
      'tara shift',
      'khara drekkana',
      '22nd drekkana',
      '64th navamsha',
      'dac',
      'dashaa aarambha chakra',
      'kalachakra',
      'yogini',
      'ashtottari',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Computes synchronized multi-level timelines on exact Surya Siddhanta clocks: True Tithi Vimshottari (MD → AD → PD → SD → PrD using exact 360 true lunar tithis per year via modTrueTithi, supporting Tara-Shift 1..9), Vinay Jha’s 144-year Jaimini Chara Dasha (modCharaJha on Surya Solar years), A74 Kalachakra Dasha (D1–D60 selectable), Ashtottari Dasha, Yogini Dasha, the Khara Drekkana (22nd Drekkana from Lagna & Moon) and 64th Navamsha (4th sign from Ancient D9 Moon & Lagna) reference bar, and full Dashaa Aarambha Chakras (DAC) cast at any Vimshottari period’s exact onset JD.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Event Date Picker: Jump directly to any past or future date to auto-highlight the running MD–AD–PD–SD–PrD chain.',
          'Tara-Shift Selector (1 Janma .. 9 Parama Mitra): Re-anchors Vimshottari balance for classical Utpanna, Kshema, Adhana, or specialized Tara-shift testing (default: 1 Janma).',
          'Expandable MD → AD → PD → SD → PrD Tree: Click any row to drill down five levels deep.',
          'DAC Button (on every Vimshottari row): Opens the non-destructive Dashaa Aarambha Chakra modal cast at that exact period’s onset timestamp without overwriting your natal chart. Inside the modal: toggle Sripati Bhava Chalita vs. D9 Ancient, and use the inline Location override to test a relocated city.',
          'Dasha System Tabs: Switch between Vimshottari, Jaimini Chara (modCharaJha), Kalachakra (A74), Ashtottari, and Yogini.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Always read at least 3 levels simultaneously (MD → AD → PD). The MD sets the arena, AD determines the outcome quality, and PD triggers the specific milestone.',
          'Check mutual angular distance between MD and AD lords in D1: 1/1, 1/7, 5/9, 4/10, and 3/11 yield cooperative momentum; 6/8 (Shadashtaka) and 2/12 (Dwidwadasha) create friction, sudden pivots, or health/financial drain.',
          'Khara Drekkana (22nd D3) & 64th Navamsha Bar: When the running MD, AD, or PD lord IS the lord of the 22nd Drekkana or 64th Navamsha—or sits inside those signs—expect acute health strain, mental stress, surgery, or sudden disruption unless buffered by strong benefic aspects.',
          'DAC Protocol: Open the DAC for the active MD/AD/PD. Inspect: (1) Where the running Dasha lord sits in its own DAC (Kendra/Trikona/11th vs. 6/8/12), (2) Its dignity and aspects in the DAC, (3) Whether the DAC Lagna falls in a supportive house from the natal Lagna (e.g., 5/9/10/11 vs. 6/8/12), and (4) Cross-check D9 Ancient inside the DAC modal.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Judging an entire 16-year Jupiter MD as universally good while ignoring an afflicted Saturn or Mercury AD inside it.',
          'Over-interpreting PD/SD/PrD DAC Lagna cusps on an unrectified birth time (use Shortcut Parashari instead until rectified).',
          'Forgetting that Chara Dasha uses Rashi (sign) periods judged from the sign itself as temporary Lagna + Karakas (AK, AmK, DK).',
        ],
      },
    ],
  },
  {
    id: 'mod-varshaphala',
    partId: 'part-2',
    code: 'II.5',
    title: 'Varsha & Panc Tab — VPC, MPC, PPC, A73 Sookshma & Panchanga',
    shortTitle: 'Varsha & Panchanga',
    summary:
      'Pure Parashari Solar Returns (VPC → MPC → PPC → A73 Sookshma), True-Sun astronomical ingresses, and 5-limb Panchanga (Panc01) + Jupiter Year.',
    keywords: [
      'varshaphala',
      'vpc',
      'mpc',
      'ppc',
      'a73',
      'sookshma',
      'solar return',
      'varsha pravesh',
      'masa pravesh',
      'pratyantara pravesh',
      'panchanga',
      'panc01',
      'tithi',
      'vara',
      'nakshatra',
      'yoga',
      'karana',
      'choghadiya',
      'muhurta',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Solves the exact Surya Siddhanta True-Sun Solar Return (Varsha Pravesh Chakra / VPC) to ≤ 10⁻⁷ degrees for any age/year of life, then subdivides that solar year astronomically using True Sun increments: 12 Masa Pravesh Chakras (MPC, every +30° of True Sun motion), 12 Pratyantara Pravesh Chakras per month (PPC, every +2.5° ≈ 2.5 days), and 12 A73 Sookshma Pravesh Chakras per PPC (every +0°12\'30" ≈ 5 hours). Also computes the complete 5-limb Panchanga (Tithi, Vara, Nakshatra, Yoga, Karana with exact end times), Choghadiya/Muhurta windows, and the Barhaspatya Samvatsara (Jupiter Year) for any selected date.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Completed Age / Target Year Stepper: Select any year of life (defaults to the current running solar year, e.g., Year 41 = 40 completed years).',
          'Relocated City Toggle: Optionally cast VPC/MPC/PPC for the native’s current city of residence instead of birth location.',
          'VPC → MPC → PPC → A73 Sookshma Drill-Down: Click any month (MPC) to expand its 12 PPC ~2.5-day windows, and click any PPC to inspect its 12 ~5-hour A73 Sookshma windows and cast the live Kashi Sripati Bhava Chalita chart for that exact ingress.',
          'Panchanga (Panc01) Sub-Tab: Choose any date to inspect exact Surya Siddhanta Sunrise/Sunset, 5-limb Panchanga, Jupiter Year, and Day/Night Choghadiya Muhurtas.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Strictly Non-Tajik Parashari Evaluation: Judge VPC, MPC, and PPC exactly like a natal chart using Parashari house lordship, Sripati Bhava placement, Uchchadi dignity, and Sphuta Drishti—never inject Tajik Muntha or Sahamas.',
          'Cross-Map Running Dasha Lords: Locate the native’s active Vimshottari MD and AD lords inside the VPC chart. If the running MD/AD lord sits exalted/own in a Kendra/Trikona/11th of the VPC, that year delivers strong breakthroughs; if debilitated or trapped in 6/8/12 of the VPC, natal promise is suppressed for that year.',
          'Monthly & Daily Pinpointing: Once a promising (or dangerous) year is identified in VPC, step into the MPC for the target month and PPC for the target 2.5-day window to see when the domain house lord (e.g., 10L for job offer, 6L/8L for acute illness) hits an angle (1/4/7/10) or gets afflicted.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Confusing completed age (e.g., 40 completed years) with running year of life (41st year). Always verify the Varsha Pravesh date shown in the header.',
          'Checking MPC/PPC in isolation without first verifying the governing VPC annual trend and running Vimshottari MD/AD.',
        ],
      },
    ],
  },
  {
    id: 'mod-sudarshana',
    partId: 'part-2',
    code: 'II.6',
    title: 'Divisional Sudarshana Chakra (SC — 3-Ring Progression)',
    shortTitle: 'Sudarshana Chakra',
    summary:
      'Reading Inner (Lagna/Basis), Middle (Chandra), and Outer (Surya) rings simultaneously across D1–D60, AL, and KL using the 2-of-3 Ring Confirmation Rule.',
    keywords: [
      'sudarshana',
      'sc',
      'a21',
      '3-ring',
      'year wedge',
      'month wedge',
      'day wedge',
      'gold',
      'blue',
      'green',
      'arudha lagna',
      'karakamsha',
      '2 of 3',
      'confirmation',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Constructs the classical BPHS 3-ring Sudarshana Chakra (A21) in the Gochar & SBC tab (Sudarshana sub-tab) across any divisional basis (D1–D60), Arudha Lagna (AL), or Karakamsha Lagna (KL). Synchronizes three concentric 12-house rings: Inner Ring = Lagna / Selected Basis (physical reality), Middle Ring = Chandra / Moon (emotional/mental reception), and Outer Ring = Surya / Sun (vitality, authority, public visibility), overlaid with Year (1 sign/year), Month (1 sign/month), and Day (1 sign/2.5 days) progression wedges.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Basis Selector: Switch seamlessly between D1–D60 divisional charts (e.g., D10 for career, D9 for marriage, D24 for exams), Arudha Lagna (AL), or Karakamsha Lagna (KL).',
          'Target Date / Age Picker: Advances the Gold (Year), Blue (Month), and Green (Day) progression pointers to any chosen date.',
          'Compact 12-House Arudha Reference Table: Displayed right below the Sudarshana wheel for fast Maya/AL cross-checks.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Three-Ring Perspective: Inner Ring (Lagna/Basis) = objective physical event; Middle Ring (Chandra) = psychological/emotional impact on the native; Outer Ring (Surya) = vitality, career stature, and institutional recognition.',
          'The 2-of-3 Ring Confirmation Rule: For an event to materialize cleanly, at least 2 of the 3 rings (Inner, Middle, Outer) must agree on the active Year (Gold), Month (Blue), or Day (Green) wedge! If only 1 ring is strong while 2 are severely afflicted, results are partial, delayed, or emotionally unsatisfying.',
          'Domain Matching: Always switch the Sudarshana basis to match the question—use D10 SC for career promotion timing, D9 SC for marriage timing, D24 SC for exam dates, and AL SC for public reputation surges.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Using only D1 Sudarshana for specialized domain questions like competitive exams (D24) or marriage (D9).',
          'Forgetting to check the lord of the progressed Gold/Blue sign—an empty progressed sign delivers results strictly through the dignity and placement of its sign lord and aspects onto that sign.',
        ],
      },
    ],
  },
  {
    id: 'mod-ashtakavarga',
    partId: 'part-2',
    code: 'II.7',
    title: 'Ashtakavarga Tab — Divisional BAV, SAV (337) & Shodhana',
    shortTitle: 'Ashtakavarga (BAV/SAV)',
    summary:
      'Divisional Bhinnashtakavarga & Sarvashtakavarga (337 bindus) across D1–D60, bindu thresholds, Trikona & Ekadhipatya Shodhana, and Rashi/Graha Pinda.',
    keywords: [
      'ashtakavarga',
      'bav',
      'sav',
      '337',
      'bindus',
      'a54',
      'trikona shodhana',
      'ekadhipatya shodhana',
      'rashi pinda',
      'graha pinda',
      'shodhya pinda',
      'kakshya',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Computes full Parashari Bhinnashtakavarga (BAV for Sun through Saturn plus Lagna BAV), Sarvashtakavarga (SAV totaling exactly 337 bindus across the 12 signs), Kakshya lords, and classical A54 reductions: Trikona Shodhana (trinal reduction), Ekadhipatya Shodhana (dual-lordship reduction), Rashi Pinda, Graha Pinda, and Shodhya Pinda—selectable across D1 and any Divisional Chart (D1–D60).',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Divisional Basis Selector (D1–D60): Casts complete 337-bindu SAV and planet BAVs directly on D9, D10, D12, D24, D30, or any Varga.',
          'Planet BAV Grid & SAV Bar Visualization: Highlights high-bindu stronghouses (emerald) and low-bindu structural vulnerabilities (rose/amber).',
          'Shodhana & Pinda Matrix: Inspect post-reduction bindus alongside Rashi Pinda, Graha Pinda, and Shodhya Pinda totals.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'SAV Thresholds (337 Total, Mean 28.08/Sign): ≥ 30 bindus = powerhouse house that absorbs stress and multiplies gains; 28–29 = strong reliable buffer; 25–27 = moderate/average requiring effort; ≤ 24 = structural weak point vulnerable during adverse Dashas and transits.',
          'Individual Planet BAV Thresholds (0–8 per Sign): ≥ 5 bindus = strongly supportive transit/placement for that planet; 4 = neutral; 0–3 = harsh, draining, or obstructive transit (especially for Saturn and Jupiter transits).',
          'Wealth & Effort Ratios: Compare 11H SAV vs. 12H SAV (11H > 12H preserves wealth; 12H > 11H drains savings), and 10H SAV vs. 11H SAV (11H > 10H yields high reward per unit of effort).',
          'Tie-Breaking with Shodhana & Pinda: When a Dasha and VPC send mixed signals, check the domain Varga’s SAV and Shodhya Pinda (e.g., D10 SAV on 10th/11th signs for career, D9 SAV on 7th sign for marriage).',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Celebrating high SAV in a Dusthana (6/8/12) blindly: high SAV in 12H increases expenses/foreign stays, and very high SAV in 8H can intensify chronic obstacles unless channeled into research/inheritance.',
          'Ignoring planet-specific BAV during Saturn/Jupiter transits—a sign with 31 SAV can still have only 2 Saturn BAV bindus, making Saturn’s transit personally arduous.',
        ],
      },
    ],
  },
  {
    id: 'mod-shadbala',
    partId: 'part-2',
    code: 'II.8',
    title: 'Shadbala, Bhavabala & Graha Rashmi',
    shortTitle: 'Shadbala & Rashmi',
    summary:
      'Calibrating engine power via modFinalBala (Shadbala & A12 Bhavabala) and smooth vs. painful delivery via Phalit.exe Graha Rashmi (Ishta, Kashta, Shubharashmi, Uchchabala, Sanskaara, Rashmiphala).',
    keywords: [
      'shadbala',
      'bhavabala',
      'modfinalbala',
      'a12',
      'sthana bala',
      'dig bala',
      'kala bala',
      'cheshta bala',
      'naisargika bala',
      'drik bala',
      'subal',
      'graha rashmi',
      'ishta',
      'kashta',
      'shubharashmi',
      'uchchabala',
      'sanskaara',
      'rashmiphala',
      'combust exempt',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'The Shadbala tab computes all six classical Parashari strengths (Sthana, Dig, Kala, Cheshta, Naisargika, Drik) in Virupas and Rupas, Subal % against classical minimums, Vinay Jha’s Shodashvargiya-adjusted Final Strength (modFinalBala), and 12-house Bhavabala (A12_BhaavBal). Complementing this in the Deep tab, the Phalit.exe RASHMI table computes Ishta (max 60), Kashta (60 − Ishta), Shubharashmi (× 7.5, max 60), Uchchabala (max 60), Rashmiphal-Sanskaar multiplier, and net Rashmiphala (Uchchabala × Sanskaara) for Sun–Saturn.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Shadbala Breakdown Table: Inspect each of the 6 components, Ashtagati motion state, Rupa total, Subal %, and Planet Strength Rank (1–7).',
          'Bhavabala (A12) Table: Compare Bhavadhipati, Bhavadig, and Bhavadrishti Bala across all 12 houses to spot the strongest and weakest life arenas.',
          'Graha Rashmi Table (in Deep Tab): Shows Ishta, Kashta, Shubharashmi (hover for raw /8 rays), Uchchabala, Sanskaara multiplier, and Rashmiphala with Sun–Saturn totals.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Engine Power vs. Direction: Shadbala and Bhavabala measure magnitude (horsepower), NOT beneficence! A 145% Subal functional malefic (6L/11L) delivers powerful obstacles; a 145% Subal 9L/10L delivers commanding success. A weak (< 100% Subal) functional benefic has good intentions but struggles to execute without external support.',
          'Ishta vs. Kashta Ratio (Delivery Smoothness): When Ishta > Kashta (e.g., Moon 43.46 vs 16.54), the planet delivers its promised results smoothly, comfortably, and with minimal friction. When Kashta >> Ishta (e.g., Sun 19.17 vs 40.83), even positive achievements come through toil, anxiety, or painful sacrifice.',
          'Phalit.exe Rashmiphal-Sanskaar Multipliers: Uchcha = ×3, Mooltrikona = ×2, Svagrihi = ×1.5, Adhimitra = ×1.33, Mitra = ×1.2, Sama = ×1, Shatru = ×0.5, Adhishatru = ×0.4, and Combust (Asta) = ×0 EXCEPT Mercury and Venus (which retain their full dignity multiplier even when combust).',
        ],
      },
      {
        type: 'callout',
        variant: 'parity',
        title: 'Phalit.exe Combustion Exemption for Mercury & Venus',
        text: 'Because Mercury and Venus orbit close to the Sun and spend large fractions of their synodic cycles inside combustion orbs, Phalit.exe explicitly exempts combust Mercury and combust Venus from Rashmiphala zeroing. Only combust Moon, Mars, Jupiter, and Saturn drop to Sanskaara = 0.',
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Assuming the #1 Shadbala-ranked planet is automatically the "best" planet in the horoscope without checking its functional lordship and Ishta/Kashta ratio.',
          'Zeroing out combust Mercury or Venus in Graha Rashmi calculations.',
        ],
      },
    ],
  },
  {
    id: 'mod-upagraha',
    partId: 'part-2',
    code: 'II.9',
    title: 'Upagraha & Avasthas Tab — Baladi, Deeptadi, Lajjitadi & Shayanadi',
    shortTitle: 'Upagraha & Avasthas',
    summary:
      'Gulika/Mandi (A11), Baladi & Jagradadi fruition volume, A31_Avasthaadi multi-tag Deeptadi, modAvasthaLajjitadi, modAvasthaShayana (V/D/C sub-states), and Classical Ayu.',
    keywords: [
      'upagraha',
      'gulika',
      'mandi',
      'a11',
      'avastha',
      'baladi',
      'jagradadi',
      'mrita',
      'deeptadi',
      'a31_avasthaadi',
      'lajjitadi',
      'shayanadi',
      'cheshta',
      'drishti',
      'vicheshta',
      'ayu',
      'a10',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Computes the complete suite of Upagrahas (Gulika & Mandi via A11_Gulik, Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu), all four classical BPHS Planetary Avastha systems locked to Vinay Jha’s algorithms—Baladi (Bala, Kumara, Yuva, Vriddha, Mrita), Jagradadi (Jagrat, Swapna, Sushupta), Multi-Tag Deeptadi (A31_Avasthaadi), Lajjitadi (modAvasthaLajjitadi), and Shayanadi (modAvasthaShayana with Vicheshta/Drishti/Cheshta sub-states)—plus Classical Longevity frameworks (A10_Aayu: Pindayu, Nisargayu, Amsayu).',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Sub-Section Tabs / Cards: Browse Upagraha positions, Baladi/Jagradadi/Deeptadi matrix, Lajjitadi psychological triggers, Shayanadi 12-state + V/D/C sub-state table, and Classical Ayu breakdown.',
          'Cross-Highlight Hover: Hover any planet row to correlate Avastha tags with its chart placement.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Baladi & Jagradadi Volume: Yuva (100%) and Kumara (75%) with Jagrat (alert) deliver full, immediate fruition; Bala (50%) and Vriddha (25%) with Swapna deliver partial/delayed fruition; Mrita + Sushupta suppresses overt output.',
          'Vinay Jha’s Mrita Caveat: NEVER treat an exalted, Moolatrikona, or Yogakaraka planet in Mrita Avastha (e.g., 28°–30° odd sign or 0°–2° even sign) as "dead"! High dignity and Shadbala override Baladi weakness; Mrita simply slows early-life initiation or makes fruition subtler.',
          'Multi-Tag Deeptadi (A31_Avasthaadi): Read simultaneous psychological/situational states together—Deepta (radiant/authoritative), Pramudita (joyful/fortunate), Shaanta (peaceful/balanced), Deena (humble/subdued), Vikala (agitated/afflicted), Khala (harsh/quarrelsome), Kopee (combust/fiery/irritable), Duhkhita (distressed/burdened).',
          'Lajjitadi & Shayanadi (V/D/C): Apply specifically to the running Vimshottari MD and AD lords to describe how the native behaves during that period (e.g., Garvita = proud/acclaimed, Lajjita = embarrassed/self-conscious, Kshobhita = provoked; Shayanadi Cheshta [C] = full manifestation, Drishti [D] = medium, Vicheshta [V] = muted).',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Declaring a chart’s strongest planet useless solely because its Baladi tag says Mrita.',
          'Applying all 9 planets’ Shayanadi states simultaneously instead of focusing on the active MD, AD, and PD lords.',
          'Treating raw Pindayu/Amsayu numbers as literal death-date predictions—classical Ayu is a longevity-band calibration tool (Alpayu / Madhyayu / Purnayu), never a deterministic countdown.',
        ],
      },
    ],
  },
  {
    id: 'mod-deep-reference',
    partId: 'part-2',
    code: 'II.10',
    title: 'Deep Tab — Arudhas, Argala, Badhaka & Rajayoga',
    shortTitle: 'Deep Reference',
    summary:
      '12 Bhava Arudhas (AL–UL), interactive Parashari Argala & Virodhargala (including 3+ malefic Viparita Argala), Lagna-modality Badhakesh, Yogakaraka, and Kendresh–Trikonesh Rajayoga.',
    keywords: [
      'deep',
      'arudha',
      'al',
      'ul',
      'upapada',
      'maya',
      'argala',
      'virodhargala',
      'viparita argala',
      'badhaka',
      'badhakesh',
      'rajayoga',
      'kendresh',
      'trikonesh',
      'yogakaraka',
      'sambandh',
      'parivartana',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Aggregates high-level structural synthesis tools in one tab: Vargottama & Pushkara Tracker (24 Pushkara Navamshas & 12 Pushkara Bhagas), Aprakash Grahas & Special Lagnas (Gulika, Pranapada), 12 Bhava Arudha Positions (AL/A1 through UL/A12 using classical BPHS Rashi projection with the 1st/7th → 10th exception), Phalit.exe Graha Rashmi table, the interactive Argala & Virodhargala Calculator (from any House H1–H12 or Graha Su–Ke), the Badhaka & Kendresh–Trikonesh Rajayoga detector, and the 4-Type Sambandh Matrix.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Argala Reference Selector: Click any House (H1–H12) or Graha (Su–Ke) to recompute all 4 Argala pairs (2/12 Dhana, 4/10 Sukha, 11/3 Labha, 5/9 Putra) instantaneously.',
          'Interactive Planet Cross-Highlighting: Hover any planet across Arudha occupants, Argala lists, Badhakesh, or Rajayoga connections to track its role.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          '12 Bhava Arudhas (Maya / Public Perception): Lagna shows who you truly are; Arudha Lagna (AL) shows how the world perceives your status. Planets in 11th from AL create visible financial gains and renown; planets in 12th from AL show visible outflow/expenditure; Upapada Lagna (UL / A12) and its 2nd house govern the tangible, public stability and sustenance of marriage.',
          'Argala & Virodhargala (Intervention): Use Argala to diagnose why a strong house stalls or a seemingly weak house surges. Unobstructed/Prevailing Shubha Argala (benefics in 2nd, 4th, 11th, or 5th from a house/planet) continuously feeds resources and support; Papa Argala injects pressure; Virodhargala (12th, 10th, 3rd, 9th) with more planets blocks that intervention. Special BPHS Ch. 31 Rule: 3 or more malefics in the 3rd from reference trigger Viparita Argala, generating fierce, unobstructed breakthroughs!',
          'Badhaka & Badhakesh: Movable Lagnas (Aries, Cancer, Libra, Capricorn) → 11th house is Badhaka; Fixed Lagnas (Taurus, Leo, Scorpio, Aquarius) → 9th house is Badhaka; Dual Lagnas (Gemini, Virgo, Sagittarius, Pisces) → 7th house is Badhaka. Check where Badhakesh sits and who occupies the Badhaka house—affliction here creates baffling, unexplainable delays or chronic health puzzles during Badhakesh Dashas.',
          'Kendresh–Trikonesh Rajayoga: A single planet ruling both a Kendra (4/7/10) and a Trikona (5/9) is a standalone Yogakaraka (Mars for Cancer/Leo; Venus for Capricorn/Aquarius; Saturn for Taurus/Libra). Any Kendra lord connected to a Trikona lord via Conjunction (Bhava/Rashi), Mutual Sphuta Drishti (positive virupas both ways), or Parivartana (sign exchange) forms a primary Rajayoga that activates during their joint MD/AD windows.',
        ],
      },
      {
        type: 'callout',
        variant: 'parity',
        title: 'Arudha Basis Note (BPHS Rashi vs. Phalit.exe Bhava Pad)',
        text: 'Kundalee Next computes the 12 Bhava Arudhas strictly on the classical BPHS whole-sign Rashi basis (house sign → lord’s Rashi sign → projected equally with 1st/7th +10 exception). Note that Phalit.exe’s "Pad" menu uses a Bhava-based variant, which can differ by one sign whenever a house lord shifts Bhava in Sripati Chalita.',
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Treating Badhakesh as purely evil—for a Movable Lagna, 11L is also the lord of gains; Badhaka primarily brings mysterious obstacles when afflicted or placed in 6/8/12.',
          'Assuming a Kendresh–Trikonesh Rajayoga fires automatically at birth—it only manifests during the running MD/AD of the connected lords (and when supported by VPC/SC).',
        ],
      },
    ],
  },
  {
    id: 'mod-gochar-sbc',
    partId: 'part-2',
    code: 'II.11',
    title: 'Gochar & SBC Tab — Transits, Vedha & Sarvatobhadra Chakra',
    shortTitle: 'Gochar & SBC',
    summary:
      'Uchchadi Gochar & Ashtakavarga transits, classical Moon-house Vedha obstruction, and the 28-Nakshatra Sarvatobhadra Chakra (A22/A56) Vama/Dakshina/Sammukha Vedha piercing.',
    keywords: [
      'gochar',
      'transit',
      'vedha',
      'sbc',
      'sarvatobhadra',
      'a22',
      'a56',
      'a53',
      'vama',
      'dakshina',
      'sammukha',
      'abhijit',
      '28 nakshatra',
      'retrograde',
      'tara bala',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Casts live Surya Siddhanta transit longitudes for any chosen date/time, evaluating Chandra Gochar favorability (classical auspicious houses from natal Moon), classical Vedha obstructions (respecting Sun–Saturn and Moon–Mercury mutual exemptions), natal Ashtakavarga BAV bindus for every transiting planet’s sign, the complete 28-Nakshatra (including Abhijit) 9×9 Sarvatobhadra Chakra (A22/A56) with Vama (left/reverse), Dakshina (right/forward), and Sammukha (front/straight) Vedha rays onto Janma Nakshatra, Tithi, Vara, Lagna, and Name Syllable, plus the 3-Ring Divisional Sudarshana Chakra.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Transit Date/Time Picker + Quick Steppers (±1 Day, ±1 Month, ±1 Year, Now): Scrub transits forward or backward to test exact ingress dates.',
          'Sub-Tabs: Switch cleanly between Uchchadi Gochar & BAV, 28-Nakshatra Sarvatobhadra Chakra (SBC), and 3-Ring Sudarshana Chakra.',
          'SBC Interactive Grid: Hover or inspect highlighted Nakshatras, Rashi/Tithi/Vara cells, and incoming Benefic/Malefic Vedha rays.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Strict Transit Hierarchy: NEVER predict major life events from Gochar alone! Transits only deliver what the active Vimshottari MD/AD, VPC, and Sudarshana Chakra already permit.',
          'Slow-Planet Priority: Focus first on Saturn, Jupiter, Rahu, and Ketu transits over: (1) Natal Moon and Natal Lagna, (2) 64th Navamsha and 22nd Drekkana signs, (3) Signs with low BAV (0–3 bindus) for that transiting planet, and (4) Running MD/AD lords.',
          'SBC Vedha Piercing Rules: Check incoming malefic vs. benefic Vedha rays hitting the native’s Janma Nakshatra, Janma Rashi/Lagna, Birth Tithi, Birth Vara, and Name Syllable. A direct planet casts Dakshina (right) and Sammukha (front) Vedha; a retrograde (Vakri) planet casts amplified Vama (left/reverse) Vedha! Malefic Vedha piercing 2+ natal anchors simultaneously warns of acute health, career, or travel disruption.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Panicking over a routine 2.5-day Moon transit or 30-day Sun transit when slow planets and Dasha/VPC are completely calm.',
          'Ignoring classical Vedha exemptions: Sun and Saturn NEVER obstruct each other in Gochar Vedha, nor do Moon and Mercury.',
          'Overlooking retrograde motion in SBC—a stationary/Vakri Saturn or Mars switches its piercing ray direction onto Vama Vedha.',
        ],
      },
    ],
  },
  {
    id: 'mod-matching',
    partId: 'part-2',
    code: 'II.12',
    title: 'Matching Tab — Melapaka Chakra (36-Point Ashtakoota & Chart Compare)',
    shortTitle: 'Matching (Melapaka)',
    summary:
      'Interactive 360° counter-clockwise Melapaka Chakra wheel (108 Padas), exact Phalit.exe 8-Koota engine, Roman/Devanagari Namakshar lookup, and side-by-side Sripati Bhava comparison.',
    keywords: [
      'matching',
      'melapaka',
      'ashtakoota',
      'guna milan',
      '36',
      'varna',
      'vashya',
      'tara',
      'yoni',
      'graha maitri',
      'gana',
      'bhakoot',
      'nadi',
      'namakshar',
      'syllable',
      'devanagari',
      '108 padas',
      'marriage',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes',
      },
      {
        type: 'paragraph',
        text: 'Renders Vinay Jha’s counter-clockwise 360° Melapaka Chakra (0° Aries at 3 o’clock: Inner 12 Rashis, Middle 27 Nakshatras, Outer 108 color-coded Nakshatra Pada syllables) driven by the exact Phalit.exe v9.6.3 36-point Parashari Ashtakoota engine: Varna (1), Vashya (2, with Cancer = Keeta), Tara (3, bidirectional 9-fold), Yoni (4, 14×14 matrix), Graha Maitri (5), Gana (6), Bhakoot (7, with Parihara notes), and Nadi (8, with exception notes).',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Three Matching Modes: (1) D1 Moon (Default) locks the golden pointer to the active chart’s Surya Siddhanta Moon; (2) Name Syllable (Namakshar) accepts Roman (e.g., vi, Du, chu) or Devanagari (वी, डू, चू) input for Partner or Native when birth time is unknown; (3) Compare Two Charts selects any Saved Chart or opens Quick Partner Birth Entry to cast the partner’s full Surya Siddhanta chart and display both Kashi Sripati Bhava Chalita charts side-by-side.',
          'Native Role Toggle: Switch between Native: Groom (default Phalit.exe orientation) and Native: Bride for asymmetric Kootas (Varna, Vashya, Gana).',
          'Roman / Devanagari Script Toggle: Switches all 108 outer wheel labels between Avakahada Roman syllables and Devanagari script.',
          'Hover & Click Interaction: Hover any of the 108 outer segments for live score/attribute preview; click to lock the comparison.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Exact Interpretive Rules',
      },
      {
        type: 'list',
        items: [
          'Wheel Color Key: Green (≥ 28 & no Nadi Dosha) = strong lunar-psychological harmony; Amber (18–27.5 & no Nadi Dosha) = workable moderate match; Red (< 18 or Nadi Dosha) = weak compatibility or major Nadi Dosha.',
          'Ashtakoota Is ONLY a Baseline: A 32/36 score does NOT guarantee a happy marriage if either chart shows severe 7H/7L/D9/UL breakdown, and a 17/36 score with Nadi/Bhakoot cancellation can still thrive if both horoscopes are strong.',
          'Mandatory Side-by-Side Follow-Up (Mode 3): Always inspect BOTH charts’ Sripati Bhava Chalita + D9 for: (1) Longevity & health stability (1H, 8H, D30), (2) Marital durability (7H, 7L, Venus/Jupiter, D9 7H, UL), (3) Manglik/Kuja affliction symmetry (balancing Mars in 1/4/7/8/12 across both partners), and (4) Dasha synchronization (avoiding overlapping severe Maraka/6-8-12 crisis Dashas).',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Approving or rejecting a marriage match solely from the raw /36 Guna number without inspecting both natal charts and Navamshas.',
          'Forgetting to check Bhakoot Parihara (same Rashi lord or mutual natural friends) and Nadi exceptions (same Rashi different Nakshatra, or same Nakshatra different Pada).',
        ],
      },
    ],
  },
  {
    id: 'mod-saved-pwa',
    partId: 'part-2',
    code: 'II.13',
    title: 'Saved Charts, JSON Backups & Offline PWA Installation',
    shortTitle: 'Saved Charts & PWA',
    summary:
      'Managing localStorage chart libraries, lossless JSON Export/Import backups, and installing Kundalee Next as a standalone offline app on Windows and Android.',
    keywords: [
      'saved charts',
      'localstorage',
      'json',
      'export',
      'import',
      'backup',
      'pwa',
      'install app',
      'offline',
      'windows',
      'android',
      'chrome',
      'edge',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '(a) What It Computes & Stores',
      },
      {
        type: 'paragraph',
        text: 'Kundalee Next stores all saved birth records, category tags, notes, and engine settings locally inside your browser’s localStorage—zero birth data is ever transmitted to a server. The Cache-First Service Worker precaches the entire application shell, calculation engines, manual, and 225-city offline atlas so every feature works identically in Airplane Mode.',
      },
      {
        type: 'subheading',
        text: '(b) Every UI Control & Toggle',
      },
      {
        type: 'list',
        items: [
          'Saved Charts Drawer (Top Nav "Saved" or Sidebar button): Search, filter by category tag, load, update, duplicate, or delete saved horoscopes.',
          'Export JSON / Import JSON: Downloads a portable .json archive of all saved charts or merges an existing backup without overwriting unrelated records.',
          'Offline Ready / Offline Mode Indicator (Top Header): Confirms when the Service Worker cache is active or when running without internet connectivity.',
          'Install App Button (Top Header): Appears automatically on Windows (Chrome/Edge) and Android (Chrome) whenever the app is installable and not already running in standalone mode; on iOS Safari, opens the Add to Home Screen guide.',
        ],
      },
      {
        type: 'subheading',
        text: '(c) Operational Rules for Data Safety',
      },
      {
        type: 'list',
        items: [
          'Export a JSON backup whenever you add important family or client charts: clearing browser site data or uninstalling the browser wipes localStorage.',
          'On Windows (Chrome/Edge): Click Install App in the top header to pin Kundalee Next as a native Start Menu / Taskbar desktop app with zero browser chrome.',
          'On Android (Chrome): Tap Install App (or Chrome Menu → Install app) to add the standalone maskable icon to your home screen for 100% offline field use.',
        ],
      },
      {
        type: 'subheading',
        text: '(d) Common Mistakes to Avoid',
      },
      {
        type: 'list',
        items: [
          'Treating localStorage as permanent cloud storage across devices—always move your chart library via Export JSON → Import JSON.',
          'Opening the app in Incognito/Private mode and expecting saved charts to survive after closing the window.',
        ],
      },
    ],
  },

  // ==========================================================================
  // PART III — DOMAIN PREDICTION PLAYBOOKS (STEP-BY-STEP CHECKLISTS)
  // ==========================================================================
  {
    id: 'playbook-general',
    partId: 'part-3',
    code: 'III.1',
    title: 'Playbook 1: Standard 5-Minute General Prediction Protocol',
    shortTitle: '5-Min General Protocol',
    summary:
      'End-to-end operational checklist: Promise → Active Dasha → VPC/SC Filter → Doubt Resolution → MPC/PPC/Gochar Pinpointing.',
    keywords: [
      'playbook',
      '5-minute',
      'general prediction',
      'checklist',
      'promise',
      'dasha',
      'vpc',
      'sudarshana',
      'pinpoint',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Follow this exact five-stage sequence on every new horoscope to avoid tunnel vision and ensure every prediction passes static, dynamic, and timing confirmation.',
      },
      {
        type: 'ordered',
        items: [
          'Stage 1 — Static Natal Promise (Natal & Vargas Tabs): Inspect Sripati Bhava Chalita vs. D1 Rashi (note all * shifted planets), check Lagna Lord, Moon, and Sun dignity (Uchchadi), verify Vargottama bodies, and check the Sphuta Drishti matrix (> 30 Virupas). Open the Vargas tab to confirm core strength in D9 and D60 (B)/(M) deities.',
          'Stage 2 — Active Dasha Engine (Dashas Tab): Set the Event Date to today. Read the running True Tithi Vimshottari MD → AD → PD chain. Check each lord’s functional lordship (benefic vs. Dusthana/Trishadaya), Sripati Bhava placement, and whether any running lord connects to the 22nd Drekkana or 64th Navamsha header markers. Cross-check Jaimini Chara Dasha (modCharaJha) for macro corroboration.',
          'Stage 3 — Annual & Progression Filter (Varsha & Panc + Gochar & SBC Tabs): Open the current running VPC (Solar Return) and verify where the active MD and AD lords sit in the VPC. Then open Gochar & SBC → Sudarshana Chakra on D1 (and the domain Varga) and apply the 2-of-3 Ring Confirmation Rule on the Gold (Year) and Blue (Month) wedges.',
          'Stage 4 — Doubt Resolution (Shadbala, Ashtakavarga & Deep Tabs): If Dasha and VPC disagree, check Shadbala Subal %, Bhavabala, Graha Rashmi Ishta/Kashta ratio (smooth vs. painful delivery), SAV (≥ 28 vs. ≤ 24) & planet BAV, Deeptadi/Lajjitadi Avasthas (Upagraha tab), and Argala/Virodhargala (Deep tab).',
          'Stage 5 — Exact Date Pinpointing (Varsha & Panc + Gochar & SBC Tabs): Drill from VPC into MPC (target month) and PPC (~2.5-day window), then verify Saturn/Jupiter/Rahu/Mars Gochar BAV bindus and SBC Vedha piercing onto Janma Nakshatra, Tithi, Vara, and Lagna.',
        ],
      },
    ],
  },
  {
    id: 'playbook-career',
    partId: 'part-3',
    code: 'III.2',
    title: 'Playbook 2: Career, Promotion & Competitive Exams',
    shortTitle: 'Career & Exams',
    summary:
      'Exact tab sequence for career trajectory, promotion windows, job transitions, and competitive examination success using D1, D10/D24, Rajayogas, Sudarshana, VPC/MPC, and D10 SAV.',
    keywords: [
      'career',
      'promotion',
      'job',
      'exams',
      'competitive exams',
      'd10',
      'd24',
      'rajayoga',
      '10th house',
      'd10 sav',
      'd10 sudarshana',
    ],
    blocks: [
      {
        type: 'ordered',
        items: [
          'Natal Tab (D1 + Sripati Bhava): Evaluate 10H (career/rank), 10L, Sun/Saturn/Mercury (authority/work/skill), 4H & 5H (academic foundation & competitive intellect), and 6H (service/competitive victory over rivals). Note any planet shifted (*) into 10H or 6H.',
          'Deep Tab (Badhaka & Rajayoga + Argala): Check Kendresh–Trikonesh Rajayoga for active Conjunction, Mutual Sphuta Drishti, or Parivartana involving 10L, 9L, 5L, or a Yogakaraka. Select H10 in the Argala Calculator to verify whether Dhana (2nd=11H), Sukha (4th=1H), and Labha (11th=8H) Argalas on 10H are Unobstructed or Obstructed.',
          'Vargas Tab (D10 Dashamsha & D24 Chaturvimshamsha): For career/promotion, open D10—check D10 Lagna, 10L, 1H/10H occupants, D10 Dikpala Deities (Indra/Kubera/Brahma favor authority), and D10 Intra-Varga longitudes for Sandhi. For exams/degrees, repeat on D24 focusing on 1H, 4H, 5H, and 9H. Cross-check D60 (B)/(M) polarity of the 10L/5L.',
          'Dashas Tab (Vimshottari + Chara): Confirm whether the running MD/AD/PD lords rule or connect to 10H/9H/5H/11H (promotion) or 6H/4H/5H (exam success). If birth time is rectified, click DAC on the AD/PD row and verify the Dasha lord’s placement in 1/4/5/9/10/11 of the onset chart.',
          'Gochar & SBC Tab (Divisional Sudarshana): Switch Sudarshana basis to D10 (for career) or D24 (for exams). Check if Gold (Year) and Blue (Month) wedges activate strong 1/5/9/10/11 signs across at least 2 of the 3 rings (Lagna, Chandra, Surya).',
          'Ashtakavarga Tab (D10 SAV & BAV): Switch Ashtakavarga basis to D10. Confirm 10H and 11H SAV ≥ 28 bindus (high support) and check Jupiter/Saturn BAV in the signs they currently transit.',
          'Varsha & Panc Tab (VPC → MPC → PPC): Inspect the current VPC’s 10H/10L and 11H/11L, then drill into the exam/interview month’s MPC and exact PPC window to verify peak momentum.',
        ],
      },
    ],
  },
  {
    id: 'playbook-marriage',
    partId: 'part-3',
    code: 'III.3',
    title: 'Playbook 3: Marriage, Relationship Timing & Compatibility',
    shortTitle: 'Marriage & Matching',
    summary:
      'Step-by-step protocol across D1, D9, Upapada Lagna (UL), D9 Deities, Melapaka Chakra, side-by-side Sripati Bhava comparison, and D9 Sudarshana.',
    keywords: [
      'marriage',
      'relationship',
      'spouse',
      'd9',
      'navamsha',
      'upapada',
      'ul',
      '7th house',
      'melapaka',
      'compatibility',
      'd9 sudarshana',
      'd9 deities',
    ],
    blocks: [
      {
        type: 'ordered',
        items: [
          'Natal Tab (7H, 7L & Karakas): Examine 7H, 7L, Venus (husband’s wife-karaka / universal relationship karaka), and Jupiter (wife’s husband-karaka) in Sripati Bhava Chalita. Check Sphuta Drishti onto 7H and 7L (> 30 Virupas from natural benefics stabilizes; harsh enemy malefics strain).',
          'Deep Tab (Arudhas — UL & A7 + Badhaka): Locate Upapada Lagna (UL / A12) and the 2nd sign from UL in the 12 Bhava Arudhas table. Benefics in or aspecting UL and 2nd-from-UL preserve marital longevity; severely afflicted UL/2nd-from-UL requires careful partner matching. For Dual Lagnas (Gemini, Virgo, Sagittarius, Pisces), note that 7H is also the Badhaka house—distinguish routine Badhaka friction from true separation.',
          'Vargas Tab (D9 Navamsha & D9 Deities): Switch to D9 Ancient. Inspect D9 Lagna, D9 7H/7L, Venus/Jupiter in D9, and Vargottama status. Open Varga Deities to inspect D9 Deities (Deva = graceful harmony, Manushya = practical negotiation, Rakshasa = intense/combative polarity) on Asc, Moon, 7L, and Venus.',
          'Dashas Tab & Gochar/SBC Tab (D9 Sudarshana Timing): Marriage triggers when Vimshottari MD/AD/PD connects to 7L, 2L, 11L, Venus, or D9 7L, corroborated by Chara Dasha of the sign containing Darakaraka (DK) or 7H/UL. Switch Sudarshana Chakra to D9 and verify Gold (Year) and Blue (Month) confirmation across 2 of 3 rings, followed by VPC/MPC 7H activation in Varsha & Panc.',
          'Matching Tab (Melapaka Chakra & Two-Chart Compare): Select Mode 3 (Compare Two Charts), pick the partner’s Saved Chart (or enter Quick Partner Birth Data), check the 36-point Ashtakoota breakdown (especially Nadi, Bhakoot, Gana, Graha Maitri, and classical Parihara notes), and then perform the mandatory side-by-side Sripati Bhava Chalita review of both partners’ 1H/7H/8H and overlapping Dasha timelines.',
        ],
      },
    ],
  },
  {
    id: 'playbook-health',
    partId: 'part-3',
    code: 'III.4',
    title: 'Playbook 4: Health, Disease Diagnosis & Crisis Management',
    shortTitle: 'Health & Crisis',
    summary:
      'Diagnostic protocol combining 1H/6H/8H, 22nd Drekkana & 64th Navamsha, D30 Pancha-Tattva Ayurvedic Dosha deities, Ishta/Kashta, SBC Vedha, and Badhaka.',
    keywords: [
      'health',
      'disease',
      'diagnosis',
      'crisis',
      'ayurvedic',
      'dosha',
      'd30',
      '22nd drekkana',
      '64th navamsha',
      'ishta',
      'kashta',
      'sbc vedha',
      'badhaka',
      '6th house',
      '8th house',
    ],
    blocks: [
      {
        type: 'ordered',
        items: [
          'Natal Tab (Vitality & Disease Axis): Assess 1H/1L (overall immunity/constitution), Sun (vitality), Moon (mind/fluids), 6H/6L (acute disease, inflammation, recoverable illness), 8H/8L (chronic/hidden illness, surgery, longevity threat), and 12H (hospitalization). Check Sripati Bhava shifts (*).',
          'Dashas Tab (Crisis Markers): Immediately read the Khara Drekkana (22nd Drekkana from Lagna & Moon) and 64th Navamsha (from Moon & Lagna) reference bar at the top of Vimshottari. Flag any running MD, AD, or PD lord that rules or occupies those sensitive signs or 6H/8H/12H/Maraka (2H/7H).',
          'Vargas Tab (D30 Trimshamsha & Ayurvedic Dosha Deities): Open D30 and Varga Deities. Inspect the D30 presiding Pancha-Tattva deity of Lagna, Moon, 6L, 8L, and the running Dasha lords: Agni = Pitta (fever, acidity, inflammation, blood/liver), Vayu = Vata (nerves, joints, anxiety, respiratory/gas), Varuna = Kapha/Jala (fluid retention, lymphatic, cold/mucus, endocrine), Kubera = Prithvi (structural, skeletal, tumors, weight), Indra = Akasha (sensory, ears, subtle systemic imbalance). Cross-check D60 (B)/(M) deities for recovery resilience.',
          'Deep Tab (Graha Rashmi & Badhaka): In Graha Rashmi, check whether the running MD/AD lord has Kashta >> Ishta (painful/stressful manifestation) or Sanskaara = 0 (combust non-Me/Ve depletion). Check Badhaka & Badhakesh—afflicted Badhakesh involvement often points to misdiagnosed or stubborn ailments.',
          'Gochar & SBC Tab (Acute Trigger Dates): Check Saturn, Mars, Rahu, and Ketu transiting Natal Moon, Natal Lagna, 64th Navamsha, 22nd Drekkana, or low-BAV signs (0–3 bindus). Open the 28-Nakshatra Sarvatobhadra Chakra (SBC) to verify whether malefic Vama/Dakshina/Sammukha Vedha is piercing Janma Nakshatra, Tithi, Vara, or Lagna simultaneously, then confirm acute flare windows in VPC → MPC → PPC.',
        ],
      },
    ],
  },
  {
    id: 'playbook-rectification',
    partId: 'part-3',
    code: 'III.5',
    title: 'Playbook 5: Birth-Time Rectification (Using DAC, D9/D60 & PPC)',
    shortTitle: 'Birth-Time Rectification',
    summary:
      'Disciplined method for narrowing an uncertain birth time to the exact second by testing 3–5 dated past milestones against AD/PD DAC cusps, D9/D60 shifts, and PPC ingresses.',
    keywords: [
      'rectification',
      'btr',
      'birth time',
      'dac',
      'ppc',
      'd9',
      'd60',
      'past events',
      'seconds',
      'cusps',
    ],
    blocks: [
      {
        type: 'callout',
        variant: 'warning',
        title: 'Never Rectify From a Single Event',
        text: 'Gather at least 3 to 5 sharply dated, unambiguous historical milestones (e.g., exact date of marriage, birth of first child, major surgery/accident, sudden job appointment, or loss of a parent) before adjusting the birth time by even 1 minute.',
      },
      {
        type: 'ordered',
        items: [
          'Step 1 — Macro Bracket (D1 & D9 Boundaries): In the Left Sidebar, adjust the birth time in ±2-minute steps across the plausible uncertainty window. Watch for Lagna sign changes, Sripati Bhava (*) shifts of key planets, and D9 Lagna changes (D9 Lagna shifts roughly every 13 minutes). Eliminate any time window that breaks clear physical/personality/spousal facts in D1 and D9.',
          'Step 2 — Domain Varga Alignment (D10, D12, D24, D30): Narrow down to a ±2-minute band by checking whether D10 matches the native’s known career field, D12 matches parental history, and D24 matches education.',
          'Step 3 — D60 & Fine-Second Testing (Vargas Tab): D60 Lagna shifts approximately every 2 minutes. Test candidate times within the narrowed band to see which D60 Lagna and D60 deity polarity (B)/(M) aligns with the native’s major lifetime turning points.',
          'Step 4 — DAC Verification (Dashas Tab): Enter each of your 3–5 historical milestone dates into the Event Date picker. Click DAC on the active AD and PD rows for each event. At the true birth second, the AD/PD DAC Lagna and running Dasha lord’s house placement in the DAC will cleanly mirror the event (e.g., 7H/Venus prominent in marriage PD DAC; 10H/11H prominent in promotion PD DAC; 6H/8H/12H prominent in hospitalization PD DAC).',
          'Step 5 — Final PPC Cross-Check (Varsha & Panc Tab): Cast the VPC → MPC → PPC for each milestone date. Note that PPC ingress timestamps depend strictly on the Sun’s natal longitude (which moves ~1°/day, so PPC is much less sensitive to 1-minute birth-time errors than PD DAC)—use PPC to confirm the event’s solar window while using AD/PD DAC and D60 to lock the exact second. Save the rectified chart as a new Saved Chart entry with notes documenting every test event!',
        ],
      },
    ],
  },

  // ==========================================================================
  // PART IV — TECHNICAL ARCHITECTURE, VERIFICATION BENCHMARK & TROUBLESHOOTING
  // ==========================================================================
  {
    id: 'tech-pwa-architecture',
    partId: 'part-4',
    code: 'IV.1',
    title: 'Offline-First PWA & Client-Side Architecture',
    shortTitle: 'Offline PWA Architecture',
    summary:
      'Zero-backend TypeScript architecture, Vite relative base (./) for GitHub Pages, Cache-First Service Worker, Web App Manifest, and localStorage backup discipline.',
    keywords: [
      'architecture',
      'pwa',
      'vite',
      'base',
      'sw.js',
      'service worker',
      'manifest.webmanifest',
      'github pages',
      'localstorage',
      'offline',
      'zero api',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Kundalee Next executes 100% deterministically inside the browser using pure TypeScript astronomical and Jyotish engines—zero remote servers, zero API keys, and zero external data dependencies. Every chart, Varga, Dasha timestamp, Solar Return, Ashtakavarga matrix, Melapaka wheel, and this complete Reference Manual remain available in Airplane Mode.',
      },
      {
        type: 'table',
        caption: 'Offline PWA Technical Stack',
        headers: ['Component', 'Configuration / Strategy', 'Purpose'],
        rows: [
          ['Build Path (vite.config.ts)', 'base: "./"', 'Ensures all JS/CSS bundles, manifest, icons, and SW resolve cleanly on root domains or GitHub Pages subpaths (/kundalee-next/).'],
          ['Web App Manifest (public/manifest.webmanifest)', 'start_url: "./", scope: "./", display: "standalone", theme/bg: "#0b0f19"', 'Enables native standalone installation on Windows (Chrome/Edge) and Android (Chrome) with local 192×192 & 512×512 PNG/SVG maskable icons.'],
          ['Service Worker (public/sw.js)', 'Cache-First, Network-Fallback with install-time HTML/asset precaching & activate-time old-cache purge', 'Caches index.html, all Vite JS/CSS chunks (including 225-city atlas & Manual), manifest, and icons on first load for instant offline boot.'],
          ['Install UX (PWAControls.tsx + main.tsx)', 'Early beforeinstallprompt capture before React mount', 'Surfaces a 1-click "Install App" button in the top header next to "Offline Ready" and hides automatically in standalone mode.'],
          ['Persistence (chartStorage.ts)', 'Browser localStorage + portable JSON Export/Import', 'Keeps all birth charts private on-device while supporting lossless cross-device backups.'],
        ],
      },
      {
        type: 'callout',
        variant: 'warning',
        title: 'LocalStorage Backup Warning',
        text: 'Browser storage (localStorage) is tied to a single browser profile and origin. Always click Saved → Export JSON periodically and keep a copy in cloud drive or local disk before clearing browser cache, resetting a phone, or switching devices.',
      },
    ],
  },
  {
    id: 'tech-golden-benchmark',
    partId: 'part-4',
    code: 'IV.2',
    title: 'Frozen Mathematical Core & 1986 Patna Golden Benchmark',
    shortTitle: '1986 Patna Benchmark',
    summary:
      'Complete regression parity table locked against Phalit.exe v9.6.3 on 1986-01-21 23:30:00 IST, Patna City (25.60°N, 85.20°E, UTC+5.5).',
    keywords: [
      'benchmark',
      '1986',
      'patna',
      'parity',
      'phalit.exe',
      'golden',
      'verification',
      'frozen',
      'ephemeris',
      'vimshottari',
      'kala bala',
      'deeptadi',
      'uchchabala',
      'melapaka',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Every release of Kundalee Next is verified against the canonical Phalit.exe v9.6.3 golden benchmark chart: 1986-01-21 23:30:00 IST, Patna City (25.60°N, 85.20°E, UTC+5.5), Bhujantara ON, Vinay Jha (kundlee.dll) locked.',
      },
      {
        type: 'table',
        caption: 'Phalit.exe v9.6.3 Golden Parity Matrix (1986-01-21 23:30:00 Patna)',
        headers: ['Engine / Module', 'Locked Parity Target (Kundalee Next = Phalit.exe v9.6.3)'],
        rows: [
          [
            'Ephemeris (suryaSiddhanta.ts)',
            'Lagna Virgo 29° 36\' 55" · Sun 277° 36\' 39" (Cp 07° 36\' 39") · Moon 49° 08\' 26" (Ta 19° 08\' 26", Rohini P3 vi) · Ahargana 1857986.96021 d · 0" parity lock (21.0s lead eliminated).',
          ],
          [
            'Barhaspatya Samvatsara (Jupiter Year)',
            'Pramathi (#13/60 · Mean Guru in Aquarius · Kali Jovian #5147), reckoned from Vijaya (#27) at Kaliyuga Epoch.',
          ],
          [
            'True Tithi Vimshottari (modTrueTithi)',
            'MD Ends: Moon 1989-02-09 · Mars 1995-11-25 · Rahu 2013-05-13 · Jupiter 2028-11-19 · Saturn 2047-04-28 · Mercury 2063-10-24 · Ketu 2070-08-09 · Venus 2090-01-04 · Sun 2095-10-31.',
          ],
          [
            'Shadbala Kala Bala (Virupas)',
            'Su 78.76 · Mo 101.24 · Ma 118.56 · Me 106.16 · Ju 106.44 · Ve 106.44 · Sa 88.56.',
          ],
          [
            'Deeptadi (A31_Avasthaadi)',
            'Su/Sa: Deena, Vikala, Khala · Mo: Deepta, Duhkhita · Ma/Ju: Shaanta · Me: Shaanta, Vikala, Khala, Kopee · Ve: Pramudita, Vikala, Khala, Kopee · Ra: Duhkhita · Ke: Deena.',
          ],
          [
            'Varga Deities (Ancient + Arsha)',
            'D9: Asc Deva, Mo Deva, Jup Deva, Sat Rakshasa · D30 (even-sign bands): Mo Vayu, Sat Indra.',
          ],
          [
            'Graha Rashmi (Uchchabala, max 60)',
            'Su 29.20 · Mo 54.62 · Ma 30.40 · Me 23.34 (combust exempt) · Ju 8.49 · Ve 34.20 (combust exempt) · Sa 52.71 · Total Rashmiphala 311.31.',
          ],
          [
            'Year 41 VPC (40 Completed Years)',
            '2026-01-22 07:54:33 IST · Varsha Lagna Capricorn 28° 27\' 21" (True Sun return ≤ 10⁻⁷ deg).',
          ],
          [
            'Divisional Ashtakavarga & Sudarshana',
            'D1 & D9 SAV = 337 bindus exact · D9 Trikona Shodhana = 94 · Ekadhipatya Shodhana = 76 · 3-Ring Sudarshana synchronized across D1–D60, AL (Taurus), and KL.',
          ],
          [
            'Badhaka, Argala & Rajayoga',
            'Virgo (Dual) → Badhaka H7 Pisces (Badhakesh Jupiter in Aquarius) · H1 Dhana Argala Unobstructed (Ma, Ke), Putra Argala Prevailing (Su, Me, Ve vs Mo) · Rajayogas: Me–Ve Conjunction & Ju–Sa Mutual Sphuta Drishti.',
          ],
          [
            'Melapaka Chakra (vi vs Du)',
            'Rohini P3 (vi, Taurus, Vaishya, Chatushpada, Sarpa, Venus, Manushya, Antya) vs Ashlesha P2 (Du, Cancer, Brahmin, Keeta, Maarjar, Moon, Rakshasa, Antya): Varna 0, Vashya 1, Tara 1.5, Yoni 2, Graha Maitri 0.5, Gana 0, Bhakoot 7, Nadi 0 → Total 12 / 36.',
          ],
        ],
      },
    ],
  },
  {
    id: 'tech-scope-decisions',
    partId: 'part-4',
    code: 'IV.3',
    title: 'Known Scope Decisions & Intentional Exclusions',
    shortTitle: 'Scope Decisions',
    summary:
      'Transparent engineering record of Rashi-based Arudhas vs. Phalit.exe Bhava Pad, excluded Tier-2 Dashas & Mundane modules, and deferred prose generation.',
    keywords: [
      'scope',
      'decisions',
      'arudha',
      'bhava pad',
      'tier-2 dashas',
      'mundane',
      'phalaadesh',
      'prose',
    ],
    blocks: [
      {
        type: 'list',
        items: [
          'Rashi-Based Arudha vs. Phalit.exe Bhava-Based Pad: Kundalee Next calculates the 12 Bhava Arudhas (AL/A1–UL/A12) strictly on the classical BPHS whole-sign Rashi basis (sign → lord’s sign → projected distance + 1st/7th exception). Phalit.exe’s Pad menu applies a Sripati Bhava-based variant; if a house lord shifts Bhava (*), expect a possible 1-sign difference between the two conventions.',
          'Excluded Tier-2 Dashas & Mundane Modules: Rare conditional Dashas (Shodashottari, Dwadashottari, Panchottari, Shatabdika, Chaturashiti Sama, Dwisaptati Sama, Shashtihayani) and Medini/Mundane geopolitical maps are intentionally excluded to keep the Pure Vinay Jha natal + timing workflow crisp, verified, and clutter-free.',
          'Deferred PHALAADESH Prose Engine: Kundalee Next deliberately omits automated AI or templated prose horoscopes ("PHALAADESH" paragraphs). Its mission is to provide 100% deterministic, zero-hallucination Parashari astronomy and analytical tables so the practicing Jyotishi retains full interpretive authority.',
        ],
      },
    ],
  },
  {
    id: 'tech-troubleshooting',
    partId: 'part-4',
    code: 'IV.4',
    title: 'Troubleshooting — Stale SW Caches & Cross-Device Migration',
    shortTitle: 'Troubleshooting',
    summary:
      'How to force-refresh outdated Service Worker caches after GitHub Pages deployments and safely migrate Saved Charts JSON between Windows and Android.',
    keywords: [
      'troubleshooting',
      'cache',
      'stale',
      'service worker',
      'github pages',
      'update',
      'migrate',
      'saved charts',
      'android',
      'windows',
    ],
    blocks: [
      {
        type: 'subheading',
        text: '1. Clearing Stale Service Worker Caches After an Update',
      },
      {
        type: 'paragraph',
        text: 'Each release increments the Service Worker cache version (e.g., kundalee-next-v1.8) and deletes older caches on activate. Because the Service Worker runs Cache-First for instant offline startup, a newly deployed GitHub Pages build downloads in the background on visit 1 and activates on the next full reload. If an older version appears stuck:',
      },
      {
        type: 'ordered',
        items: [
          'Close all open Kundalee Next tabs/windows completely and reopen the app (this allows the waiting Service Worker to claim clients).',
          'On Windows (Chrome/Edge): Open DevTools (F12) → Application → Service Workers → click Update or Unregister, then click Storage → Clear site data (export your Saved Charts JSON first!).',
          'On Android (Chrome): Tap the Lock/Tune icon beside the URL bar → Cookies and site data → Clear cached data (or reload twice while online; do NOT clear site storage before exporting JSON backups!).',
        ],
      },
      {
        type: 'subheading',
        text: '2. Migrating Saved Charts JSON Across Devices',
      },
      {
        type: 'ordered',
        items: [
          'On Source Device: Click Saved (top nav) → click Export JSON to save kundalee-charts-YYYY-MM-DD.json.',
          'Transfer the .json file to your target Windows PC or Android phone (via USB, Nearby Share, email, or cloud drive).',
          'On Target Device: Open Kundalee Next → click Saved → click Import JSON and select the file. Existing charts on the target device are preserved and merged without duplicates.',
        ],
      },
    ],
  },
];

/**
 * Serialize the complete unabridged manual into a single portable offline Markdown file.
 */
export function exportManualToMarkdown(): string {
  const lines: string[] = [
    '# Kundalee Next v1.8 — Exhaustive Reference & Predictive Manual',
    '',
    '> Pure Vinay Jha (`Phalit.exe` v9.6.3 / `kundlee.dll`) Surya Siddhanta Operating Doctrine, Tab-by-Tab Technical Reference, Domain Prediction Playbooks, and Golden Verification Benchmark.',
    '',
    '---',
    '',
  ];

  for (const part of MANUAL_PARTS) {
    lines.push(`# ${part.roman} — ${part.title}`);
    lines.push(`*${part.subtitle}*`);
    lines.push('');

    const partSections = MANUAL_SECTIONS.filter((s) => s.partId === part.id);
    for (const section of partSections) {
      lines.push(`## ${section.code}. ${section.title}`);
      lines.push('');
      lines.push(`*${section.summary}*`);
      lines.push('');

      for (const block of section.blocks) {
        switch (block.type) {
          case 'paragraph':
            lines.push(block.text);
            lines.push('');
            break;
          case 'subheading':
            lines.push(`### ${block.text}`);
            lines.push('');
            break;
          case 'list':
            for (const item of block.items) {
              lines.push(`- ${item}`);
            }
            lines.push('');
            break;
          case 'ordered':
            block.items.forEach((item, idx) => {
              lines.push(`${idx + 1}. ${item}`);
            });
            lines.push('');
            break;
          case 'callout': {
            const label =
              block.variant === 'rule'
                ? 'RULE'
                : block.variant === 'warning'
                  ? 'WARNING'
                  : 'PARITY NOTE';
            lines.push(`> **${label} — ${block.title}:** ${block.text}`);
            lines.push('');
            break;
          }
          case 'table':
            if (block.caption) {
              lines.push(`**${block.caption}**`);
              lines.push('');
            }
            lines.push(`| ${block.headers.join(' | ')} |`);
            lines.push(`| ${block.headers.map(() => '---').join(' | ')} |`);
            for (const row of block.rows) {
              lines.push(
                `| ${row.map((cell) => cell.replace(/\|/g, '\\|')).join(' | ')} |`
              );
            }
            lines.push('');
            break;
        }
      }
      lines.push('---');
      lines.push('');
    }
  }

  return lines.join('\n');
}

/**
 * Full-text offline search across all manual sections (titles, summaries, keywords, blocks).
 */
export function searchManualSections(query: string): ReadonlyArray<ManualSection> {
  const q = query.trim().toLowerCase();
  if (!q) return MANUAL_SECTIONS;

  const terms = q.split(/\s+/).filter(Boolean);

  return MANUAL_SECTIONS.filter((sec) => {
    const corpusParts: string[] = [
      sec.code,
      sec.title,
      sec.shortTitle,
      sec.summary,
      ...sec.keywords,
    ];
    for (const block of sec.blocks) {
      if (block.type === 'paragraph' || block.type === 'subheading') {
        corpusParts.push(block.text);
      } else if (block.type === 'list' || block.type === 'ordered') {
        corpusParts.push(...block.items);
      } else if (block.type === 'callout') {
        corpusParts.push(block.title, block.text);
      } else if (block.type === 'table') {
        if (block.caption) corpusParts.push(block.caption);
        corpusParts.push(...block.headers);
        for (const r of block.rows) corpusParts.push(...r);
      }
    }
    const haystack = corpusParts.join(' ').toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}
