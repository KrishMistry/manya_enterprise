import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PageType } from '../../types';
import { COMPANY_DETAILS, CORE_VALUES, SERVICES_DATA } from '../../data/companyData';
import { ABOUT_FACILITY_IMAGE, PAGE_HEADER_IMAGES } from '../../data/mediaAssets';

interface AboutPageProps {
  onNavigate: (page: PageType) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="page-enter">
      {/* Page Header */}
      <section className="bg-[#0B2545] text-white py-12 lg:py-16 border-b-[3px] border-[#0D7A5F]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-[13px] font-semibold text-[#7DD3FC]">About Us</div>
              <h1 className="text-[32px] sm:text-[42px] font-bold text-white leading-tight max-w-3xl">
                Industrial Water Treatment Supply Built on Reliability
              </h1>
              <p className="text-[16px] text-[#CBD5E1] leading-relaxed max-w-2xl">
                Manya Enterprise partners with industrial facilities in Vadodara, Gujarat and
                across India for effluent treatment systems, chemicals, and plant support.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="w-full aspect-[16/9] border-2 border-[#1B4B85] bg-[#071930] overflow-hidden">
                <img
                  src={PAGE_HEADER_IMAGES.about}
                  alt="Industrial effluent treatment plant clarifier tanks and control building"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Company Overview & Photo */}
      <section className="bg-white border-b border-[#D8DEE6] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 space-y-5 text-[15px] sm:text-[16px] leading-[1.7] text-[#475569] flex flex-col justify-center">
              <h2 className="text-[26px] sm:text-[32px] font-bold text-[#0B1F3A] leading-tight">
                Focused on Practical ETP Execution &amp; Long-Term Support
              </h2>
              <p>
                Headquartered in Umaraya, Padra (District Vadodara, Gujarat),{' '}
                <strong className="font-semibold text-[#0B1F3A]">
                  {COMPANY_DETAILS.name}
                </strong>{' '}
                provides comprehensive industrial effluent treatment and environmental
                services tailored to manufacturing operations.
              </p>
              <p>
                Led directly by {COMPANY_DETAILS.contactPerson}, the business combines
                equipment supply, treatment chemicals, biological culture solutions
                (Bectofine), aeration diffuser systems, chlorination assemblies, and
                trained manpower under one accountable point of contact.
              </p>
              <p>
                Rather than offering one-size-fits-all packages, we coordinate around each
                facility&apos;s wastewater profile, operating schedule, and discharge
                standards so plant teams receive products and assistance suited to real
                site conditions.
              </p>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full border border-[#D8DEE6] bg-[#EDF0F4] overflow-hidden min-h-[280px]">
                <img
                  src={ABOUT_FACILITY_IMAGE}
                  alt="Plant technicians inspecting industrial piping and treatment valves"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="bg-[#F2F6FB] border-b border-[#D2DCE8] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            <div className="bg-white border border-[#D2DCE8] border-t-[3px] border-t-[#1565C0] p-8 space-y-3">
              <div className="text-[12px] font-semibold text-[#1565C0]">Our Mission</div>
              <h2 className="text-[22px] font-bold text-[#0B2545]">
                Support Consistent Plant Compliance &amp; Uptime
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#475569]">
                To supply dependable effluent treatment plant hardware, quality chemicals,
                bio-culture formulations, and trained facility manpower with transparent
                pricing, responsive service, and practical technical support.
              </p>
            </div>

            <div className="bg-white border border-[#D2DCE8] border-t-[3px] border-t-[#0D7A5F] p-8 space-y-3">
              <div className="text-[12px] font-semibold text-[#0D7A5F]">Our Vision</div>
              <h2 className="text-[22px] font-bold text-[#0B2545]">
                A Trusted Environmental Solutions Partner for Industry
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#475569]">
                To grow lasting B2B relationships with chemical, dairy, engineering, and
                manufacturing enterprises seeking reliable water stewardship and
                well-maintained industrial effluent treatment infrastructure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Business Values */}
      <section className="bg-white border-b border-[#D2DCE8] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="max-w-2xl space-y-2 mb-12">
            <div className="text-[13px] font-semibold text-[#1565C0]">
              Operating Principles
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-bold text-[#0B2545]">
              Business Values
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {CORE_VALUES.map((val, idx) => {
              const ruleColors = [
                'border-t-[#1565C0]',
                'border-t-[#0D7A5F]',
                'border-t-[#B45309]',
                'border-t-[#0B2545]',
              ];
              const numColors = [
                'text-[#1565C0]',
                'text-[#0D7A5F]',
                'text-[#B45309]',
                'text-[#0B2545]',
              ];
              return (
                <div
                  key={val.id}
                  className={`border-t-[3px] ${ruleColors[idx % ruleColors.length]} pt-5 space-y-2.5`}
                >
                  <div
                    className={`font-mono text-[12px] font-semibold tabular-nums ${
                      numColors[idx % numColors.length]
                    }`}
                  >
                    {val.number}
                  </div>
                  <h3 className="text-[18px] font-bold text-[#0B2545]">{val.title}</h3>
                  <p className="text-[14px] leading-[1.65] text-[#475569]">
                    {val.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Corporate Information Table */}
      <section className="bg-[#EEF4FC] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <div className="text-[13px] font-semibold text-[#1565C0]">
                Corporate Profile
              </div>
              <h2 className="text-[26px] font-bold text-[#0B2545]">
                Verified Business Information
              </h2>
              <p className="text-[14px] text-[#334155] leading-relaxed">
                For vendor onboarding, purchase orders, and formal inquiries, use the
                official registration and contact details listed here.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] transition-colors cursor-pointer"
                >
                  <span>Contact Sales Desk</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#D8DEE6]">
              <dl className="divide-y divide-[#E2E7EE] text-[14px]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Registered Business Name</dt>
                  <dd className="sm:col-span-2 font-semibold text-[#0B1F3A]">
                    {COMPANY_DETAILS.name}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Primary Contact</dt>
                  <dd className="sm:col-span-2 font-medium text-[#0B1F3A]">
                    {COMPANY_DETAILS.contactPerson}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">GST Identification Number</dt>
                  <dd className="sm:col-span-2 font-mono font-medium text-[#0B1F3A] tabular-nums">
                    {COMPANY_DETAILS.gstin}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Official Address</dt>
                  <dd className="sm:col-span-2 text-[#0B1F3A]">
                    {COMPANY_DETAILS.location.fullAddress}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Sales Inquiry Emails</dt>
                  <dd className="sm:col-span-2 space-y-1">
                    {COMPANY_DETAILS.salesEmails.map((email) => (
                      <div key={email}>
                        <a
                          href={`mailto:${email}`}
                          className="text-[#0B1F3A] hover:text-[#1D4E89] break-all"
                        >
                          {email}
                        </a>
                      </div>
                    ))}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Telephone Numbers</dt>
                  <dd className="sm:col-span-2 font-mono tabular-nums text-[#0B1F3A] space-y-1">
                    {COMPANY_DETAILS.phones.map((phone) => (
                      <div key={phone.raw}>
                        <a href={`tel:${phone.raw}`} className="hover:text-[#1D4E89]">
                          {phone.display}
                        </a>
                      </div>
                    ))}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-6 py-4">
                  <dt className="text-[#64748B]">Core Offerings</dt>
                  <dd className="sm:col-span-2 text-[#475569]">
                    {SERVICES_DATA.map((s) => s.title).join(' · ')}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
