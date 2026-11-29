import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { CITIES_DATABASE, CityRecord } from '../data/cities';

interface CitySearchComboboxProps {
  currentLocationName: string;
  onSelectCity: (city: CityRecord) => void;
}

export const CitySearchCombobox: React.FC<CitySearchComboboxProps> = ({
  currentLocationName,
  onSelectCity,
}) => {
  const [query, setQuery] = useState(currentLocationName);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(currentLocationName);
  }, [currentLocationName]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return CITIES_DATABASE.slice(0, 12);
    return CITIES_DATABASE.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.region.toLowerCase().includes(trimmed) ||
        c.country.toLowerCase().includes(trimmed)
    ).slice(0, 12);
  }, [query]);

  const handleSelect = (city: CityRecord) => {
    setQuery(`${city.name}, ${city.country}`);
    setIsOpen(false);
    onSelectCity(city);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor="city-search-input"
        className="block text-xs font-medium text-[#9DA6B5] mb-1.5"
      >
        City Lookup (68 Offline Locations)
      </label>
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#6E7A8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="city-search-input"
          type="text"
          value={query}
          onFocus={() => {
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search Ahmedabad, Delhi, Varanasi, New York..."
          autoComplete="off"
          className="w-full bg-[#0D1118] border border-[#242D3C] rounded-md pl-8 pr-3 py-2 text-sm text-[#EAE4D7] placeholder-[#5D687B] focus:outline-none focus:border-[#D4A853] transition-colors"
        />
      </div>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-40 mt-1 w-full bg-[#131822] border border-[#2C374A] rounded-md shadow-xl max-h-60 overflow-y-auto"
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-[#7E899B]">
              No matching city in offline atlas. Enter coordinates manually below.
            </div>
          ) : (
            filtered.map((city, idx) => (
              <button
                key={city.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(city)}
                className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors border-b border-[#1D2432] last:border-b-0 ${
                  idx === activeIndex
                    ? 'bg-[#D4A853]/15 text-[#F5EFE3]'
                    : 'text-[#C8D0DC] hover:bg-[#1B2230]'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
                  <div className="truncate">
                    <span className="font-medium text-[#EAE4D7]">{city.name}</span>
                    <span className="text-[#7E899B] ml-1.5">
                      {city.region}, {city.country}
                    </span>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-[#8E99AC] shrink-0">
                  UTC{city.utcOffset >= 0 ? `+${city.utcOffset}` : city.utcOffset}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
