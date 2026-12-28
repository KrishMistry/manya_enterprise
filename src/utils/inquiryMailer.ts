import { InquiryFormData } from '../types';
import { COMPANY_DETAILS } from '../data/companyData';
import { sanitizeHeaderField, sanitizePlainText } from './security';

export interface EmailDispatchPayload {
  subject: string;
  bodyText: string;
  mailtoUrl: string;
  gmailWebUrl: string;
  outlookWebUrl: string;
  whatsappUrl: string;
  recipientsDisplay: string;
}

export const buildInquiryEmailContent = (
  data: InquiryFormData,
  extra?: {
    plantCapacity?: string;
    locationCity?: string;
    urgencyLevel?: string;
  }
): EmailDispatchPayload => {
  const timestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  const safeFullName = sanitizeHeaderField(data.fullName || '', 80);
  const safeCompanyName = sanitizeHeaderField(data.companyName || '', 100);
  const safePhone = sanitizeHeaderField(data.phoneNumber || '', 25);
  const safeEmail = sanitizeHeaderField(data.emailAddress || '', 100);
  const safeService = sanitizeHeaderField(data.serviceRequired || '', 80);
  const safeCapacity = extra?.plantCapacity ? sanitizeHeaderField(extra.plantCapacity, 80) : null;
  const safeCity = extra?.locationCity ? sanitizeHeaderField(extra.locationCity, 80) : null;
  const safeUrgency = extra?.urgencyLevel ? sanitizeHeaderField(extra.urgencyLevel, 80) : null;
  const safeMessage = sanitizePlainText(data.message || '', 2000);

  const recipients = COMPANY_DETAILS.salesEmails.length
    ? COMPANY_DETAILS.salesEmails
    : [COMPANY_DETAILS.salesEmail];
  const recipientsTo = recipients.join(',');
  const recipientsDisplay = recipients.join(', ');

  const subject = `[Sales Inquiry] ${safeService} - ${safeCompanyName || safeFullName || 'Client'}`;

  const bodyText = [
    `Dear Manya Enterprise Sales Team / ${COMPANY_DETAILS.contactPerson},`,
    ``,
    `A new business inquiry has been submitted via www.manyaenterprise.in.`,
    ``,
    `CLIENT DETAILS`,
    `--------------------------------------------------`,
    `Name          : ${safeFullName || 'N/A'}`,
    `Company       : ${safeCompanyName || 'Not specified'}`,
    `Phone         : ${safePhone || 'N/A'}`,
    `Email         : ${safeEmail || 'N/A'}`,
    safeCity ? `Location      : ${safeCity}` : null,
    ``,
    `REQUIREMENT`,
    `--------------------------------------------------`,
    `Product/Service : ${safeService}`,
    safeCapacity ? `Plant Capacity  : ${safeCapacity}` : null,
    safeUrgency ? `Timeline        : ${safeUrgency}` : null,
    ``,
    `DETAILS / MESSAGE`,
    `--------------------------------------------------`,
    safeMessage || 'No additional message provided.',
    ``,
    `--------------------------------------------------`,
    `To        : ${recipientsDisplay}`,
    `Submitted : ${timestamp} IST`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(bodyText);

  const mailtoUrl = `mailto:${recipientsTo}?subject=${encodedSubject}&body=${encodedBody}`;
  const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    recipientsTo
  )}&su=${encodedSubject}&body=${encodedBody}`;
  const outlookWebUrl = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(
    recipientsTo
  )}&subject=${encodedSubject}&body=${encodedBody}`;

  const whatsappText = encodeURIComponent(
    `Hello Manya Enterprise,\n\n` +
      `Sales Inquiry from website (www.manyaenterprise.in)\n` +
      `Name: ${safeFullName}\n` +
      (safeCompanyName ? `Company: ${safeCompanyName}\n` : '') +
      `Service: ${safeService}\n` +
      `Phone: ${safePhone}\n` +
      `Email: ${safeEmail}\n` +
      (safeCity ? `Location: ${safeCity}\n` : '') +
      (safeCapacity ? `Capacity: ${safeCapacity}\n` : '') +
      (safeMessage ? `Details: ${safeMessage}\n` : '')
  );
  const whatsappUrl = `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${whatsappText}`;

  return {
    subject,
    bodyText,
    mailtoUrl,
    gmailWebUrl,
    outlookWebUrl,
    whatsappUrl,
    recipientsDisplay,
  };
};

export const getDirectWhatsAppUrl = (serviceLabel?: string): string => {
  const safeLabel = serviceLabel ? sanitizeHeaderField(serviceLabel, 80) : '';
  const message = safeLabel
    ? `Hello Manya Enterprise, I would like to request a quotation and product details for ${safeLabel}.`
    : `Hello Manya Enterprise, I would like to discuss our industrial ETP / environmental solution requirements.`;
  return `https://wa.me/${COMPANY_DETAILS.whatsappNumber}?text=${encodeURIComponent(message)}`;
};
