'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

interface ResponsiveSlidePaginatedGridProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Number of grid columns on laptop/desktop (>= lg). */
  desktopCols?: 3 | 4;
  /** Number of items shown per page in the laptop/desktop grid. */
  desktopPageSize?: number;
  /** Width + shrink/snap classes for cards inside the mobile/tablet slide track (< lg). */
  mobileSlideClassName?: string;
  /** Controlled page number (1-indexed) for laptop/desktop grid pagination. */
  page?: number;
  onPageChange?: (nextPage: number) => void;
  /** Optional external ref for scrolling the mobile/tablet slide container from a parent header. */
  mobileScrollRef?: React.RefObject<HTMLDivElement>;
  /** Whether to show inline Prev/Next slide buttons with mobile dots (useful when parent header has no arrows). */
  showMobileNav?: boolean;
  /** Optional label for pagination summary, e.g. 'packs' or 'recipes'. */
  itemLabel?: string;
  /** Optional custom className on the desktop grid container. */
  desktopGridClassName?: string;
  /** Enable automatic horizontal sliding across pages/slides (pauses cleanly on hover/touch). */
  autoSlide?: boolean;
  /** Auto-slide interval in milliseconds. */
  autoSlideIntervalMs?: number;
  /** Optional loading state and skeleton card renderer. */
  loading?: boolean;
  skeletonCount?: number;
  renderSkeleton?: (idx: number) => React.ReactNode;
  emptyState?: React.ReactNode;
}

export default function ResponsiveSlidePaginatedGrid<T>({
  items,
  getKey,
  renderItem,
  desktopCols = 4,
  desktopPageSize = desktopCols,
  mobileSlideClassName = 'w-[215px] xs:w-[235px] sm:w-[250px] shrink-0 snap-start',
  page: controlledPage,
  onPageChange,
  mobileScrollRef,
  showMobileNav = true,
  itemLabel = 'items',
  desktopGridClassName,
  autoSlide = true,
  autoSlideIntervalMs = 4500,
  loading = false,
  skeletonCount = desktopPageSize,
  renderSkeleton,
  emptyState,
}: ResponsiveSlidePaginatedGridProps<T>) {
  const internalScrollRef = useRef<HTMLDivElement>(null);
  const scrollRef = mobileScrollRef || internalScrollRef;

  const [internalPage, setInternalPage] = useState(1);
  const [mobileDotIndex, setMobileDotIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isTouchInteracting, setIsTouchInteracting] = useState(false);
  const [autoTick, setAutoTick] = useState(0);

  const safePageSize = Math.max(1, desktopPageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safePageSize));
  const rawPage = controlledPage !== undefined ? controlledPage : internalPage;
  const activePage = Math.min(Math.max(1, rawPage), totalPages);

  const desktopSlides = useMemo(() => {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += safePageSize) {
      chunks.push(items.slice(i, i + safePageSize));
    }
    return chunks;
  }, [items, safePageSize]);

  const setPage = (next: number) => {
    const clamped = Math.min(Math.max(1, next), totalPages);
    if (onPageChange) {
      onPageChange(clamped);
    } else {
      setInternalPage(clamped);
    }
  };

  const startIndex = (activePage - 1) * safePageSize;
  const dotCount = items.length > 1 ? Math.min(items.length, 6) : 0;

  const isAutoActive =
    autoSlide &&
    !loading &&
    items.length > 1 &&
    !isHovered &&
    !isUserPaused &&
    !isTouchInteracting;

  // Unified auto-slide timer for BOTH mobile/tablet horizontal slider AND laptop/desktop sliding grid pages
  useEffect(() => {
    if (!isAutoActive) return;

    const timer = window.setTimeout(() => {
      const isDesktopViewport = window.innerWidth >= 1024;

      if (isDesktopViewport) {
        if (totalPages > 1) {
          const nextPage = activePage < totalPages ? activePage + 1 : 1;
          if (onPageChange) {
            onPageChange(nextPage);
          } else {
            setInternalPage(nextPage);
          }
        }
      } else {
        const el = scrollRef.current;
        if (el) {
          const maxScroll = el.scrollWidth - el.clientWidth;
          if (maxScroll > 6) {
            if (el.scrollLeft >= maxScroll - 10) {
              el.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
              const step = Math.max(200, Math.round(el.clientWidth * 0.76));
              el.scrollBy({ left: step, behavior: 'smooth' });
            }
          }
        }
      }

      setAutoTick((t) => t + 1);
    }, autoSlideIntervalMs);

    return () => window.clearTimeout(timer);
  }, [
    isAutoActive,
    activePage,
    totalPages,
    autoTick,
    autoSlideIntervalMs,
    onPageChange,
    scrollRef,
  ]);

  const handleMobileScroll = () => {
    const el = scrollRef.current;
    if (!el || dotCount <= 1) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setMobileDotIndex(0);
      return;
    }
    const ratio = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
    setMobileDotIndex(Math.min(dotCount - 1, Math.round(ratio * (dotCount - 1))));
  };

  const scrollMobile = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const step = Math.max(220, Math.round(el.clientWidth * 0.78));
    if (direction === 'right' && el.scrollLeft >= maxScroll - 10) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (direction === 'left' && el.scrollLeft <= 10) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: direction === 'left' ? -step : step, behavior: 'smooth' });
    }
    setAutoTick((t) => t + 1);
  };

  const jumpToMobileDot = (idx: number) => {
    const el = scrollRef.current;
    if (!el || dotCount <= 1) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    el.scrollTo({ left: (idx / (dotCount - 1)) * maxScroll, behavior: 'smooth' });
    setAutoTick((t) => t + 1);
  };

  const resolvedGridCols =
    desktopGridClassName ||
    (desktopCols === 3 ? 'grid-cols-3 gap-4 lg:gap-5' : 'grid-cols-4 gap-3.5 lg:gap-4');

  if (loading && items.length === 0) {
    return (
      <>
        {/* Mobile & Tablet Horizontal Slide Skeleton */}
        <div className="lg:hidden flex gap-3.5 overflow-x-auto pb-2 scrollbar-none scrollbar-hide no-scrollbar">
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <div key={idx} className={mobileSlideClassName}>
              {renderSkeleton ? (
                renderSkeleton(idx)
              ) : (
                <div className="h-56 rounded-2xl bg-stone-100 border border-[#D4DBC9] animate-pulse" />
              )}
            </div>
          ))}
        </div>

        {/* Laptop & Desktop Grid Skeleton */}
        <div className={`hidden lg:grid ${resolvedGridCols}`}>
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <div key={idx}>
              {renderSkeleton ? (
                renderSkeleton(idx)
              ) : (
                <div className="h-56 rounded-2xl bg-stone-100 border border-[#D4DBC9] animate-pulse" />
              )}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (items.length === 0) {
    return <>{emptyState || null}</>;
  }

  return (
    <div
      className="space-y-4"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsTouchInteracting(true)}
      onTouchEnd={() => setIsTouchInteracting(false)}
      onTouchCancel={() => setIsTouchInteracting(false)}
    >
      {/* =================================================================== */}
      {/* MOBILE & TABLET (< lg): Auto & Swipeable Slide Carousel             */}
      {/* =================================================================== */}
      <div className="lg:hidden space-y-2.5">
        <div
          ref={scrollRef}
          onScroll={handleMobileScroll}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none scrollbar-hide no-scrollbar scroll-smooth"
        >
          {items.map((item, idx) => (
            <div key={getKey(item, idx)} className={`${mobileSlideClassName} flex flex-col`}>
              <div className="flex-1 flex flex-col [&>*]:flex-1">{renderItem(item, idx)}</div>
            </div>
          ))}
        </div>

        {/* Mobile Slide Controls Bar (Exact Horizontally Centered Pagination Dots) */}
        {items.length > 1 && (showMobileNav || dotCount > 1) && (
          <div className="relative flex items-center justify-center pt-1 min-h-[28px]">
            <div className="flex items-center justify-center gap-2.5">
              {showMobileNav && (
                <button
                  type="button"
                  onClick={() => scrollMobile('left')}
                  className="w-7 h-7 rounded-full border border-[#D4DBC9] bg-white hover:bg-[#EAF0E5] flex items-center justify-center text-[#1E201D] transition-colors shadow-2xs active:scale-95 cursor-pointer"
                  aria-label="Slide left"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}

              {dotCount > 1 && (
                <div className="flex items-center justify-center gap-1.5" aria-label="Slide indicators">
                  {Array.from({ length: dotCount }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => jumpToMobileDot(idx)}
                      aria-label={`Jump to slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        mobileDotIndex === idx
                          ? 'w-5 bg-[#50563D]'
                          : 'w-2 bg-[#D4DBC9] hover:bg-[#656B4F]/60'
                      }`}
                    />
                  ))}
                </div>
              )}

              {showMobileNav && (
                <button
                  type="button"
                  onClick={() => scrollMobile('right')}
                  className="w-7 h-7 rounded-full border border-[#D4DBC9] bg-white hover:bg-[#EAF0E5] flex items-center justify-center text-[#1E201D] transition-colors shadow-2xs active:scale-95 cursor-pointer"
                  aria-label="Slide right"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {autoSlide && (
              <button
                type="button"
                onClick={() => setIsUserPaused((p) => !p)}
                className="absolute right-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#D4DBC9] bg-white hover:bg-[#EAF0E5] text-[10px] font-bold text-[#50563D] transition-colors cursor-pointer"
                aria-label={isUserPaused ? 'Play auto slide' : 'Pause auto slide'}
              >
                {isUserPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
                <span>{isUserPaused ? 'Paused' : 'Auto'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* LAPTOP & DESKTOP (>= lg): Sliding Grid Pages + Pagination Bar       */}
      {/* =================================================================== */}
      <div className="hidden lg:block space-y-4">
        <div className="overflow-hidden rounded-2xl">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${(activePage - 1) * 100}%)` }}
          >
            {desktopSlides.map((slideItems, slideIdx) => (
              <div key={`desktop-slide-${slideIdx}`} className="w-full shrink-0 px-0.5">
                <div className={`grid ${resolvedGridCols} h-full`}>
                  {slideItems.map((item, idx) => (
                    <div
                      key={getKey(item, slideIdx * safePageSize + idx)}
                      className="flex flex-col [&>*]:flex-1"
                    >
                      {renderItem(item, slideIdx * safePageSize + idx)}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Laptop & Desktop Pagination Bar */}
        {totalPages > 1 && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7ECE0]">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-[#61665D]">
                Showing {startIndex + 1}–{Math.min(startIndex + safePageSize, items.length)} of{' '}
                {items.length} {itemLabel}
              </span>

              {autoSlide && (
                <button
                  type="button"
                  onClick={() => setIsUserPaused((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF0E5]/80 hover:bg-[#EAF0E5] border border-[#D4DBC9] text-[10px] font-black text-[#50563D] transition-colors cursor-pointer"
                  aria-label={isUserPaused ? 'Resume auto slide' : 'Pause auto slide'}
                >
                  {isUserPaused ? (
                    <>
                      <Play className="w-2.5 h-2.5" />
                      <span>Resume Slide</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-2.5 h-2.5" />
                      <span>Auto Slide</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5" role="navigation" aria-label="Pagination">
              <button
                type="button"
                onClick={() => setPage(activePage > 1 ? activePage - 1 : totalPages)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#D4DBC9] text-xs font-bold text-[#1E201D] hover:bg-[#EAF0E5] transition-colors cursor-pointer"
                aria-label="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  aria-current={activePage === num ? 'page' : undefined}
                  className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    activePage === num
                      ? 'bg-[#50563D] text-white shadow-xs'
                      : 'bg-white text-[#4F534C] border border-[#D4DBC9] hover:bg-[#EAF0E5]'
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage(activePage < totalPages ? activePage + 1 : 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#D4DBC9] text-xs font-bold text-[#1E201D] hover:bg-[#EAF0E5] transition-colors cursor-pointer"
                aria-label="Next Page"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
