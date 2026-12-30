'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import {
  Search,
  MapPin,
  ChevronDown,
  ChevronRight,
  Mic,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  HERO_TRUST_BADGES,
  HERO_SEARCH_TYPEWRITER_EXAMPLES,
  HERO_CITIES_BY_STATE,
  isHeroCitySelected,
  filterCitiesByState,
  type PopularSearchItem,
} from '@/lib/homeHeroConstants';
import { useUserLocationState } from '@/hooks/useUserCoords';
import { useCyclingPhrase } from '@/hooks/useCyclingPhrase';
import { SITE_NAME } from '@/lib/siteSeo';
import { isNewYearHeroActive } from '@/lib/newYearHero';
import NewYearHeroDecor from '@/components/home/NewYearHeroDecor';

type HomeHeroProps = {
  variant: 'mobile' | 'desktop';
  manualQuery: string;
  onQueryChange: (value: string) => void;
  onSearch: (query?: string) => void;
  onVoiceSearch?: () => void;
  voiceActive?: boolean;
  searchHint?: boolean;
  popularSearches?: PopularSearchItem[];
  belowSectionTabs?: boolean;
};

function useNewYearHeroActive() {
  const [active, setActive] = useState(() => isNewYearHeroActive());

  useEffect(() => {
    const sync = () => setActive(isNewYearHeroActive());
    sync();
    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return active;
}

function SearchInputHint() {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-0 z-50 mb-1.5 pl-9 pr-14 animate-in fade-in slide-in-from-bottom-1 duration-200"
    >
      <div className="relative">
        <p className="whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-amber-900 shadow-sm">
          Enter your search term here
        </p>
        <span
          aria-hidden
          className="absolute left-5 top-full -mt-px block border-x-[7px] border-t-[7px] border-x-transparent border-t-amber-300"
        />
        <span
          aria-hidden
          className="absolute left-[21px] top-full block border-x-[6px] border-t-[6px] border-x-transparent border-t-amber-50"
        />
      </div>
    </div>
  );
}

function HeroSearchQueryInput({
  inputRef,
  value,
  onChange,
  onEnter,
  disabled,
  compact,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const { phrase } = useCyclingPhrase(HERO_SEARCH_TYPEWRITER_EXAMPLES);
  const [shownPhrase, setShownPhrase] = useState(phrase);
  const [hintPhase, setHintPhase] = useState<'in' | 'out'>('in');
  const showHint = !value && !disabled;
  const textSize = compact ? 'text-[12px]' : 'text-[13px]';

  useEffect(() => {
    if (phrase === shownPhrase) return;
    setHintPhase('out');
    const timer = window.setTimeout(() => {
      setShownPhrase(phrase);
      setHintPhase('in');
    }, 220);
    return () => window.clearTimeout(timer);
  }, [phrase, shownPhrase]);

  return (
    <div className="relative min-w-0 flex-1">
      <input
        ref={inputRef}
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !disabled && onEnter()}
        placeholder=""
        aria-label="Search for local businesses and services"
        className={`min-w-0 w-full border-none bg-transparent ${textSize} text-[#334155] focus:ring-0 disabled:opacity-50`}
      />
      {showHint ? (
        <span className={`hero-search-hint pointer-events-none absolute inset-y-0 left-0 flex max-w-full items-center ${textSize}`} aria-hidden>
          <span className={`hero-search-hint-text truncate ${hintPhase === 'out' ? 'is-leaving' : 'is-entering'}`}>
            {shownPhrase}
          </span>
        </span>
      ) : null}
    </div>
  );
}

function normalizeLocationPart(value: string): string {
  return value.trim().toLowerCase();
}

function HeroAiSearchBadge({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/?tab=ai"
      className={`relative inline-flex shrink-0 overflow-hidden items-center rounded-md border border-slate-200 bg-white font-semibold transition-colors hover:border-slate-300 ${
        compact ? 'gap-0.5 px-1.5 py-0.5 text-[10px]' : 'gap-1 px-2 py-1 text-[11px]'
      }`}
    >
      <span className="relative flex items-center gap-1">
        <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <span className="absolute inset-y-0 w-[38%] animate-ai-search-badge-shine bg-gradient-to-r from-transparent via-white/90 to-transparent" />
        </span>
        <Sparkles
          size={compact ? 11 : 12}
          strokeWidth={2.25}
          className="relative z-[1] shrink-0 text-fuchsia-500"
        />
        <span className="relative z-[1] bg-[length:200%_auto] animate-ai-fab-gradient bg-gradient-to-r from-amber-500 via-fuchsia-500 to-cyan-500 bg-clip-text text-transparent">
          AI Search
        </span>
      </span>
    </Link>
  );
}

function HeroLocationField({ compact = false }: { compact?: boolean }) {
  const {
    effectiveSearchLocation,
    isLocating,
    isResolvingCity,
    requestLocation,
    setSearchLocation,
    userState,
  } = useUserLocationState();
  const [open, setOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [mounted, setMounted] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredCityGroups = useMemo(
    () => filterCitiesByState(HERO_CITIES_BY_STATE, citySearch),
    [citySearch]
  );

  const visibleCityCount = useMemo(
    () => filteredCityGroups.reduce((count, group) => count + group.cities.length, 0),
    [filteredCityGroups]
  );

  const isPending = isLocating || isResolvingCity;
  const showRetry = !effectiveSearchLocation && !isPending;

  const displayLabel = useMemo(() => {
    if (isPending) return 'Detecting…';
    if (!effectiveSearchLocation) return 'Near you';

    const location = effectiveSearchLocation.trim();
    if (location.includes(',')) return location;

    if (userState && normalizeLocationPart(userState) !== normalizeLocationPart(location)) {
      return `${location}, ${userState}`;
    }

    return location;
  }, [effectiveSearchLocation, isPending, userState]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setCitySearch('');
      return;
    }

    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const updateDropdownPosition = () => {
    const el = rootRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const viewportPadding = 12;
    const preferredWidth = compact ? Math.max(rect.width, 240) : Math.max(260, Math.min(300, rect.width + 40));
    const maxWidth = window.innerWidth - viewportPadding * 2;
    const width = Math.min(preferredWidth, maxWidth);
    let left = rect.left;

    if (left + width > window.innerWidth - viewportPadding) {
      left = window.innerWidth - viewportPadding - width;
    }
    left = Math.max(viewportPadding, left);

    setDropdownStyle({
      position: 'fixed',
      top: rect.bottom + 8,
      left,
      width,
      zIndex: 10000,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;

    updateDropdownPosition();

    const onScrollOrResize = () => updateDropdownPosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, compact]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-hero-location-dropdown]')) return;
      setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const handleUseMyLocation = () => {
    setSearchLocation(null);
    requestLocation();
    setOpen(false);
  };

  const handlePickCity = (city: string, state: string) => {
    setSearchLocation(`${city}, ${state}`);
    setOpen(false);
  };

  const dropdown = open ? (
    <div
      data-hero-location-dropdown
      role="listbox"
      aria-label="Choose location"
      style={dropdownStyle}
      className="overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
    >
      <div className="border-b border-slate-100 px-2.5 py-2">
        <div className="flex items-center gap-1.5">
          <Search size={13} className="shrink-0 text-slate-400" strokeWidth={2} />
          <input
            ref={searchInputRef}
            type="search"
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
            placeholder="Search city or state"
            className="min-w-0 flex-1 border-none bg-transparent py-0.5 text-[13px] text-slate-700 placeholder:text-slate-400 focus:ring-0"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleUseMyLocation}
        className="flex w-full items-center gap-1.5 border-b border-slate-100 px-2.5 py-2 text-left text-[12px] font-medium text-[#2563eb] transition-colors hover:bg-slate-50"
      >
        <MapPin size={12} strokeWidth={2.25} />
        Use current location
      </button>

      <ul className="max-h-[min(15rem,42vh)] overflow-y-auto py-1">
        {filteredCityGroups.length === 0 ? (
          <li className="px-2.5 py-5 text-center text-[12px] text-slate-400">No matches</li>
        ) : (
          filteredCityGroups.map((group) => (
            <li key={group.state}>
              <p className="sticky top-0 bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-400 backdrop-blur-sm">
                {group.state}
                {citySearch.trim() ? (
                  <span className="ml-1 font-normal text-slate-300">({group.cities.length})</span>
                ) : null}
              </p>
              <ul>
                {group.cities.map((city) => {
                  const selected = isHeroCitySelected(effectiveSearchLocation, city);
                  return (
                    <li key={`${group.state}-${city}`}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handlePickCity(city, group.state)}
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                          selected
                            ? 'bg-[#2563eb]/[0.06] font-medium text-[#2563eb]'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="min-w-0 truncate">{city}</span>
                        {selected ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563eb]" aria-hidden />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))
        )}
      </ul>

      {citySearch.trim() ? (
        <p className="border-t border-slate-100 px-2.5 py-1.5 text-[10px] text-slate-400">
          {visibleCityCount} result{visibleCityCount === 1 ? '' : 's'}
        </p>
      ) : null}
    </div>
  ) : null;

  return (
    <div ref={rootRef} className={`relative z-20 min-w-0 ${compact ? 'flex-1' : ''}`}>
      <div className={`flex items-center gap-1 ${compact ? 'w-full' : ''}`}>
        <MapPin
          size={compact ? 15 : 14}
          className="shrink-0 text-[#2563eb]"
          strokeWidth={2.25}
        />
        <span
          className={`min-w-0 flex-1 truncate font-medium text-[#1e293b] ${
            compact ? 'text-[12px]' : 'text-[13px]'
          } ${showRetry ? 'text-[#64748b]' : ''}`}
          title={displayLabel}
        >
          {displayLabel}
        </span>
        {showRetry ? (
          <button
            type="button"
            onClick={requestLocation}
            className={`inline-flex shrink-0 items-center gap-0.5 rounded font-medium text-[#2563eb] transition-colors hover:bg-[#2563eb]/10 ${
              compact ? 'px-1 py-0.5 text-[10px]' : 'px-1.5 py-0.5 text-[11px]'
            }`}
          >
            <RefreshCw size={compact ? 11 : 12} strokeWidth={2.25} />
            Retry
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label="Change search location"
            className={`inline-flex shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#2563eb] ${
              compact ? 'h-6 w-6' : 'h-7 w-7'
            } ${open ? 'bg-slate-100 text-[#2563eb]' : ''}`}
          >
            <ChevronDown
              size={compact ? 14 : 13}
              className={`transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {mounted && dropdown ? createPortal(dropdown, document.body) : null}
    </div>
  );
}

export default function HomeHero({
  variant,
  manualQuery,
  onQueryChange,
  onSearch,
  onVoiceSearch,
  voiceActive = false,
  searchHint = false,
  popularSearches = [],
  belowSectionTabs = false,
}: HomeHeroProps) {
  const isDesktop = variant === 'desktop';
  const searchInputRef = useRef<HTMLInputElement>(null);
  const newYear = useNewYearHeroActive();

  useEffect(() => {
    if (!searchHint) return;
    searchInputRef.current?.focus({ preventScroll: true });
  }, [searchHint]);

  return (
    <section
      className={`home-hero relative overflow-visible ${
        newYear
          ? 'home-hero--ny'
          : 'bg-gradient-to-b from-white via-[#f5f9ff] to-[#e8f2fc]'
      } ${isDesktop ? 'hidden lg:block' : 'lg:hidden'} ${isDesktop ? 'pb-10' : 'pb-6'}`}
    >
      {newYear ? <NewYearHeroDecor /> : null}
      <div
        className={`pointer-events-none absolute right-0 z-[1] ${
          isDesktop
            ? `${belowSectionTabs ? 'top-[calc(var(--home-tabs-height,4.75rem)+6rem)]' : newYear ? 'top-24' : 'top-28'} bottom-0 w-[min(50%,540px)]`
            : `${belowSectionTabs ? 'top-[calc(var(--home-tabs-height,4.75rem)+4.75rem)]' : newYear ? 'top-[4.75rem]' : 'top-[6.5rem]'} bottom-48 w-[min(44vw,188px)]`
        }`}
        aria-hidden
      >
        <div
          className={`relative h-full w-full ${isDesktop ? 'origin-bottom-right scale-[1.06]' : 'pb-3'}`}
        >
          <Image
            src="/hero-new.png"
            alt="FinderB app showing nearby local businesses"
            fill
            className="object-contain object-right object-bottom"
            sizes={isDesktop ? '(min-width: 1024px) 52vw, 44vw' : '44vw'}
            priority
          />
        </div>
      </div>

      <div
        className={`relative z-[2] ${
          isDesktop
            ? `mx-auto max-w-7xl px-8 pb-2 ${belowSectionTabs ? 'pt-[calc(var(--home-tabs-height,4.75rem)+5.75rem)]' : newYear ? 'pt-24' : 'pt-28'}`
            : belowSectionTabs
              ? 'pt-[calc(var(--home-tabs-height,4.75rem)+4.5rem)]'
              : newYear
                ? 'pt-[4.75rem]'
                : 'pt-[6.5rem]'
        }`}
      >
        <div className={isDesktop ? 'relative max-w-2xl' : 'pl-4 pr-1'}>
          <div className={isDesktop ? '' : 'max-w-[62%]'}>
            {newYear ? (
              <p className={`ny-hero-greeting ${isDesktop ? 'ny-hero-greeting--desktop' : ''}`}>
                <span className="ny-hero-greeting-spark" aria-hidden>
                  ✦
                </span>
                <span className="ny-hero-greeting-text">Happy New Year 2027</span>
                <span className="ny-hero-greeting-spark" aria-hidden>
                  ✦
                </span>
              </p>
            ) : null}
            {isDesktop ? (
              <h1 className="text-left text-[36px] font-extrabold leading-tight tracking-tight text-[#0f172a]">
                <span className="sr-only">{`${SITE_NAME}. `}</span>
                Find trusted{' '}
                <span className="text-[#2563eb]">businesses near you</span>
              </h1>
            ) : (
              <h1 className="text-left text-[20px] font-extrabold leading-[1.15] tracking-tight">
                <span className="sr-only">{`${SITE_NAME}. `}</span>
                <span className="block whitespace-nowrap text-[#0f172a]">
                  Find trusted businesses
                </span>
                <span className="mt-0.5 block text-[#2563eb]">near you</span>
              </h1>
            )}
            <p
              className={`text-left text-[#64748b] ${
                isDesktop ? 'mt-1.5 text-base leading-snug' : 'mt-1 text-[12px] leading-snug'
              }`}
            >
              {isDesktop ? (
                'Search millions of listings across India'
              ) : (
                <>
                  <span className="block">Search millions of listings</span>
                  <span className="block">across India</span>
                </>
              )}
            </p>

            {isDesktop && (
              <div className="home-hero-trust mt-3">
                {HERO_TRUST_BADGES.map(({ title, subtitle, icon: Icon }) => (
                  <div key={title} className="home-hero-trust-item">
                    <span className="home-hero-trust-icon">
                      <Icon size={15} strokeWidth={2.4} />
                    </span>
                    <span className="home-hero-trust-copy">
                      <span className="home-hero-trust-title">{title}</span>
                      <span className="home-hero-trust-sub">{subtitle}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={`${isDesktop ? 'mt-4 max-w-4xl' : 'mt-3 px-4'} relative z-30`}>
          {isDesktop ? (
            <div className="home-search-card relative z-30 flex items-stretch overflow-visible rounded-2xl border border-[#d5dee8] bg-white focus-within:border-[#b7c6d6]">
              <div
                className={`relative flex min-w-0 flex-[2] items-center gap-2 border-r border-gray-100 px-3.5 py-2.5 transition-colors ${
                  searchHint ? 'rounded-l-xl bg-amber-50/60 ring-2 ring-inset ring-amber-300' : ''
                }`}
              >
                {searchHint ? <SearchInputHint /> : null}
                <Search size={18} className="shrink-0 text-[#94a3b8]" strokeWidth={2} />
                <HeroSearchQueryInput
                  inputRef={searchInputRef}
                  value={manualQuery}
                  disabled={voiceActive}
                  onChange={onQueryChange}
                  onEnter={() => onSearch()}
                />
                <HeroAiSearchBadge />
                <button
                  type="button"
                  disabled={voiceActive}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onVoiceSearch?.();
                  }}
                  aria-label="Start voice search"
                  className={`shrink-0 touch-manipulation rounded-lg p-1 transition-all disabled:opacity-40 ${
                    voiceActive
                      ? 'bg-red-500 text-white animate-pulse'
                      : 'text-[#94a3b8] hover:bg-slate-50 hover:text-[#2563eb]'
                  }`}
                >
                  <Mic size={17} strokeWidth={2} className={voiceActive ? 'animate-bounce' : ''} />
                </button>
              </div>
              <div className="relative z-30 flex min-w-0 flex-[0.9] items-center overflow-visible border-r border-gray-100 px-3.5 py-2.5">
                <HeroLocationField />
              </div>
              <button
                type="button"
                onClick={() => onSearch()}
                className="home-search-submit flex shrink-0 items-center justify-center gap-1.5 rounded-r-2xl bg-[#2563eb] px-5 text-sm font-semibold text-white hover:bg-[#1d4ed8]"
              >
                <Search size={17} strokeWidth={2.5} />
                Search
              </button>
            </div>
          ) : (
            <div className="home-search-card relative z-30 overflow-visible rounded-2xl border border-[#d5dee8] bg-white text-left focus-within:border-[#b7c6d6]">
              <div
                className={`relative flex items-center gap-2 border-b border-gray-100 px-3.5 py-3 transition-colors ${
                  searchHint ? 'rounded-t-2xl bg-amber-50/60 ring-2 ring-inset ring-amber-300' : ''
                }`}
              >
                {searchHint ? <SearchInputHint /> : null}
                <Search size={18} className="shrink-0 text-[#94a3b8]" strokeWidth={2} />
                <HeroSearchQueryInput
                  inputRef={searchInputRef}
                  value={manualQuery}
                  disabled={voiceActive}
                  onChange={onQueryChange}
                  onEnter={() => onSearch()}
                  compact
                />
                <HeroAiSearchBadge compact />
                <button
                  type="button"
                  disabled={voiceActive}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onVoiceSearch?.();
                  }}
                  aria-label="Start voice search"
                  className={`shrink-0 touch-manipulation rounded-lg p-1 transition-all disabled:opacity-40 ${
                    voiceActive
                      ? 'bg-red-500 text-white animate-pulse'
                      : 'text-[#94a3b8] hover:bg-slate-50 hover:text-[#2563eb]'
                  }`}
                >
                  <Mic size={18} strokeWidth={2} className={voiceActive ? 'animate-bounce' : ''} />
                </button>
              </div>

              <div className="border-b border-gray-100 px-3.5 py-2.5">
                <HeroLocationField compact />
              </div>

              <button
                type="button"
                onClick={() => onSearch()}
                className="home-search-submit flex w-full items-center justify-center gap-2 rounded-b-2xl bg-[#2563eb] py-3.5 text-[15px] font-semibold text-white active:bg-[#1d4ed8]"
              >
                <Search size={18} strokeWidth={2.5} />
                Search
              </button>
            </div>
          )}
        </div>

        {!isDesktop && (
          <div className="mt-5 px-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#0f172a]">Popular Searches</h2>
              <button
                type="button"
                onClick={() => onSearch()}
                className="flex items-center gap-0.5 text-[13px] font-semibold text-[#2563eb]"
              >
                View All
                <ChevronRight size={16} strokeWidth={2.25} />
              </button>
            </div>
            <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-0.5">
              {popularSearches.map(({ term, icon: Icon, iconColor, href }) => {
                const pillClassName =
                  'flex shrink-0 items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#334155] shadow-[0_1px_3px_rgba(0,0,0,0.06)]';

                const pillContent = (
                  <>
                    <Icon size={13} className={`shrink-0 ${iconColor}`} strokeWidth={2} />
                    {term}
                  </>
                );

                if (href) {
                  return (
                    <Link key={term} href={href} className={pillClassName}>
                      {pillContent}
                    </Link>
                  );
                }

                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onSearch(term)}
                    className={pillClassName}
                  >
                    {pillContent}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}