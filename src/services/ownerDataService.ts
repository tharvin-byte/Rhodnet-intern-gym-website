import type {
  GymBranch,
  OwnerStaffMember,
  OwnerMemberRecord,
  MembershipPlanConfig,
  LeadItem,
  ExpenseItem,
  EquipmentRecord,
  BranchComparisonMetrics,
} from '../types/owner';
import { portalDataService } from './portalDataService';
import type { ServiceRequest, IssueTicket } from '../types/portal';

const STORAGE_KEY_BRANCHES = 'fitclub_owner_branches';
const STORAGE_KEY_STAFF = 'fitclub_owner_staff';
const STORAGE_KEY_MEMBERS = 'fitclub_owner_members';
const STORAGE_KEY_PLANS = 'fitclub_owner_membership_plans';
const STORAGE_KEY_LEADS = 'fitclub_owner_leads';
const STORAGE_KEY_EXPENSES = 'fitclub_owner_expenses';
const STORAGE_KEY_EQUIPMENT = 'fitclub_owner_equipment';

export const INITIAL_BRANCHES: GymBranch[] = [
  {
    id: 'br-downtown',
    name: 'Downtown Metro Flagship',
    code: 'DT-01',
    address: '1200 Grand Avenue, Financial Core',
    city: 'Metro City',
    phone: '(555) 234-8901',
    managerName: 'Coach Marcus Vance',
    activeMembersCount: 420,
    monthlyRevenue: 68450,
    openTicketsCount: 2,
    capacity: 500,
    operatingHours: '24/7 Access (Staffed: 6:00 AM - 10:00 PM)',
    status: 'Active',
  },
  {
    id: 'br-olympic',
    name: 'Olympic District Hub',
    code: 'OL-02',
    address: '450 Podium Boulevard, Sports District',
    city: 'Metro City',
    phone: '(555) 876-1200',
    managerName: 'Sarah Lin',
    activeMembersCount: 310,
    monthlyRevenue: 51200,
    openTicketsCount: 1,
    capacity: 400,
    operatingHours: '5:00 AM - 11:00 PM Daily',
    status: 'Active',
  },
  {
    id: 'br-westend',
    name: 'West End Recovery Club',
    code: 'WE-03',
    address: '880 Coastal Highway, Marina Promenade',
    city: 'Metro City',
    phone: '(555) 432-7650',
    managerName: 'Jordan Miller',
    activeMembersCount: 245,
    monthlyRevenue: 43100,
    openTicketsCount: 3,
    capacity: 300,
    operatingHours: '6:00 AM - 10:00 PM Daily',
    status: 'Active',
  },
];

export const INITIAL_STAFF: OwnerStaffMember[] = [
  {
    id: 'st-01',
    name: 'Coach Marcus Vance',
    email: 'marcus.vance@fitclub.com',
    phone: '(555) 321-7890',
    role: 'Trainer',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    status: 'On Duty',
    assignedClientsCount: 14,
    weeklyHours: 38,
    specialization: 'Strength & Hypertrophy, Biomechanical Optimization',
    joinedDate: '2024-03-15',
  },
  {
    id: 'st-02',
    name: 'Sarah Lin',
    email: 'sarah.lin@fitclub.com',
    phone: '(555) 456-1122',
    role: 'Operations Manager',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    status: 'On Duty',
    assignedClientsCount: 8,
    weeklyHours: 40,
    specialization: 'Olympic Weightlifting & Facilities Ops',
    joinedDate: '2023-11-01',
  },
  {
    id: 'st-03',
    name: 'Jordan Miller',
    email: 'jordan.miller@fitclub.com',
    phone: '(555) 789-3344',
    role: 'Facility Tech',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    status: 'On Duty',
    assignedClientsCount: 0,
    weeklyHours: 35,
    specialization: 'Biomechanical Equipment Maintenance & Cryo Systems',
    joinedDate: '2024-01-20',
  },
  {
    id: 'st-04',
    name: 'Chloe Rivera',
    email: 'chloe.rivera@fitclub.com',
    phone: '(555) 901-5566',
    role: 'Front Desk',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    status: 'On Duty',
    assignedClientsCount: 0,
    weeklyHours: 32,
    specialization: 'Member Concierge, Check-in Auditing & Client Onboarding',
    joinedDate: '2024-06-10',
  },
  {
    id: 'st-05',
    name: 'David Chen',
    email: 'david.chen@fitclub.com',
    phone: '(555) 234-7788',
    role: 'Trainer',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    status: 'Off Duty',
    assignedClientsCount: 11,
    weeklyHours: 36,
    specialization: 'Conditioning, VO2 Max Protocols & Speed Development',
    joinedDate: '2024-04-02',
  },
  {
    id: 'st-06',
    name: 'Emily Torres',
    email: 'emily.torres@fitclub.com',
    phone: '(555) 678-9900',
    role: 'Nutritionist',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    status: 'On Duty',
    assignedClientsCount: 9,
    weeklyHours: 30,
    specialization: 'Macro Periodization, Sauna/Infrared Recovery Protocols',
    joinedDate: '2024-05-18',
  },
];

export const INITIAL_OWNER_MEMBERS: OwnerMemberRecord[] = [
  {
    id: 'usr-client-01',
    memberNumber: 'FC-84920',
    name: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    phone: '(555) 019-2834',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    planName: 'Elite Athletic All-Access',
    planTier: 'Elite',
    status: 'Active',
    assignedTrainerId: 'usr-trainer-01',
    assignedTrainerName: 'Coach Marcus Vance',
    expiryDate: '2027-10-31',
    renewalDue: '2027-10-15',
    monthlyRate: 249,
    joinedDate: '2025-01-15',
    attendanceCountThisMonth: 18,
    completedWorkoutsCount: 42,
  },
  {
    id: 'usr-client-02',
    memberNumber: 'FC-99120',
    name: 'David Miller',
    email: 'david.miller@example.com',
    phone: '(555) 438-9912',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    planName: 'Basic Plan',
    planTier: 'Basic',
    status: 'Expiring Soon',
    assignedTrainerId: 'usr-trainer-01',
    assignedTrainerName: 'Coach Marcus Vance',
    expiryDate: '2026-11-05',
    renewalDue: '2026-11-05',
    monthlyRate: 79,
    joinedDate: '2025-11-05',
    attendanceCountThisMonth: 12,
    completedWorkoutsCount: 26,
  },
  {
    id: 'usr-client-03',
    memberNumber: 'FC-77410',
    name: 'Samantha Wright',
    email: 'samantha.w@example.com',
    phone: '(555) 312-8877',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    planName: 'Premium Plan',
    planTier: 'Premium',
    status: 'Active',
    assignedTrainerId: 'st-02',
    assignedTrainerName: 'Sarah Lin',
    expiryDate: '2027-04-12',
    renewalDue: '2027-04-01',
    monthlyRate: 149,
    joinedDate: '2025-04-12',
    attendanceCountThisMonth: 15,
    completedWorkoutsCount: 38,
  },
  {
    id: 'usr-client-04',
    memberNumber: 'FC-65230',
    name: 'Carlos Mendoza',
    email: 'carlos.m@example.com',
    phone: '(555) 987-6543',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    planName: 'Specialized Hybrid Powerlifting',
    planTier: 'Specialized',
    status: 'Active',
    assignedTrainerId: 'usr-trainer-01',
    assignedTrainerName: 'Coach Marcus Vance',
    expiryDate: '2027-08-20',
    renewalDue: '2027-08-10',
    monthlyRate: 199,
    joinedDate: '2025-08-20',
    attendanceCountThisMonth: 21,
    completedWorkoutsCount: 54,
  },
  {
    id: 'usr-client-05',
    memberNumber: 'FC-54120',
    name: 'Jessica Taylor',
    email: 'jessica.t@example.com',
    phone: '(555) 654-3210',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    planName: 'Premium Plan',
    planTier: 'Premium',
    status: 'Paused',
    assignedTrainerId: 'st-06',
    assignedTrainerName: 'Emily Torres',
    expiryDate: '2027-02-14',
    renewalDue: '2027-02-01',
    monthlyRate: 149,
    joinedDate: '2025-02-14',
    attendanceCountThisMonth: 4,
    completedWorkoutsCount: 19,
  },
  {
    id: 'usr-client-06',
    memberNumber: 'FC-44910',
    name: 'Rachel Evans',
    email: 'rachel.e@example.com',
    phone: '(555) 789-0123',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    planName: 'Elite Athletic All-Access',
    planTier: 'Elite',
    status: 'Active',
    assignedTrainerId: 'st-05',
    assignedTrainerName: 'David Chen',
    expiryDate: '2027-06-30',
    renewalDue: '2027-06-15',
    monthlyRate: 249,
    joinedDate: '2025-06-30',
    attendanceCountThisMonth: 16,
    completedWorkoutsCount: 34,
  },
  {
    id: 'usr-client-07',
    memberNumber: 'FC-33820',
    name: 'Liam Scott',
    email: 'liam.s@example.com',
    phone: '(555) 210-9876',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    planName: 'Basic Plan',
    planTier: 'Basic',
    status: 'Expired',
    expiryDate: '2026-10-15',
    renewalDue: '2026-10-15',
    monthlyRate: 79,
    joinedDate: '2024-10-15',
    attendanceCountThisMonth: 0,
    completedWorkoutsCount: 14,
  },
];

export const INITIAL_MEMBERSHIP_PLANS: MembershipPlanConfig[] = [
  {
    id: 'basic',
    name: 'Basic Plan',
    tier: 'Basic',
    monthlyRate: 79,
    quarterlyRate: 219,
    annualRate: 799,
    description: 'Standard access for independent self-directed lifters to calibrated gym floor and cardio equipment.',
    benefits: [
      'Standard 24/7 gym access across home facility',
      'Full resistance and cardio machinery usage',
      'Locker room and private rain shower access',
      'Digital workout logging via FitClub Mobile Portal',
    ],
    eligibleBranches: ['all'],
    ptSessionsIncluded: 0,
    recoverySessionsIncluded: 0,
    guestPassesPerMonth: 0,
    isActive: true,
    memberCount: 342,
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    tier: 'Premium',
    monthlyRate: 149,
    quarterlyRate: 419,
    annualRate: 1499,
    description: 'The ideal balance of personalized guidance, group strength classes, and recovery access.',
    benefits: [
      'Multi-branch all-access (Downtown, Olympic, West End)',
      'Unlimited group fitness and high-intensity squad classes',
      '2 complimentary monthly 1-on-1 personal coaching check-ins',
      'Infrared sauna and cold plunge spa access (2x/week)',
      '2 guest day-passes per month',
    ],
    eligibleBranches: ['all'],
    ptSessionsIncluded: 2,
    recoverySessionsIncluded: 8,
    guestPassesPerMonth: 2,
    isActive: true,
    memberCount: 486,
  },
  {
    id: 'elite',
    name: 'Elite Athletic All-Access',
    tier: 'Elite',
    monthlyRate: 249,
    quarterlyRate: 699,
    annualRate: 2499,
    description: 'Full unconstrained VIP coaching and sports science access with dedicated private trainer programming.',
    benefits: [
      'Dedicated certified coach assignment and tailored programming',
      'Weekly 1-on-1 personal coaching and biomechanical assessments',
      'Unrestricted daily access to Cryo Spa, Infrared Pods, and Normatec',
      'Advanced biometric DEXA and metabolic reporting',
      'VIP lounge, towel service and priority class reservations',
      'Unlimited guest passes (accompanying member)',
    ],
    eligibleBranches: ['all'],
    ptSessionsIncluded: 4,
    recoverySessionsIncluded: 30,
    guestPassesPerMonth: 99,
    isActive: true,
    memberCount: 147,
  },
  {
    id: 'specialized-power',
    name: 'Specialized Hybrid Powerlifting',
    tier: 'Specialized',
    monthlyRate: 199,
    quarterlyRate: 550,
    annualRate: 1999,
    description: 'Custom programming for competitive barbell athletes, Olympic lifting platforms, and calibrated plates.',
    benefits: [
      'Dedicated platform reservation windows',
      'Calibrated steel plates and specialized barbells access',
      'Monthly technique video review and 1RM bar-path analysis',
      'Recovery contrast baths access',
    ],
    eligibleBranches: ['br-downtown', 'br-olympic'],
    ptSessionsIncluded: 2,
    recoverySessionsIncluded: 4,
    guestPassesPerMonth: 1,
    isActive: true,
    memberCount: 78,
  },
];

export const INITIAL_LEADS: LeadItem[] = [
  {
    id: 'lead-01',
    name: 'Jonathan Reynolds',
    email: 'jreynolds.exec@gmail.com',
    phone: '(555) 789-2140',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    interestedPlan: 'Elite Athletic All-Access',
    source: 'Website Form',
    stage: 'Trial Booked',
    assignedStaffName: 'Coach Marcus Vance',
    trialDate: '2026-11-02',
    notes: 'Interested in strength coaching after shoulder rehab. Requested 1-on-1 assessment.',
    createdAt: '2026-10-27',
    nextFollowUpDate: '2026-11-01',
  },
  {
    id: 'lead-02',
    name: 'Natasha Romanova',
    email: 'natasha.r@techcorp.io',
    phone: '(555) 432-8819',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    interestedPlan: 'Premium Plan',
    source: 'Instagram / Social',
    stage: 'Contacted',
    assignedStaffName: 'Emily Torres',
    notes: 'Enquired about cryo plunge and contrast sauna schedule.',
    createdAt: '2026-10-28',
    nextFollowUpDate: '2026-10-31',
  },
  {
    id: 'lead-03',
    name: 'Marcus Brody',
    email: 'mbrody@brodycap.com',
    phone: '(555) 901-3321',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    interestedPlan: 'Elite Athletic All-Access',
    source: 'Member Referral',
    stage: 'Trial Attended',
    assignedStaffName: 'Coach Marcus Vance',
    trialDate: '2026-10-29',
    notes: 'Attended session with Alex Morgan. Very satisfied, preparing membership agreement.',
    createdAt: '2026-10-24',
    nextFollowUpDate: '2026-10-31',
  },
  {
    id: 'lead-04',
    name: 'Claire Beauchamp',
    email: 'claire.b@hospital.med',
    phone: '(555) 678-4455',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    interestedPlan: 'Basic Plan',
    source: 'Walk-in',
    stage: 'New Enquiry',
    assignedStaffName: 'Sarah Lin',
    notes: 'Night shift nurse needing 24-hour quiet training slot.',
    createdAt: '2026-10-30',
    nextFollowUpDate: '2026-11-01',
  },
  {
    id: 'lead-05',
    name: 'Tyler Durden',
    email: 'tdurden@paperstreet.org',
    phone: '(555) 123-9999',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    interestedPlan: 'Specialized Hybrid Powerlifting',
    source: 'Phone',
    stage: 'Converted',
    assignedStaffName: 'David Chen',
    notes: 'Enrolled in specialized powerlifting plan. Account activated.',
    createdAt: '2026-10-15',
    nextFollowUpDate: 'Completed',
  },
];

export const INITIAL_EXPENSES: ExpenseItem[] = [
  {
    id: 'exp-01',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    category: 'Rent & Lease',
    vendor: 'Grand Tower Properties LLC',
    amount: 18500,
    date: '2026-10-01',
    status: 'Paid',
    description: 'Monthly commercial floor lease - 12,000 sq ft flagship space',
    receiptNumber: 'REC-GTP-1026',
  },
  {
    id: 'exp-02',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    category: 'Staff Payroll',
    vendor: 'ADP Payroll Services',
    amount: 22400,
    date: '2026-10-15',
    status: 'Paid',
    description: 'Bi-weekly trainer coaching draw, front desk and floor staff payroll',
    receiptNumber: 'PR-OCT-01',
  },
  {
    id: 'exp-03',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    category: 'Utilities & Power',
    vendor: 'City Power & Grid',
    amount: 3200,
    date: '2026-10-18',
    status: 'Paid',
    description: 'High-draw electrical HVAC and platform lighting utility bill',
    receiptNumber: 'CPG-88210',
  },
  {
    id: 'exp-04',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    category: 'Maintenance & Repairs',
    vendor: 'Nordic Cryo Technologies',
    amount: 1450,
    date: '2026-10-22',
    status: 'Paid',
    description: 'Cold plunge circulation pump filter overhaul and glycol calibration',
    receiptNumber: 'NCT-9912',
  },
  {
    id: 'exp-05',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    category: 'Equipment Purchase',
    vendor: 'Eleiko Sports USA',
    amount: 4800,
    date: '2026-10-25',
    status: 'Pending Approval',
    description: 'New calibrated IPF competition power bar sets and bumper plates',
    receiptNumber: 'PO-ELE-551',
  },
];

export const INITIAL_EQUIPMENT: EquipmentRecord[] = [
  {
    id: 'eq-dt-01',
    qrCode: 'QR-DT-RACK-01',
    name: 'Rogue Monster RM-6 Power Rack #1',
    category: 'Free Weights',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    location: 'Strength Bay 1 - Platform Left',
    condition: 'Optimal',
    purchaseDate: '2024-02-10',
    lastInspectionDate: '2026-10-15',
    nextServiceDate: '2026-12-15',
    openIssuesCount: 0,
  },
  {
    id: 'eq-dt-02',
    qrCode: 'QR-DT-PLAT-04',
    name: 'Eleiko Olympic Lifting Platform 4',
    category: 'Olympic Platforms',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    location: 'High Performance Zone',
    condition: 'Requires Maintenance',
    purchaseDate: '2024-04-12',
    lastInspectionDate: '2026-10-20',
    nextServiceDate: '2026-11-05',
    openIssuesCount: 1,
  },
  {
    id: 'eq-ol-01',
    qrCode: 'QR-OL-SKI-01',
    name: 'Concept2 SkiErg Station #3',
    category: 'Cardio Equipment',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    location: 'Cardio Deck - North Bay',
    condition: 'Optimal',
    purchaseDate: '2024-06-01',
    lastInspectionDate: '2026-10-18',
    nextServiceDate: '2026-11-18',
    openIssuesCount: 0,
  },
  {
    id: 'eq-we-01',
    qrCode: 'QR-WE-CRYO-02',
    name: 'Cold Plunge Cryo Basin #2',
    category: 'Recovery & Spa',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    location: 'Hydro Recovery Suite',
    condition: 'Requires Maintenance',
    purchaseDate: '2024-08-15',
    lastInspectionDate: '2026-10-25',
    nextServiceDate: '2026-11-01',
    openIssuesCount: 2,
  },
  {
    id: 'eq-we-02',
    qrCode: 'QR-WE-SAUNA-01',
    name: 'Infrared Thermal Sauna Pod A',
    category: 'Recovery & Spa',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    location: 'Thermal Wellness Zone',
    condition: 'Optimal',
    purchaseDate: '2024-09-01',
    lastInspectionDate: '2026-10-22',
    nextServiceDate: '2026-12-01',
    openIssuesCount: 0,
  },
];

class OwnerDataService {
  private getStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }

  private setStorage<T>(key: string, data: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to set localStorage key:', key, e);
    }
  }

  // --- Multi-Branch Management ---
  public getBranches(): GymBranch[] {
    return this.getStorage<GymBranch[]>(STORAGE_KEY_BRANCHES, INITIAL_BRANCHES);
  }

  public getBranch(id: string): GymBranch | undefined {
    return this.getBranches().find(b => b.id === id);
  }

  public updateBranch(branch: GymBranch): void {
    const list = this.getBranches();
    const idx = list.findIndex(b => b.id === branch.id);
    if (idx !== -1) {
      list[idx] = branch;
      this.setStorage(STORAGE_KEY_BRANCHES, list);
    }
  }

  // --- Staff & Trainers ---
  public getStaff(branchId?: string): OwnerStaffMember[] {
    const list = this.getStorage<OwnerStaffMember[]>(STORAGE_KEY_STAFF, INITIAL_STAFF);
    if (branchId && branchId !== 'all') {
      return list.filter(s => s.branchId === branchId);
    }
    return list;
  }

  public addStaff(staffData: Omit<OwnerStaffMember, 'id' | 'joinedDate'>): OwnerStaffMember {
    const list = this.getStaff();
    const newStaff: OwnerStaffMember = {
      ...staffData,
      id: 'st-' + Date.now().toString().slice(-4),
      joinedDate: new Date().toISOString().split('T')[0],
    };
    list.unshift(newStaff);
    this.setStorage(STORAGE_KEY_STAFF, list);
    return newStaff;
  }

  public updateStaff(staff: OwnerStaffMember): void {
    const list = this.getStaff();
    const idx = list.findIndex(s => s.id === staff.id);
    if (idx !== -1) {
      list[idx] = staff;
      this.setStorage(STORAGE_KEY_STAFF, list);
    }
  }

  public deleteStaff(id: string): void {
    const list = this.getStaff();
    const filtered = list.filter(s => s.id !== id);
    this.setStorage(STORAGE_KEY_STAFF, filtered);
  }

  // --- Members & Memberships ---
  public getMembers(branchId?: string): OwnerMemberRecord[] {
    const list = this.getStorage<OwnerMemberRecord[]>(STORAGE_KEY_MEMBERS, INITIAL_OWNER_MEMBERS);
    if (branchId && branchId !== 'all') {
      return list.filter(m => m.branchId === branchId);
    }
    return list;
  }

  public addMember(data: Omit<OwnerMemberRecord, 'id' | 'joinedDate'>): OwnerMemberRecord {
    const list = this.getMembers();
    const newMember: OwnerMemberRecord = {
      ...data,
      id: 'usr-client-' + Date.now().toString().slice(-4),
      joinedDate: new Date().toISOString().split('T')[0],
    };
    list.unshift(newMember);
    this.setStorage(STORAGE_KEY_MEMBERS, list);
    return newMember;
  }

  public updateMember(member: OwnerMemberRecord): void {
    const list = this.getMembers();
    const idx = list.findIndex(m => m.id === member.id);
    if (idx !== -1) {
      list[idx] = member;
      this.setStorage(STORAGE_KEY_MEMBERS, list);
    }
  }

  public reassignTrainer(memberId: string, trainerId: string, trainerName: string, reason?: string): void {
    const list = this.getMembers();
    const member = list.find(m => m.id === memberId);
    if (member) {
      member.assignedTrainerId = trainerId;
      member.assignedTrainerName = trainerName;
      this.setStorage(STORAGE_KEY_MEMBERS, list);

      // Record in service request audit if there was a coach change request
      const requests = this.getRequests();
      const coachChangeReq = requests.find(r => r.type === 'Change Coach' && r.status === 'Submitted');
      if (coachChangeReq) {
        this.handleRequest(coachChangeReq.id, 'Approve', `Reassigned to ${trainerName}. Reason: ${reason || 'Executive reassignment'}`);
      }
    }
  }

  // --- Membership Plans ---
  public getMembershipPlans(): MembershipPlanConfig[] {
    return this.getStorage<MembershipPlanConfig[]>(STORAGE_KEY_PLANS, INITIAL_MEMBERSHIP_PLANS);
  }

  public saveMembershipPlan(plan: MembershipPlanConfig): void {
    const list = this.getMembershipPlans();
    const idx = list.findIndex(p => p.id === plan.id);
    if (idx !== -1) {
      list[idx] = plan;
    } else {
      list.push(plan);
    }
    this.setStorage(STORAGE_KEY_PLANS, list);
  }

  public deleteMembershipPlan(id: string): void {
    const list = this.getMembershipPlans();
    const filtered = list.filter(p => p.id !== id);
    this.setStorage(STORAGE_KEY_PLANS, filtered);
  }

  // --- Renewals ---
  public getRenewals(branchId?: string): { member: OwnerMemberRecord; dueInDays: number; status: string }[] {
    const members = this.getMembers(branchId);
    const today = new Date();
    return members
      .map(m => {
        const dueDate = new Date(m.renewalDue);
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        let status = 'Upcoming';
        if (diffDays < 0) status = 'Overdue';
        else if (diffDays <= 14) status = 'Expiring Soon';
        return { member: m, dueInDays: diffDays, status };
      })
      .sort((a, b) => a.dueInDays - b.dueInDays);
  }

  public processRenewal(memberId: string): void {
    const list = this.getMembers();
    const member = list.find(m => m.id === memberId);
    if (member) {
      // Extend expiry by 1 year
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      member.expiryDate = nextYear.toISOString().split('T')[0];
      const nextDue = new Date(nextYear);
      nextDue.setDate(nextDue.getDate() - 15);
      member.renewalDue = nextDue.toISOString().split('T')[0];
      member.status = 'Active';
      this.setStorage(STORAGE_KEY_MEMBERS, list);
    }
  }

  // --- Member Requests (Synchronized with portalDataService) ---
  public getRequests(_branchId?: string): ServiceRequest[] {
    return portalDataService.getServiceRequests();
  }

  public handleRequest(id: string, action: 'Approve' | 'Decline', notes: string): void {
    const newStatus = action === 'Approve' ? 'Completed' : 'Declined';
    portalDataService.updateServiceRequestStatus(id, newStatus, notes);
  }

  // --- Finance & Transactions ---
  public getExpenses(branchId?: string): ExpenseItem[] {
    const list = this.getStorage<ExpenseItem[]>(STORAGE_KEY_EXPENSES, INITIAL_EXPENSES);
    if (branchId && branchId !== 'all') {
      return list.filter(e => e.branchId === branchId);
    }
    return list;
  }

  public addExpense(expenseData: Omit<ExpenseItem, 'id'>): ExpenseItem {
    const list = this.getExpenses();
    const newExp: ExpenseItem = {
      ...expenseData,
      id: 'exp-' + Date.now().toString().slice(-4),
    };
    list.unshift(newExp);
    this.setStorage(STORAGE_KEY_EXPENSES, list);
    return newExp;
  }

  public getFinanceSummary(_period: string, branchId?: string): {
    revenue: number;
    dues: number;
    refunds: number;
    expenses: number;
    netOperating: number;
  } {
    const branches = this.getBranches();
    const targetBranches = branchId && branchId !== 'all'
      ? branches.filter(b => b.id === branchId)
      : branches;

    const totalRev = targetBranches.reduce((sum, b) => sum + b.monthlyRevenue, 0);
    const expensesList = this.getExpenses(branchId);
    const totalExp = expensesList.reduce((sum, e) => sum + e.amount, 0);

    const dues = branchId === 'br-westend' ? 2450 : branchId === 'br-olympic' ? 3100 : branchId === 'br-downtown' ? 4850 : 10400;
    const refunds = branchId === 'br-westend' ? 298 : branchId === 'br-olympic' ? 149 : branchId === 'br-downtown' ? 498 : 945;

    return {
      revenue: totalRev,
      dues,
      refunds,
      expenses: totalExp,
      netOperating: totalRev - totalExp - refunds,
    };
  }

  public getRevenueTrend(_period: string, branchId?: string): {
    label: string;
    membership: number;
    pt: number;
    classes: number;
    retail: number;
    total: number;
  }[] {
    const multiplier = branchId === 'br-downtown' ? 0.42 : branchId === 'br-olympic' ? 0.32 : branchId === 'br-westend' ? 0.26 : 1.0;

    return [
      { label: 'May', membership: Math.round(112000 * multiplier), pt: Math.round(28000 * multiplier), classes: Math.round(12000 * multiplier), retail: Math.round(6500 * multiplier), total: Math.round(158500 * multiplier) },
      { label: 'Jun', membership: Math.round(115000 * multiplier), pt: Math.round(29500 * multiplier), classes: Math.round(12400 * multiplier), retail: Math.round(7100 * multiplier), total: Math.round(164000 * multiplier) },
      { label: 'Jul', membership: Math.round(118500 * multiplier), pt: Math.round(31000 * multiplier), classes: Math.round(13200 * multiplier), retail: Math.round(7400 * multiplier), total: Math.round(170100 * multiplier) },
      { label: 'Aug', membership: Math.round(119200 * multiplier), pt: Math.round(30800 * multiplier), classes: Math.round(13800 * multiplier), retail: Math.round(7800 * multiplier), total: Math.round(171600 * multiplier) },
      { label: 'Sep', membership: Math.round(121000 * multiplier), pt: Math.round(32400 * multiplier), classes: Math.round(14100 * multiplier), retail: Math.round(8200 * multiplier), total: Math.round(175700 * multiplier) },
      { label: 'Oct', membership: Math.round(123500 * multiplier), pt: Math.round(33100 * multiplier), classes: Math.round(14600 * multiplier), retail: Math.round(8550 * multiplier), total: Math.round(179750 * multiplier) },
    ];
  }

  // --- Leads & Growth ---
  public getLeads(branchId?: string): LeadItem[] {
    const list = this.getStorage<LeadItem[]>(STORAGE_KEY_LEADS, INITIAL_LEADS);
    if (branchId && branchId !== 'all') {
      return list.filter(l => l.branchId === branchId);
    }
    return list;
  }

  public addLead(leadData: Omit<LeadItem, 'id' | 'createdAt'>): LeadItem {
    const list = this.getLeads();
    const newLead: LeadItem = {
      ...leadData,
      id: 'lead-' + Date.now().toString().slice(-4),
      createdAt: new Date().toISOString().split('T')[0],
    };
    list.unshift(newLead);
    this.setStorage(STORAGE_KEY_LEADS, list);
    return newLead;
  }

  public updateLead(lead: LeadItem): void {
    const list = this.getLeads();
    const idx = list.findIndex(l => l.id === lead.id);
    if (idx !== -1) {
      list[idx] = lead;
      this.setStorage(STORAGE_KEY_LEADS, list);
    }
  }

  public convertLeadToMember(leadId: string, planName: string, monthlyRate: number): OwnerMemberRecord {
    const leads = this.getLeads();
    const lead = leads.find(l => l.id === leadId);
    if (!lead) throw new Error('Lead not found');

    lead.stage = 'Converted';
    this.setStorage(STORAGE_KEY_LEADS, leads);

    const tier = planName.toLowerCase().includes('elite')
      ? 'Elite'
      : planName.toLowerCase().includes('premium')
      ? 'Premium'
      : planName.toLowerCase().includes('specialized')
      ? 'Specialized'
      : 'Basic';

    const branch = this.getBranch(lead.branchId) || this.getBranches()[0];

    const newMember = this.addMember({
      memberNumber: 'FC-' + Math.floor(10000 + Math.random() * 90000),
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      branchId: branch.id,
      branchName: branch.name,
      planName,
      planTier: tier,
      status: 'Active',
      assignedTrainerName: lead.assignedStaffName,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      renewalDue: new Date(Date.now() + 350 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      monthlyRate,
      attendanceCountThisMonth: 0,
      completedWorkoutsCount: 0,
    });

    return newMember;
  }

  // --- Maintenance & Equipment ---
  public getEquipment(branchId?: string): EquipmentRecord[] {
    const list = this.getStorage<EquipmentRecord[]>(STORAGE_KEY_EQUIPMENT, INITIAL_EQUIPMENT);
    if (branchId && branchId !== 'all') {
      return list.filter(e => e.branchId === branchId);
    }
    return list;
  }

  public addEquipment(data: Omit<EquipmentRecord, 'id'>): EquipmentRecord {
    const list = this.getEquipment();
    const newEq: EquipmentRecord = {
      ...data,
      id: 'eq-' + Date.now().toString().slice(-4),
    };
    list.unshift(newEq);
    this.setStorage(STORAGE_KEY_EQUIPMENT, list);
    return newEq;
  }

  public updateEquipment(eq: EquipmentRecord): void {
    const list = this.getEquipment();
    const idx = list.findIndex(e => e.id === eq.id);
    if (idx !== -1) {
      list[idx] = eq;
      this.setStorage(STORAGE_KEY_EQUIPMENT, list);
    }
  }

  public getIssueTickets(_branchId?: string): IssueTicket[] {
    return portalDataService.getIssueTickets();
  }

  public updateTicketStatus(ticketId: string, status: IssueTicket['status'], staffNotes?: string): void {
    const tickets = portalDataService.getIssueTickets();
    const ticket = tickets.find(t => t.id === ticketId);
    if (ticket) {
      ticket.status = status;
      if (staffNotes) {
        // Staff internal note
        ticket.adminNotes = staffNotes;
      }
      // Re-save in portal storage
      if (typeof window !== 'undefined') {
        localStorage.setItem('fitclub_portal_issue_tickets', JSON.stringify(tickets));
      }
    }
  }

  // --- Branch Comparison & Analytics (REQUIRED SECTION) ---
  public getBranchComparisonMetrics(_datePeriod: string = 'October 2026'): BranchComparisonMetrics[] {
    return [
      {
        branchId: 'br-downtown',
        branchName: 'Downtown Metro Flagship',
        activeMembers: 420,
        newJoins: 38,
        cancellations: 5,
        revenueCollected: 68450,
        outstandingDues: 4850,
        retentionRate: 98.8,
        avgDailyAttendance: 245,
        classOccupancyRate: 88.5,
        trainerUtilizationRate: 91.2,
        openMaintenanceTickets: 2,
        avgResolutionHours: 14.5,
        revenuePerMember: 162.98,
        attendancePerMember: 16.2,
      },
      {
        branchId: 'br-olympic',
        branchName: 'Olympic District Hub',
        activeMembers: 310,
        newJoins: 29,
        cancellations: 4,
        revenueCollected: 51200,
        outstandingDues: 3100,
        retentionRate: 98.7,
        avgDailyAttendance: 198,
        classOccupancyRate: 92.4,
        trainerUtilizationRate: 86.8,
        openMaintenanceTickets: 1,
        avgResolutionHours: 11.2,
        revenuePerMember: 165.16,
        attendancePerMember: 17.8,
      },
      {
        branchId: 'br-westend',
        branchName: 'West End Recovery Club',
        activeMembers: 245,
        newJoins: 22,
        cancellations: 3,
        revenueCollected: 43100,
        outstandingDues: 2450,
        retentionRate: 98.8,
        avgDailyAttendance: 162,
        classOccupancyRate: 79.1,
        trainerUtilizationRate: 82.5,
        openMaintenanceTickets: 3,
        avgResolutionHours: 18.0,
        revenuePerMember: 175.92,
        attendancePerMember: 18.4,
      },
    ];
  }
}

export const ownerDataService = new OwnerDataService();
