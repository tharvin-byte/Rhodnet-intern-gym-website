import type { User, AuthSession } from '../types/auth';
import { apiClient } from './apiClient';

const STORAGE_KEY_SESSION = 'fitclub_client_session';
const TAB_STORAGE_KEY_SESSION = 'fitclub_tab_session';

export const SESSION_RESET_EVENT = 'fitclub:session-reset';

export const DEMO_CLIENT: User = {
  id: 'usr-client-01',
  email: 'alex.morgan@fitclub.com',
  name: 'Alex Morgan',
  role: 'CLIENT',
  membershipId: 'mem-84920',
  memberNumber: 'FC-84920',
  phone: '+1 (555) 234-8901',
  joinedDate: 'Jan 15, 2024',
  assignedTrainerId: 'tr-marcus',
  assignedTrainerName: 'Coach Marcus Vance',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
};

export const DEMO_TRAINER: User = {
  id: 'tr-marcus',
  email: 'marcus.vance@fitclub.com',
  name: 'Coach Marcus Vance',
  role: 'TRAINER',
  membershipId: 'staff-01',
  memberNumber: 'FC-STAFF-01',
  phone: '+1 (555) 890-1234',
  joinedDate: 'Mar 10, 2022',
  avatarUrl: 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=400&q=80',
};

export const DEMO_OWNER: User = {
  id: 'usr-owner-01',
  email: 'owner@fitclub.com',
  name: 'Elena Rostova',
  role: 'OWNER',
  membershipId: 'exec-01',
  memberNumber: 'FC-OWNER-01',
  phone: '+1 (555) 777-9900',
  joinedDate: 'Jan 01, 2020',
  avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
};

class AuthService {
  private listeners: Array<(user: User | null) => void> = [];

  public getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw =
        sessionStorage.getItem(TAB_STORAGE_KEY_SESSION) ||
        localStorage.getItem(STORAGE_KEY_SESSION);
      if (!raw) return null;
      const session: AuthSession = JSON.parse(raw);
      if (session.expiresAt && Date.now() > session.expiresAt) {
        this.logout();
        return null;
      }
      if (!sessionStorage.getItem(TAB_STORAGE_KEY_SESSION)) {
        sessionStorage.setItem(TAB_STORAGE_KEY_SESSION, raw);
      }
      return session;
    } catch {
      return null;
    }
  }

  public getCurrentUser(): User | null {
    const session = this.getSession();
    return session ? session.user : null;
  }

  public isAuthenticated(): boolean {
    return this.getCurrentUser() !== null;
  }

  public isClient(): boolean {
    return this.getCurrentUser()?.role === 'CLIENT';
  }

  public isTrainer(): boolean {
    return this.getCurrentUser()?.role === 'TRAINER';
  }

  public isOwner(): boolean {
    return this.getCurrentUser()?.role === 'OWNER';
  }

  private emitReset(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SESSION_RESET_EVENT));
    }
  }

  private persistSession(session: AuthSession, resetStores = true): User {
    if (typeof window !== 'undefined') {
      const serialized = JSON.stringify(session);
      sessionStorage.setItem(TAB_STORAGE_KEY_SESSION, serialized);
      localStorage.setItem(STORAGE_KEY_SESSION, serialized);
    }
    if (resetStores) {
      this.emitReset();
    }
    this.notify(session.user);
    return session.user;
  }

  public async refreshCurrentUser(): Promise<User | null> {
    const current = this.getSession();
    if (!current) return null;
    try {
      const res = await apiClient.get<{ user: User }>('/api/auth/me');
      if (res?.user && res.user.id === current.user.id) {
        const updatedSession: AuthSession = { ...current, user: res.user };
        const serialized = JSON.stringify(updatedSession);
        sessionStorage.setItem(TAB_STORAGE_KEY_SESSION, serialized);
        try {
          const lsRaw = localStorage.getItem(STORAGE_KEY_SESSION);
          if (lsRaw) {
            const lsParsed = JSON.parse(lsRaw) as AuthSession;
            if (lsParsed.user?.id === res.user.id) {
              localStorage.setItem(STORAGE_KEY_SESSION, serialized);
            }
          }
        } catch {
          // ignore
        }
        this.notify(res.user);
        return res.user;
      }
      return current.user;
    } catch {
      return current.user;
    }
  }

  public async login(
    email: string,
    password: string,
    requiredRole?: 'CLIENT' | 'TRAINER' | 'OWNER'
  ): Promise<User> {
    const session = await apiClient.post<AuthSession>(
      '/api/auth/login',
      { email, password, requiredRole },
      { skipAuth: true }
    );
    return this.persistSession(session, true);
  }

  public async register(params: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    preferredPlan?: string;
  }): Promise<{ user: User; message: string }> {
    const res = await apiClient.post<AuthSession & { message: string }>(
      '/api/auth/register',
      params,
      { skipAuth: true }
    );
    const user = this.persistSession(
      {
        user: res.user,
        token: res.token,
        expiresAt: res.expiresAt,
      },
      true
    );
    return { user, message: res.message };
  }

  public async activateExistingMember(
    memberNumber: string,
    email: string
  ): Promise<{ user: User; message: string }> {
    const res = await apiClient.post<AuthSession & { message: string }>(
      '/api/auth/activate-member',
      { memberNumber, email },
      { skipAuth: true }
    );
    const user = this.persistSession(
      {
        user: res.user,
        token: res.token,
        expiresAt: res.expiresAt,
      },
      true
    );
    return { user, message: res.message };
  }

  public async requestPasswordReset(email: string): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>(
      '/api/auth/forgot-password',
      { email },
      { skipAuth: true }
    );
  }

  public async resetPassword(newPassword: string, token?: string): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>(
      '/api/auth/reset-password',
      { newPassword, token },
      { skipAuth: true }
    );
  }

  public logout(): void {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(TAB_STORAGE_KEY_SESSION);
      localStorage.removeItem(STORAGE_KEY_SESSION);
    }
    this.emitReset();
    void apiClient.post('/api/auth/logout', undefined, { skipAuth: true }).catch(() => undefined);
    this.notify(null);
  }

  public subscribe(callback: (user: User | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.getCurrentUser());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private notify(user: User | null): void {
    this.listeners.forEach((cb) => cb(user));
  }
}

export const authService = new AuthService();
