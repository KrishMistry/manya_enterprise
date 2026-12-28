import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PageType, ServiceType } from '../../types';
import { CLIENTS_DATA, INDUSTRIES_DATA } from '../../data/companyData';
import { PAGE_HEADER_IMAGES } from '../../data/mediaAssets';
import { FieldGallery } from '../FieldGallery';

interface IndustriesPageProps {
  onNavigate: (page: PageType) => void;
  onOpenInquiry: (service?: ServiceType) => void;
}

export const IndustriesPage: React.FC<IndustriesPageProps> = ({
  onNavigate,
  onOpenInquiry,
}) => {
  return (
    <div className="page-enter">
      {/* Header */}
      <section className="bg-[#0B2545] text-white py-12 lg:py-16 border-b-[3px] border-[#1565C0]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-[13px] font-semibold text-[#7DD3FC]">
                Industries We Serve
              </div>
              <h1 className="text-[32px] sm:text-[42px] font-bold text-white leading-tight max-w-3xl">
                Supporting Core Manufacturing &amp; Process Sectors
              </h1>
              <p className="text-[16px] text-[#CBD5E1] leading-relaxed max-w-2xl">
                Tailored chemical supply, equipment sourcing, and effluent treatment support
                across chemical, dyestuff, dairy, agrochemical, and engineering enterprises.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="w-full aspect-[16/9] border-2 border-[#1B4B85] bg-[#071930] overflow-hidden">
                <img
                  src={PAGE_HEADER_IMAGES.industries}
                  alt="Elevated view of an industrial manufacturing complex with clarifier tanks and storage silos"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industries Matrix */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="border-t-[3px] border-[#1565C0]">
            {INDUSTRIES_DATA.map((industry, idx) => {
              const numColor =
                idx % 2 === 0 ? 'text-[#1565C0]' : 'text-[#0D7A5F]';
              return (
                <div
                  key={industry.id}
                  className="py-10 border-b border-[#D2DCE8] grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
                >
                  <div className="lg:col-span-4 space-y-1.5">
                    <div
                      className={`font-mono text-[12px] font-semibold tabular-nums ${numColor}`}
                    >
                      {industry.number}
                    </div>
                    <h2 className="text-[22px] font-bold text-[#0B2545] leading-snug">
                      {industry.name}
                    </h2>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-[15px] leading-[1.65] text-[#475569]">
                      {industry.description}
                    </p>
                    <div className="text-[13px] text-[#334155]">
                      <span className="font-semibold text-[#0B2545]">
                        Primary Solutions:{' '}
                      </span>
                      {industry.relevantSolutions.join(' · ')}
                    </div>
                  </div>

                  <div className="lg:col-span-3 space-y-2 lg:text-right">
                    <div className="text-[12px] text-[#64748B]">Reference Clients</div>
                    <div className="text-[14px] font-semibold text-[#0B2545]">
                      {industry.clientReferences.join(', ')}
                    </div>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenInquiry('ETP Plant Setup')}
                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1565C0] hover:text-[#0F4C99] transition-colors cursor-pointer"
                      >
                        <span>Discuss requirements</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Authentic Field Documentation Gallery */}
      <FieldGallery
        surface="grey"
        heading="On-Site Equipment & Treated Effluent Documentation"
        onInquire={(service) => onOpenInquiry(service)}
      />

      {/* Verified Client Reference Roster Table */}
      <section className="bg-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <div className="text-[13px] font-semibold text-[#0D7A5F]">
                Client Roster
              </div>
              <h2 className="text-[28px] sm:text-[32px] font-bold text-[#0B2545]">
                Organizations Served
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
            >
              <span>Inquire for Your Facility</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto border border-[#D2DCE8]">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead className="bg-[#0B2545] text-white text-[13px]">
                <tr>
                  <th className="py-3.5 px-5 font-semibold w-20">No.</th>
                  <th className="py-3.5 px-5 font-semibold">Organization</th>
                  <th className="py-3.5 px-5 font-semibold">Industry Sector</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D2DCE8]">
                {CLIENTS_DATA.map((client, idx) => (
                  <tr
                    key={client.id}
                    className={`${
                      idx % 2 === 1 ? 'bg-[#F2F6FB]/70' : 'bg-white'
                    } hover:bg-[#EEF4FC] transition-colors`}
                  >
                    <td className="py-4 px-5 font-mono text-[13px] font-semibold text-[#1565C0] tabular-nums">
                      {client.number}
                    </td>
                    <td className="py-4 px-5 font-semibold text-[#0B2545]">
                      {client.name}
                    </td>
                    <td className="py-4 px-5 text-[#475569]">{client.sector}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
