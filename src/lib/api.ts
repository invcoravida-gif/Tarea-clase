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

// Token kept exclusively in JS memory (never localStorage/sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Error de solicitud (${res.status})`);
  }
  return data;
}

export const api = {
  getContent: () => requestJson<PublicContentPayload>('/api/content'),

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
    requestJson<{ ok: boolean; id: string; message: string }>('/api/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendChat: (message: string, history: { role: 'user' | 'model'; text: string }[]) =>
    requestJson<{ reply: string }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),

  getAdminStatus: () =>
    requestJson<{ needsInitialSetup: boolean; envConfigured: boolean; hasAdmin: boolean }>(
      '/api/auth/admin-status',
    ),

  bootstrapAdmin: (payload: { name: string; email: string; password: string }) =>
    requestJson<{ token: string; user: UserPublic }>('/api/auth/admin-bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: { name: string; email: string; company: string; password: string }) =>
    requestJson<{ token: string; user: UserPublic }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<{ token: string; user: UserPublic }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => requestJson<{ user: UserPublic; myLeads: Lead[] }>('/api/auth/me'),

  getAdminOverview: () => requestJson<AdminOverviewPayload>('/api/admin/overview'),

  updateLead: (id: string, payload: { status?: LeadStatus; notes?: string }) =>
    requestJson<{ lead: Lead }>(`/api/admin/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteLead: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createPost: (payload: Omit<BlogPost, 'id' | 'slug' | 'publishedAt'>) =>
    requestJson<{ post: BlogPost }>('/api/admin/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePost: (id: string, payload: Partial<BlogPost>) =>
    requestJson<{ post: BlogPost }>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deletePost: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createCase: (payload: Omit<PortfolioCase, 'id'>) =>
    requestJson<{ caseItem: PortfolioCase }>('/api/admin/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCase: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/cases/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateUserRole: (id: string, role: UserRole) =>
    requestJson<{ user: UserPublic }>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  updateSettings: (payload: Partial<AgencySettings>) =>
    requestJson<{ settings: AgencySettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateMetrics: (serviceMetrics: AgencyAnalytics['serviceMetrics']) =>
    requestJson<{ analytics: AgencyAnalytics }>('/api/admin/metrics', {
      method: 'PUT',
      body: JSON.stringify({ serviceMetrics }),
    }),

  createPolarCheckout: (payload: {
    packageId: string;
    customerName?: string;
    customerEmail?: string;
  }) =>
    requestJson<{ mode: 'api' | 'link'; checkoutUrl: string; checkoutId?: string }>(
      '/api/payments/polar/checkout',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  getPolarCheckoutStatus: (checkoutId: string) =>
    requestJson<{
      status: string;
      amountCents?: number;
      currency?: string;
      customerEmail?: string;
    }>(`/api/payments/polar/status?checkout_id=${encodeURIComponent(checkoutId)}`),
};
