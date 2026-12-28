import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Send,
} from 'lucide-react';
import { COMPANY_DETAILS, URGENCY_OPTIONS } from '../data/companyData';
import { InquiryFormData, ServiceType } from '../types';
import { buildInquiryEmailContent } from '../utils/inquiryMailer';
import { submitInquiryToBackend } from '../api/client';
import {
  checkRateLimit,
  isHumanTiming,
  isSafeExternalUrl,
  isValidEmail,
  isValidPhone,
  recordRateLimitAttempt,
  sanitizeHeaderField,
  sanitizePlainText,
} from '../utils/security';

const SERVICE_OPTIONS: ServiceType[] = [
  'ETP Plant Setup',
  'ETP Chemical Supply',
  'Chlorination Plant',
  'Air Diffuser System',
  'Bectofine',
  'Labor Supply',
  'Other',
];

interface InquiryFormProps {
  initialService?: ServiceType;
  compact?: boolean;
  onSuccess?: () => void;
}

export const InquiryForm: React.FC<InquiryFormProps> = ({
  initialService = 'ETP Plant Setup',
  compact = false,
  onSuccess,
}) => {
  const mountTimeRef = useRef<number>(Date.now());
  const [formData, setFormData] = useState<InquiryFormData>({
    fullName: '',
    companyName: '',
    phoneNumber: '',
    emailAddress: '',
    serviceRequired: initialService,
    message: '',
    plantCapacity: '',
    locationCity: '',
    urgencyLevel: URGENCY_OPTIONS[0],
  });
  const [botTrap, setBotTrap] = useState('');
  const [showSpecs, setShowSpecs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [inquiryId, setInquiryId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFormData((prev) => ({ ...prev, serviceRequired: initialService }));
  }, [initialService]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (botTrap.trim() !== '') {
      setErrorMsg('Submission could not be processed. Please try again.');
      return;
    }

    if (!isHumanTiming(mountTimeRef.current, 1.0)) {
      setErrorMsg('Please wait a moment before submitting your inquiry.');
      return;
    }

    const rate = checkRateLimit();
    if (!rate.allowed) {
      setErrorMsg(
        `Too many recent submissions. Please wait ${rate.retryAfterSeconds} seconds and try again.`
      );
      return;
    }

    const cleanName = sanitizeHeaderField(formData.fullName, 80);
    const cleanCompany = sanitizeHeaderField(formData.companyName, 100);
    const cleanPhone = sanitizeHeaderField(formData.phoneNumber, 25);
    const cleanEmail = sanitizeHeaderField(formData.emailAddress, 100);
    const cleanMessage = sanitizePlainText(formData.message, 2000);
    const cleanCapacity = sanitizeHeaderField(formData.plantCapacity || '', 80);
    const cleanCity = sanitizeHeaderField(formData.locationCity || '', 80);

    if (!cleanName) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!cleanPhone || !isValidPhone(cleanPhone)) {
      setErrorMsg('Please enter a valid contact phone or WhatsApp number.');
      return;
    }
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    const payload: InquiryFormData = {
      ...formData,
      fullName: cleanName,
      companyName: cleanCompany,
      phoneNumber: cleanPhone,
      emailAddress: cleanEmail,
      message: cleanMessage,
      plantCapacity: cleanCapacity,
      locationCity: cleanCity,
    };

    setSubmitting(true);
    try {
      const response = await submitInquiryToBackend({
        ...payload,
        website_hp: botTrap,
      });

      if (!response.success && !response.backendUnavailable) {
        setErrorMsg(
          response.error ||
            response.message ||
            'Could not submit your inquiry. Please verify your details and try again.'
        );
        return;
      }

      if (response.data?.inquiryId) {
        setInquiryId(response.data.inquiryId);
      }
      recordRateLimitAttempt();
      setFormData(payload);
      setSubmitted(true);
      onSuccess?.();

      const mail = buildInquiryEmailContent(payload, {
        plantCapacity: cleanCapacity,
        locationCity: cleanCity,
        urgencyLevel: formData.urgencyLevel,
      });
      // Attempt to open default mail client addressed to both sales emails
      if (isSafeExternalUrl(mail.mailtoUrl)) {
        window.location.href = mail.mailtoUrl;
      }
    } catch {
      setErrorMsg(
        'Could not prepare your inquiry. Please contact us directly by email or phone.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const mail = buildInquiryEmailContent(formData, {
      plantCapacity: formData.plantCapacity,
      locationCity: formData.locationCity,
      urgencyLevel: formData.urgencyLevel,
    });

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(mail.bodyText);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      } catch {
        setCopied(false);
      }
    };

    return (
      <div className="bg-[#EDF7F4] border border-[#9AD2C1] border-t-[3px] border-t-[#0D7A5F] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="text-[12px] font-semibold text-[#0D7A5F]">
            Inquiry Prepared
            {inquiryId ? ` · Ref: ${inquiryId}` : ''}
          </div>
          <h3 className="text-[22px] font-bold text-[#0B2545]">
            Thank you, {formData.fullName}.
          </h3>
          <p className="text-[14px] text-[#334155] leading-relaxed">
            Your quotation inquiry has been addressed to our sales mailboxes:{' '}
            <span className="font-mono text-[13px] text-[#0B2545] font-medium break-all">
              {COMPANY_DETAILS.salesEmails.join(' & ')}
            </span>
            . If your email application did not open automatically, select an option below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={mail.mailtoUrl}
            className="flex items-center justify-between px-4 py-3 text-[13px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] rounded-[2px] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Mail className="w-4 h-4" /> Open Mail App
            </span>
            <Send className="w-3.5 h-3.5" />
          </a>
          <a
            href={mail.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 text-[13px] font-semibold text-white bg-[#0D7A5F] hover:bg-[#0A624C] rounded-[2px] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="w-4 h-4" /> Send via WhatsApp
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-white/80" />
          </a>
          <a
            href={mail.gmailWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 text-[13px] font-medium text-[#0B1F3A] bg-white hover:bg-[#EDF0F4] border border-[#D8DEE6] rounded-[2px] transition-colors"
          >
            <span>Open in Gmail</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
          </a>
          <a
            href={mail.outlookWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 text-[13px] font-medium text-[#0B1F3A] bg-white hover:bg-[#EDF0F4] border border-[#D8DEE6] rounded-[2px] transition-colors"
          >
            <span>Open in Outlook</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
          </a>
        </div>

        <div className="pt-4 border-t border-[#D8DEE6] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0B1F3A] hover:text-[#1D4E89] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Inquiry text copied' : 'Copy inquiry text'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setInquiryId(null);
              mountTimeRef.current = Date.now();
              setFormData({
                fullName: '',
                companyName: '',
                phoneNumber: '',
                emailAddress: '',
                serviceRequired: initialService,
                message: '',
                plantCapacity: '',
                locationCity: '',
                urgencyLevel: URGENCY_OPTIONS[0],
              });
            }}
            className="text-[13px] font-medium text-[#475569] hover:text-[#0B1F3A] underline underline-offset-4 cursor-pointer"
          >
            Submit another inquiry
          </button>
        </div>
      </div>
    );
  }

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-[#B8C7D9] rounded-[2px] text-[14px] text-[#0B2545] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0] transition-colors';
  const labelClass = 'block text-[13px] font-semibold text-[#1E3A5F] mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Hidden honeypot */}
      <div
        aria-hidden="true"
        className="hidden"
        style={{ position: 'absolute', left: '-9999px' }}
      >
        <input
          type="text"
          name="website_hp"
          tabIndex={-1}
          autoComplete="off"
          value={botTrap}
          onChange={(e) => setBotTrap(e.target.value)}
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="inq-fullName" className={labelClass}>
            Full Name <span className="text-[#991B1B]">*</span>
          </label>
          <input
            id="inq-fullName"
            type="text"
            required
            maxLength={80}
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            placeholder="Your name"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-companyName" className={labelClass}>
            Company / Unit Name
          </label>
          <input
            id="inq-companyName"
            type="text"
            maxLength={100}
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
            placeholder="Organization name"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="inq-phoneNumber" className={labelClass}>
            Phone / WhatsApp <span className="text-[#991B1B]">*</span>
          </label>
          <input
            id="inq-phoneNumber"
            type="tel"
            required
            maxLength={25}
            value={formData.phoneNumber}
            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            placeholder="+91 98XXX XXXXX"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="inq-emailAddress" className={labelClass}>
            Business Email <span className="text-[#991B1B]">*</span>
          </label>
          <input
            id="inq-emailAddress"
            type="email"
            required
            maxLength={100}
            value={formData.emailAddress}
            onChange={(e) => setFormData({ ...formData, emailAddress: e.target.value })}
            placeholder="name@company.com"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="inq-serviceRequired" className={labelClass}>
          Product or Service Required <span className="text-[#991B1B]">*</span>
        </label>
        <select
          id="inq-serviceRequired"
          value={formData.serviceRequired}
          onChange={(e) =>
            setFormData({
              ...formData,
              serviceRequired: e.target.value as ServiceType,
            })
          }
          className={inputClass}
        >
          {SERVICE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="border border-[#D8DEE6] bg-[#F5F6F8]">
        <button
          type="button"
          onClick={() => setShowSpecs((prev) => !prev)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-[13px] font-medium text-[#334155] hover:text-[#0B1F3A] cursor-pointer"
        >
          <span>Optional plant details (capacity, location, timeline)</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${
              showSpecs ? 'rotate-180' : ''
            }`}
          />
        </button>
        {showSpecs && (
          <div className="p-4 bg-white border-t border-[#D8DEE6] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-capacity" className={labelClass}>
                  Plant Capacity / Quantity
                </label>
                <input
                  id="inq-capacity"
                  type="text"
                  maxLength={80}
                  value={formData.plantCapacity}
                  onChange={(e) =>
                    setFormData({ ...formData, plantCapacity: e.target.value })
                  }
                  placeholder="e.g. 50 KLD, 500 kg"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="inq-city" className={labelClass}>
                  Site Location / GIDC
                </label>
                <input
                  id="inq-city"
                  type="text"
                  maxLength={80}
                  value={formData.locationCity}
                  onChange={(e) =>
                    setFormData({ ...formData, locationCity: e.target.value })
                  }
                  placeholder="e.g. Padra, Nandesari, Panoli"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="inq-urgency" className={labelClass}>
                Requirement Timeline
              </label>
              <select
                id="inq-urgency"
                value={formData.urgencyLevel}
                onChange={(e) =>
                  setFormData({ ...formData, urgencyLevel: e.target.value })
                }
                className={inputClass}
              >
                {URGENCY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="inq-message" className={labelClass}>
          Requirement Details
        </label>
        <textarea
          id="inq-message"
          rows={compact ? 3 : 4}
          maxLength={2000}
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          placeholder="Describe your treatment requirement, product specification, or inquiry details..."
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-[14px] font-semibold text-white bg-[#1565C0] hover:bg-[#0F4C99] disabled:opacity-70 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{submitting ? 'Preparing Inquiry...' : 'Submit Sales Inquiry'}</span>
          <Send className="w-4 h-4" />
        </button>

        <span className="text-[12px] text-[#475569]">
          Dispatches to {COMPANY_DETAILS.salesEmail} &amp; {COMPANY_DETAILS.email}
        </span>
      </div>
    </form>
  );
};
