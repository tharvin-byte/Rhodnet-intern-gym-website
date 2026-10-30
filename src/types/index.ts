export type NavSection = 'home' | 'transformations' | 'experience' | 'plans';

export interface CelebrityCard {
  id: string;
  name: string;
  profession: string;
  image: string;
  isVerifiedPlaceholder: boolean;
  statusNote: string;
}

export type TransformationCategory = 'All' | 'Weight Loss' | 'Muscle Gain' | 'Strength' | 'Fitness';

export interface TransformationItem {
  id: string;
  memberLabel: string;
  name?: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Other';
  challenges?: string;
  country?: string;
  goals?: string;
  category: Exclude<TransformationCategory, 'All'>;
  timeframe: string;
  resultLabel: string;
  story: string;
  beforeImage: string;
  afterImage: string;
  isPlaceholderConsent: boolean;
  tags?: string[];
  startingStats?: string;
  achievedStats?: string;
  coachNotes?: string;
}

export type ExperienceCategory = 'All' | 'Videos' | 'Images' | 'Member Stories';

export interface ExperienceItem {
  id: string;
  title: string;
  type: Exclude<ExperienceCategory, 'All'>;
  categoryLabel: string;
  thumbnail: string;
  excerpt: string;
  videoUrl?: string;
  authorOrSpeaker?: string;
  tag: string;
  rating?: number;
  service?: string;
}

export interface PlanItem {
  id: string;
  name: string;
  tagline: string;
  features: string[];
  isPopular?: boolean;
  ctaText: string;
  recommendedFor: string;
  configurationNotice: string;
  specialtyBadge?: string;
  category?: 'membership' | 'specialized';
}

export interface ContactFormData {
  fullName: string;
  email: string;
  phone: string;
  goal: string;
  preferredPlan: string;
  message: string;
}

