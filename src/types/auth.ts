export type UserRole = 'CLIENT' | 'TRAINER' | 'OWNER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  membershipId: string;
  memberNumber: string;
  phone?: string;
  joinedDate: string;
  assignedTrainerId?: string;
  assignedTrainerName?: string;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: number;
}

