import React from 'react';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { PageType, ServiceType } from '../../types';
import { CLIENTS_DATA, COMPANY_DETAILS, SERVICES_DATA } from '../../data/companyData';
import { HERO_IMAGE, SERVICE_IMAGES } from '../../data/mediaAssets';
import { getDirectWhatsAppUrl } from '../../utils/inquiryMailer';
import { FieldGallery } from '../FieldGallery';

interface HomePageProps {
  onNavigate: (page: PageType) => void;
  onOpenInquiry: (service?: ServiceType) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenInquiry }) => {
  return (
    <div className="page-enter">
      {/* 1. Hero Section — Rich Navy Corporate Split */}
      <section className="bg-[#0B2545] text-white border-b border-[#1565C0]/40">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Editorial Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-[13px] font-medium text-[#7DD3FC] tracking-[0.01em]">
                Vadodara, Gujarat · GSTIN{' '}
                <span className="font-mono text-white tabular-nums">
                  {COMPANY_DETAILS.gstin}
                </span>
              </div>

              <h1 className="text-[34px] sm:text-[44px] lg:text-[50px] font-bold text-white leading-[1.12] tracking-[-0.03em]">
                Industrial Effluent Treatment &amp; Environmental Solutions.
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-[1.65] text-[#CBD5E1] max-w-xl">
                Manya Enterprise delivers ETP plant setup, specialty treatment chemicals,
                Bectofine bio-culture, chlorination systems, air diffuser systems, and
                trained operations manpower for manufacturing facilities across Gujarat
                and India.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenInquiry('ETP Plant Setup')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-[14px] font-semibold text-white bg-[#1565C0] hover:bg-[#1E74D4] rounded-[2px] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <span>Request a Quotation</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center gap-1.5 py-2 px-1 text-[14px] font-semibold text-[#E2E8F0] hover:text-[#7DD3FC] border-b border-white/40 hover:border-[#7DD3FC] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <span>View Products &amp; Services</span>
                </button>
              </div>
            </div>

            {/* Real Industrial Facility Photography */}
            <div className="lg:col-span-6 flex">
              <div className="w-full border-2 border-[#1B4B85] bg-[#071930] overflow-hidden min-h-[260px] lg:min-h-[420px]">
                <img
                  src={HERO_IMAGE}
                  alt="Industrial effluent treatment plant aeration basins and stainless steel piping manifolds"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Full-width ice-blue factual corporate strip */}
        <div className="bg-[#EEF4FC] border-t-[3px] border-[#0D7A5F]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-[13px]">
              <div>
                <dt className="text-[#475569] font-medium">Headquarters</dt>
                <dd className="font-bold text-[#0B2545] mt-0.5">
                  Umaraya, Padra, Vadodara
                </dd>
              </div>
              <div>
                <dt className="text-[#475569] font-medium">Primary Contact</dt>
                <dd className="font-bold text-[#0B2545] mt-0.5">
                  {COMPANY_DETAILS.contactPerson}
                </dd>
              </div>
              <div>
                <dt className="text-[#475569] font-medium">Sales Inquiries</dt>
                <dd className="font-bold text-[#1565C0] mt-0.5 truncate">
                  <a
                    href={`mailto:${COMPANY_DETAILS.salesEmail}`}
                    className="hover:text-[#0F4C99] transition-colors"
                  >
                    {COMPANY_DETAILS.salesEmail}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[#475569] font-medium">Direct Telephone</dt>
                <dd className="font-mono font-bold text-[#0D7A5F] mt-0.5 tabular-nums">
                  <a
                    href={`tel:${COMPANY_DETAILS.phones[0].raw}`}
                    className="hover:text-[#0A624C] transition-colors"
                  >
                    {COMPANY_DETAILS.phones[0].display}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 2. Company Overview — Soft Environmental Mint-Slate Tint */}
      <section className="bg-[#EDF7F4] border-b border-[#CBE4DB] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-3.5 bg-white border border-[#CBE4DB] px-4 py-2.5 rounded-[2px]">
                <img
                  src="./public/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png"
                  alt="Manya Enterprise official logo"
                  className="h-12 w-auto object-contain shrink-0"
                />
                <div className="border-l border-[#D2DCE8] pl-3.5">
                  <div className="font-display text-[15px] font-bold tracking-[0.05em] text-[#0B2545] leading-tight">
                    MANYA <span className="text-[#1565C0]">ENTERPRISE</span>
                  </div>
                  <div className="text-[12px] text-[#0D7A5F] font-medium mt-0.5">
                    About the Company
                  </div>
                </div>
              </div>
              <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0B2545] leading-tight">
                Dependable Supply &amp; Execution for Industrial Water Treatment
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-5 text-[15px] sm:text-[16px] leading-[1.7] text-[#334155]">
              <p>
                Based in Padra, Vadodara — within Gujarat&apos;s established chemical and
                manufacturing corridor — Manya Enterprise supports industrial plants with
                practical effluent treatment engineering, consistent chemical supply,
                specialized biological cultures, disinfection hardware, and trained
                operations manpower.
              </p>
              <p>
                Our focus is straightforward: clear technical specifications, timely
                dispatch, dependable on-site coordination, and long-term support that
                helps corporate and manufacturing facilities keep their treatment plants
                operating reliably.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0D7A5F] hover:text-[#0A624C] transition-colors cursor-pointer"
                >
                  <span>Read more about Manya Enterprise</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Products & Services */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#D2DCE8]">
            <div className="space-y-2 max-w-2xl">
              <div className="text-[13px] font-semibold text-[#1565C0]">
                Products &amp; Services
              </div>
              <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0B2545] leading-tight">
                Core Industrial Capabilities
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1565C0] hover:text-[#0F4C99] transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
            >
              <span>Full specifications</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-12">
            {SERVICES_DATA.map((service) => {
              const photo = SERVICE_IMAGES[service.id] || service.image;
              const isBioOrChem =
                service.id === 'etp-chemical-supply' ||
                service.id === 'bectofine-bio-culture';
              const isOps = service.id === 'labor-supply';
              const accentTop = isBioOrChem
                ? 'border-t-[#0D7A5F]'
                : isOps
                ? 'border-t-[#B45309]'
                : 'border-t-[#1565C0]';
              const accentText = isBioOrChem
                ? 'text-[#0D7A5F]'
                : isOps
                ? 'text-[#B45309]'
                : 'text-[#1565C0]';

              return (
                <article
                  key={service.id}
                  className={`group flex flex-col border-t-[3px] ${accentTop} border-b border-b-[#D2DCE8] pt-4 pb-6`}
                >
                  <div className="w-full aspect-[4/3] bg-[#E8EFF7] border border-[#D2DCE8] overflow-hidden mb-5">
                    <img
                      src={photo}
                      alt={service.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className={`text-[12px] font-semibold mb-1.5 ${accentText}`}>
                    <span className="font-mono tabular-nums">{service.number}</span>
                    <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                    <span>{service.category}</span>
                  </div>

                  <h3 className="text-[20px] font-bold text-[#0B2545] leading-snug mb-2">
                    {service.title}
                  </h3>

                  <p className="text-[14px] leading-[1.65] text-[#475569] flex-1 mb-5">
                    {service.shortDescription}
                  </p>

                  <div className="flex items-center justify-between gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenInquiry(service.inquiryServiceValue)}
                      className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${accentText} hover:text-[#0B2545] transition-colors cursor-pointer`}
                    >
                      <span>Request Quote</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('services')}
                      className="text-[13px] text-[#64748B] hover:text-[#0B2545] transition-colors cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Field Installations & Equipment Gallery (real uploaded photos + video) */}
      <FieldGallery
        surface="grey"
        onInquire={(service) => onOpenInquiry(service)}
      />

      {/* 5. Industries & Reference Client List */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-[13px] font-semibold text-[#1565C0]">
                Industries &amp; Clients
              </div>
              <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0B2545] leading-tight">
                Serving Chemical, Dairy &amp; Manufacturing Sectors
              </h2>
              <p className="text-[15px] leading-[1.65] text-[#475569]">
                Manya Enterprise supplies products and plant support services to
                recognized organizations operating across chemical, dyestuff,
                agrochemical, dairy, biotech, and general manufacturing industries.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1565C0] hover:text-[#0F4C99] transition-colors cursor-pointer"
                >
                  <span>View industries served</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 border-t-[3px] border-[#1565C0] bg-[#F2F6FB]/60 px-5 sm:px-6">
              {CLIENTS_DATA.map((client) => (
                <div
                  key={client.id}
                  className="py-4 border-b border-[#D2DCE8] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-6"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-[12px] font-semibold text-[#1565C0] tabular-nums w-6 shrink-0">
                      {client.number}
                    </span>
                    <span className="text-[16px] font-semibold text-[#0B2545]">
                      {client.name}
                    </span>
                  </div>
                  <span className="text-[13px] text-[#475569] sm:text-right pl-10 sm:pl-0">
                    {client.sector}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Business Inquiry Call to Action */}
      <section className="bg-[#1565C0] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <h2 className="text-[26px] sm:text-[32px] font-bold text-white leading-tight">
                Request Specifications or a Commercial Quotation
              </h2>
              <p className="text-[15px] text-[#DCE9F9] leading-relaxed">
                Speak directly with {COMPANY_DETAILS.contactPerson} or send your plant
                capacity, chemical requirement, or equipment inquiry to our sales desk.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-semibold text-[#0B2545] bg-white hover:bg-[#EEF4FC] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Go to Contact Page</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={getDirectWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-[14px] font-semibold text-white bg-[#0D7A5F] hover:bg-[#0A624C] rounded-[2px] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`tel:${COMPANY_DETAILS.phones[0].raw}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-[14px] font-mono font-medium text-white border border-white/50 hover:border-white hover:bg-white/10 rounded-[2px] transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-4 h-4" />
                <span>{COMPANY_DETAILS.phones[0].display}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
