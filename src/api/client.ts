import {
  AdminInquiry,
  AdminInquiryPage,
  AdminInquiryStats,
  AdminUser,
  InquiryFormData,
  ServiceItem,
  CompanyInfo,
} from '../types';

export interface AdminSessionResponse {
  success: boolean;
  authenticated: boolean;
  user: AdminUser | null;
  csrfToken: string;
}

async function adminRequest<T>(
  url: string,
  options: RequestInit = {},
  csrfToken?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(typeof result?.error === 'string' ? result.error : 'Admin request failed.');
  }
  return result as T;
}

export const fetchAdminSession = (): Promise<AdminSessionResponse> =>
  adminRequest('/api/admin/session');

export const loginAdmin = (
  email: string,
  password: string,
  csrfToken: string
): Promise<{ success: boolean; user: AdminUser; csrfToken: string }> =>
  adminRequest('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, csrfToken);

export const logoutAdmin = (csrfToken: string): Promise<{ success: boolean }> =>
  adminRequest('/api/admin/logout', { method: 'POST' }, csrfToken);

export const fetchAdminInquiries = (options: {
  limit: number;
  offset: number;
  search: string;
  status: string;
}): Promise<AdminInquiryPage & { success: boolean }> => {
  const query = new URLSearchParams({
    limit: String(options.limit),
    offset: String(options.offset),
  });
  if (options.search) query.set('search', options.search);
  if (options.status) query.set('status', options.status);
  return adminRequest(`/api/admin/inquiries?${query.toString()}`);
};

export const fetchAdminInquiry = (id: string): Promise<{ success: boolean; data: AdminInquiry }> =>
  adminRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`);

export const fetchAdminStats = (): Promise<{ success: boolean; data: AdminInquiryStats }> =>
  adminRequest('/api/admin/inquiries/stats');

export const updateAdminInquiryStatus = (
  id: string,
  status: AdminInquiry['status'],
  csrfToken: string
): Promise<{ success: boolean; data: AdminInquiry }> =>
  adminRequest(`/api/admin/inquiries/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }, csrfToken);

export const deleteAdminInquiry = (id: string, csrfToken: string): Promise<{ success: boolean }> =>
  adminRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }, csrfToken);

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
 * On static hosts where no Node server exists, sets backendUnavailable: true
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

    if (response.status === 404 || response.status === 405 || response.status === 501 || response.status === 503) {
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
