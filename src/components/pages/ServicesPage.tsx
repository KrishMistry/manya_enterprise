import React, { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { ServiceType } from '../../types';
import { SERVICES_DATA } from '../../data/companyData';
import { PAGE_HEADER_IMAGES, SERVICE_IMAGES } from '../../data/mediaAssets';
import { getDirectWhatsAppUrl } from '../../utils/inquiryMailer';

interface ServicesPageProps {
  onOpenInquiry: (service?: ServiceType) => void;
}

type FilterKey = 'all' | 'engineering' | 'chemicals' | 'operations';

const FILTERS: Array<{ id: FilterKey; label: string }> = [
  { id: 'all', label: 'All Solutions' },
  { id: 'engineering', label: 'Plant & Equipment' },
  { id: 'chemicals', label: 'Chemicals & Bio-Culture' },
  { id: 'operations', label: 'Operations & Manpower' },
];

const SERVICE_GROUP: Record<string, FilterKey> = {
  'etp-plant-setup': 'engineering',
  'chlorination-plant-supply': 'engineering',
  'air-diffuser-system': 'engineering',
  'etp-chemical-supply': 'chemicals',
  'bectofine-bio-culture': 'chemicals',
  'labor-supply': 'operations',
};

export const ServicesPage: React.FC<ServicesPageProps> = ({ onOpenInquiry }) => {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const visibleServices =
    activeFilter === 'all'
      ? SERVICES_DATA
      : SERVICES_DATA.filter((s) => SERVICE_GROUP[s.id] === activeFilter);

  return (
    <div className="page-enter">
      {/* Header */}
      <section className="bg-[#0B2545] text-white py-12 lg:py-16 border-b-[3px] border-[#1565C0]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-[13px] font-semibold text-[#7DD3FC]">
                Products &amp; Services
              </div>
              <h1 className="text-[32px] sm:text-[42px] font-bold text-white leading-tight max-w-3xl">
                Effluent Treatment Systems, Chemicals &amp; Plant Support
              </h1>
              <p className="text-[16px] text-[#CBD5E1] leading-relaxed max-w-2xl">
                Structured B2B supply covering turnkey ETP plant setup, specialty chemical
                formulations, Bectofine bio-culture, disinfection skids, aeration diffusers,
                and trained operational manpower.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="w-full aspect-[16/9] border-2 border-[#1B4B85] bg-[#071930] overflow-hidden">
                <img
                  src={PAGE_HEADER_IMAGES.services}
                  alt="Stainless steel chemical dosing and chlorination skid with flanged piping manifolds"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-[#EEF4FC] border-b border-[#D2DCE8]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter products and services"
          >
            {FILTERS.map((filter) => {
              const isActive = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`px-4 py-2 text-[13px] font-semibold rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1565C0] text-white border-[#1565C0]'
                      : 'bg-white text-[#1E3A5F] border-[#B8C7D9] hover:border-[#1565C0] hover:text-[#1565C0]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product & Service Catalog */}
      <section className="bg-white py-12 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 divide-y divide-[#D8DEE6]">
          {visibleServices.map((service, idx) => {
            const photo = SERVICE_IMAGES[service.id] || service.image;
            const imageOnRight = idx % 2 === 1;
            const group = SERVICE_GROUP[service.id];
            const accentText =
              group === 'chemicals'
                ? 'text-[#0D7A5F]'
                : group === 'operations'
                ? 'text-[#B45309]'
                : 'text-[#1565C0]';
            const btnBg =
              group === 'chemicals'
                ? 'bg-[#0D7A5F] hover:bg-[#0A624C]'
                : group === 'operations'
                ? 'bg-[#B45309] hover:bg-[#92400E]'
                : 'bg-[#1565C0] hover:bg-[#0F4C99]';
            return (
              <article
                key={service.id}
                className="py-12 first:pt-2 last:pb-2 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
              >
                <div
                  className={`lg:col-span-5 ${
                    imageOnRight ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <div className="w-full aspect-[4/3] bg-[#E8EFF7] border border-[#D2DCE8] overflow-hidden">
                    <img
                      src={photo}
                      alt={service.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <div
                  className={`lg:col-span-7 space-y-5 ${
                    imageOnRight ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className={`text-[12px] font-semibold ${accentText}`}>
                      <span className="font-mono tabular-nums">{service.number}</span>
                      <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                      <span>{service.category}</span>
                    </div>
                    <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0B2545] leading-snug">
                      {service.title}
                    </h2>
                  </div>

                  <p className="text-[15px] leading-[1.7] text-[#475569]">
                    {service.fullDescription}
                  </p>

                  <div className="space-y-2.5 pt-1">
                    <h3 className="text-[13px] font-semibold text-[#0B2545]">
                      Key Scope &amp; Specifications
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[14px] text-[#334155]">
                      {service.features.map((feat) => (
                        <li
                          key={feat}
                          className="pb-2 border-b border-[#DCE9F9] leading-snug"
                        >
                          {feat}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-[13px] text-[#64748B]">
                    <span className="font-semibold text-[#0B2545]">Applications: </span>
                    {service.applications}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenInquiry(service.inquiryServiceValue)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white ${btnBg} rounded-[2px] transition-colors cursor-pointer whitespace-nowrap`}
                    >
                      <span>Request Quotation</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <a
                      href={getDirectWhatsAppUrl(service.title)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-[#0D7A5F] bg-[#EDF7F4] hover:bg-[#D3ECE4] border border-[#9AD2C1] rounded-[2px] transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp Inquiry</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
