import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { FEATURED_SITE_VIDEO, GALLERY_MEDIA_DATA } from '../data/companyData';
import { ServiceType } from '../types';

interface FieldGalleryProps {
  onInquire: (service: ServiceType) => void;
  heading?: string;
  description?: string;
  surface?: 'white' | 'grey';
}

export const FieldGallery: React.FC<FieldGalleryProps> = ({
  onInquire,
  heading = 'Field Installations & Supplied Hardware',
  description = 'Photographic documentation of effluent treatment aeration grids, flanged chemical ejectors, concrete anchor assemblies, treated water samples, and live basin aeration from active industrial sites.',
  surface = 'grey',
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hoveredRef = useRef(false);
  const touchRef = useRef(false);
  const exactScrollRef = useRef(0);
  const lastTsRef = useRef(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = GALLERY_MEDIA_DATA;
  const doubledItems = [...items, ...items];

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const speedPxPerSec = 36;

    const tick = (ts: number) => {
      if (lastTsRef.current === 0) lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;

      if (!hoveredRef.current && !touchRef.current && lightboxIndex === null) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          exactScrollRef.current += speedPxPerSec * dt;
          if (exactScrollRef.current >= halfWidth) {
            exactScrollRef.current -= halfWidth;
          }
          viewport.scrollLeft = exactScrollRef.current;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastTsRef.current = 0;
    };
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, items.length]);

  const stepScroll = (direction: -1 | 1) => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const halfWidth = track.scrollWidth / 2;
    let next = viewport.scrollLeft + direction * 340;
    if (halfWidth > 0) {
      if (next < 0) next += halfWidth;
      if (next >= halfWidth) next -= halfWidth;
    }
    exactScrollRef.current = next;
    viewport.scrollTo({ left: next, behavior: 'smooth' });
  };

  const activeItem = lightboxIndex !== null ? items[lightboxIndex] : null;
  const sectionBg = surface === 'grey' ? 'bg-[#F2F6FB]' : 'bg-white';

  return (
    <section
      className={`${sectionBg} border-y border-[#D2DCE8] py-16 lg:py-24`}
      aria-label="Field Documentation and Equipment Gallery"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
        {/* Top split: Editorial copy + Live Aeration Video */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          <div className="lg:col-span-6 space-y-4">
            <div className="text-[13px] font-semibold text-[#1565C0]">
              Field Documentation · {items.length} Photographs &amp; Operational Video
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0B2545] leading-tight">
              {heading}
            </h2>
            <p className="text-[15px] sm:text-[16px] leading-relaxed text-[#475569] max-w-xl">
              {description}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => stepScroll(-1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-[#0B2545] bg-white hover:bg-[#1565C0] hover:text-white border border-[#B8C7D9] hover:border-[#1565C0] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                aria-label="Scroll gallery previous"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => stepScroll(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-[#0B2545] bg-white hover:bg-[#1565C0] hover:text-white border border-[#B8C7D9] hover:border-[#1565C0] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                aria-label="Scroll gallery next"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-[13px] text-[#64748B] sm:ml-2">
                Hover to pause · Select any photo to enlarge
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-[#0B2545] border-2 border-[#1565C0]/30 aspect-video overflow-hidden">
              <video
                className="w-full h-full object-cover block"
                src={FEATURED_SITE_VIDEO.src}
                poster={FEATURED_SITE_VIDEO.poster}
                controls
                playsInline
                muted
                loop
                preload="metadata"
              >
                Your browser does not support video playback.
              </video>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-4 text-[13px] text-[#64748B]">
              <span className="font-semibold text-[#0B2545]">
                {FEATURED_SITE_VIDEO.title}
              </span>
              <span className="text-[#0D7A5F] font-medium">{FEATURED_SITE_VIDEO.category}</span>
            </div>
          </div>
        </div>

        {/* Continuous Horizontal Auto-Scrolling Gallery */}
        <div
          ref={viewportRef}
          className="field-gallery-viewport"
          tabIndex={0}
          aria-label="Field photography strip"
          onMouseEnter={() => {
            hoveredRef.current = true;
          }}
          onMouseLeave={() => {
            hoveredRef.current = false;
            if (viewportRef.current) exactScrollRef.current = viewportRef.current.scrollLeft;
          }}
          onFocus={() => {
            hoveredRef.current = true;
          }}
          onBlur={() => {
            hoveredRef.current = false;
            if (viewportRef.current) exactScrollRef.current = viewportRef.current.scrollLeft;
          }}
          onTouchStart={() => {
            touchRef.current = true;
          }}
          onTouchEnd={() => {
            window.setTimeout(() => {
              touchRef.current = false;
              if (viewportRef.current)
                exactScrollRef.current = viewportRef.current.scrollLeft;
            }, 900);
          }}
        >
          <div ref={trackRef} className="field-gallery-track">
            {doubledItems.map((item, idx) => {
              const realIdx = idx % items.length;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(realIdx)}
                  className="group text-left w-[290px] sm:w-[320px] shrink-0 bg-white border border-[#D2DCE8] border-t-2 border-t-[#1565C0]/60 hover:border-[#1565C0] hover:border-t-[#1565C0] transition-colors duration-200 cursor-pointer flex flex-col"
                >
                  <div
                    className={`relative w-full h-[215px] overflow-hidden ${
                      item.fit === 'contain' ? 'bg-[#081526]' : 'bg-[#E8EFF7]'
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
                        item.fit === 'contain' ? 'object-contain p-2' : 'object-cover'
                      }`}
                    />
                    <span
                      className="absolute bottom-2.5 right-2.5 w-8 h-8 bg-[#1565C0] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                      aria-hidden="true"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col gap-1">
                    <div className="text-[12px] font-medium text-[#0D7A5F]">{item.category}</div>
                    <div className="text-[15px] font-semibold text-[#0B2545] leading-snug group-hover:text-[#1565C0] transition-colors">
                      {item.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {activeItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#071426]/92 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <div className="relative w-full max-w-4xl bg-white border border-[#C2CBD6] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2545] border-b-2 border-[#1565C0] text-white">
              <div className="text-[13px] font-mono tabular-nums text-[#BAE6FD]">
                {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
                {String(items.length).padStart(2, '0')} · {activeItem.category}
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="w-8 h-8 inline-flex items-center justify-center text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#081526] h-[52vh] sm:h-[60vh] flex items-center justify-center">
              <img
                src={activeItem.src}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex - 1 + items.length) % items.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#1565C0]/90 hover:bg-[#1565C0] text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % items.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#1565C0]/90 hover:bg-[#1565C0] text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-[18px] font-bold text-[#0B2545]">
                  {activeItem.title}
                </h3>
                <p className="text-[14px] text-[#475569]">{activeItem.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const srv = activeItem.inquiryServiceValue;
                  setLightboxIndex(null);
                  onInquire(srv);
                }}
                className="px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Inquire About This Item
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
