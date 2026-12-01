import React, { useEffect, useMemo, useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { TranslationDict } from '../../i18n/translations';
import {
  detectCurrentLocation,
  GeoPermissionStatus,
  getBangladeshDivisions,
  getCitiesByCountry,
  getCountryOptions,
  getDistrictsByDivision,
  getGeolocationPermissionStatus,
  getLocalizedCityName,
  getLocalizedCountryName,
  getLocalizedLocationDivision,
  isGeolocationSupported,
  searchBangladeshDistricts,
} from '../../services/locationService';
import { Language, PrayerLocation } from '../../types';

interface LocationPickerModalProps {
  open: boolean;
  t: TranslationDict;
  language: Language;
  currentLocation: PrayerLocation;
  accentHex: string;
  onSelectLocation: (location: PrayerLocation) => void;
  onClose: () => void;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  open,
  t,
  language,
  currentLocation,
  accentHex,
  onSelectLocation,
  onClose,
}) => {
  const countries = useMemo(() => getCountryOptions(), []);
  const bdDivisions = useMemo(() => getBangladeshDivisions(), []);

  const initialCountry = useMemo(() => {
    const exists = countries.some((c) => c.code === currentLocation.countryCode);
    return exists ? currentLocation.countryCode : 'BD';
  }, [countries, currentLocation.countryCode]);

  const initialDivision = useMemo(() => {
    if (
      currentLocation.divisionId &&
      bdDivisions.some((d) => d.id === currentLocation.divisionId)
    ) {
      return currentLocation.divisionId;
    }
    return 'dhaka';
  }, [bdDivisions, currentLocation.divisionId]);

  const [selectedCountry, setSelectedCountry] = useState<string>(initialCountry);
  const [selectedDivision, setSelectedDivision] = useState<string>(initialDivision);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    currentLocation.countryCode === 'BD' ? currentLocation.id : 'bd-dhaka'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoPermStatus, setGeoPermStatus] =
    useState<GeoPermissionStatus>('unknown');

  useEffect(() => {
    if (open) {
      setSelectedCountry(initialCountry);
      setSelectedDivision(initialDivision);
      setSelectedDistrictId(
        currentLocation.countryCode === 'BD' && !currentLocation.isAutoDetected
          ? currentLocation.id
          : getDistrictsByDivision(initialDivision)[0]?.id || 'bd-dhaka'
      );
      setSearchQuery('');
      setGeoError(null);
      void getGeolocationPermissionStatus().then(setGeoPermStatus);
    }
  }, [open, initialCountry, initialDivision, currentLocation]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const divisionDistricts = useMemo(
    () => getDistrictsByDivision(selectedDivision),
    [selectedDivision]
  );

  // Keep district dropdown synchronized when changing Division
  useEffect(() => {
    if (!divisionDistricts.some((d) => d.id === selectedDistrictId)) {
      if (divisionDistricts[0]) {
        setSelectedDistrictId(divisionDistricts[0].id);
      }
    }
  }, [divisionDistricts, selectedDistrictId]);

  const visibleLocations = useMemo(() => {
    if (selectedCountry === 'BD') {
      return searchBangladeshDistricts(searchQuery, selectedDivision);
    }
    const list = getCitiesByCountry(selectedCountry);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.cityEn.toLowerCase().includes(q) ||
        c.cityBn.toLowerCase().includes(q) ||
        c.cityAr.toLowerCase().includes(q)
    );
  }, [selectedCountry, selectedDivision, searchQuery]);

  if (!open) return null;

  const formatDualDistrictLabel = (loc: PrayerLocation): string => {
    if (loc.countryCode !== 'BD') {
      return getLocalizedCityName(loc, language);
    }
    if (language === 'bn') {
      return `${loc.cityBn} (${loc.cityEn})`;
    }
    if (language === 'ar') {
      return `${loc.cityAr} · ${loc.cityEn}`;
    }
    return `${loc.cityEn} · ${loc.cityBn}`;
  };

  const formatDualDivisionLabel = (div: {
    nameEn: string;
    nameBn: string;
    nameAr: string;
  }): string => {
    if (language === 'bn') return `${div.nameBn} (${div.nameEn})`;
    if (language === 'ar') return `${div.nameAr} · ${div.nameEn}`;
    return `${div.nameEn} · ${div.nameBn}`;
  };

  const handleApplyDropdownDistrict = () => {
    const found = divisionDistricts.find((d) => d.id === selectedDistrictId);
    if (found) {
      onSelectLocation(found);
      onClose();
    }
  };

  const handleDetectLocation = async () => {
    setGeoError(null);
    setDetecting(true);
    const res = await detectCurrentLocation();
    setDetecting(false);
    void getGeolocationPermissionStatus().then(setGeoPermStatus);

    if (res.ok && res.location) {
      onSelectLocation(res.location);
      onClose();
      return;
    }

    const reason = res.errorReason || 'unavailable';
    setGeoError(t.prayer.geoErrors[reason]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 dark:border-slate-800">
          <div>
            <h2
              id="location-picker-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              {t.prayer.locationModalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {t.prayer.locationModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* GPS Detect Action */}
          <div className="rounded-2xl border border-[#C89B3C]/30 bg-slate-50/80 p-3.5 dark:bg-slate-950/60">
            <div className="flex items-center justify-between gap-2 pb-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{t.prayer.geoPermissionStatus[geoPermStatus]}</span>
              <span className="font-mono-num">
                {currentLocation.isAutoDetected
                  ? t.prayer.coordinatesGpsLabel
                  : t.prayer.coordinatesManualLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={detecting || !isGeolocationSupported()}
              style={{ backgroundColor: accentHex }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LocateFixed
                className={`h-4 w-4 shrink-0 ${detecting ? 'animate-spin' : ''}`}
              />
              <span>
                {detecting ? t.prayer.detectingLocation : t.prayer.detectLocation}
              </span>
            </button>

            {geoError && (
              <p className="mt-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                {geoError}
              </p>
            )}
          </div>

          {/* Country Selector */}
          <div>
            <label
              htmlFor="prayer-country-select"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {t.prayer.countryLabel}
            </label>
            <select
              id="prayer-country-select"
              value={selectedCountry}
              onChange={(e) => {
                setSelectedCountry(e.target.value);
                setSearchQuery('');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {language === 'bn'
                    ? country.nameBn
                    : language === 'ar'
                    ? country.nameAr
                    : country.nameEn}
                </option>
              ))}
            </select>
          </div>

          {/* Dependent Division -> District Dropdowns for Bangladesh (8 Divisions / 64 Districts) */}
          {selectedCountry === 'BD' && (
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prayer-division-select"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {t.prayer.divisionLabel}
                  </label>
                  <select
                    id="prayer-division-select"
                    value={selectedDivision}
                    onChange={(e) => {
                      setSelectedDivision(e.target.value);
                      setSearchQuery('');
                    }}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {bdDivisions.map((div) => (
                      <option key={div.id} value={div.id}>
                        {formatDualDivisionLabel(div)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prayer-district-select"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {t.prayer.districtLabel} ({divisionDistricts.length})
                  </label>
                  <select
                    id="prayer-district-select"
                    value={selectedDistrictId}
                    onChange={(e) => setSelectedDistrictId(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {divisionDistricts.map((dist) => (
                      <option key={dist.id} value={dist.id}>
                        {formatDualDistrictLabel(dist)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyDropdownDistrict}
                style={{ borderColor: accentHex, color: accentHex }}
                className="min-h-[42px] w-full rounded-xl border bg-white px-4 py-2 text-xs font-semibold transition-colors hover:bg-emerald-50/50 dark:bg-slate-900 dark:hover:bg-emerald-950/30"
              >
                {t.prayer.useSelectedDistrict}
              </button>
            </div>
          )}

          {/* District / City Search */}
          <div>
            <label
              htmlFor="prayer-city-search"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {selectedCountry === 'BD'
                ? t.prayer.districtLabel
                : t.prayer.cityLabel}
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="prayer-city-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  selectedCountry === 'BD'
                    ? t.prayer.searchDistrictPlaceholder
                    : t.prayer.searchCityPlaceholder
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pe-3 ps-9 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Clickable Location List */}
          <div className="space-y-2 pb-2">
            {visibleLocations.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.common.noResults}
              </p>
            ) : (
              visibleLocations.map((loc) => {
                const isSelected =
                  !currentLocation.isAutoDetected && currentLocation.id === loc.id;
                const divisionName = getLocalizedLocationDivision(loc, language);
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(loc);
                      onClose();
                    }}
                    style={isSelected ? { borderColor: accentHex } : undefined}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-start transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/35'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatDualDistrictLabel(loc)}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {divisionName
                          ? `${divisionName} · ${getLocalizedCountryName(loc, language)}`
                          : `${getLocalizedCountryName(loc, language)} · ${loc.timezone}`}{' '}
                        ·{' '}
                        <span className="font-mono-num">
                          {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                        </span>
                      </p>
                    </div>
                    <MapPin
                      className="h-4 w-4 shrink-0"
                      style={{ color: isSelected ? accentHex : '#94a3b8' }}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
