import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import type { LocationEndpoint } from '../../types/traffic';
import { PRESET_HUBS } from '../../utils/geo';

interface PlaceSearchInputProps {
  label: string;
  value: string;
  placeholder?: string;
  onSelect: (endpoint: LocationEndpoint) => void;
  onUseCurrentLocation?: () => void;
  showCurrentLocationButton?: boolean;
}

export const PlaceSearchInput: React.FC<PlaceSearchInputProps> = ({
  label,
  value,
  placeholder = 'Search address or hub',
  onSelect,
  onUseCurrentLocation,
  showCurrentLocationButton = false,
}) => {
  const placesLib = useMapsLibrary('places');
  const [queryText, setQueryText] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQueryText(value);
  }, [value]);

  useEffect(() => {
    function handleOutside(ev: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(ev.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = queryText.trim();
    if (!placesLib || !isOpen || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
        });
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, placesLib, queryText]);

  const handleSelectPrediction = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (loc) {
          const text =
            place.displayName ||
            place.formattedAddress ||
            suggestion.placePrediction.text.text;
          setQueryText(text);
          setIsOpen(false);
          sessionTokenRef.current = null;
          setSuggestions([]);
          onSelect({
            label: text,
            coords: { lat: loc.lat(), lng: loc.lng() },
            placeId: place.id,
          });
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    },
    [onSelect]
  );

  const filteredHubs = PRESET_HUBS.filter((hub) => {
    const q = queryText.trim().toLowerCase();
    if (!q) return true;
    return (
      hub.label.toLowerCase().includes(q) ||
      hub.subtitle.toLowerCase().includes(q)
    );
  });

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </label>
        {showCurrentLocationButton && onUseCurrentLocation && (
          <button
            type="button"
            onClick={onUseCurrentLocation}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#06B6D4] hover:underline whitespace-nowrap shrink-0"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            Use GPS
          </button>
        )}
      </div>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={queryText}
          placeholder={placeholder}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQueryText(e.target.value);
            setIsOpen(true);
          }}
          className="w-full pl-9 pr-3 py-2 text-sm rounded-lg glass-input text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />
      </div>

      {isOpen && (
        <div className="absolute z-30 mt-1.5 w-full rounded-xl glass-panel max-h-64 overflow-y-auto">
          {isLoading && (
            <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              Searching locations...
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="py-1 border-b border-slate-100 dark:border-slate-800">
              <div className="px-3 py-1 text-[11px] font-medium text-slate-400">
                Places Suggestions
              </div>
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void handleSelectPrediction(s)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2 text-slate-700 dark:text-slate-200"
                >
                  <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#2563EB] shrink-0" />
                  <span>{s.placePrediction?.text.text}</span>
                </button>
              ))}
            </div>
          )}

          <div className="py-1">
            <div className="px-3 py-1 text-[11px] font-medium text-slate-400">
              Quick Hubs
            </div>
            {filteredHubs.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-500">
                No matching quick hubs.
              </div>
            ) : (
              filteredHubs.map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    setQueryText(hub.label);
                    setIsOpen(false);
                    onSelect({ label: hub.label, coords: hub.coords });
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" />
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-100">
                      {hub.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {hub.subtitle}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
