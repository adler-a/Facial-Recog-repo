const API_BASE = '/api';

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
  role: 'admin' | 'officer' | 'viewer';
  is_active: boolean;
  created_at: string;
};

export type MatchResult = {
  matched: boolean;
  confidence: number;
  distance: number;
  profile?: MatchResultProfile;
  match_record_id?: number;
};

export type MatchResultProfile = {
  id: number;
  full_name: string;
  aliases?: string;
  nationality?: string;
  alert_level: string;
  charges?: string;
};

export type DashboardStats = {
  total_searches: number;
  total_matches: number;
  total_wanted_profiles: number;
  verified_matches: number;
  searches_today: number;
  matches_today: number;
};

export type WantedProfile = {
  id: number;
  full_name: string;
  aliases?: string;
  date_of_birth?: string;
  nationality?: string;
  description?: string;
  charges?: string;
  alert_level: string;
  is_active: boolean;
  created_at: string;
  embedding_count?: number;
};

export type MatchRecord = {
  id: number;
  user_id: number;
  profile_id?: number;
  confidence: number;
  distance: number;
  matched: boolean;
  verified?: boolean;
  verified_at?: string;
  notes?: string;
  created_at: string;
};

function getToken(): string | null {
  return localStorage.getItem('access_token');
}

async function request<T>(
  path: string,
  options: RequestInit & { body?: object } = {}
): Promise<T> {
  const { body, ...init } = options;
  const token = getToken();
  const headers: HeadersInit = {
    ...(init.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    body: body instanceof FormData ? body : (body ? JSON.stringify(body) : undefined),
  });
  if (res.status === 401) {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    window.dispatchEvent(new Event('auth-logout'));
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || JSON.stringify(err));
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<TokenResponse>('/auth/login', { method: 'POST', body: { email, password } }),
    refresh: () =>
      request<TokenResponse>('/auth/refresh', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('refresh_token')}` },
      }),
    me: () => request<User>('/auth/me'),
  },
  face: {
    process: (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return request<MatchResult>('/face/process', { method: 'POST', body: fd });
    },
  },
  dashboard: {
    stats: () => request<DashboardStats>('/dashboard/stats'),
  },
  wanted: {
    list: (params?: { skip?: number; limit?: number; active_only?: boolean }) => {
      const sp = new URLSearchParams();
      if (params?.skip != null) sp.set('skip', String(params.skip));
      if (params?.limit != null) sp.set('limit', String(params.limit));
      if (params?.active_only != null) sp.set('active_only', String(params.active_only));
      const q = sp.toString();
      return request<WantedProfile[]>(`/wanted${q ? `?${q}` : ''}`);
    },
    get: (id: number) => request<WantedProfile>(`/wanted/${id}`),
    create: (data: Partial<WantedProfile> & { full_name: string }) =>
      request<WantedProfile>('/wanted', { method: 'POST', body: data }),
    update: (id: number, data: Partial<WantedProfile>) =>
      request<WantedProfile>(`/wanted/${id}`, { method: 'PATCH', body: data }),
    delete: (id: number) => request<void>(`/wanted/${id}`, { method: 'DELETE' }),
    addEmbedding: (profileId: number, file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return request<{ status: string }>(`/wanted/${profileId}/embeddings`, { method: 'POST', body: fd });
    },
    deleteEmbeddings: (profileId: number) =>
      request<void>(`/wanted/${profileId}/embeddings`, { method: 'DELETE' }),
  },
  matches: {
    list: (params?: { skip?: number; limit?: number; matched_only?: boolean }) => {
      const sp = new URLSearchParams();
      if (params?.skip != null) sp.set('skip', String(params.skip));
      if (params?.limit != null) sp.set('limit', String(params.limit));
      if (params?.matched_only != null) sp.set('matched_only', String(params.matched_only));
      const q = sp.toString();
      return request<MatchRecord[]>(`/matches${q ? `?${q}` : ''}`);
    },
    get: (id: number) => request<MatchRecord>(`/matches/${id}`),
    verify: (id: number, verified: boolean, notes?: string) =>
      request<MatchRecord>(`/matches/${id}/verify`, { method: 'PATCH', body: { verified, notes } }),
  },
  admin: {
    users: () => request<User[]>('/admin/users'),
    createUser: (data: { email: string; password: string; full_name: string; role: string }) =>
      request<User>('/admin/users', { method: 'POST', body: data }),
    setUserActive: (userId: number, active: boolean) =>
      request<{ status: string; is_active: boolean }>(`/admin/users/${userId}/active`, {
        method: 'PATCH',
        body: { active },
      }),
  },
  audit: {
    list: (params?: { skip?: number; limit?: number; action?: string }) => {
      const sp = new URLSearchParams();
      if (params?.skip != null) sp.set('skip', String(params.skip));
      if (params?.limit != null) sp.set('limit', String(params.limit));
      if (params?.action) sp.set('action', params.action);
      const q = sp.toString();
      return request<AuditLogEntry[]>(`/audit${q ? `?${q}` : ''}`);
    },
  },
};

export type AuditLogEntry = {
  id: number;
  user_id?: number;
  action: string;
  resource?: string;
  resource_id?: number;
  details?: string;
  ip_address?: string;
  created_at: string;
};
