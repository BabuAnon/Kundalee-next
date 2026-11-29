import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BirthInput } from '../engine/suryaSiddhanta';
import {
  CHART_CATEGORY_TAGS,
  ChartCategoryTag,
  SavedChartRecord,
  exportChartsAsJson,
  parseImportedChartsJson,
} from '../utils/chartStorage';

interface SavedChartsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  birth: BirthInput;
  savedCharts: SavedChartRecord[];
  activeChartId: string | null;
  onSaveChart: (options: {
    name?: string;
    category?: ChartCategoryTag;
    notes?: string;
    saveAsNew?: boolean;
  }) => void;
  onLoadChart: (record: SavedChartRecord) => void;
  onDeleteChart: (id: string) => void;
  onImportCharts: (records: SavedChartRecord[]) => void;
}

export const SavedChartsDrawer: React.FC<SavedChartsDrawerProps> = ({
  isOpen,
  onClose,
  birth,
  savedCharts,
  activeChartId,
  onSaveChart,
  onLoadChart,
  onDeleteChart,
  onImportCharts,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeRecord = useMemo(
    () => savedCharts.find((c) => c.id === activeChartId) ?? null,
    [savedCharts, activeChartId]
  );

  // Save form state
  const [titleInput, setTitleInput] = useState(birth.name);
  const [selectedCategory, setSelectedCategory] = useState<ChartCategoryTag | ''>(
    activeRecord?.category ?? 'Personal'
  );
  const [notesInput, setNotesInput] = useState(activeRecord?.notes ?? '');

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<ChartCategoryTag | 'All'>('All');

  // Inline feedback banner
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Sync save form defaults when opening drawer or switching active chart
  useEffect(() => {
    if (!isOpen) return;
    setTitleInput(birth.name);
    setSelectedCategory(activeRecord?.category ?? 'Personal');
    setNotesInput(activeRecord?.notes ?? '');
  }, [isOpen, birth.name, activeRecord]);

  // Escape key closes drawer
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const showTempFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const filteredCharts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedCharts.filter((record) => {
      if (filterCategory !== 'All' && record.category !== filterCategory) {
        return false;
      }
      if (!q) return true;
      return (
        record.birth.name.toLowerCase().includes(q) ||
        record.birth.locationName.toLowerCase().includes(q) ||
        record.birth.date.includes(q) ||
        (record.category?.toLowerCase().includes(q) ?? false) ||
        (record.notes?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [savedCharts, searchQuery, filterCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: savedCharts.length };
    for (const tag of CHART_CATEGORY_TAGS) {
      counts[tag] = 0;
    }
    for (const c of savedCharts) {
      if (c.category && counts[c.category] !== undefined) {
        counts[c.category] += 1;
      }
    }
    return counts;
  }, [savedCharts]);

  if (!isOpen) return null;

  const handleSaveSubmit = (saveAsNew: boolean) => {
    const cleanTitle = titleInput.trim() || birth.name.trim() || `Chart ${birth.date}`;
    onSaveChart({
      name: cleanTitle,
      category: selectedCategory || undefined,
      notes: notesInput.trim() || undefined,
      saveAsNew,
    });
    showTempFeedback(
      'ok',
      saveAsNew
        ? `Saved "${cleanTitle}" as a new entry.`
        : `Saved "${cleanTitle}" to local storage.`
    );
  };

  const handleLoadClick = (record: SavedChartRecord) => {
    onLoadChart(record);
    onClose();
  };

  const handleDeleteClick = (record: SavedChartRecord) => {
    onDeleteChart(record.id);
    showTempFeedback('ok', `Removed "${record.birth.name || 'Untitled Chart'}".`);
  };

  const handleExportAll = () => {
    exportChartsAsJson(savedCharts);
    showTempFeedback(
      'ok',
      `Exported ${savedCharts.length} chart${savedCharts.length === 1 ? '' : 's'} as JSON backup.`
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedChartsJson(text);
      if (result.error) {
        showTempFeedback('err', result.error);
      } else {
        onImportCharts(result.charts);
        showTempFeedback(
          'ok',
          `Imported ${result.charts.length} chart${result.charts.length === 1 ? '' : 's'} into Saved Charts.`
        );
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const utcDisplay = `UTC${birth.utcOffset >= 0 ? `+${birth.utcOffset}` : birth.utcOffset}`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-charts-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-[#11161F] border-l border-[#2A3548] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#1F2735] bg-[#0D1118] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="saved-charts-drawer-title"
              className="font-serif text-2xl font-semibold text-[#F2ECE0] tracking-wide"
            >
              Saved Charts
            </h2>
            <p className="text-xs text-[#8994A7] mt-0.5">
              Offline chart database · {savedCharts.length} stored locally · JSON backup ready
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Charts drawer"
            className="p-2 text-[#8E99AC] hover:text-[#F2ECE0] hover:bg-[#1B2230] rounded-md transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Inline Status Feedback */}
          {feedback && (
            <div
              role="status"
              className={`px-3 py-2 rounded-md border text-xs flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
              }`}
            >
              {feedback.type === 'ok' && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Save Current Chart Section */}
          <section className="space-y-3 pb-5 border-b border-[#1E2634]">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F2ECE0]">
                Save Current Chart
              </h3>
              <span className="font-mono tabular-nums text-[11px] text-[#7E899B]">
                {birth.date} · {birth.time} ({utcDisplay})
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="save-chart-title"
                  className="block text-[11px] font-medium text-[#9DA6B5] mb-1"
                >
                  Chart Title
                </label>
                <input
                  id="save-chart-title"
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Enter native or event name"
                  className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-3 py-2 text-sm text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853]"
                />
              </div>

              {/* Optional Category Tag Selector */}
              <div>
                <span className="block text-[11px] font-medium text-[#9DA6B5] mb-1.5">
                  Category Tag (optional)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CHART_CATEGORY_TAGS.map((tag) => {
                    const active = selectedCategory === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedCategory((prev) => (prev === tag ? '' : tag))
                        }
                        className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#D4A853] text-[#0B0E14] border-[#D4A853]'
                            : 'bg-[#0D1118] text-[#9DA6B5] border-[#232C3C] hover:text-[#EAE4D7] hover:border-[#344259]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Short Notes */}
              <div>
                <label
                  htmlFor="save-chart-notes"
                  className="block text-[11px] font-medium text-[#9DA6B5] mb-1"
                >
                  Short Notes (optional)
                </label>
                <input
                  id="save-chart-notes"
                  type="text"
                  maxLength={240}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Rectification source, dasha notes, or event reference..."
                  className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md px-3 py-2 text-xs text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSaveSubmit(false)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#D4A853] text-[#0B0E14] rounded-md hover:bg-[#E4BB6B] transition-colors whitespace-nowrap"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {activeRecord ? 'Update Active Chart' : 'Save Current Chart'}
                </button>
                {activeRecord && (
                  <button
                    type="button"
                    onClick={() => handleSaveSubmit(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#D5CFC2] bg-[#161D29] border border-[#293447] rounded-md hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save as New
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Search & Category Filter */}
          <section className="space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E7A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, tag, place, date, or notes..."
                aria-label="Search saved charts"
                className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md pl-8 pr-8 py-2 text-xs text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6E7A8D] hover:text-[#EAE4D7]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Interactive Category Filter Bar */}
            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Filter saved charts by category"
            >
              {(['All', ...CHART_CATEGORY_TAGS] as const).map((cat) => {
                const count = categoryCounts[cat] ?? 0;
                if (cat !== 'All' && count === 0 && filterCategory !== cat) {
                  return null;
                }
                const active = filterCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#202939] text-[#F2D184] border border-[#D4A853]/40'
                        : 'text-[#8994A7] hover:text-[#EAE4D7] border border-transparent'
                    }`}
                  >
                    {cat}{' '}
                    <span className="font-mono tabular-nums opacity-75">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Saved Charts List */}
            {filteredCharts.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7D889B] border border-dashed border-[#222B3A] rounded-md">
                {savedCharts.length === 0
                  ? 'No saved charts yet. Save the active chart above or import a JSON backup.'
                  : 'No charts match your current search or category filter.'}
              </div>
            ) : (
              <ul className="divide-y divide-[#1A212E] border-t border-b border-[#1A212E]">
                {filteredCharts.map((record) => {
                  const isActive = record.id === activeChartId;
                  return (
                    <li
                      key={record.id}
                      className={`py-3 flex items-start justify-between gap-3 transition-colors ${
                        isActive ? 'bg-[#D4A853]/[0.05] -mx-2 px-2 rounded' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadClick(record)}
                        className="min-w-0 flex-1 text-left group focus:outline-none"
                      >
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`text-sm font-medium truncate transition-colors ${
                              isActive
                                ? 'text-[#F2D184]'
                                : 'text-[#EAE4D7] group-hover:text-[#F5EFE3]'
                            }`}
                          >
                            {record.birth.name || 'Untitled Chart'}
                          </span>
                          {isActive && (
                            <span className="text-[10.5px] font-mono text-[#D4A853] shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#8994A7] font-mono tabular-nums mt-0.5">
                          <span>{record.birth.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{record.birth.time}</span>
                          {record.category && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-sans text-[#C8B27E]">
                                {record.category}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6E7A8D] truncate mt-0.5">
                          {record.birth.locationName}
                        </div>
                        {record.notes && (
                          <p className="text-[11px] text-[#9DA6B5] mt-1 line-clamp-2 leading-relaxed">
                            {record.notes}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleLoadClick(record)}
                          title={`Load ${record.birth.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#EAE4D7] bg-[#171E2B] border border-[#283346] rounded hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
                        >
                          <FolderOpen className="w-3 h-3 text-[#D4A853]" />
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(record)}
                          aria-label={`Delete ${record.birth.name}`}
                          title="Delete chart"
                          className="p-1.5 text-[#667286] hover:text-[#E07A5F] rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Footer: JSON Export All / Import Backup */}
        <div className="px-5 py-3.5 border-t border-[#1F2735] bg-[#0D1118] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[#7D889B]">
            Transfer charts between Windows &amp; Android via JSON
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D5CFC2] bg-[#161D29] border border-[#283346] rounded-md hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#D4A853]" />
              Export All
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D5CFC2] bg-[#161D29] border border-[#283346] rounded-md hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#D4A853]" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
