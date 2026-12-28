import { InquiryFormData, ServiceItem, CompanyInfo } from '../types';

export interface BackendInquiryResponse {
  success: boolean;
  message: string;
  backendUnavailable?: boolean;
  data?: {
    inquiryId: string;
    createdAt: string;
    status: string;
    serviceRequired: string;
    clientName: string;
  };
  error?: string;
}

export interface BackendHealthResponse {
  status: string;
  timestamp: string;
}

/**
 * Submit inquiry to the backend API /api/inquiries.
 * On static hosts (e.g. GitHub Pages) where no Node server exists, sets backendUnavailable: true
 * so the UI can proceed directly to Mail App / Gmail / Outlook / WhatsApp dispatch.
 */
export async function submitInquiryToBackend(
  data: InquiryFormData & { website_hp?: string }
): Promise<BackendInquiryResponse> {
  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (response.status === 404 || response.status === 405 || response.status === 501) {
      return {
        success: false,
        backendUnavailable: true,
        message: 'Static hosting mode — proceeding with direct email and WhatsApp dispatch.',
      };
    }

    const json = (await response.json().catch(() => null)) as BackendInquiryResponse | null;
    if (!response.ok || !json || typeof json.success !== 'boolean') {
      return {
        success: false,
        message: json?.error || 'Could not submit inquiry. Please try again.',
        error: json?.error || `Request failed with status ${response.status}`,
      };
    }
    return json;
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Network error';
    return {
      success: false,
      backendUnavailable: true,
      message: 'Backend unreachable — proceeding with direct email and WhatsApp dispatch.',
      error: errorMsg,
    };
  }
}

/**
 * Fetch services catalog from backend API /api/services
 */
export async function fetchServicesFromBackend(): Promise<{
  success: boolean;
  data?: ServiceItem[];
  error?: string;
}> {
  try {
    const response = await fetch('/api/services');
    return await response.json();
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

/**
 * Fetch company profile from backend API /api/company
 */
export async function fetchCompanyFromBackend(): Promise<{
  success: boolean;
  data?: CompanyInfo;
  error?: string;
}> {
  try {
    const response = await fetch('/api/company');
    return await response.json();
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

/**
 * Check backend health status
 */
export async function checkBackendHealth(): Promise<BackendHealthResponse | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
