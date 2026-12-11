'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Loader2, MapPin, Search, Navigation, CheckCircle2, X, LocateFixed, AlertCircle } from 'lucide-react';
import { calculateDistanceKm, SHOP_COORDINATES } from '@/lib/deliveryRates';
import {
  searchCoimbatoreLocalities,
  COIMBATORE_MASTER_AREAS,
  type CoimbatoreSearchResult,
} from '@/lib/coimbatoreAreas';

const LOCAL_RADIUS_KM = 25;
const LOCAL_VIEWBOX = '76.67,11.27,77.22,10.82';

export interface LocationData {
  lat: number;
  lng: number;
  displayName: string;
  precision: 'area' | 'map-search' | 'gps';
  accuracyMeters?: number;
  houseNumber?: string;
  road?: string;
  suburb?: string;
  neighbourhood?: string;
  landmark?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

interface AddressSearchProps {
  onLocationSelect: (location: LocationData) => void;
  onLocationSearchChange: () => void;
  /** Red highlight when checkout validation finds no delivery location yet */
  errorMessage?: string;
  shake?: boolean;
}

const POPULAR_QUICK_CHIPS = [
  'RS Puram',
  'Gandhipuram',
  'Saibaba Colony',
  'Peelamedu',
  'Saravanampatti',
  'Vadavalli',
  'Thudiyalur',
  'Koundampalayam',
  'Singanallur',
  'Kovaipudur',
];

const PRECISION_NOTE: Record<LocationData['precision'], string> = {
  area: 'Area pin · delivery charge calculated. Add your door no. & street below.',
  'map-search': 'Map address · please check it matches your house.',
  gps: 'Live GPS location',
};

export default function AddressSearch({
  onLocationSelect,
  onLocationSearchChange,
  errorMessage,
  shake = false,
}: AddressSearchProps) {
  const [query, setQuery] = useState('');
  const [localResults, setLocalResults] = useState<CoimbatoreSearchResult[]>([]);
  const [osmResults, setOsmResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [selectedPrecision, setSelectedPrecision] = useState<LocationData['precision'] | null>(null);
  const [selectedAccuracy, setSelectedAccuracy] = useState<number | null>(null);
  const [hasSelectedAddress, setHasSelectedAddress] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Instant Local Coimbatore Search (0 ms latency)
  useEffect(() => {
    if (hasSelectedAddress) {
      setLocalResults([]);
      return;
    }

    if (query.trim().length >= 2) {
      const matches = searchCoimbatoreLocalities(query);
      setLocalResults(matches);
    } else {
      setLocalResults([]);
    }
  }, [query, hasSelectedAddress]);

  // Live OpenStreetMap search for specific door/building/street numbers
  useEffect(() => {
    if (hasSelectedAddress || query.trim().length < 3) {
      setOsmResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          format: 'json',
          addressdetails: '1',
          countrycodes: 'in',
          limit: '8',
          viewbox: LOCAL_VIEWBOX,
          bounded: '1',
          q: `${query}, Coimbatore`,
        });
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params}`,
          {
            signal: controller.signal,
            headers: { 'Accept-Language': 'en' },
          }
        );
        if (response.ok) {
          const text = await response.text();
          let results = [];
          try {
            results = text && text.trim() ? JSON.parse(text) : [];
          } catch {
            results = [];
          }
          if (Array.isArray(results)) {
            const filtered = results.filter((item: any) => {
              const lat = Number(item.lat);
              const lng = Number(item.lon);
              const address = item.address || {};
              const state = String(address.state || '').toLowerCase();
              const distance = calculateDistanceKm(
                SHOP_COORDINATES.lat,
                SHOP_COORDINATES.lng,
                lat,
                lng
              );
              return (
                Number.isFinite(lat) &&
                Number.isFinite(lng) &&
                state.includes('tamil nadu') &&
                distance <= LOCAL_RADIUS_KM
              );
            });
            setOsmResults(filtered);
          }
        }
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.warn('Live address search skipped:', error);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, hasSelectedAddress]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectMasterArea = (result: CoimbatoreSearchResult) => {
    const location: LocationData = {
      lat: result.lat,
      lng: result.lng,
      displayName: result.displayName,
      precision: 'area',
      road: result.subArea || '',
      suburb: result.areaName,
      neighbourhood: result.subArea || result.areaName,
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: result.pincode,
    };
    setHasSelectedAddress(true);
    setSelectedPrecision('area');
    setSelectedAccuracy(null);
    setQuery(result.title + ', Coimbatore');
    setLocalResults([]);
    setOsmResults([]);
    setIsFocused(false);
    onLocationSelect(location);
  };

  const resolveLiveLocation = async (position: GeolocationPosition) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    const accuracyMeters = position.coords.accuracy;
    const distance = calculateDistanceKm(SHOP_COORDINATES.lat, SHOP_COORDINATES.lng, lat, lng);

    if (!Number.isFinite(accuracyMeters) || accuracyMeters > 150) {
      setLocationError(`Your device reports GPS accuracy of ±${Math.round(accuracyMeters)} m. Move outdoors and retry, or choose a street/building map result.`);
      setIsLocating(false);
      return;
    }

    if (!Number.isFinite(distance) || distance > LOCAL_RADIUS_KM) {
      setLocationError('Live location is outside the Coimbatore delivery area. Search for a supported destination instead.');
      setIsLocating(false);
      return;
    }

    try {
      const params = new URLSearchParams({
        format: 'jsonv2',
        lat: String(lat),
        lon: String(lng),
        zoom: '18',
        addressdetails: '1',
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { 'Accept-Language': 'en' },
      });
      if (!response.ok) throw new Error('Could not resolve the live address.');

      const result = await response.json();
      const address = result.address || {};
      const resolvedState = String(address.state || '').toLowerCase();
      const resolvedDistrict = String(address.county || address.state_district || address.city_district || '').toLowerCase();
      if ((resolvedState && !resolvedState.includes('tamil nadu')) || (resolvedDistrict && !resolvedDistrict.includes('coimbatore'))) {
        setLocationError('Live location is not in Coimbatore. Search for a supported destination instead.');
        return;
      }

      const location: LocationData = {
        lat,
        lng,
        displayName: result.display_name || 'Current Coimbatore location',
        precision: 'gps',
        accuracyMeters: Math.round(accuracyMeters),
        houseNumber: address.house_number || address.building || address.house || '',
        road: address.road || address.street || address.pedestrian || '',
        suburb: address.suburb || address.neighbourhood || address.residential || '',
        neighbourhood: address.neighbourhood || address.suburb || '',
        landmark: address.amenity || address.building || '',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: address.postcode ? String(address.postcode).replace(/\D/g, '').slice(0, 6) : '',
      };
      setHasSelectedAddress(true);
      setSelectedPrecision('gps');
      setSelectedAccuracy(Math.round(accuracyMeters));
      setQuery(location.displayName);
      setLocalResults([]);
      setOsmResults([]);
      setIsFocused(false);
      onLocationSelect(location);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Could not resolve the live address. Please search for your area.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleUseLiveLocation = () => {
    setLocationError('');
    if (!navigator.geolocation) {
      setLocationError('Live location is not available in this browser. Search for your Coimbatore area.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => { void resolveLiveLocation(position); },
      (error) => {
        setIsLocating(false);
        setLocationError(error.code === error.PERMISSION_DENIED
          ? 'Allow location access in your browser, or search for your Coimbatore area.'
          : 'Could not get your live location. Please try again or search for your area.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const selectOsmAddress = (result: any) => {
    const address = result.address || {};
    const resultType = String(result.addresstype || result.type || '').toLowerCase();
    const isAreaResult = ['borough', 'city', 'city_district', 'county', 'district', 'municipality', 'neighbourhood', 'quarter', 'postcode', 'state', 'suburb', 'town', 'village'].includes(resultType);
    const location: LocationData = {
      lat: Number(result.lat),
      lng: Number(result.lon),
      displayName: result.display_name,
      precision: isAreaResult ? 'area' : 'map-search',
      road: address.road || address.street || address.pedestrian || '',
      suburb: address.suburb || address.neighbourhood || address.residential || '',
      landmark: address.amenity || address.building || '',
      city: address.city || address.town || address.village || address.municipality || 'Coimbatore',
      state: address.state || 'Tamil Nadu',
      pincode: address.postcode || '',
    };
    setHasSelectedAddress(true);
    setSelectedPrecision(location.precision);
    setSelectedAccuracy(null);
    setQuery(result.display_name);
    setLocalResults([]);
    setOsmResults([]);
    setIsFocused(false);
    onLocationSelect(location);
  };

  const handleChipClick = (areaName: string) => {
    setHasSelectedAddress(false);
    setSelectedPrecision(null);
    setSelectedAccuracy(null);
    setQuery(areaName);
    onLocationSearchChange();
    setIsFocused(true);
  };

  const hasSuggestions = localResults.length > 0 || osmResults.length > 0;
  const showNoResults = isFocused && !hasSelectedAddress && !loading && !hasSuggestions && query.trim().length >= 3;

  const resetSearch = () => {
    setHasSelectedAddress(false);
    setSelectedPrecision(null);
    setSelectedAccuracy(null);
    setQuery('');
    setLocationError('');
    onLocationSearchChange();
    setIsFocused(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const hasError = Boolean(errorMessage) && !hasSelectedAddress;

  return (
    <div
      ref={wrapperRef}
      className={`relative rounded-2xl border p-3 transition-colors sm:p-4 ${
        hasError ? `border-red-500 bg-red-50/60${shake ? ' field-shake' : ''}` : 'border-[#656B4F]/20 bg-[#F9FBF7]'
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <label htmlFor="address-search" className="block text-sm font-black text-[#1A1E16]">
            Find your delivery location
          </label>
          <p className="mt-0.5 text-xs font-medium text-[#5A6355]">Search your area, street or PIN code — or use GPS</p>
        </div>
        <span className="hidden shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 sm:inline-block">
          Coimbatore · 25 km
        </span>
      </div>

      {hasSelectedAddress ? (
        /* Selected location card */
        <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-white p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-bold leading-snug text-[#1A1E16]">{query}</p>
            <p className="mt-0.5 text-xs font-medium text-emerald-800">
              {selectedPrecision === 'gps' && selectedAccuracy !== null
                ? `Live GPS location · accuracy ±${selectedAccuracy} m`
                : selectedPrecision
                  ? PRECISION_NOTE[selectedPrecision]
                  : 'Location selected'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetSearch}
            className="shrink-0 rounded-lg border border-[#656B4F]/25 px-3 py-1.5 text-xs font-black text-[#50563D] transition-colors hover:bg-[#EAF0E5]"
          >
            Change
          </button>
        </div>
      ) : (
        <>
          {/* Search input + suggestions dropdown */}
          <div className="relative">
            <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${hasError ? 'text-red-500' : 'text-[#656B4F]'}`} />
            <input
              ref={inputRef}
              id="address-search"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={query}
              onFocus={() => setIsFocused(true)}
              onChange={(event) => {
                setHasSelectedAddress(false);
                setSelectedPrecision(null);
                setSelectedAccuracy(null);
                setQuery(event.target.value);
                onLocationSearchChange();
                setIsFocused(true);
              }}
              placeholder="e.g. RS Puram, Gandhipuram, 641002"
              autoComplete="off"
              aria-invalid={hasError}
              className={`w-full rounded-xl border bg-white py-3 pl-10 pr-10 text-base font-semibold text-[#1A1E16] outline-none placeholder:font-medium placeholder:text-[#8A9285] focus:ring-2 sm:text-sm ${
                hasError ? 'border-red-500 focus:ring-red-200' : 'border-[#4F534C]/25 focus:border-[#656B4F] focus:ring-[#656B4F]/30'
              }`}
            />
            {loading ? (
              <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#656B4F]" />
            ) : query ? (
              <button
                type="button"
                onClick={resetSearch}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8A9285] hover:bg-stone-100 hover:text-[#1A1E16]"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}

            {isFocused && (hasSuggestions || showNoResults) && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 flex max-h-80 flex-col divide-y divide-stone-100 overflow-y-auto rounded-xl border border-[#4F534C]/20 bg-white shadow-2xl">
                {osmResults.length > 0 && (
                  <div className="order-1">
                    <p className="bg-stone-50 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-stone-500">Street & building matches</p>
                    {osmResults.map((item, index) => (
                      <button
                        key={`${item.place_id}-${index}`}
                        type="button"
                        onClick={() => selectOsmAddress(item)}
                        className="flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-[#F4F8F0]"
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8A9285]" />
                        <span className="line-clamp-2 text-sm font-medium leading-snug text-[#1A1E16]">{item.display_name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {localResults.length > 0 && (
                  <div className="order-2">
                    <p className="bg-[#F3FBEE] px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#50563D]">Coimbatore areas</p>
                    {localResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectMasterArea(item)}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[#F4F8F0]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0 text-[#656B4F]" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-[#1A1E16]">{item.title}</span>
                            <span className="block truncate text-xs text-[#61665D]">{item.subtitle}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-xs font-black text-[#50563D]">₹{item.deliveryFee}</span>
                          <span className="block text-[10px] font-semibold text-stone-400">~{item.distanceKm} km</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {showNoResults && (
                  <p className="px-3.5 py-3 text-xs font-semibold text-[#5A6355]">
                    No matches yet. Try a nearby area name or your 6-digit PIN code.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* GPS option */}
          <button
            type="button"
            onClick={handleUseLiveLocation}
            disabled={isLocating}
            className="mt-2 flex w-full items-center gap-3 rounded-xl border border-[#656B4F]/20 bg-white px-3 py-2.5 text-left transition-colors hover:bg-[#F4F8F0] disabled:cursor-wait disabled:opacity-70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF0E5] text-[#50563D]">
              {isLocating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-black text-[#50563D]">{isLocating ? 'Finding your location...' : 'Use my current location'}</span>
              <span className="block text-[11px] font-medium text-[#5A6355]">Uses your phone GPS for the most accurate delivery charge</span>
            </span>
          </button>
          {locationError && (
            <p role="alert" className="mt-2 flex items-start gap-1 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
              {locationError}
            </p>
          )}

          {/* Popular areas: one swipeable row on phones, wrapped on larger screens */}
          {!query && (
            <div className="mt-3">
              <p className="mb-1.5 text-[11px] font-bold text-[#5A6355]">Popular areas</p>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                {POPULAR_QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChipClick(chip)}
                    className="shrink-0 rounded-full border border-[#656B4F]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#50563D] transition-colors hover:bg-[#EAF0E5] active:scale-95"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {hasError && (
        <p role="alert" className="mt-2 flex items-start gap-1 text-xs font-semibold text-red-600">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
          {errorMessage}
        </p>
      )}

      <p className="mt-3 flex items-center gap-1.5 border-t border-[#656B4F]/10 pt-2.5 text-[11px] font-medium text-[#5A6355]">
        <Navigation className="h-3 w-3 shrink-0 text-[#656B4F]" />
        Bike delivery from Koundampalayam · ₹10/km (min ₹40, max ₹250) · Free over ₹2999
      </p>
    </div>
  );
}
