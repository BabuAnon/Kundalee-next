import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  List,
  Scale,
  Search,
  X,
} from 'lucide-react';
import {
  MANUAL_PARTS,
  MANUAL_SECTIONS,
  ManualBlock,
  ManualCalloutVariant,
  ManualPart,
  ManualSection,
  exportManualToMarkdown,
  searchManualSections,
} from '../data/manualContent';

interface ManualTabProps {
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  returnTabLabel: string | null;
  onBackToChart: () => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlight search terms using React nodes (zero dangerouslySetInnerHTML).
 */
function highlightText(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const terms = Array.from(
    new Set(
      trimmed
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );
  if (terms.length === 0) return text;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-[#D4A853]/30 text-[#FCE7B2] rounded-sm px-0.5 font-medium"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

/**
 * Formats checklist/definition items like "Term Name: explanation" with a crisp bold lead-in
 * while preserving live search term highlighting.
 */
function renderStructuredLine(text: string, query: string): React.ReactNode {
  const colonIdx = text.indexOf(': ');
  if (colonIdx > 0 && colonIdx <= 72) {
    const lead = text.slice(0, colonIdx);
    const rest = text.slice(colonIdx + 2);
    // Avoid bolding sentences with punctuation before the colon
    if (!lead.includes('. ') && !lead.includes('? ')) {
      return (
        <>
          <strong className="font-semibold text-[#F5EFE3]">
            {highlightText(lead, query)}:
          </strong>{' '}
          {highlightText(rest, query)}
        </>
      );
    }
  }
  return highlightText(text, query);
}

const CALLOUT_STYLES: Record<
  ManualCalloutVariant,
  {
    label: string;
    container: string;
    badge: string;
    title: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  rule: {
    label: 'Operating Rule',
    container: 'bg-[#D4A853]/[0.07] border border-[#D4A853]/30',
    badge: 'text-[#F2D184]',
    title: 'text-[#F5EFE3]',
    Icon: Scale,
  },
  warning: {
    label: 'Warning',
    container: 'bg-rose-500/[0.07] border border-rose-400/30',
    badge: 'text-rose-300',
    title: 'text-rose-100',
    Icon: AlertTriangle,
  },
  parity: {
    label: 'Parity Note',
    container: 'bg-emerald-500/[0.07] border border-emerald-400/30',
    badge: 'text-emerald-300',
    title: 'text-emerald-100',
    Icon: CheckCircle2,
  },
};

function renderBlock(
  block: ManualBlock,
  index: number,
  query: string
): React.ReactNode {
  switch (block.type) {
    case 'paragraph':
      return (
        <p
          key={index}
          className="text-[14.5px] leading-7 text-[#CFD6E2] max-w-[74ch]"
        >
          {highlightText(block.text, query)}
        </p>
      );

    case 'subheading':
      return (
        <h2
          key={index}
          className="font-serif text-lg sm:text-xl font-semibold text-[#F5EFE3] tracking-wide pt-5 pb-2 border-b border-[#1E2634]"
        >
          {highlightText(block.text, query)}
        </h2>
      );

    case 'list':
      return (
        <ul key={index} className="space-y-2.5 pl-1 max-w-[76ch]">
          {block.items.map((item, itemIdx) => (
            <li
              key={itemIdx}
              className="flex items-start gap-3 text-[14px] leading-6 text-[#CFD6E2]"
            >
              <span
                aria-hidden="true"
                className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#D4A853]/80 shrink-0"
              />
              <span>{renderStructuredLine(item, query)}</span>
            </li>
          ))}
        </ul>
      );

    case 'ordered':
      return (
        <ol key={index} className="space-y-3 max-w-[76ch]">
          {block.items.map((item, itemIdx) => (
            <li
              key={itemIdx}
              className="flex items-start gap-3.5 text-[14px] leading-6 text-[#CFD6E2] bg-[#0D1118]/75 border border-[#1E2634] rounded-md px-3.5 py-2.5"
            >
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F2D184] bg-[#D4A853]/12 border border-[#D4A853]/30 rounded w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                {itemIdx + 1}
              </span>
              <span className="min-w-0">{renderStructuredLine(item, query)}</span>
            </li>
          ))}
        </ol>
      );

    case 'callout': {
      const style = CALLOUT_STYLES[block.variant];
      const Icon = style.Icon;
      return (
        <aside
          key={index}
          className={`rounded-lg px-4 py-3.5 space-y-1.5 max-w-[76ch] ${style.container}`}
        >
          <div className="flex items-center gap-2">
            <Icon className={`w-4 h-4 shrink-0 ${style.badge}`} />
            <span
              className={`text-[11px] font-semibold uppercase tracking-wider ${style.badge}`}
            >
              {style.label}
            </span>
          </div>
          <div className={`text-sm font-semibold ${style.title}`}>
            {highlightText(block.title, query)}
          </div>
          <p className="text-[13.5px] leading-6 text-[#CFD6E2]">
            {highlightText(block.text, query)}
          </p>
        </aside>
      );
    }

    case 'table':
      return (
        <div key={index} className="space-y-2 pt-1">
          {block.caption && (
            <div className="text-xs font-medium text-[#9DA6B5] tracking-wide">
              {highlightText(block.caption, query)}
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border border-[#222B3A] bg-[#0D1118]">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#141B27] border-b border-[#222B3A] text-[11.5px] uppercase tracking-wider text-[#A9B4C6]">
                  {block.headers.map((header, hIdx) => (
                    <th
                      key={hIdx}
                      className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                    >
                      {highlightText(header, query)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {block.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="hover:bg-[#151C28]/80 transition-colors"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 align-top leading-5 ${
                          cIdx === 0
                            ? 'font-medium text-[#F5EFE3] whitespace-nowrap'
                            : 'text-[#CFD6E2] font-mono text-[12.5px] tabular-nums'
                        }`}
                      >
                        {highlightText(cell, query)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
  }
}

export const ManualTab: React.FC<ManualTabProps> = ({
  activeSectionId,
  onSelectSection,
  returnTabLabel,
  onBackToChart,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileTocOpen, setMobileTocOpen] = useState<boolean>(false);
  const [collapsedParts, setCollapsedParts] = useState<
    Record<ManualPart['id'], boolean>
  >({
    'part-1': false,
    'part-2': false,
    'part-3': false,
    'part-4': false,
  });
  const [exportSuccess, setExportSuccess] = useState<boolean>(false);
  const readingPaneTopRef = useRef<HTMLDivElement>(null);

  const filteredSections = useMemo(
    () => searchManualSections(searchQuery),
    [searchQuery]
  );

  const filteredIds = useMemo(
    () => new Set(filteredSections.map((s) => s.id)),
    [filteredSections]
  );

  const currentSection: ManualSection = useMemo(() => {
    const exact = MANUAL_SECTIONS.find((s) => s.id === activeSectionId);
    if (exact && (filteredSections.length === 0 || filteredIds.has(exact.id))) {
      return exact;
    }
    return filteredSections[0] ?? exact ?? MANUAL_SECTIONS[0];
  }, [activeSectionId, filteredSections, filteredIds]);

  const currentPart = useMemo(
    () =>
      MANUAL_PARTS.find((p) => p.id === currentSection.partId) ??
      MANUAL_PARTS[0],
    [currentSection]
  );

  // Ensure the active section's part is always expanded
  useEffect(() => {
    setCollapsedParts((prev) =>
      prev[currentSection.partId]
        ? { ...prev, [currentSection.partId]: false }
        : prev
    );
  }, [currentSection.partId]);

  const navList =
    filteredSections.length > 0 ? filteredSections : MANUAL_SECTIONS;
  const currentIdx = navList.findIndex((s) => s.id === currentSection.id);
  const prevSection = currentIdx > 0 ? navList[currentIdx - 1] : null;
  const nextSection =
    currentIdx >= 0 && currentIdx < navList.length - 1
      ? navList[currentIdx + 1]
      : null;

  const handleSelectSection = (id: string) => {
    onSelectSection(id);
    setMobileTocOpen(false);
    readingPaneTopRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const togglePart = (partId: ManualPart['id']) => {
    setCollapsedParts((prev) => ({ ...prev, [partId]: !prev[partId] }));
  };

  const handleExportMarkdown = () => {
    const markdown = exportManualToMarkdown();
    const blob = new Blob([markdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Kundalee-Next-Manual-v1.8.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportSuccess(true);
    window.setTimeout(() => setExportSuccess(false), 2200);
  };

  const renderTocTree = () => {
    const isSearching = searchQuery.trim().length > 0;
    return (
      <div className="space-y-3">
        {MANUAL_PARTS.map((part) => {
          const partSections = MANUAL_SECTIONS.filter(
            (s) => s.partId === part.id && filteredIds.has(s.id)
          );
          if (isSearching && partSections.length === 0) return null;

          const isCollapsed = !isSearching && collapsedParts[part.id];

          return (
            <div
              key={part.id}
              className="border-b border-[#1A2230] pb-2.5 last:border-b-0 last:pb-0"
            >
              <button
                type="button"
                onClick={() => togglePart(part.id)}
                className="w-full flex items-center justify-between gap-2 text-left py-1.5 group"
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#D4A853]">
                    {part.roman}
                  </div>
                  <div className="text-xs font-semibold text-[#EAE4D7] group-hover:text-[#F5EFE3] truncate">
                    {part.title}
                  </div>
                </div>
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-[#7D889B] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#7D889B] shrink-0" />
                )}
              </button>

              {!isCollapsed && (
                <ul className="mt-1 space-y-0.5">
                  {partSections.map((sec) => {
                    const isActive = sec.id === currentSection.id;
                    return (
                      <li key={sec.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectSection(sec.id)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors flex items-baseline gap-2 ${
                            isActive
                              ? 'bg-[#D4A853]/16 border border-[#D4A853]/40 text-[#F5EFE3] font-medium'
                              : 'border border-transparent text-[#9DA6B5] hover:bg-[#171E2B] hover:text-[#EAE4D7]'
                          }`}
                        >
                          <span
                            className={`font-mono text-[10.5px] tabular-nums shrink-0 ${
                              isActive ? 'text-[#F2D184]' : 'text-[#6E7B90]'
                            }`}
                          >
                            {sec.code}
                          </span>
                          <span className="truncate">
                            {highlightText(sec.shortTitle, searchQuery)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}

        {isSearching && filteredSections.length === 0 && (
          <div className="rounded-md border border-[#222B3A] bg-[#0D1118] px-3 py-4 text-center space-y-2">
            <div className="text-xs text-[#9DA6B5]">
              No manual sections match &ldquo;{searchQuery}&rdquo;.
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-2.5 py-1 text-[11px] font-medium text-[#F2D184] bg-[#D4A853]/12 border border-[#D4A853]/35 rounded hover:bg-[#D4A853]/20 transition-colors"
            >
              Clear Search
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={readingPaneTopRef} className="w-full space-y-5">
      {/* Top Action & Breadcrumb Header */}
      <div className="bg-[#11161F] border border-[#222B3A] rounded-lg px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToChart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5EFE3] bg-[#171E2B] border border-[#2C374A] rounded-md hover:border-[#D4A853]/60 hover:text-[#F2D184] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to {returnTabLabel ? returnTabLabel : 'Chart'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTocOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE4D7] bg-[#171E2B] border border-[#2C374A] rounded-md hover:border-[#D4A853]/60 transition-colors shrink-0"
          >
            <List className="w-3.5 h-3.5 text-[#D4A853]" />
            <span>Contents</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[#8D98AB] min-w-0">
            <BookOpen className="w-4 h-4 text-[#D4A853] shrink-0" />
            <span className="font-mono text-[#D4A853] shrink-0">
              {currentPart.roman}
            </span>
            <span className="text-[#4A5568]">/</span>
            <span className="truncate text-[#CFD6E2]">
              {currentSection.code} {currentSection.shortTitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline text-[11.5px] font-mono text-[#7D889B] tabular-nums">
            {MANUAL_SECTIONS.length} Sections · 100% Offline
          </span>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B0E14] bg-[#D4A853] rounded-md hover:bg-[#E4BB6B] transition-colors"
            title="Download the entire Reference & Predictive Manual as a portable Markdown (.md) file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportSuccess ? 'Exported .md' : 'Export .md'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Contents Drawer (Android / Small Screens) */}
      {mobileTocOpen && (
        <div className="lg:hidden bg-[#11161F] border border-[#2C374A] rounded-lg p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#F2D184]">
              Manual Search &amp; Contents
            </span>
            <button
              type="button"
              onClick={() => setMobileTocOpen(false)}
              className="p-1 text-[#9DA6B5] hover:text-[#F5EFE3]"
              aria-label="Close contents"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7D889B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rules, Vargas, Argala, 1986..."
              className="w-full bg-[#0D1118] border border-[#263144] rounded-md pl-8 pr-8 py-2 text-xs text-[#F5EFE3] placeholder-[#6B778B] focus:outline-none focus:border-[#D4A853]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7D889B] hover:text-[#F5EFE3]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="max-h-[55vh] overflow-y-auto pr-1">
            {renderTocTree()}
          </div>
        </div>
      )}

      {/* Two-Column Arch-Wiki Documentation Body */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Left Sticky Sidebar (Desktop) */}
        <aside
          aria-label="Manual Table of Contents"
          className="hidden lg:flex flex-col w-80 shrink-0 sticky top-20 max-h-[calc(100vh-6.5rem)] bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden"
        >
          {/* Sidebar Search Header */}
          <div className="p-3.5 border-b border-[#1E2634] bg-[#0D1118] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9DA6B5]">
                Reference Manual v1.8
              </span>
              <span className="font-mono text-[10.5px] text-[#7D889B] tabular-nums">
                {searchQuery.trim()
                  ? `${filteredSections.length}/${MANUAL_SECTIONS.length} hits`
                  : `${MANUAL_SECTIONS.length} docs`}
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7D889B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter manual (e.g., D60, DAC, Rashmi)..."
                aria-label="Search manual"
                className="w-full bg-[#11161F] border border-[#263144] rounded-md pl-8 pr-7 py-1.5 text-xs text-[#F5EFE3] placeholder-[#6B778B] focus:outline-none focus:border-[#D4A853]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7D889B] hover:text-[#F5EFE3]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Hierarchical TOC */}
          <nav className="flex-1 overflow-y-auto p-3.5">{renderTocTree()}</nav>
        </aside>

        {/* Right Reading Pane */}
        <article className="flex-1 min-w-0 w-full bg-[#11161F] border border-[#222B3A] rounded-lg overflow-hidden">
          {/* Article Title Banner */}
          <header className="px-5 sm:px-8 py-6 border-b border-[#1E2634] bg-[#0D1118]/80 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#D4A853] tracking-wider">
                {currentPart.roman} · {currentSection.code}
              </span>
              <span className="text-[#4A5568]">·</span>
              <span className="text-[#8D98AB]">{currentPart.title}</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F5EFE3] tracking-wide leading-tight">
              {highlightText(currentSection.title, searchQuery)}
            </h1>

            <p className="text-sm leading-6 text-[#9DA6B5] max-w-[72ch]">
              {highlightText(currentSection.summary, searchQuery)}
            </p>
          </header>

          {/* Article Blocks */}
          <div className="px-5 sm:px-8 py-6 space-y-4">
            {currentSection.blocks.map((block, idx) =>
              renderBlock(block, idx, searchQuery)
            )}
          </div>

          {/* Previous / Next Section Footer */}
          <footer className="px-5 sm:px-8 py-5 border-t border-[#1E2634] bg-[#0D1118]/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {prevSection ? (
              <button
                type="button"
                onClick={() => handleSelectSection(prevSection.id)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md border border-[#222B3A] bg-[#11161F] hover:border-[#D4A853]/50 text-left transition-colors sm:max-w-[48%]"
              >
                <ArrowLeft className="w-4 h-4 text-[#D4A853] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                    Previous
                  </div>
                  <div className="text-xs font-medium text-[#EAE4D7] truncate">
                    {prevSection.code} {prevSection.shortTitle}
                  </div>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextSection ? (
              <button
                type="button"
                onClick={() => handleSelectSection(nextSection.id)}
                className="flex items-center justify-end gap-2.5 px-3.5 py-2.5 rounded-md border border-[#222B3A] bg-[#11161F] hover:border-[#D4A853]/50 text-right transition-colors sm:max-w-[48%] sm:ml-auto"
              >
                <div className="min-w-0">
                  <div className="text-[10.5px] uppercase tracking-wider text-[#7D889B]">
                    Next
                  </div>
                  <div className="text-xs font-medium text-[#EAE4D7] truncate">
                    {nextSection.code} {nextSection.shortTitle}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#D4A853] shrink-0" />
              </button>
            ) : (
              <div />
            )}
          </footer>
        </article>
      </div>
    </div>
  );
};
