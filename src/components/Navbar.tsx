import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageType } from '../types';

interface NavbarProps {
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
  onOpenInquiry: () => void;
}

const NAV_ITEMS: Array<{ id: PageType; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Products & Services' },
  { id: 'industries', label: 'Industries' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  onOpenInquiry,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageType) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#D2DCE8]">
      <div className="h-[3px] w-full bg-[#1565C0]" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 h-16 lg:h-[70px] flex items-center justify-between gap-8">
        {/* Zone 1: Corporate logo and single-line wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-offset-4"
        >
          <img
            src="./public/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png"
            alt="Manya Enterprise logo"
            className="h-10 lg:h-11 w-auto object-contain shrink-0"
          />
          <span className="font-display text-[17px] lg:text-[19px] font-bold tracking-[0.06em] text-[#0B2545]">
            MANYA <span className="text-[#1565C0]">ENTERPRISE</span>
          </span>
        </button>

        {/* Zone 2: Primary navigation */}
        <nav
          className="hidden lg:flex items-center gap-7"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'text-[#1565C0] font-semibold'
                    : 'text-[#334155] hover:text-[#1565C0]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#1565C0]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenInquiry}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-[13px] font-semibold tracking-[0.01em] text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Request Quote
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-[#0B2545] hover:bg-[#EEF4FC] rounded-[2px] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#D2DCE8]">
          <nav
            className="max-w-7xl mx-auto px-5 py-4 flex flex-col divide-y divide-[#E8EFF7]"
            aria-label="Mobile Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`py-3.5 text-left text-[15px] font-medium transition-colors cursor-pointer ${
                    active ? 'text-[#1565C0] font-semibold' : 'text-[#334155]'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenInquiry();
                }}
                className="w-full py-3 px-4 text-center text-[14px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] transition-colors cursor-pointer"
              >
                Request Quote
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
