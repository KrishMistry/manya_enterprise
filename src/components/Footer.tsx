import React from 'react';
import { PageType } from '../types';
import { COMPANY_DETAILS, SERVICES_DATA } from '../data/companyData';
import { getDirectWhatsAppUrl } from '../utils/inquiryMailer';

interface FooterProps {
  onNavigate: (page: PageType) => void;
  onSelectService?: (serviceTitle: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B2545] text-[#CBD5E1] border-t-[3px] border-[#1565C0]">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Column 1: Identity */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-1.5 rounded-[2px] shrink-0">
                <img
                  src="./public/assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png"
                  alt="Manya Enterprise logo"
                  className="h-9 w-auto object-contain block"
                />
              </div>
              <div className="font-display text-[19px] font-bold tracking-[0.06em] text-white">
                MANYA <span className="text-[#7DD3FC]">ENTERPRISE</span>
              </div>
            </div>
            <p className="text-[14px] leading-relaxed text-[#CBD5E1] max-w-sm">
              Industrial effluent treatment plant setup, specialty chemicals, Bectofine
              bio-culture, chlorination assemblies, air diffuser systems, and facility
              manpower support.
            </p>
            <div className="pt-2 space-y-1 text-[13px] text-[#94A3B8]">
              <div>
                Contact Person:{' '}
                <span className="text-white font-medium">
                  {COMPANY_DETAILS.contactPerson}
                </span>
              </div>
              <div>
                GSTIN:{' '}
                <span className="font-mono text-white tracking-wider tabular-nums">
                  {COMPANY_DETAILS.gstin}
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[#7DD3FC]">
              Company
            </h3>
            <ul className="space-y-2.5 text-[14px]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  Products &amp; Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('industries')}
                  className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  Industries We Serve
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Products & Services */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[#7DD3FC]">
              Products &amp; Services
            </h3>
            <ul className="space-y-2.5 text-[14px]">
              {SERVICES_DATA.map((service) => (
                <li key={service.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('services')}
                    className="text-left text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
                  >
                    {service.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Direct Contact */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[13px] font-semibold tracking-[0.04em] text-[#7DD3FC]">
              Sales &amp; Office
            </h3>
            <div className="space-y-3 text-[14px] text-[#CBD5E1]">
              <address className="not-italic leading-relaxed">
                {COMPANY_DETAILS.location.village},<br />
                {COMPANY_DETAILS.location.taluka}, {COMPANY_DETAILS.location.district},
                <br />
                {COMPANY_DETAILS.location.state} – {COMPANY_DETAILS.location.pin},{' '}
                {COMPANY_DETAILS.location.country}
              </address>

              <div className="space-y-1">
                {COMPANY_DETAILS.phones.map((phone) => (
                  <div key={phone.raw}>
                    <a
                      href={`tel:${phone.raw}`}
                      className="font-mono text-[13px] tabular-nums text-white hover:text-[#7DD3FC] transition-colors"
                    >
                      {phone.display}
                    </a>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-1">
                {COMPANY_DETAILS.salesEmails.map((email) => (
                  <div key={email}>
                    <a
                      href={`mailto:${email}`}
                      className="text-[13px] break-all text-[#E2E8F0] hover:text-[#7DD3FC] transition-colors"
                    >
                      {email}
                    </a>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <a
                  href={getDirectWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 text-[13px] font-semibold text-white bg-[#0D7A5F] hover:bg-[#0A624C] rounded-[2px] transition-colors"
                >
                  WhatsApp Business Inquiry
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13px] text-[#94A3B8]">
          <div>
            &copy; {year} {COMPANY_DETAILS.name}. All rights reserved.
          </div>
          <div>{COMPANY_DETAILS.website} · Vadodara, Gujarat, India</div>
        </div>
      </div>
    </footer>
  );
};
