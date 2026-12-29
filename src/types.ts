export type PageType = 'home' | 'about' | 'services' | 'industries' | 'contact' | 'admin';

export type ServiceType =
  | 'ETP Plant Setup'
  | 'ETP Chemical Supply'
  | 'Chlorination Plant'
  | 'Air Diffuser System'
  | 'Labor Supply'
  | 'Bectofine'
  | 'Other';

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  applications: string;
  inquiryServiceValue: ServiceType;
  image: string;
}

export interface ClientReference {
  id: string;
  number: string;
  name: string;
  sector: string;
}

export interface IndustryItem {
  id: string;
  number: string;
  name: string;
  description: string;
  relevantSolutions: string[];
  clientReferences: string[];
}

export interface ValueItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface GalleryMediaItem {
  id: string;
  src: string;
  title: string;
  category: string;
  detail: string;
  fit: 'cover' | 'contain';
  inquiryServiceValue: ServiceType;
}

export interface InquiryFormData {
  fullName: string;
  companyName: string;
  phoneNumber: string;
  emailAddress: string;
  serviceRequired: ServiceType;
  message: string;
  plantCapacity?: string;
  locationCity?: string;
  urgencyLevel?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'viewer';
}

export interface AdminInquiry extends InquiryFormData {
  id: string;
  reference: string;
  createdAt: string;
  status: 'new' | 'reviewed' | 'contacted';
}

export interface AdminInquiryPage {
  data: AdminInquiry[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminInquiryStats {
  total: number;
  recentCount: number;
  byService: Record<string, number>;
}

export interface CompanyInfo {
  name: string;
  website: string;
  tagline: string;
  subheading: string;
  contactPerson: string;
  gstin: string;
  phones: Array<{ display: string; raw: string; label: string }>;
  email: string;
  salesEmail: string;
  salesEmails: string[];
  whatsappNumber: string;
  location: {
    village: string;
    taluka: string;
    district: string;
    state: string;
    pin: string;
    country: string;
    fullAddress: string;
    mapQueryUrl: string;
    mapEmbedUrl: string;
  };
}
