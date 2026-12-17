import type {
  AdminOverviewPayload,
  AgencyAnalytics,
  AgencySettings,
  BlogPost,
  Lead,
  LeadStatus,
  PortfolioCase,
  PublicContentPayload,
  UserPublic,
  UserRole,
} from '../types.ts';
import { authFetch, getFirebaseIdToken } from './firebase.ts';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Error de solicitud (${res.status})`);
  }
  return data;
}

async function requestPublicJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const optionalToken = await getFirebaseIdToken().catch(() => null);
  if (optionalToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${optionalToken}`);
  }
  const res = await fetch(url, { ...init, headers });
  return parseJsonResponse<T>(res);
}

async function requestProtectedJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await authFetch(url, init);
  return parseJsonResponse<T>(res);
}

export const api = {
  getContent: () => requestPublicJson<PublicContentPayload>('/api/content'),

  submitLead: (payload: {
    name: string;
    email: string;
    phone: string;
    company: string;
    segment: string;
    serviceInterest: string;
    planType: string;
    message: string;
  }) =>
    requestPublicJson<{ ok: boolean; id: string; message: string }>('/api/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendChat: (message: string, history: { role: 'user' | 'model'; text: string }[]) =>
    requestPublicJson<{ reply: string }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),

  getMe: () => requestProtectedJson<{ user: UserPublic; myLeads: Lead[] }>('/api/auth/me'),

  updateProfile: (payload: { name: string; company: string }) =>
    requestProtectedJson<{ user: UserPublic }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAdminOverview: () => requestProtectedJson<AdminOverviewPayload>('/api/admin/overview'),

  updateLead: (id: string, payload: { status?: LeadStatus; notes?: string }) =>
    requestProtectedJson<{ lead: Lead }>(`/api/admin/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteLead: (id: string) =>
    requestProtectedJson<{ ok: boolean }>(`/api/admin/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createPost: (payload: Omit<BlogPost, 'id' | 'slug' | 'publishedAt'>) =>
    requestProtectedJson<{ post: BlogPost }>('/api/admin/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePost: (id: string, payload: Partial<BlogPost>) =>
    requestProtectedJson<{ post: BlogPost }>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deletePost: (id: string) =>
    requestProtectedJson<{ ok: boolean }>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createCase: (payload: Omit<PortfolioCase, 'id'>) =>
    requestProtectedJson<{ caseItem: PortfolioCase }>('/api/admin/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCase: (id: string) =>
    requestProtectedJson<{ ok: boolean }>(`/api/admin/cases/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateUserRole: (id: string, role: UserRole) =>
    requestProtectedJson<{ user: UserPublic }>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  updateSettings: (payload: Partial<AgencySettings>) =>
    requestProtectedJson<{ settings: AgencySettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateMetrics: (serviceMetrics: AgencyAnalytics['serviceMetrics']) =>
    requestProtectedJson<{ analytics: AgencyAnalytics }>('/api/admin/metrics', {
      method: 'PUT',
      body: JSON.stringify({ serviceMetrics }),
    }),

  createPolarCheckout: (payload: {
    packageId: string;
    customerName?: string;
    customerEmail?: string;
  }) =>
    requestPublicJson<{ mode: 'api' | 'link'; checkoutUrl: string; checkoutId?: string }>(
      '/api/payments/polar/checkout',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  getPolarCheckoutStatus: (checkoutId: string) =>
    requestPublicJson<{
      status: string;
      amountCents?: number;
      currency?: string;
      customerEmail?: string;
    }>(`/api/payments/polar/status?checkout_id=${encodeURIComponent(checkoutId)}`),
};
