import React from 'react';
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { COMPANY_DETAILS } from '../../data/companyData';
import { PAGE_HEADER_IMAGES } from '../../data/mediaAssets';
import { ServiceType } from '../../types';
import { getDirectWhatsAppUrl } from '../../utils/inquiryMailer';
import { InquiryForm } from '../InquiryForm';

interface ContactPageProps {
  initialService?: ServiceType;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  initialService = 'ETP Plant Setup',
}) => {
  return (
    <div className="page-enter">
      {/* Header */}
      <section className="bg-[#0B2545] text-white py-12 lg:py-16 border-b-[3px] border-[#0D7A5F]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-[13px] font-semibold text-[#7DD3FC]">Contact Us</div>
              <h1 className="text-[32px] sm:text-[42px] font-bold text-white leading-tight max-w-3xl">
                Sales Inquiries &amp; Official Contact Information
              </h1>
              <p className="text-[16px] text-[#CBD5E1] leading-relaxed max-w-2xl">
                Reach our sales desk directly for quotations, product specifications, ETP
                plant setup consultations, or ongoing chemical supply requirements.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="w-full aspect-[16/9] border-2 border-[#1B4B85] bg-[#071930] overflow-hidden">
                <img
                  src={PAGE_HEADER_IMAGES.contact}
                  alt="Engineering office meeting table with blueprints overlooking an industrial warehouse"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Contact Split */}
      <section className="bg-white py-16 lg:py-24 border-b border-[#D8DEE6]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Direct Contact Directory */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-1 pb-6 border-b border-[#D8DEE6]">
                <h2 className="text-[22px] font-bold text-[#0B1F3A]">
                  {COMPANY_DETAILS.name}
                </h2>
                <p className="text-[14px] text-[#475569]">
                  Contact Person: {COMPANY_DETAILS.contactPerson}
                </p>
                <p className="text-[13px] text-[#64748B]">
                  GSTIN:{' '}
                  <span className="font-mono text-[#0B1F3A] tabular-nums">
                    {COMPANY_DETAILS.gstin}
                  </span>
                </p>
              </div>

              {/* Sales Emails */}
              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold text-[#1565C0] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#1565C0]" />
                  <span>Sales Inquiry Emails</span>
                </h3>
                <div className="space-y-2.5">
                  {COMPANY_DETAILS.salesEmails.map((email) => (
                    <a
                      key={email}
                      href={`mailto:${email}`}
                      className="block p-4 bg-[#EEF4FC] hover:bg-[#DCE9F9] border border-[#B8C7D9] hover:border-[#1565C0] transition-colors"
                    >
                      <div className="text-[15px] font-semibold text-[#0B2545] break-all">
                        {email}
                      </div>
                      <div className="text-[12px] text-[#1565C0] font-medium mt-0.5">
                        Sales inquiries &amp; quotations
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              {/* Phones & WhatsApp */}
              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold text-[#0D7A5F] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0D7A5F]" />
                  <span>Telephone &amp; WhatsApp</span>
                </h3>
                <div className="space-y-2">
                  {COMPANY_DETAILS.phones.map((phone) => (
                    <a
                      key={phone.raw}
                      href={`tel:${phone.raw}`}
                      className="flex items-center justify-between p-3.5 border border-[#D2DCE8] hover:border-[#1565C0] hover:bg-[#F2F6FB] transition-colors"
                    >
                      <span className="font-mono text-[15px] font-semibold text-[#0B2545] tabular-nums">
                        {phone.display}
                      </span>
                      <span className="text-[12px] text-[#64748B]">{phone.label}</span>
                    </a>
                  ))}
                </div>
                <a
                  href={getDirectWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-[14px] font-semibold text-white bg-[#0D7A5F] hover:bg-[#0A624C] rounded-[2px] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Start WhatsApp Business Inquiry</span>
                </a>
              </div>

              {/* Physical Address */}
              <div className="space-y-2 pt-4 border-t border-[#D2DCE8]">
                <h3 className="text-[13px] font-semibold text-[#0B2545] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1565C0]" />
                  <span>Office Address</span>
                </h3>
                <address className="not-italic text-[15px] leading-relaxed text-[#334155]">
                  {COMPANY_DETAILS.location.village},<br />
                  {COMPANY_DETAILS.location.taluka}, {COMPANY_DETAILS.location.district},
                  <br />
                  {COMPANY_DETAILS.location.state} – {COMPANY_DETAILS.location.pin},{' '}
                  {COMPANY_DETAILS.location.country}
                </address>
                <div className="pt-1">
                  <a
                    href={COMPANY_DETAILS.location.mapQueryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1565C0] hover:text-[#0F4C99] transition-colors"
                  >
                    <span>Open directions in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Inquiry Form */}
            <div className="lg:col-span-7 border border-[#B8C7D9] border-t-[3px] border-t-[#1565C0] bg-[#F2F6FB] p-6 sm:p-10">
              <div className="space-y-1.5 pb-6 mb-6 border-b border-[#D2DCE8]">
                <h2 className="text-[24px] font-bold text-[#0B2545]">
                  Quotation &amp; Business Inquiry Form
                </h2>
                <p className="text-[14px] text-[#475569]">
                  Submit your requirements below. Inquiries are prepared for both{' '}
                  <span className="font-semibold text-[#1565C0]">
                    {COMPANY_DETAILS.salesEmail}
                  </span>{' '}
                  and{' '}
                  <span className="font-semibold text-[#1565C0]">
                    {COMPANY_DETAILS.email}
                  </span>
                  .
                </p>
              </div>

              <InquiryForm initialService={initialService} />
            </div>
          </div>
        </div>
      </section>

      {/* Google Maps Section */}
      <section className="bg-[#EEF4FC] py-14 lg:py-20" aria-label="Office Location Map">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold text-[#0B1F3A]">
                Location — Padra, Vadodara
              </h2>
              <p className="text-[14px] text-[#475569] mt-0.5">
                {COMPANY_DETAILS.location.fullAddress}
              </p>
            </div>
            <a
              href={COMPANY_DETAILS.location.mapQueryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B1F3A] hover:text-[#1D4E89] transition-colors whitespace-nowrap"
            >
              <span>View on Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="w-full h-[380px] sm:h-[440px] bg-white border border-[#C2CBD6]">
            <iframe
              title="Manya Enterprise Location - Umaraya, Padra, Vadodara, Gujarat"
              src={COMPANY_DETAILS.location.mapEmbedUrl}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              allowFullScreen
            />
          </div>
        </div>
      </section>
    </div>
  );
};
