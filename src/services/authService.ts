import type { User, AuthSession } from '../types/auth';

const STORAGE_KEY_SESSION = 'fitclub_client_session';
const STORAGE_KEY_USERS = 'fitclub_registered_users';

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

// Known existing gym members who can activate online accounts
export const EXISTING_GYM_MEMBERS = [
  {
    memberNumber: 'FC-84920',
    email: 'alex.morgan@fitclub.com',
    name: 'Alex Morgan',
    planTier: 'Elite',
    isActivated: true,
  },
  {
    memberNumber: 'FC-10244',
    email: 'sarah.j@example.com',
    name: 'Sarah Jenkins',
    planTier: 'Premium',
    isActivated: false,
  },
  {
    memberNumber: 'FC-99120',
    email: 'david.miller@example.com',
    name: 'David Miller',
    planTier: 'Basic',
    isActivated: false,
  },
];

class AuthService {
  private listeners: Array<(user: User | null) => void> = [];

  constructor() {
    // Ensure default demo client is registered in local storage if not present
    if (typeof window !== 'undefined') {
      const storedUsers = this.getStoredUsers();
      if (!storedUsers.some(u => u.email === DEMO_CLIENT.email)) {
        storedUsers.push(DEMO_CLIENT);
        localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(storedUsers));
      }
    }
  }

  private getStoredUsers(): User[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_USERS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SESSION);
      if (!raw) return null;
      const session: AuthSession = JSON.parse(raw);
      if (session.expiresAt && Date.now() > session.expiresAt) {
        this.logout();
        return null;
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
    const user = this.getCurrentUser();
    return user !== null && user.role === 'CLIENT';
  }

  public async login(email: string, password: string): Promise<User> {
    // Artificial latency for authentic async feel
    await new Promise(r => setTimeout(r, 400));

    const cleanEmail = email.trim().toLowerCase();

    // Demo client quick path
    if (cleanEmail === DEMO_CLIENT.email.toLowerCase() && (password === 'Password123!' || password === 'demo')) {
      const session: AuthSession = {
        user: DEMO_CLIENT,
        token: 'mock-jwt-client-' + Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
      this.notify(DEMO_CLIENT);
      return DEMO_CLIENT;
    }

    // Check registered users
    const users = this.getStoredUsers();
    const found = users.find(u => u.email.toLowerCase() === cleanEmail);

    if (found && password.length >= 6) {
      if (found.role !== 'CLIENT') {
        throw new Error('Access denied. This portal is for gym members only.');
      }
      const session: AuthSession = {
        user: found,
        token: 'mock-jwt-client-' + Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
      this.notify(found);
      return found;
    }

    throw new Error('Invalid email or password. Please verify your credentials or use the demo login.');
  }

  public async register(params: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    preferredPlan?: string;
  }): Promise<{ user: User; message: string }> {
    await new Promise(r => setTimeout(r, 450));

    const cleanEmail = params.email.trim().toLowerCase();
    const users = this.getStoredUsers();

    if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email address already exists. Please log in.');
    }

    // Explicitly enforce CLIENT role. Visitors can NEVER register as TRAINER or OWNER.
    const newUser: User = {
      id: 'usr-client-' + Math.random().toString(36).substring(2, 9),
      email: cleanEmail,
      name: params.name.trim(),
      role: 'CLIENT',
      membershipId: 'mem-' + Math.floor(10000 + Math.random() * 90000),
      memberNumber: 'FC-' + Math.floor(10000 + Math.random() * 90000),
      phone: params.phone,
      joinedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      assignedTrainerName: 'Coach Marcus Vance',
    };

    users.push(newUser);
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));

    // Auto-login registered client
    const session: AuthSession = {
      user: newUser,
      token: 'mock-jwt-client-' + Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    this.notify(newUser);

    return {
      user: newUser,
      message: 'Account created successfully. Welcome to FitClub!',
    };
  }

  public async activateExistingMember(memberNumber: string, email: string): Promise<{ user: User; message: string }> {
    await new Promise(r => setTimeout(r, 450));

    const cleanNumber = memberNumber.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    const record = EXISTING_GYM_MEMBERS.find(
      m => m.memberNumber === cleanNumber && m.email.toLowerCase() === cleanEmail
    );

    if (!record) {
      throw new Error('No matching membership record found. Please verify your member ID and registered email or visit the front desk.');
    }

    const users = this.getStoredUsers();
    let user = users.find(u => u.email.toLowerCase() === cleanEmail);

    if (!user) {
      user = {
        id: 'usr-' + record.memberNumber.toLowerCase(),
        email: record.email,
        name: record.name,
        role: 'CLIENT',
        membershipId: 'mem-' + record.memberNumber.replace('FC-', ''),
        memberNumber: record.memberNumber,
        joinedDate: 'Oct 12, 2023',
        assignedTrainerName: 'Coach Marcus Vance',
      };
      users.push(user);
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    }

    const session: AuthSession = {
      user,
      token: 'mock-jwt-client-' + Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    this.notify(user);

    return {
      user,
      message: `Membership ${record.memberNumber} activated successfully. Welcome to your portal, ${record.name}!`,
    };
  }

  public async requestPasswordReset(email: string): Promise<{ message: string }> {
    void email;
    await new Promise(r => setTimeout(r, 350));
    // Timing-attack and enumeration safe: always return positive message
    return {
      message: 'If an account exists for that email address, a secure password reset link has been dispatched.',
    };
  }

  public async resetPassword(newPassword: string): Promise<{ message: string }> {
    await new Promise(r => setTimeout(r, 400));
    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    return {
      message: 'Your password has been reset securely. You may now log in.',
    };
  }

  public logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY_SESSION);
    }
    this.notify(null);
  }

  public subscribe(callback: (user: User | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.getCurrentUser());
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notify(user: User | null): void {
    this.listeners.forEach(l => l(user));
  }
}

export const authService = new AuthService();
