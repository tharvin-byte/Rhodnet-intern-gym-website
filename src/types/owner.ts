export type OwnerTab =
  | 'dashboard'
  | 'members'
  | 'staff'
  | 'schedule'
  | 'finance'
  | 'leads'
  | 'maintenance'
  | 'reports';

export interface GymBranch {
  id: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  managerName: string;
  activeMembersCount: number;
  monthlyRevenue: number;
  openTicketsCount: number;
  capacity: number;
  operatingHours: string;
  status: 'Active' | 'Renovation' | 'Planning';
}

export interface OwnerStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Trainer' | 'Front Desk' | 'Operations Manager' | 'Facility Tech' | 'Nutritionist';
  branchId: string;
  branchName: string;
  status: 'On Duty' | 'Off Duty' | 'On Leave' | 'Inactive';
  assignedClientsCount: number;
  weeklyHours: number;
  specialization?: string;
  avatarUrl?: string;
  joinedDate: string;
}

export interface OwnerMemberRecord {
  id: string;
  memberNumber: string;
  name: string;
  email: string;
  phone: string;
  branchId: string;
  branchName: string;
  planName: string;
  planTier: 'Basic' | 'Premium' | 'Elite' | 'Specialized';
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Paused' | 'Pending';
  assignedTrainerId?: string;
  assignedTrainerName?: string;
  expiryDate: string;
  renewalDue: string;
  monthlyRate: number;
  joinedDate: string;
  attendanceCountThisMonth: number;
  completedWorkoutsCount: number;
}

export interface MembershipPlanConfig {
  id: string;
  name: string;
  tier: 'Basic' | 'Premium' | 'Elite' | 'Specialized';
  monthlyRate: number;
  quarterlyRate: number;
  annualRate: number;
  description: string;
  benefits: string[];
  eligibleBranches: string[]; // branch IDs or ['all']
  ptSessionsIncluded: number;
  recoverySessionsIncluded: number;
  guestPassesPerMonth: number;
  isActive: boolean;
  memberCount: number;
}

export interface LeadItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  branchId: string;
  branchName: string;
  interestedPlan: string;
  source: 'Website Form' | 'Walk-in' | 'Instagram / Social' | 'Member Referral' | 'Corporate Partner' | 'Phone';
  stage: 'New Enquiry' | 'Contacted' | 'Trial Booked' | 'Trial Attended' | 'Converted' | 'Lost';
  assignedStaffId?: string;
  assignedStaffName: string;
  trialDate?: string;
  notes: string;
  createdAt: string;
  nextFollowUpDate: string;
  lostReason?: string;
}

export interface ExpenseItem {
  id: string;
  branchId: string;
  branchName: string;
  category: 'Rent & Lease' | 'Staff Payroll' | 'Utilities & Power' | 'Equipment Purchase' | 'Maintenance & Repairs' | 'Marketing & Ads' | 'Supplements & Retail';
  vendor: string;
  amount: number;
  date: string;
  status: 'Paid' | 'Pending Approval' | 'Scheduled';
  description: string;
  receiptNumber?: string;
}

export interface EquipmentRecord {
  id: string;
  qrCode: string;
  name: string;
  category: 'Free Weights' | 'Olympic Platforms' | 'Cardio Equipment' | 'Selectorized Machines' | 'Recovery & Spa' | 'Functional Rig';
  branchId: string;
  branchName: string;
  location: string;
  condition: 'Optimal' | 'Requires Maintenance' | 'Out of Order';
  purchaseDate: string;
  lastInspectionDate: string;
  nextServiceDate: string;
  openIssuesCount: number;
}

export interface BranchComparisonMetrics {
  branchId: string;
  branchName: string;
  activeMembers: number;
  newJoins: number;
  cancellations: number;
  revenueCollected: number;
  outstandingDues: number;
  retentionRate: number; // percentage
  avgDailyAttendance: number;
  classOccupancyRate: number; // percentage
  trainerUtilizationRate: number; // percentage
  openMaintenanceTickets: number;
  avgResolutionHours: number;
  // Normalized metrics for fair comparison
  revenuePerMember: number;
  attendancePerMember: number;
}
