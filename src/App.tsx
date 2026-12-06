import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Columns2,
  HelpCircle,
  Square,
} from 'lucide-react';
import { AshtakavargaPanel } from './components/AshtakavargaPanel';
import { BijaInspectorModal } from './components/BijaInspectorModal';
import { BirthDataSidebar } from './components/BirthDataSidebar';
import { DashasEventsPanel } from './components/DashasEventsPanel';
import { DeepAnalysisPanel } from './components/DeepAnalysisPanel';
import { DrishtiMatrixCard } from './components/DrishtiMatrixCard';
import { GocharSbcSudarshanaPanel } from './components/GocharSbcSudarshanaPanel';
import { ManualTab } from './components/ManualTab';
import { MelapakaPanel } from './components/MelapakaPanel';
import { HeaderPWAControls } from './components/PWAControls';
import { PlanetaryTable } from './components/PlanetaryTable';
import { SavedChartsDrawer } from './components/SavedChartsDrawer';
import { ShadbalaPanel } from './components/ShadbalaPanel';
import { UpagrahaAvasthaArgalaPanel } from './components/UpagrahaAvasthaArgalaPanel';
import { VargasKarakamshaPanel } from './components/VargasKarakamshaPanel';
import { VarshaphalaPanchangaPanel } from './components/VarshaphalaPanchangaPanel';
import { VedicChartSvg } from './components/VedicChartSvg';
import { TAB_TO_MANUAL_SECTION } from './data/manualContent';
import { computeAdvancedKundalee } from './engine/advancedKundalee';
import { computeAshtakavarga } from './engine/ashtakavarga';
import { computeBalaAnalysis } from './engine/balaEngine';
import {
  computeVimshottariEngine,
  findActiveVimshottariAtJD,
  getTodayIsoDate,
  parseIsoDateToJDUT,
} from './engine/dashaEngine';
import { computeV07bAnalysis } from './engine/v07bEngine';
import {
  computeAprakashGrahas,
  computeBhavaMadhyaBhavesha,
  computeDrishtiMatrix,
  computeUchchadiMap,
} from './engine/kundaleeAnalysis';
import {
  BirthInput,
  PLANET_META,
  PRESET_LABELS,
  PlanetId,
  SuryaSiddhantaConfig,
  calculateBirthChart,
  formatDMS,
} from './engine/suryaSiddhanta';
import {
  ChartViewId,
  PRIMARY_VARGA_IDS,
  VARGA_DEFINITIONS,
  VargaId,
  computeVargaChart,
} from './engine/vargas';
import {
  ChartCategoryTag,
  SavedChartRecord,
  loadSavedCharts,
  mergeImportedCharts,
  saveChartsToStorage,
} from './utils/chartStorage';
import { loadEngineConfig, saveEngineConfig } from './utils/storage';

const SECONDARY_VARGA_DEFS = VARGA_DEFINITIONS.filter(
  (v) => !PRIMARY_VARGA_IDS.includes(v.id)
);

type ChartWorkspaceTab =
  | 'natal'
  | 'vargas'
  | 'dashas'
  | 'shadbala'
  | 'ashtakavarga'
  | 'upagraha'
  | 'gochar'
  | 'varshaphala'
  | 'deep'
  | 'matching';

type WorkspaceTab = ChartWorkspaceTab | 'manual';

const WORKSPACE_TABS: ReadonlyArray<{
  id: ChartWorkspaceTab;
  label: string;
  navLabel?: string;
  subtitle: string;
}> = [
  { id: 'natal', label: 'Natal Chart', navLabel: 'Natal', subtitle: 'Sripati Bhava, Shodashvarga & Drishti' },
  {
    id: 'vargas',
    label: 'Vargas (D1–D60) & Karakamsha',
    navLabel: 'Vargas',
    subtitle: 'Ancient D1–D60 & A45 Analytics',
  },
  {
    id: 'dashas',
    label: 'Dashas & Events',
    navLabel: 'Dashas',
    subtitle: 'True Tithi & modCharaJha (144y)',
  },
  { id: 'shadbala', label: 'Shadbala & Bhava', navLabel: 'Shadbala', subtitle: 'modFinalBala & A12_BhaavBal' },
  { id: 'ashtakavarga', label: 'Ashtakavarga', subtitle: 'BAV (337), SAV & A54 Shodhana' },
  {
    id: 'upagraha',
    label: 'Upagraha, Avastha & Argala',
    navLabel: 'Upagraha',
    subtitle: 'Gulika, Avasthas, Argala & Ayu',
  },
  {
    id: 'gochar',
    label: 'Gochar, SBC & Sudarshana',
    navLabel: 'Gochar & SBC',
    subtitle: 'A53 Gochar, A22 SBC & A21 Wheel',
  },
  {
    id: 'varshaphala',
    label: 'Parashari Solar Returns & Panchanga',
    navLabel: 'Varsha & Panc',
    subtitle: 'VPC·MPC·PPC, A73 & Panc01',
  },
  { id: 'deep', label: 'Deep Analysis', navLabel: 'Deep', subtitle: 'Arudha, Rashmi, Argala & Rajayoga' },
  {
    id: 'matching',
    label: 'Chart Matching (Melapaka)',
    navLabel: 'Matching',
    subtitle: '360° Melapaka Chakra & 36-Pt Guna',
  },
];

export default function App() {
  const [savedCharts, setSavedCharts] = useState<SavedChartRecord[]>(() =>
    loadSavedCharts()
  );
  const [activeChartId, setActiveChartId] = useState<string | null>(
    () => savedCharts[0]?.id ?? null
  );
  const [birth, setBirth] = useState<BirthInput>(() => {
    const initial = savedCharts[0];
    return (
      initial?.birth ?? {
        name: 'Ujjain Meridian Reference',
        date: '2000-01-01',
        time: '07:15:00',
        utcOffset: 5.5,
        latitude: 23.1765,
        longitude: 75.7667,
        locationName: 'Ujjain (Lanka Meridian), India',
      }
    );
  });

  const [config, setConfig] = useState<SuryaSiddhantaConfig>(() =>
    loadEngineConfig()
  );

  // Workspace view states (Kashi North Indian locked; Sripati Bhava Chalita primary)
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('natal');
  const [returnChartTab, setReturnChartTab] = useState<ChartWorkspaceTab>('natal');
  const [manualSectionId, setManualSectionId] = useState<string>(
    'pure-vinay-jha-contract'
  );
  const [activeView, setActiveView] = useState<ChartViewId>('BHAVA');
  const [secondaryView, setSecondaryView] = useState<ChartViewId>('BHAVA');
  const [sideBySide, setSideBySide] = useState<boolean>(true);
  const [taraShift, setTaraShift] = useState<number>(1);
  const [kcdVarga, setKcdVarga] = useState<VargaId>('D1');
  const [eventDate, setEventDate] = useState<string>(() => getTodayIsoDate());
  const [hoveredPlanet, setHoveredPlanet] = useState<PlanetId | null>(null);
  const [isBijaModalOpen, setIsBijaModalOpen] = useState<boolean>(false);
  const [isSavedChartsOpen, setIsSavedChartsOpen] = useState<boolean>(false);
  const [isVargaMenuOpen, setIsVargaMenuOpen] = useState<boolean>(false);
  const [showBhavaCusps, setShowBhavaCusps] = useState<boolean>(false);
  const vargaMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveEngineConfig(config);
  }, [config]);

  useEffect(() => {
    if (!isVargaMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        vargaMenuRef.current &&
        !vargaMenuRef.current.contains(e.target as Node)
      ) {
        setIsVargaMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsVargaMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isVargaMenuOpen]);

  // Pure deterministic client-side Surya Siddhanta calculation
  const chart = useMemo(() => calculateBirthChart(birth, config), [birth, config]);

  // Compute divisional & Bhava Chalita charts
  const d1Varga = useMemo(() => computeVargaChart(chart, 'D1'), [chart]);
  const primaryViewData = useMemo(
    () => (activeView === 'D1' ? d1Varga : computeVargaChart(chart, activeView)),
    [chart, activeView, d1Varga]
  );
  const secondaryViewData = useMemo(
    () => computeVargaChart(chart, secondaryView),
    [chart, secondaryView]
  );

  // Analytical overlays: Uchchadi Sanketa, Bhava-Madhya Bhavesha & Drishti Matrix
  const uchchadi = useMemo(() => computeUchchadiMap(chart.planets), [chart.planets]);
  const bhavesha = useMemo(() => computeBhavaMadhyaBhavesha(chart), [chart]);
  const drishti = useMemo(
    () =>
      workspaceTab === 'natal' || workspaceTab === 'deep'
        ? computeDrishtiMatrix(chart, bhavesha)
        : null,
    [chart, bhavesha, workspaceTab]
  );

  // Lazy tab-scoped analytical engines (return null when their workspaceTab is inactive)
  const ashtakavarga = useMemo(
    () =>
      workspaceTab === 'ashtakavarga' ||
      workspaceTab === 'upagraha' ||
      workspaceTab === 'gochar'
        ? computeAshtakavarga(chart)
        : null,
    [chart, workspaceTab]
  );
  const balaAnalysis = useMemo(
    () => (workspaceTab === 'shadbala' ? computeBalaAnalysis(chart) : null),
    [chart, workspaceTab]
  );
  const v07bAnalysis = useMemo(
    () =>
      workspaceTab === 'upagraha' && ashtakavarga
        ? computeV07bAnalysis(chart, ashtakavarga, uchchadi)
        : null,
    [chart, ashtakavarga, uchchadi, workspaceTab]
  );
  const advancedAnalysis = useMemo(
    () =>
      workspaceTab === 'deep' && drishti
        ? computeAdvancedKundalee(chart, drishti)
        : null,
    [chart, drishti, workspaceTab]
  );
  const aprakashGrahas = useMemo(
    () =>
      workspaceTab === 'deep'
        ? computeAprakashGrahas(
            chart.planets[0].longitude,
            chart.ascendant.signIndex,
            chart.bhavaCusps
          )
        : null,
    [chart, workspaceTab]
  );

  // Current Vimshottari summary pointer for the Natal Chart quick-launch bar (Exact True Tithi)
  const natalActiveVimshottari = useMemo(() => {
    if (workspaceTab !== 'natal') return null;
    const vim = computeVimshottariEngine(chart, taraShift);
    const targetJD = parseIsoDateToJDUT(eventDate, chart.input.utcOffset);
    return findActiveVimshottariAtJD(vim, targetJD);
  }, [chart, taraShift, eventDate, workspaceTab]);

  const handleToggleBhujantara = (enabled: boolean) => {
    setConfig((prev) => ({ ...prev, applyBhujantara: enabled }));
  };

  const handleSelectView = (viewId: ChartViewId) => {
    setIsVargaMenuOpen(false);
    if (sideBySide) {
      if (viewId === 'D1') {
        setSideBySide(false);
        setActiveView('D1');
      } else {
        setSecondaryView(viewId);
        setActiveView(viewId);
      }
    } else {
      setActiveView(viewId);
      if (viewId !== 'D1') {
        setSecondaryView(viewId);
      }
    }
  };

  const handleToggleSideBySide = (enabled: boolean) => {
    setSideBySide(enabled);
    if (enabled && activeView === 'D1') {
      setActiveView(secondaryView === 'D1' ? 'BHAVA' : secondaryView);
    }
  };

  const handleSaveChart = (options?: {
    name?: string;
    category?: ChartCategoryTag;
    notes?: string;
    saveAsNew?: boolean;
  }) => {
    const cleanName =
      (options?.name ?? birth.name).trim() || `Chart ${birth.date}`;
    const updatedBirth = { ...birth, name: cleanName };
    setBirth(updatedBirth);

    const nowIso = new Date().toISOString();
    const existingIdx = options?.saveAsNew
      ? -1
      : savedCharts.findIndex(
          (c) =>
            c.id === activeChartId &&
            (options !== undefined ||
              c.birth.name.toLowerCase() === cleanName.toLowerCase())
        );

    let nextCharts: SavedChartRecord[];
    let nextId: string;

    if (existingIdx >= 0) {
      const prev = savedCharts[existingIdx];
      nextId = prev.id;
      nextCharts = savedCharts.map((c, i) =>
        i === existingIdx
          ? {
              ...c,
              updatedAt: nowIso,
              category:
                options !== undefined ? options.category : prev.category,
              notes: options !== undefined ? options.notes : prev.notes,
              birth: updatedBirth,
            }
          : c
      );
    } else {
      nextId = `chart-${Date.now()}`;
      nextCharts = [
        {
          id: nextId,
          createdAt: nowIso,
          updatedAt: nowIso,
          category: options?.category,
          notes: options?.notes,
          birth: updatedBirth,
        },
        ...savedCharts,
      ];
    }

    setSavedCharts(nextCharts);
    setActiveChartId(nextId);
    saveChartsToStorage(nextCharts);
  };

  const handleLoadChart = (record: SavedChartRecord) => {
    setBirth(record.birth);
    setActiveChartId(record.id);
  };

  const handleDeleteChart = (id: string) => {
    const next = savedCharts.filter((c) => c.id !== id);
    setSavedCharts(next);
    saveChartsToStorage(next);
    if (activeChartId === id) {
      setActiveChartId(null);
    }
  };

  const handleImportCharts = (imported: SavedChartRecord[]) => {
    const merged = mergeImportedCharts(savedCharts, imported);
    setSavedCharts(merged);
    saveChartsToStorage(merged);
    if (imported[0]) {
      setBirth(imported[0].birth);
      setActiveChartId(merged[0].id);
    }
  };

  const utcDisplay = `UTC${birth.utcOffset >= 0 ? `+${birth.utcOffset}` : birth.utcOffset}`;

  // Determine whether one of the 12 secondary Vargas is currently selected
  const currentSelectedView = sideBySide ? secondaryView : activeView;
  const activeSecondaryVargaDef = SECONDARY_VARGA_DEFS.find(
    (v) => v.id === currentSelectedView
  );
  const isBhavaVisible = sideBySide
    ? secondaryView === 'BHAVA'
    : activeView === 'BHAVA';

  const handleSelectChartTab = (tabId: ChartWorkspaceTab) => {
    setReturnChartTab(tabId);
    setWorkspaceTab(tabId);
  };

  const openManualSection = (
    sectionId?: string,
    fromTab?: ChartWorkspaceTab
  ) => {
    if (fromTab) {
      setReturnChartTab(fromTab);
    } else if (workspaceTab !== 'manual') {
      setReturnChartTab(workspaceTab);
    }
    if (sectionId) {
      setManualSectionId(sectionId);
    }
    setWorkspaceTab('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToChart = () => {
    setWorkspaceTab(returnChartTab);
  };

  const activeReturnTabMeta = WORKSPACE_TABS.find(
    (t) => t.id === returnChartTab
  );
  const activeChartTabMeta =
    workspaceTab !== 'manual'
      ? WORKSPACE_TABS.find((t) => t.id === workspaceTab)
      : null;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#EAE4D7] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0B0E14]/95 backdrop-blur-sm border-b border-[#1D2533]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#charts"
            onClick={(e) => {
              if (workspaceTab === 'manual') {
                e.preventDefault();
                handleBackToChart();
              }
            }}
            className="font-serif text-2xl font-semibold tracking-wide text-[#F5EFE3] whitespace-nowrap shrink-0"
          >
            Kundalee Next
          </a>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Workspace sections"
            className="hidden xl:flex items-center gap-2.5 text-[12px] font-medium text-[#9DA6B5]"
          >
            {WORKSPACE_TABS.map((tab) => {
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectChartTab(tab.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-[#F5EFE3] border-[#D4A853]'
                      : 'text-[#9DA6B5] border-transparent hover:text-[#F2ECE0]'
                  }`}
                >
                  {tab.navLabel ?? tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setIsSavedChartsOpen(true)}
              className="py-1 text-[#9DA6B5] hover:text-[#F2ECE0] border-b-2 border-transparent transition-colors whitespace-nowrap shrink-0"
            >
              Saved
            </button>
            <button
              type="button"
              onClick={() => openManualSection()}
              className={`inline-flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                workspaceTab === 'manual'
                  ? 'text-[#F2D184] border-[#D4A853]'
                  : 'text-[#9DA6B5] border-transparent hover:text-[#F2ECE0]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Manual</span>
            </button>
          </nav>

          {/* Zone 3: PWA Install / Offline Status & Primary Inspector Action */}
          <div className="flex items-center gap-2 shrink-0">
            <HeaderPWAControls />
            <button
              type="button"
              onClick={() =>
                workspaceTab === 'manual'
                  ? handleBackToChart()
                  : openManualSection()
              }
              className={`xl:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                workspaceTab === 'manual'
                  ? 'bg-[#D4A853]/18 border-[#D4A853]/50 text-[#F2D184]'
                  : 'text-[#EAE4D7] bg-[#171E2B] border-[#2C374A] hover:border-[#D4A853]/60'
              }`}
              title="Open Reference & Predictive Manual"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Manual</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSavedChartsOpen(true)}
              className="xl:hidden px-2.5 py-1.5 text-xs font-medium text-[#EAE4D7] bg-[#171E2B] border border-[#2C374A] rounded-md hover:border-[#D4A853]/60 transition-colors whitespace-nowrap shrink-0"
            >
              Saved
            </button>
            <button
              type="button"
              onClick={() => setIsBijaModalOpen(true)}
              className="px-3.5 py-2 text-xs font-medium text-[#0B0E14] bg-[#D4A853] rounded-md hover:bg-[#E4BB6B] transition-colors whitespace-nowrap shrink-0"
            >
              Bija &amp; Constants
            </button>
          </div>
        </div>
      </header>

      {/* Main Asymmetric Split Console (or Full-Width Offline Manual) */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-start gap-6">
        {workspaceTab === 'manual' ? (
          <main className="w-full min-w-0">
            <ManualTab
              activeSectionId={manualSectionId}
              onSelectSection={setManualSectionId}
              returnTabLabel={
                activeReturnTabMeta?.navLabel ??
                activeReturnTabMeta?.label ??
                'Chart'
              }
              onBackToChart={handleBackToChart}
            />
          </main>
        ) : (
          <>
        {/* Left Panel: Birth Data, Engine Status & Saved Charts */}
        <BirthDataSidebar
          birth={birth}
          onChangeBirth={setBirth}
          config={config}
          onToggleBhujantara={handleToggleBhujantara}
          onOpenBijaInspector={() => setIsBijaModalOpen(true)}
          onOpenSavedCharts={() => setIsSavedChartsOpen(true)}
          chart={chart}
          savedCharts={savedCharts}
          activeChartId={activeChartId}
          onSaveChart={() => handleSaveChart()}
          onLoadChart={handleLoadChart}
          onDeleteChart={handleDeleteChart}
          onImportCharts={handleImportCharts}
        />

        {/* Right Main Workspace */}
        <main className="flex-1 min-w-0 w-full space-y-6">
          {/* Primary 10-Pillar Pure Vinay Jha Workspace Tab Switcher */}
          <div
            role="tablist"
            aria-label="Kundalee analytical modules"
            className="bg-[#11161F] border border-[#222B3A] rounded-lg p-1.5 grid grid-cols-2 sm:grid-cols-5 gap-1.5"
          >
            {WORKSPACE_TABS.map((tab) => {
              const active = workspaceTab === tab.id;
              return (
                <div
                  key={tab.id}
                  className={`relative rounded-md transition-colors ${
                    active
                      ? 'bg-[#D4A853]/16 border border-[#D4A853]/45 text-[#F5EFE3]'
                      : 'border border-transparent text-[#9DA6B5] hover:bg-[#171E2B] hover:text-[#EAE4D7]'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectChartTab(tab.id)}
                    className="w-full px-3 py-2 pr-7 text-left rounded-md"
                  >
                    <div
                      className={`text-xs font-semibold truncate ${
                        active ? 'text-[#F2D184]' : 'text-[#EAE4D7]'
                      }`}
                    >
                      {tab.label}
                    </div>
                    <div className="text-[10.5px] text-[#7D889B] truncate mt-0.5">
                      {tab.subtitle}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openManualSection(TAB_TO_MANUAL_SECTION[tab.id], tab.id)
                    }
                    title={`Open Manual guide for ${tab.label}`}
                    aria-label={`Open Manual guide for ${tab.label}`}
                    className={`absolute top-1.5 right-1.5 p-1 rounded transition-colors ${
                      active
                        ? 'text-[#D4A853]/80 hover:text-[#FCE7B2] hover:bg-[#D4A853]/20'
                        : 'text-[#616E82] hover:text-[#F2D184] hover:bg-[#222B3A]'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {activeChartTabMeta && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-[#0D1118] border border-[#1E2634] text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-[#EAE4D7] truncate">
                  {activeChartTabMeta.label}
                </span>
                <span className="text-[#4A5568]">·</span>
                <span className="text-[#7D889B] truncate hidden sm:inline">
                  {activeChartTabMeta.subtitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  openManualSection(
                    TAB_TO_MANUAL_SECTION[activeChartTabMeta.id],
                    activeChartTabMeta.id
                  )
                }
                className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#D4A853] hover:text-[#FCE7B2] transition-colors shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Module Manual &amp; Rules</span>
              </button>
            </div>
          )}

          {workspaceTab === 'natal' && (
            <>
              {/* Chart Workspace Section */}
              <section
                id="charts"
                className="bg-[#11161F] border border-[#222B3A] rounded-lg"
              >
            {/* Subject Header & Metadata */}
            <div className="px-5 py-4 border-b border-[#1E2634] flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5EFE3] tracking-wide truncate">
                  {birth.name || 'Untitled Horoscope'}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#919CAE] mt-1 font-mono tabular-nums">
                  <span>{birth.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {birth.time} ({utcDisplay})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans text-[#A6B0C2]">{birth.locationName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D4A853]">
                    Lagna {chart.ascendant.signName} {formatDMS(chart.ascendant.degreeInSign)}
                  </span>
                </div>
              </div>

              {/* Kashi Layout Badge & Side-by-Side Controls */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span className="px-2.5 py-1.5 text-[11px] font-mono text-[#D4A853] bg-[#0B0E14] border border-[#232C3C] rounded-md whitespace-nowrap">
                  Kashi (North Indian)
                </span>

                <div
                  className="inline-flex items-center p-0.5 bg-[#0B0E14] border border-[#232C3C] rounded-md"
                  role="group"
                  aria-label="Chart layout mode"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleSideBySide(false)}
                    title="Single chart view"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      !sideBySide
                        ? 'bg-[#202939] text-[#F5EFE3]'
                        : 'text-[#8994A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    <Square className="w-3.5 h-3.5" />
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSideBySide(true)}
                    title="View D1 Rashi alongside Sripati Bhava Chalita or Divisional chart"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      sideBySide
                        ? 'bg-[#202939] text-[#F5EFE3]'
                        : 'text-[#8994A7] hover:text-[#EAE4D7]'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    D1 + Compare
                  </button>
                </div>
              </div>
            </div>

            {/* Compact Sripati Bhava Chalita (Primary) + Shodashvarga (16 Charts) Bar */}
            <div className="px-5 py-2.5 border-b border-[#1C2432] bg-[#0D1118] flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Sripati Bhava Chalita and Shodashvarga divisional charts"
              >
                {/* Primary Sripati Bhava Chalita Tab */}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isBhavaVisible}
                  onClick={() => handleSelectView('BHAVA')}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    isBhavaVisible
                      ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                      : 'text-[#9DA6B5] hover:text-[#EAE4D7] border border-transparent'
                  }`}
                >
                  Sripati Bhava Chalita
                </button>

                <span
                  aria-hidden="true"
                  className="h-4 w-px bg-[#252F40] mx-1 hidden sm:inline-block"
                />

                {/* Primary 4 Varga Controls: D1, D9, D10, D60 */}
                {PRIMARY_VARGA_IDS.map((vid: VargaId) => {
                  const def = VARGA_DEFINITIONS.find((v) => v.id === vid)!;
                  const isActive = sideBySide
                    ? secondaryView === vid
                    : activeView === vid;
                  const isPinnedD1 = sideBySide && vid === 'D1';

                  return (
                    <button
                      key={vid}
                      type="button"
                      role="tab"
                      aria-selected={isActive || isPinnedD1}
                      onClick={() => handleSelectView(vid)}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                          : isPinnedD1
                            ? 'bg-[#18202D] text-[#D5CFC2] border border-[#2B364A]'
                            : 'text-[#8D98AB] hover:text-[#EAE4D7] border border-transparent'
                      }`}
                    >
                      <span className="font-mono mr-1.5">{def.id}</span>
                      <span>{def.name}</span>
                    </button>
                  );
                })}

                {/* Compact Shodashvarga Dropdown for Remaining 12 Vargas */}
                <div ref={vargaMenuRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={isVargaMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setIsVargaMenuOpen((o) => !o)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      activeSecondaryVargaDef
                        ? 'bg-[#D4A853]/18 text-[#F2D184] border border-[#D4A853]/40'
                        : 'bg-[#141B26] text-[#B6C0D0] border border-[#263143] hover:border-[#D4A853]/50 hover:text-[#F2ECE0]'
                    }`}
                  >
                    {activeSecondaryVargaDef ? (
                      <>
                        <span className="font-mono">{activeSecondaryVargaDef.id}</span>
                        <span>{activeSecondaryVargaDef.name}</span>
                      </>
                    ) : (
                      <span>Shodashvarga (+12)</span>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                  </button>

                  {isVargaMenuOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 mt-1.5 z-40 w-[330px] sm:w-[420px] bg-[#131822] border border-[#2B374B] rounded-md shadow-2xl p-2"
                    >
                      <div className="px-2 py-1 text-[11px] font-medium text-[#7E899B] border-b border-[#1E2634] mb-1.5 flex items-center justify-between">
                        <span>Vinay Jha Ancient Shodashvarga (Remaining 12)</span>
                        <span className="font-mono">D2 – D45</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {SECONDARY_VARGA_DEFS.map((v) => {
                          const selected = currentSelectedView === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              role="menuitem"
                              onClick={() => handleSelectView(v.id)}
                              className={`text-left px-2.5 py-2 rounded transition-colors ${
                                selected
                                  ? 'bg-[#D4A853]/18 text-[#F5D384]'
                                  : 'hover:bg-[#1B2331] text-[#D5CFC2]'
                              }`}
                            >
                              <div className="flex items-baseline gap-1.5">
                                <span className="font-mono text-xs font-semibold text-[#D4A853]">
                                  {v.id}
                                </span>
                                <span className="text-xs font-medium truncate">
                                  {v.name}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#7D889B] truncate mt-0.5">
                                {v.domain}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <span className="hidden xl:inline text-[11px] text-[#737F93] whitespace-nowrap shrink-0">
                {sideBySide
                  ? `Comparing D1 Rashi with ${secondaryViewData.code} ${secondaryViewData.name}`
                  : primaryViewData.domain}
              </span>
            </div>

            {/* SVG Chart Canvas Stage */}
            <div className="p-5 sm:p-6">
              {sideBySide ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  {/* Left: D1 Rashi */}
                  <div className="flex flex-col items-center">
                    <div className="w-full max-w-[460px] flex items-baseline justify-between mb-2.5 px-1">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#D4A853] mr-2">
                          D1
                        </span>
                        <span className="font-serif text-lg font-semibold text-[#F2ECE0]">
                          Rashi Chart
                        </span>
                      </div>
                      <span className="text-xs text-[#7E899B]">
                        Lagna: {d1Varga.ascendantSignName}
                      </span>
                    </div>
                    <VedicChartSvg
                      chart={chart}
                      vargaData={d1Varga}
                      hoveredPlanet={hoveredPlanet}
                      onHoverPlanet={setHoveredPlanet}
                      compact
                    />
                  </div>

                  {/* Right: Selected Divisional or Bhava Chalita Chart */}
                  <div className="flex flex-col items-center">
                    <div className="w-full max-w-[460px] flex items-baseline justify-between mb-2.5 px-1">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#D4A853] mr-2">
                          {secondaryViewData.code}
                        </span>
                        <span className="font-serif text-lg font-semibold text-[#F2ECE0]">
                          {secondaryViewData.name}
                        </span>
                      </div>
                      <span className="text-xs text-[#7E899B]">
                        {secondaryViewData.isBhavaChalita
                          ? `MC: ${formatDMS(chart.mcLongitude)}`
                          : `Lagna: ${secondaryViewData.ascendantSignName}`}
                      </span>
                    </div>
                    <VedicChartSvg
                      chart={chart}
                      vargaData={secondaryViewData}
                      hoveredPlanet={hoveredPlanet}
                      onHoverPlanet={setHoveredPlanet}
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-full max-w-[460px] flex items-baseline justify-between mb-2.5 px-1">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#D4A853] mr-2">
                        {primaryViewData.code}
                      </span>
                      <span className="font-serif text-xl font-semibold text-[#F2ECE0]">
                        {primaryViewData.name} ({primaryViewData.sanskrit})
                      </span>
                    </div>
                    <span className="text-xs text-[#7E899B]">
                      {primaryViewData.isBhavaChalita
                        ? `MC: ${formatDMS(chart.mcLongitude)}`
                        : `Lagna: ${primaryViewData.ascendantSignName}`}
                    </span>
                  </div>
                  <VedicChartSvg
                    chart={chart}
                    vargaData={primaryViewData}
                    hoveredPlanet={hoveredPlanet}
                    onHoverPlanet={setHoveredPlanet}
                  />
                </div>
              )}

              {/* Sripati Bhava Cusps & True Bhava-Madhya Bhavesha Panel (when Bhava Chalita is active) */}
              {isBhavaVisible && (
                <div className="mt-5 pt-4 border-t border-[#1C2432] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#C8D0DC]">
                      Sripati Paddhati Bhava Cusps &amp; True Bhava-Madhya Bhavesha
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowBhavaCusps((s) => !s)}
                      className="text-xs text-[#D4A853] hover:text-[#ECC677] transition-colors whitespace-nowrap"
                    >
                      {showBhavaCusps ? 'Hide 12 Cusps' : 'Inspect 12 Cusps'}
                    </button>
                  </div>

                  {/* Bhava-Madhya Lordship Summary Strip (including Rahu Aquarius & Ketu Scorpio co-lordship) */}
                  <div className="bg-[#0D1118] border border-[#1E2634] rounded-md px-3.5 py-2.5 text-xs space-y-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      {(
                        [
                          'Sun',
                          'Moon',
                          'Mars',
                          'Mercury',
                          'Jupiter',
                          'Venus',
                          'Saturn',
                          'Rahu',
                          'Ketu',
                        ] as const
                      ).map((lord) => {
                        const houses = bhavesha.ownedHouses[lord];
                        const isNode = lord === 'Rahu' || lord === 'Ketu';
                        const isZeroClassical = !isNode && houses.length === 0;
                        const isDuplicated = houses.length >= 3;
                        return (
                          <span
                            key={lord}
                            onMouseEnter={() => setHoveredPlanet(lord)}
                            onMouseLeave={() => setHoveredPlanet(null)}
                            className="inline-flex items-baseline gap-1 cursor-default"
                          >
                            <span className="font-mono text-[11px] font-semibold text-[#D4A853]">
                              {PLANET_META[lord].abbr}
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[11px] ${
                                isZeroClassical
                                  ? 'text-amber-300 font-semibold'
                                  : isDuplicated
                                    ? 'text-[#F2D184] font-semibold'
                                    : isNode
                                      ? 'text-[#9DA9BD]'
                                      : 'text-[#C8D0DC]'
                              }`}
                            >
                              {isZeroClassical
                                ? '0 (Skipped)'
                                : houses.length === 0
                                  ? '—'
                                  : `H${houses.join(',')}`}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                    {bhavesha.zeroHouseLords.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-300 pt-1 border-t border-[#1A2230]">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>
                          Skipped sign(s): {bhavesha.skippedSigns.map((s) => s.signName).join(', ')} —{' '}
                          {bhavesha.zeroHouseLords.join(', ')} own 0 Bhava-Madhya cusps.
                        </span>
                      </div>
                    )}
                  </div>

                  {showBhavaCusps && (
                    <div className="overflow-x-auto border border-[#1E2634] rounded-md">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#0D1118] border-b border-[#1E2634] text-[11px] text-[#7F8B9E]">
                            <th className="py-2 pl-3 pr-2">Bhava</th>
                            <th className="py-2 px-2">Purva Sandhi (Start)</th>
                            <th className="py-2 px-2">Bhava Madhya (Cusp)</th>
                            <th className="py-2 px-2">Sign</th>
                            <th className="py-2 px-2">Bhavesha</th>
                            <th className="py-2 pl-2 pr-3 text-right">Uttara Sandhi (End)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#171E2B] font-mono tabular-nums">
                          {chart.bhavaCusps.map((c) => {
                            const lord = bhavesha.houseLord[c.house];
                            const coLord = bhavesha.houseCoLord[c.house];
                            return (
                              <tr key={c.house} className="hover:bg-[#161D29]/60">
                                <td className="py-1.5 pl-3 pr-2 text-[#D4A853] font-semibold">
                                  H{c.house}
                                  {c.house === 1
                                    ? ' (Lagna)'
                                    : c.house === 4
                                      ? ' (IC)'
                                      : c.house === 7
                                        ? ' (Desc)'
                                        : c.house === 10
                                          ? ' (MC)'
                                          : ''}
                                </td>
                                <td className="py-1.5 px-2 text-[#9DA6B5]">
                                  {formatDMS(c.start)}
                                </td>
                                <td className="py-1.5 px-2 text-[#F2ECE0]">
                                  {formatDMS(c.cusp)}
                                </td>
                                <td className="py-1.5 px-2 font-sans text-[#C8D0DC]">
                                  {c.signName} {formatDMS(c.degreeInSign)}
                                </td>
                                <td className="py-1.5 px-2 font-sans text-[#E8C574]">
                                  {lord}
                                  {coLord && (
                                    <span className="text-[#9DA9BD]"> / {coLord}</span>
                                  )}
                                </td>
                                <td className="py-1.5 pl-2 pr-3 text-right text-[#9DA6B5]">
                                  {formatDMS(c.end)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Quiet Scholarly Legend */}
              <div className="mt-5 pt-3.5 border-t border-[#1B2230] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D889B]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    <span className="font-mono text-[#D4A853]">Asc</span> Lagna
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <span className="font-mono text-[#E07A5F]">(R)</span> Vakri (Retrograde)
                  </span>
                  {isBhavaVisible && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        <span className="font-mono text-[#E8C574]">*</span> Shifted from Rashi House
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Hover any planet to cross-highlight</span>
                </div>
                <span className="font-mono text-[11px] text-[#6A768A]">
                  {PRESET_LABELS[config.preset]}
                  {config.applyBhujantara ? ' · Bhujantara' : ''}
                </span>
              </div>
            </div>
          </section>

          {/* Drishti Chakra Matrix (0-60 Virupas) with Panchadha Maitri Colors */}
          {drishti && (
            <DrishtiMatrixCard
              chart={chart}
              bhavesha={bhavesha}
              drishti={drishti}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {/* Planetary Longitudes, Uchchadi Sanketa, Bhavesha & 7-Karaka Table */}
          <PlanetaryTable
            chart={chart}
            uchchadi={uchchadi}
            bhavesha={bhavesha}
            hoveredPlanet={hoveredPlanet}
            onHoverPlanet={setHoveredPlanet}
          />

              {/* Quick Summary Link to Unified Dashas & Events Workbench */}
              <section className="bg-[#11161F] border border-[#222B3A] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-serif text-base font-semibold text-[#F5EFE3]">
                    Multi-Dasha &amp; Event Workbench
                  </h3>
                  <p className="text-xs text-[#9DA6B5]">
                    {natalActiveVimshottari ? (
                      <>
                        Running on{' '}
                        <span className="font-mono tabular-nums text-[#EAE4D7]">
                          {eventDate}
                        </span>
                        :{' '}
                        <strong className="text-[#F2D184] font-medium">
                          {natalActiveVimshottari.md.lord}–{natalActiveVimshottari.ad.lord}–
                          {natalActiveVimshottari.pd.lord}
                        </strong>{' '}
                        (Vimshottari) · Compare with Kalachakra (A74), Ashtottari, Yogini &amp;
                        Jaimini Chara.
                      </>
                    ) : (
                      'Inspect synchronized Vimshottari (with Tara-Shift), Kalachakra (A74 D1..D60), Ashtottari, Yogini & Jaimini Chara timelines.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('dashas')}
                  className="px-4 py-2 text-xs font-medium text-[#0B0E14] bg-[#D4A853] rounded-md hover:bg-[#E4BB6B] transition-colors whitespace-nowrap shrink-0"
                >
                  Open Dashas &amp; Events →
                </button>
              </section>
            </>
          )}

          {workspaceTab === 'vargas' && (
            <VargasKarakamshaPanel
              chart={chart}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'dashas' && (
            <DashasEventsPanel
              chart={chart}
              taraShift={taraShift}
              onChangeTaraShift={setTaraShift}
              kcdVarga={kcdVarga}
              onChangeKcdVarga={setKcdVarga}
              eventDate={eventDate}
              onChangeEventDate={setEventDate}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'shadbala' && balaAnalysis && (
            <ShadbalaPanel
              chart={chart}
              bala={balaAnalysis}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'ashtakavarga' && ashtakavarga && (
            <AshtakavargaPanel
              chart={chart}
              ashtakavarga={ashtakavarga}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'upagraha' && v07bAnalysis && (
            <UpagrahaAvasthaArgalaPanel
              chart={chart}
              v07b={v07bAnalysis}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'gochar' && ashtakavarga && (
            <GocharSbcSudarshanaPanel
              natalChart={chart}
              ashtakavarga={ashtakavarga}
              config={config}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'varshaphala' && (
            <VarshaphalaPanchangaPanel
              natalChart={chart}
              config={config}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'deep' && advancedAnalysis && aprakashGrahas && (
            <DeepAnalysisPanel
              chart={chart}
              advanced={advancedAnalysis}
              aprakashGrahas={aprakashGrahas}
              uchchadi={uchchadi}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}

          {workspaceTab === 'matching' && (
            <MelapakaPanel
              natalChart={chart}
              config={config}
              savedCharts={savedCharts}
              activeChartId={activeChartId}
              hoveredPlanet={hoveredPlanet}
              onHoverPlanet={setHoveredPlanet}
            />
          )}
        </main>
          </>
        )}
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-[#18202D] mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B778B]">
          <span>
            Kundalee Next v1.8 · Pure Vinay Jha (Phalit.exe v9.6.3) · Offline-First Surya Siddhanta Engine
          </span>
          <span className="font-mono tabular-nums">
            Epoch: Kaliyuga (18 Feb 3102 BCE · 75°40&apos;30&Prime;E Lanka Meridian)
          </span>
        </div>
      </footer>

      {/* Saved Charts Manager Drawer */}
      <SavedChartsDrawer
        isOpen={isSavedChartsOpen}
        onClose={() => setIsSavedChartsOpen(false)}
        birth={birth}
        savedCharts={savedCharts}
        activeChartId={activeChartId}
        onSaveChart={handleSaveChart}
        onLoadChart={handleLoadChart}
        onDeleteChart={handleDeleteChart}
        onImportCharts={handleImportCharts}
      />

      {/* Advanced Constants & Bija Inspector Modal */}
      <BijaInspectorModal
        isOpen={isBijaModalOpen}
        onClose={() => setIsBijaModalOpen(false)}
        config={config}
        onChangeConfig={setConfig}
        chart={chart}
      />
    </div>
  );
}
