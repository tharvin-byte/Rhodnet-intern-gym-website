const STORAGE_KEY_SESSION = 'fitclub_client_session';
const TAB_STORAGE_KEY_SESSION = 'fitclub_tab_session';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface StoredSessionShape {
  token?: string;
  user?: { id?: string; role?: string };
  expiresAt?: number;
}

function getStoredSession(): StoredSessionShape | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      sessionStorage.getItem(TAB_STORAGE_KEY_SESSION) ||
      localStorage.getItem(STORAGE_KEY_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSessionShape;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; retryOn401?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, retryOn401 = true, headers, ...rest } = options;
  const currentSession = skipAuth ? null : getStoredSession();
  const token = currentSession?.token ?? null;

  const res = await fetch(path, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  if (res.status === 401 && !skipAuth && retryOn401) {
    const refreshed = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshed.ok) {
      const data = (await refreshed.json()) as {
        user?: { id?: string; role?: string };
        token: string;
        expiresAt: number;
      };
      const expectedRole = currentSession?.user?.role;
      // Guard against browser-wide refresh cookie from another role's tab hijacking this tab
      if (!expectedRole || data.user?.role === expectedRole) {
        sessionStorage.setItem(TAB_STORAGE_KEY_SESSION, JSON.stringify(data));
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(data));
        return request<T>(path, { ...options, retryOn401: false });
      }
    }
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      (body as { error?: string; detail?: string }).error ||
        (body as { detail?: string }).detail ||
        `Request failed (${res.status})`
    );
  }

  return body as T;
}

export const apiClient = {
  get: <T>(path: string, opts?: { skipAuth?: boolean }) =>
    request<T>(path, { method: 'GET', ...opts }),
  post: <T>(path: string, data?: unknown, opts?: { skipAuth?: boolean }) =>
    request<T>(path, { method: 'POST', body: data ? JSON.stringify(data) : undefined, ...opts }),
  patch: <T>(path: string, data?: unknown, opts?: { skipAuth?: boolean }) =>
    request<T>(path, { method: 'PATCH', body: data ? JSON.stringify(data) : undefined, ...opts }),
  put: <T>(path: string, data?: unknown, opts?: { skipAuth?: boolean }) =>
    request<T>(path, { method: 'PUT', body: data ? JSON.stringify(data) : undefined, ...opts }),
  delete: <T>(path: string, opts?: { skipAuth?: boolean }) =>
    request<T>(path, { method: 'DELETE', ...opts }),
};
