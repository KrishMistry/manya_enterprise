import { InquiryFormData } from '../../src/types';

export interface StoredInquiry extends InquiryFormData {
  id: string;
  reference: string;
  createdAt: string;
  status: 'new' | 'reviewed' | 'contacted';
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface InquiryStats {
  total: number;
  recentCount: number;
  byService: Record<string, number>;
}

export interface AdminIdentity {
  id: string;
  email: string;
  role: 'admin' | 'viewer';
}

export interface InquiryPage {
  data: StoredInquiry[];
  total: number;
  limit: number;
  offset: number;
}
