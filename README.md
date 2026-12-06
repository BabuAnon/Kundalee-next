# Kundalee Next (v1.7) — Technical Documentation & Reference Manual

**Kundalee Next** is a 100% client-side, offline-first Progressive Web Application (PWA) implementing the computational astronomy and Parashari predictive methodology of Vinay Jha's `Phalit.exe` (v9.6.3 / `kundlee.dll`). It is engineered as a deterministic calculation workbench with zero external API dependencies, strict mathematical parity against `Phalit.exe`, and Kashi North Indian chart rendering.

> **Design Contract:** Kundalee Next enforces a **Pure Vinay Jha** specification. All non-endorsed presets—including Drik/Lahiri ayanamsha toggles, Sitaram Jha Varga schemes, K.N. Rao Chara Dasha variants, Tajik annual methods (Muntha, Tajik Yogas, Sahamas), Medini/Mundane maps (*Meru*, *Gaurava Varshaphala*), and generic cookbook dosha fillers—are deliberately excluded.

---

## 1. System Architecture & Offline PWA Specification

Kundalee Next runs entirely in the browser's JavaScript runtime. No birth data, chart JSON, or ephemeris query ever leaves the local device.

| Layer | Specification |
| --- | --- |
| **Runtime & Build** | TypeScript + React + Vite (`base: './'` for GitHub Pages subpath compatibility) |
| **Chart Renderer** | Native SVG Kashi North Indian diamond charts + 360° radial wheels (`Sudarshana`, `Melapaka`) |
| **Geocoding** | Bundled offline database of 225 cities (latitude, longitude, UTC offset) + manual coordinate override |
| **Persistence** | Browser `localStorage` for Saved Charts with lossless JSON export/import backup |
| **Offline Strategy** | Service Worker (`public/sw.js`) precaching app shell, bundles, icons, and city DB with cache-first fetch |
| **Install Target** | Standalone PWA (`display: "standalone"`) via `public/manifest.webmanifest` on Windows (Chrome/Edge) and Android (Chrome)

 |

### Service Worker & Cache Lifecycle

1. **`install`**: Precaches `index.html`, compiled JS/CSS bundles, `manifest.webmanifest`, local `192×192` / `512×512` icons, and the offline city database.
2. **`activate`**: Purges all legacy cache keys not matching the active release version.
3. **`fetch`**: Serves assets **cache-first, network-fallback**, ensuring full functionality in airplane mode.
4. **Install Trigger**: Intercepts `beforeinstallprompt` and exposes a native **`Install App`** button in the top navigation bar whenever the app is installable and not already running in standalone mode.

---

## 2. Astronomical & Mathematical Core

### 2.1 Surya Siddhanta Ephemeris (`suryaSiddhanta.ts`)

All planetary longitudes, ascendants, and sunrise/sunset instants are computed from first principles using the Vinay Jha `kundlee.dll` Surya Siddhanta epoch and constants:

* **Prime Meridian & Deshantara:** Computed relative to Ujjain/Lanka ($75^\circ 46'\text{E}$).
* **Bhujantara Correction (Ch. 2, v. 46):** Enabled by default (toggleable in the sidebar inspector) to correct mean longitudes for the equation of time due to solar eccentricity.
* **Obliquity & Ascensional Difference:** Fixed Surya Siddhanta obliquity $\varepsilon = 24.0^\circ$ used for *Charaphala*, local Sunrise/Sunset, and *Ishtakala* (elapsed *Ghati* / *Pala* since local sunrise).
* **House System:** **Sripati Bhava Chalita** (trisected quadrant cusps between Lagna, IC, Descendant, and MC). Planets shifting from their Rashi sign to an adjacent Sripati Bhava are marked with `*` on the chart.
* **Chara Karaka Rule:** Strict **7-Karaka** scheme (Sun through Saturn ranked by degree within sign; Rahu and Ketu excluded).
* **True Tithi Ephemeris Offset:** Incorporates a locked `21 s` ephemeris offset correction in `modTrueTithi` to align lunar phase-step boundaries with `Phalit.exe` v9.6.3.



### 2.2 Varga Engine (`Ancient` + `Arsha`)

All 16 Shodashavargas (`D1` through `D60`) are locked to Vinay Jha's **Ancient** (even-sign reversed) mapping rules and **Arsha** D60. For any divisional chart of order $N$ where a planet occupies 1-indexed segment $p \in [1, N]$ within a $30^\circ$ sign:

$$p_{\text{eff}} = \begin{cases} p & \text{if Rashi is Odd (Ar, Ge, Le, Li, Sg, Aq)} \\ N + 1 - p & \text{if Rashi is Even (Ta, Cn, Vi, Sc, Cp, Pi)} \end{cases}$$

Intra-varga longitudes ($\lambda_v \in [0^\circ, 30^\circ)$) scale the planet's fractional offset inside its segment, reversing direction on even signs to maintain continuity with the `Ancient` sign assignment.

### 2.3 Dasha Clocks

Kundalee Next enforces strict separation between lunar and solar timekeeping:

| Dasha Family | Active Systems | Governing Clock |
| --- | --- | --- |
| **Nakshatra Dashas** | Vimshottari (primary), Ashtottari, Yogini, Kalachakra | **Exact True Tithi** (`360` true lunar tithis per Dasha year via `modTrueTithi`) |
| **Rashi Dashas** | Chara Dasha (`modCharaJha`, 24 MDs + `Meena AD`) | **Surya Siddhanta Solar Year** (`365.258756` days / exact sidereal solar return) |

---

## 3. Module Reference

### 3.1 Natal & Vargas

* **Natal View:** Kashi North Indian Sripati Bhava Chalita chart, D1 Rashi toggle, planetary longitudes, Nakshatra/Pada, Uchchadi dignity codes, Bhava-Madhya Lords, and `Vargottama` flags.
* **Vargas (D1–D60):** Full Shodashavarga grids, **Intra-Varga Longitudes** ($0^\circ\text{–}30^\circ$ + intra-varga Nakshatra/Pada), **Vargottama & Multi-Varga Dignity** counts, and **Varga Deities (D2–D60)** across all 15 deity-bearing Vargas:
* **D9 (Navamsha) Deity:** Uniform `(p_eff - 1) % 3` cycle (`0: Deva`, `1: Manushya`, `2: Rakshasa`) across all signs, using the reversed $p_{\text{eff}}$ on even signs.
* **D30 (Trimshamsha) Even-Sign Bands:** Exact `Phalit.exe` cutoffs: `0°–5°` Varuna, `5°–10°` Kubera, `10°–18°` Indra, `18°–25°` Vayu, `25°–30°` Agni.
* **D60 (Shashtiamsha):** All 60 classical deities (*Ghora* through *Indurekha*) flagged Benefic `(B)` / Malefic `(M)`, reversed in even signs.





### 3.2 Dashas & DAC (Dashaa Aarambha Chakra)

* **Vimshottari Hierarchy:** 5-level drill-down (`MD → AD → PD → SD → PrD`) on Exact True Tithi, with header readouts for **Khara Drekkana (22nd Drekkana)** from Lagna/Moon and **64th Navamsha** from Moon/Lagna (`Ancient` D9).
* **DAC (`DAC` Action Button):** Available on every Vimshottari row. Opens a non-destructive modal casting a full Surya Siddhanta chart for that period's exact True Tithi onset Julian Day (`JD`) without mutating the active natal chart. Includes:
* Inline **Location** override for relocated analysis.
* `Bhava` (Sripati), `D1`, and `D9 Ancient` toggles.
* Planetary Uchchadi dignity table, Bhava-Madhya Lords, and a collapsible **60-Virupa Sphuta Drishti & Maitri Matrix** (`9×12` Sripati Bhava Cusps and `9×9` Graha-to-Graha).





### 3.3 Shadbala, Graha Rashmi & Avasthas

* **Shadbala (`shadbalaEngine.ts`):** Computes Sthana, Dig, Kala (with Abda, Masa, Vara, and Hora lords), Cheshta, Naisargika, and Drik Bala, plus Bhavabala and Final Strength (100).
* **Graha Rashmi (`Show → Rays`):** Implements `Phalit.exe`'s exact `RASHMI` table for Sun through Saturn:
* Columns: `Ishta`, `Kashta` ($60 - \text{Ishta}$), `Shubharashmi` (scaled $\times 7.5$ to max `60`), `Uchchabala` (max `60`), `Sanskaara`, and `Rashmiphala` ($\text{Uchchabala} \times \text{Sanskaara}$).
* **Sanskaara Multipliers:** `Uchcha: 3`, `Mooltrikona: 2`, `Svagrihi: 1.5`, `Adhimitra: 1.33`, `Mitra: 1.2`, `Sama: 1`, `Shatru: 0.5`, `Adhishatru: 0.4`. Combust (*Asta*) planets multiply by `0` **except Mercury and Venus**, which retain their full Sanskaara.




* **Planetary Avasthas (`Upagraha` Tab):**
* **Baladi & Jagradadi:** Age and alertness states.
* **Multi-Tag Deeptadi (`A31_Avasthaadi`):** Evaluates all simultaneous mood triggers per planet (sign dignity, malefic Bhava conjunction, malefic sign *Khala-griha*, enemy drishti, combustion *Kopee*).
* **Lajjitadi (`modAvasthaLajjitadi`) & Shayanadi (`modAvasthaShayana`):** Full parity using locked `Ancient` D9 signs.





### 3.4 Predictive & Transit Modules

* **Non-Tajik Parashari Solar Returns (`Varsha & Panc` Tab):** Newton-Raphson Surya Siddhanta solar-ingress solver across 3 tiers (convergence `< 0.0001"`):
1. **VPC (Varsha Pravesha Chakra — Annual):** Exact instant $\lambda_{\odot} = \lambda_{\odot,\text{natal}}$ for any completed age.
2. **MPC (Maasa Pravesha Chakra — Monthly):** 12 ingresses per VPC at $\lambda_{\odot,\text{natal}} + k \times 30^\circ$ ($k = 0 \dots 11$).
3. **PPC (Pratyantara Pravesha Chakra — ~2.5 Days):** 12 ingresses per MPC at $\lambda_{\odot,\text{MPC}} + m \times 2.5^\circ$ ($m = 0 \dots 11$).
4. **`A73` Sookshma Matrix:** $12 \times 12$ grid advancing True Sun by $0^\circ 12' 30"$ (~5.07 h) per cell. Clicking any VPC, MPC, PPC, or Sookshma cell casts its Kashi Sripati Bhava Chalita chart.




* **Divisional Ashtakavarga (`Ashtakavarga` Tab):** Full BAV (7 planets) and SAV (`337` bindus), **Trikona Shodhana**, **Ekadhipatya Shodhana**, and **Rashi/Graha Pinda** dynamically recomputed for any selected Varga (`D1`–`D60`).


* **Divisional Sudarshana Chakra (`Deep` Tab):** 3-ring radial wheel (Inner: Lagna/Basis, Middle: Chandra, Outer: Surya) with Year (`1 Sign/Yr`), Month (`1 Sign/Mo`), and Day (`1 Sign/2.5d`) progression across **D1–D60**, **Arudha Lagna (AL)**, and **Karakamsha (KL)**.


* **Gochar, SBC & Panchanga (`Panc01`):** Live transit overlays, Sarvatobhadra Chakra, 5-limb Panchanga, and Surya Siddhanta 60-year **Barhaspatya Samvatsara** (Jupiter Year).

### 3.5 Deep Reference & Melapaka Chakra

* **12 Bhava Arudhas (`AL / A1` – `UL / A12`):** Classical BPHS sign-distance projection applying the 1st/7th house exception (`+10` shift) with occupant listing.


* **Argala & Virodhargala:** Evaluates the 4 intervention/obstruction pairs (`2/12 Dhana`, `4/10 Sukha`, `11/3 Labha` with *Viparita Argala* flag for 3+ malefics in 3rd, `5/9 Putra`) for any selectable House (`H1`–`H12`) or Graha (`Su`–`Ke`).
* **Badhaka & Kendresh–Trikonesh Rajayoga:** Modality-driven Badhaka/Badhakesh detector (Movable → 11th, Fixed → 9th, Dual → 7th) plus Yogakaraka and Kendra–Trikona lord connections via conjunction, mutual 60-virupa Drishti, or Parivartana.
* **Melapaka Chakra (`Matching` Tab):** Interactive 360° counter-clockwise SVG wheel (`0°` at 3 o'clock) displaying 12 Rashis, 27 Nakshatras, and all 108 Pada syllables color-coded by live 36-point Parashari Ashtakoota score (`Varna 1, Vashya 2, Tara 3, Yoni 4, Graha Maitri 5, Gana 6, Bhakoot 7, Nadi 8`). Supports **D1 Moon**, **Namakshar (Name Syllable)** lookup, and **Compare Two Saved Charts** with side-by-side Sripati Bhava Chalita charts.



---

## 4. Golden Verification Benchmark (`Phalit.exe` v9.6.3 Parity)

Any future refactor or feature addition **must** pass regression checks against the locked benchmark chart:

* **Subject:** `1986-01-21 23:30:00 IST` (`UTC+5.5`), Patna, Bihar, India (`25.6°N, 85.2°E`)
* **Engine State:** `Vinay Jha (kundlee.dll)` LOCKED, `Bhujantara` Active (`-12.01 min`)



### 4.1 Core Ephemeris & Engine Readouts

| Parameter | Expected (`Phalit.exe` v9.6.3) | Tolerance |
| --- | --- | --- |
| **Local Sunrise / Sunset** | `06:42:56` / `17:19:25` | `±1 s` |
| **Ahargana (Lanka) / Kaliyuga Year** | `1857986.96021 d` / `5086.769` | Exact |
| **SSS Ayanamsha / Ishtakala** | `22° 18' 06"` / `41 Gh 58 Pa` | Exact |
| **Sun / Moon / Mars** | `Cp 07°36'39"` / `Ta 19°08'26"` / `Li 29°12'02"` | `0"` |
| **Mercury / Jupiter / Venus / Saturn** | `Cp 04°58'33"` / `Aq 00°27'58"` / `Cp 09°35'45"` / `Sc 11°52'51"` | `0"` |
| **Rahu / Ketu** | `Ar 13°23'01"` / `Li 13°23'01"` | `0"`

 |

### 4.2 Module Parity Matrix

| Module | Verified Golden Output |
| --- | --- |
| **True Tithi Vimshottari** | `Moon 1989-02-09`, `Mars 1995-11-25`, `Rahu 2013-05-13`, `Jup 2028-11-19` |
| **Shadbala Kala Bala** | `Su 79, Mo 101, Ma 118.6, Me 106, Ju 106, Ve 106, Sa 89`; `Masa (30)` = **Mercury** |
| **Deeptadi Avastha** | `Su/Sa: Deena, Vikala, Khala`; `Mo: Deepta, Duhkhita`; `Me: Shaanta, Vikala, Khala, Kopee`; `Ve: Pramudita, Vikala, Khala, Kopee` |
| **Varga Deities (`Ancient` + `Arsha`)** | Sun D7=`Madya`, D10=`Ishana`, D60=`Saumya (B)`; D9 `Asc/Mo/Ju=Deva, Sa=Rakshasa`; D30 `Mo=Vayu, Sa=Indra` |
| **Graha Rashmi (`Uchchabala`)** | `Su 29.2, Mo 54.62, Ma 30.4, Me 23.34, Ju 8.49, Ve 34.2, Sa 52.71` (combust Me/Ve NOT zeroed) |
| **Year 41 VPC Ingress** | `2026-01-22 07:54:33` (`Cp 07°36'39"`, `Δ 0.0000"`, Lagna `Cp 28°27'21"`) |
| **Divisional Ashtakavarga (`D9`)** | Raw SAV = `337` (Peak H4 Aries `33`, Low H11 Scorpio `22`); Trikona = `94`; Ekadhipatya = `76` |
| **Sudarshana (`D9 / AL / KL`)** | D9 Lagna = `Capricorn`; `AL` = `Taurus`; `KL` = `Gemini` (Atmakaraka Mars) |
| **Badhaka & Argala** | Badhaka = `H7 Pisces` (Badhakesh Jupiter); H1 Dhana Argala (`2nd` Ma, Ke vs. `12th` empty) = **Unobstructed** |
| **Melapaka Chakra** | Native Rohini P3 (`vi`) vs. Ashlesha P2 (`Du`): `Varna 0, Vashya 1, Tara 1.5, Yoni 2, Maitri 0.5, Gana 0, Bhakoot 7, Nadi 0` = **`12 / 36`**

 |

---

## 5. Installation, Deployment & Offline Verification

### 5.1 GitHub Pages Deployment

1. Verify `vite.config.ts` sets `base: './'` so service worker, manifest, and asset chunks resolve under `https://<user>.github.io/<repo>/`.
2. Build (`npm run build`) and deploy the `dist/` artifact to your GitHub Pages branch (`gh-pages` or `main /docs`).

### 5.2 Installing as a Standalone Native App

* **Windows (Chrome / Edge):** Navigate to your GitHub Pages URL → click **`Install App`** in the top-right header (or the address-bar install icon `⊕`) → **Install**. Launches in a frameless native window with a Start Menu / Desktop shortcut.
* **Android (Chrome):** Open your GitHub Pages URL → tap **`Install App`** (or **⋮ → Add to Home screen → Install**). Installs as a full-screen application in the Android app drawer.

### 5.3 Offline Smoke Test

1. Open the deployed URL in Chrome/Edge and press `F12` → **Application → Service Workers**.
2. Confirm status is **`activated and is running`**.
3. Check the **Offline** toggle in DevTools (or enable Airplane Mode on Android) and hard-reload (`Ctrl+R`).
4. Confirm chart casting, `DAC`, `VPC → MPC → PPC`, `D9 Ashtakavarga`, `Melapaka Chakra`, and `Saved Charts` JSON export/import execute with zero network errors.

---

## 6. Known Divergences & Deliberate Omissions

* **Arudha Pada Basis (`Rashi` vs. `Phalit.exe` Bhava-Chalita):** Kundalee Next computes `A1`–`A12` strictly via classical BPHS Rashi-sign lordship (`AL = Taurus`, `UL = Gemini` on 1986 Patna). `Phalit.exe`'s floating `Pad` strip maps house lordship through Sripati Bhava-chalita, producing different indices (`pd-1: 11`, etc.).


* **Excluded Dashas (Tier 2):** The 22 secondary Dasha calculators inside `Phalit.exe` (8 conditional Nakshatra Dashas, 10 secondary Rashi Dashas, 4 Anya Dashas) are intentionally omitted to keep the workbench focused on Vinay Jha's core stack (`Vimshottari + Sudarshana + VPC/MPC/PPC + Ashtakavarga`).
* **Excluded Mundane Modules:** Meru world/India maps, DVPC/DMPC/DPPC, CRU rainfall overlays, and *Gaurava Varshaphala* weather/harvest tables are out of scope.


* **Deferred Interpretive Engine:** `PHALAADESH` (*Jataka Sangraha* verse-by-verse prose readings) is deferred to a future major release so the v1.7 core remains lightweight and purely computational.



---

## 7. Maintenance & Troubleshooting

### Frozen Modules Contract

When issuing future prompts or refactors (e.g., adding `PHALAADESH` prose in v2.0), treat the following engines as **read-only**:

* `suryaSiddhanta.ts`
* `shadbalaEngine.ts`
* `modTrueTithi` / `modCharaJha`
* `A31_Avasthaadi` / `modAvasthaLajjitadi` / `modAvasthaShayana`
* `Ancient` + `Arsha` Varga & Deity tables
* `DAC`, `VPC/MPC/PPC`, `Divisional Ashtakavarga`, `Divisional Sudarshana`, `Melapaka Chakra`

### Troubleshooting

* **Stale UI After GitHub Pages Push:** Because the Service Worker is cache-first, bump the cache version string in `public/sw.js` on every release. If a client remains stuck on an older bundle, open DevTools → **Application → Service Workers → Unregister** and reload once online.
* **Saved Charts Migration:** Always click **Export** in the `Saved` sidebar before clearing browser site data; `localStorage` is scoped to the origin (`github.io`) and is wiped if site storage is manually cleared.
