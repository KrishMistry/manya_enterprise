import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { ServiceType } from '../types';
import { COMPANY_DETAILS } from '../data/companyData';
import { InquiryForm } from './InquiryForm';

interface InquiryModalProps {
  open: boolean;
  initialService: ServiceType;
  onClose: () => void;
}

export const InquiryModal: React.FC<InquiryModalProps> = ({
  open,
  initialService,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#071426]/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white border border-[#B8C7D9] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#0B2545] border-b-[3px] border-[#1565C0] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="inquiry-modal-title"
              className="text-[18px] font-bold font-display text-white"
            >
              Request a Quotation
            </h2>
            <p className="text-[12px] text-[#BAE6FD] mt-0.5">
              {COMPANY_DETAILS.name} · Sales Inquiry Desk ({COMPANY_DETAILS.contactPerson})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close quotation form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <InquiryForm initialService={initialService} compact />
        </div>
      </div>
    </div>
  );
};
