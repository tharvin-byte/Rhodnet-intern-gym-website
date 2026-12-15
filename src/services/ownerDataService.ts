import { toast } from 'sonner';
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
import { apiClient } from './apiClient';
import { authService, SESSION_RESET_EVENT } from './authService';
import type { ServiceRequest, IssueTicket, NotificationItem } from '../types/portal';

export interface OwnerSharedClass {
  id: string;
  title: string;
  type: string;
  trainerName: string;
  branchId?: string;
  branchName?: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  spotsTotal: number;
  spotsRemaining: number;
  description: string;
  difficulty: string;
}

export interface OwnerSharedAttendance {
  id: string;
  memberName: string;
  memberNumber: string;
  branchId?: string;
  branchName?: string;
  date: string;
  time: string;
  type: string;
  location: string;
  status: string;
}

export interface OwnerSharedTransaction {
  id: string;
  invoiceNumber: string;
  date: string;
  memberName: string;
  memberNumber: string;
  branchId?: string;
  branchName: string;
  description: string;
  amount: number;
  paymentMethod: string;
  status: string;
}

interface OwnerStoreState {
  hydrated: boolean;
  branches: GymBranch[];
  staff: OwnerStaffMember[];
  members: OwnerMemberRecord[];
  plans: MembershipPlanConfig[];
  leads: LeadItem[];
  expenses: ExpenseItem[];
  equipment: EquipmentRecord[];
  requests: ServiceRequest[];
  tickets: IssueTicket[];
  classes: OwnerSharedClass[];
  attendance: OwnerSharedAttendance[];
  transactions: OwnerSharedTransaction[];
  notifications: NotificationItem[];
}

function createInitialOwnerState(): OwnerStoreState {
  return {
    hydrated: false,
    branches: [],
    staff: [],
    members: [],
    plans: [],
    leads: [],
    expenses: [],
    equipment: [],
    requests: [],
    tickets: [],
    classes: [],
    attendance: [],
    transactions: [],
    notifications: [],
  };
}

class OwnerDataService {
  private listeners: Array<() => void> = [];
  private isHydrating = false;
  private state: OwnerStoreState = createInitialOwnerState();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_RESET_EVENT, () => {
        this.resetStore();
      });
    }
  }

  public resetStore(): void {
    this.state = createInitialOwnerState();
    this.notifyListeners();
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((cb) => cb());
  }

  private handleSyncError(actionLabel: string, err: unknown): void {
    const msg = err instanceof Error ? err.message : `Failed to ${actionLabel}`;
    console.error(`[OwnerDataService] ${actionLabel} failed:`, err);
    toast.error(msg);
    void this.hydrateOwnerPortal();
  }

  public async hydrateOwnerPortal(): Promise<void> {
    if (typeof window === 'undefined' || this.isHydrating || !authService.isOwner()) return;
    this.isHydrating = true;
    try {
      const data = await apiClient.get<{
        branches: GymBranch[];
        staff: OwnerStaffMember[];
        members: OwnerMemberRecord[];
        plans: MembershipPlanConfig[];
        leads: LeadItem[];
        expenses: ExpenseItem[];
        equipment: EquipmentRecord[];
        requests: ServiceRequest[];
        tickets: IssueTicket[];
        classes: OwnerSharedClass[];
        attendance: OwnerSharedAttendance[];
        transactions: OwnerSharedTransaction[];
        notifications?: NotificationItem[];
      }>('/api/owner/bootstrap?branchId=all');

      this.state = {
        hydrated: true,
        branches: Array.isArray(data.branches) ? data.branches : [],
        staff: Array.isArray(data.staff) ? data.staff : [],
        members: Array.isArray(data.members) ? data.members : [],
        plans: Array.isArray(data.plans) ? data.plans : [],
        leads: Array.isArray(data.leads) ? data.leads : [],
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        equipment: Array.isArray(data.equipment) ? data.equipment : [],
        requests: Array.isArray(data.requests) ? data.requests : [],
        tickets: Array.isArray(data.tickets) ? data.tickets : [],
        classes: Array.isArray(data.classes) ? data.classes : [],
        attendance: Array.isArray(data.attendance) ? data.attendance : [],
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        notifications: Array.isArray(data.notifications) ? data.notifications : [],
      };
      this.notifyListeners();
    } catch (err) {
      console.error('[OwnerDataService] Owner bootstrap failed:', err);
    } finally {
      this.isHydrating = false;
    }
  }

  // --- Notifications ---
  public getNotifications(): NotificationItem[] {
    return this.state.notifications;
  }

  public markNotificationAsRead(id: string): NotificationItem[] {
    this.state.notifications = this.state.notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    this.notifyListeners();
    void apiClient.patch(`/api/notifications/${id}/read`).catch(() => undefined);
    return this.state.notifications;
  }

  public markAllNotificationsAsRead(): NotificationItem[] {
    this.state.notifications = this.state.notifications.map((n) => ({ ...n, read: true }));
    this.notifyListeners();
    void apiClient.post('/api/notifications/read-all').catch(() => undefined);
    return this.state.notifications;
  }

  // --- Multi-Branch Management ---
  public getBranches(): GymBranch[] {
    return this.state.branches;
  }

  public getBranch(id: string): GymBranch | undefined {
    return this.state.branches.find((b) => b.id === id);
  }

  public updateBranch(branch: GymBranch): void {
    this.state.branches = this.state.branches.map((b) => (b.id === branch.id ? branch : b));
    this.notifyListeners();
    if (authService.isOwner()) {
      void apiClient
        .patch<{ branch: GymBranch }>(`/api/owner/branches/${branch.id}`, branch)
        .then((res) => {
          if (res?.branch) {
            this.state.branches = this.state.branches.map((b) => (b.id === branch.id ? res.branch : b));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update branch', err));
    }
  }

  // --- Staff & Trainers ---
  public getStaff(branchId?: string): OwnerStaffMember[] {
    if (branchId && branchId !== 'all') {
      return this.state.staff.filter((s) => s.branchId === branchId);
    }
    return this.state.staff;
  }

  public addStaff(staffData: Omit<OwnerStaffMember, 'id' | 'joinedDate'>): OwnerStaffMember {
    const tempId = 'st-tmp-' + Date.now();
    const newStaff: OwnerStaffMember = {
      ...staffData,
      id: tempId,
      joinedDate: new Date().toISOString().split('T')[0],
    };
    this.state.staff = [newStaff, ...this.state.staff];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ staff: OwnerStaffMember }>('/api/owner/staff', staffData)
        .then((res) => {
          if (res?.staff) {
            this.state.staff = this.state.staff.map((s) => (s.id === tempId ? res.staff : s));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('add staff member', err));
    }
    return newStaff;
  }

  public updateStaff(staff: OwnerStaffMember): void {
    this.state.staff = this.state.staff.map((s) => (s.id === staff.id ? staff : s));
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ staff: OwnerStaffMember }>(`/api/owner/staff/${staff.id}`, staff)
        .then((res) => {
          if (res?.staff) {
            this.state.staff = this.state.staff.map((s) => (s.id === staff.id ? res.staff : s));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update staff member', err));
    }
  }

  public deleteStaff(id: string): void {
    this.state.staff = this.state.staff.filter((s) => s.id !== id);
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .delete(`/api/owner/staff/${id}`)
        .catch((err) => this.handleSyncError('remove staff member', err));
    }
  }

  // --- Members & Memberships ---
  public getMembers(branchId?: string): OwnerMemberRecord[] {
    if (branchId && branchId !== 'all') {
      return this.state.members.filter((m) => m.branchId === branchId);
    }
    return this.state.members;
  }

  public addMember(data: Omit<OwnerMemberRecord, 'id' | 'joinedDate'>): OwnerMemberRecord {
    const tempId = 'usr-tmp-' + Date.now();
    const newMember: OwnerMemberRecord = {
      ...data,
      id: tempId,
      joinedDate: new Date().toISOString().split('T')[0],
    };
    this.state.members = [newMember, ...this.state.members];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ member: OwnerMemberRecord }>('/api/owner/members', data)
        .then((res) => {
          if (res?.member) {
            this.state.members = this.state.members.map((m) => (m.id === tempId ? res.member : m));
            this.notifyListeners();
          }
          void this.hydrateOwnerPortal();
        })
        .catch((err) => this.handleSyncError('add member', err));
    }
    return newMember;
  }

  public updateMember(member: OwnerMemberRecord): void {
    this.state.members = this.state.members.map((m) => (m.id === member.id ? member : m));
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ member: OwnerMemberRecord }>(`/api/owner/members/${member.id}`, member)
        .then((res) => {
          if (res?.member) {
            this.state.members = this.state.members.map((m) => (m.id === member.id ? res.member : m));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update member', err));
    }
  }

  public reassignTrainer(memberId: string, trainerId: string, trainerName: string, reason?: string): void {
    this.state.members = this.state.members.map((m) =>
      m.id === memberId ? { ...m, assignedTrainerId: trainerId, assignedTrainerName: trainerName } : m
    );
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post(`/api/owner/members/${memberId}/reassign-trainer`, { trainerId, trainerName, reason })
        .then(() => this.hydrateOwnerPortal())
        .catch((err) => this.handleSyncError('reassign trainer', err));
    }
  }

  // --- Membership Plans ---
  public getMembershipPlans(): MembershipPlanConfig[] {
    return this.state.plans;
  }

  public saveMembershipPlan(plan: MembershipPlanConfig): void {
    const exists = this.state.plans.some((p) => p.id === plan.id);
    this.state.plans = exists
      ? this.state.plans.map((p) => (p.id === plan.id ? plan : p))
      : [...this.state.plans, plan];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ plan?: MembershipPlanConfig }>('/api/owner/plans', plan)
        .then((res) => {
          if (res?.plan) {
            this.state.plans = this.state.plans.map((p) =>
              p.id === plan.id || p.id === res.plan!.id ? res.plan! : p
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('save membership plan', err));
    }
  }

  public deleteMembershipPlan(id: string): void {
    this.state.plans = this.state.plans.filter((p) => p.id !== id);
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .delete(`/api/owner/plans/${id}`)
        .catch((err) => this.handleSyncError('delete membership plan', err));
    }
  }

  // --- Renewals ---
  public getRenewals(
    branchId?: string
  ): { member: OwnerMemberRecord; dueInDays: number; status: string }[] {
    const members = this.getMembers(branchId);
    const today = new Date();
    return members
      .map((m) => {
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
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const expiryDate = nextYear.toISOString().split('T')[0];
    const nextDue = new Date(nextYear);
    nextDue.setDate(nextDue.getDate() - 15);
    const renewalDue = nextDue.toISOString().split('T')[0];

    this.state.members = this.state.members.map((m) =>
      m.id === memberId ? { ...m, expiryDate, renewalDue, status: 'Active' } : m
    );
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ member: OwnerMemberRecord }>(`/api/owner/members/${memberId}/renew`)
        .then(() => this.hydrateOwnerPortal())
        .catch((err) => this.handleSyncError('renew membership', err));
    }
  }

  // --- Member Service Requests ---
  public getRequests(branchId?: string): ServiceRequest[] {
    if (branchId && branchId !== 'all') {
      const branchMemberIds = new Set(this.getMembers(branchId).map((m) => m.id));
      return this.state.requests.filter((r) => !r.userId || branchMemberIds.has(r.userId));
    }
    return this.state.requests;
  }

  public handleRequest(id: string, action: 'Approve' | 'Decline', notes: string): void {
    const newStatus: ServiceRequest['status'] = action === 'Approve' ? 'Completed' : 'Declined';
    this.state.requests = this.state.requests.map((r) =>
      r.id === id ? { ...r, status: newStatus, staffNotesVisibleToMember: notes } : r
    );
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ request: ServiceRequest }>(`/api/owner/requests/${id}`, { action, notes })
        .then(() => this.hydrateOwnerPortal())
        .catch((err) => this.handleSyncError('process member request', err));
    }
  }

  // --- Finance & Expenses ---
  public getExpenses(branchId?: string): ExpenseItem[] {
    if (branchId && branchId !== 'all') {
      return this.state.expenses.filter((e) => e.branchId === branchId);
    }
    return this.state.expenses;
  }

  public addExpense(expenseData: Omit<ExpenseItem, 'id'>): ExpenseItem {
    const tempId = 'exp-tmp-' + Date.now();
    const newExp: ExpenseItem = { ...expenseData, id: tempId };
    this.state.expenses = [newExp, ...this.state.expenses];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ expense?: ExpenseItem }>('/api/owner/expenses', expenseData)
        .then((res) => {
          if (res?.expense) {
            this.state.expenses = this.state.expenses.map((e) =>
              e.id === tempId ? res.expense! : e
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('record expense', err));
    }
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
    const targetBranches =
      branchId && branchId !== 'all' ? branches.filter((b) => b.id === branchId) : branches;

    const totalRev = targetBranches.reduce((sum, b) => sum + b.monthlyRevenue, 0);
    const expensesList = this.getExpenses(branchId);
    const totalExp = expensesList.reduce((sum, e) => sum + e.amount, 0);

    const dues =
      branchId === 'br-westend' ? 2450 : branchId === 'br-olympic' ? 3100 : branchId === 'br-downtown' ? 4850 : 10400;
    const refunds =
      branchId === 'br-westend' ? 298 : branchId === 'br-olympic' ? 149 : branchId === 'br-downtown' ? 498 : 945;

    return {
      revenue: totalRev,
      dues,
      refunds,
      expenses: totalExp,
      netOperating: totalRev - totalExp - refunds,
    };
  }

  public getRevenueTrend(_period: string, branchId?: string) {
    const multiplier =
      branchId === 'br-downtown' ? 0.42 : branchId === 'br-olympic' ? 0.32 : branchId === 'br-westend' ? 0.26 : 1.0;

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
    if (branchId && branchId !== 'all') {
      return this.state.leads.filter((l) => l.branchId === branchId);
    }
    return this.state.leads;
  }

  public addLead(leadData: Omit<LeadItem, 'id' | 'createdAt'>): LeadItem {
    const tempId = 'lead-tmp-' + Date.now();
    const newLead: LeadItem = {
      ...leadData,
      id: tempId,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.state.leads = [newLead, ...this.state.leads];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ lead: LeadItem }>('/api/owner/leads', leadData)
        .then((res) => {
          if (res?.lead) {
            this.state.leads = this.state.leads.map((l) => (l.id === tempId ? res.lead : l));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('add lead', err));
    }
    return newLead;
  }

  public updateLead(lead: LeadItem): void {
    this.state.leads = this.state.leads.map((l) => (l.id === lead.id ? lead : l));
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ lead: LeadItem }>(`/api/owner/leads/${lead.id}`, lead)
        .then((res) => {
          if (res?.lead) {
            this.state.leads = this.state.leads.map((l) => (l.id === lead.id ? res.lead : l));
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update lead', err));
    }
  }

  public convertLeadToMember(leadId: string, planName: string, monthlyRate: number): OwnerMemberRecord {
    const lead = this.state.leads.find((l) => l.id === leadId);
    if (!lead) throw new Error('Lead not found');

    this.state.leads = this.state.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Converted' } : l));
    const tier = planName.toLowerCase().includes('elite')
      ? 'Elite'
      : planName.toLowerCase().includes('premium')
      ? 'Premium'
      : planName.toLowerCase().includes('specialized')
      ? 'Specialized'
      : 'Basic';

    const tempId = 'usr-tmp-' + Date.now();
    const newMember: OwnerMemberRecord = {
      id: tempId,
      memberNumber: 'FC-' + Math.floor(10000 + Math.random() * 90000),
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      branchId: lead.branchId,
      branchName: lead.branchName,
      planName,
      planTier: tier,
      status: 'Active',
      assignedTrainerName: lead.assignedStaffName,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      renewalDue: new Date(Date.now() + 350 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      monthlyRate,
      joinedDate: new Date().toISOString().split('T')[0],
      attendanceCountThisMonth: 0,
      completedWorkoutsCount: 0,
    };
    this.state.members = [newMember, ...this.state.members];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ member: OwnerMemberRecord }>(`/api/owner/leads/${leadId}/convert`, {
          planName,
          monthlyRate,
        })
        .then(() => this.hydrateOwnerPortal())
        .catch((err) => this.handleSyncError('convert lead to member', err));
    }
    return newMember;
  }

  // --- Maintenance & Equipment ---
  public getEquipment(branchId?: string): EquipmentRecord[] {
    if (branchId && branchId !== 'all') {
      return this.state.equipment.filter((e) => e.branchId === branchId);
    }
    return this.state.equipment;
  }

  public addEquipment(data: Omit<EquipmentRecord, 'id'>): EquipmentRecord {
    const tempId = 'eq-tmp-' + Date.now();
    const newEq: EquipmentRecord = { ...data, id: tempId };
    this.state.equipment = [newEq, ...this.state.equipment];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ equipment?: EquipmentRecord }>('/api/owner/equipment', data)
        .then((res) => {
          if (res?.equipment) {
            this.state.equipment = this.state.equipment.map((e) =>
              e.id === tempId ? res.equipment! : e
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('add equipment', err));
    }
    return newEq;
  }

  public updateEquipment(eq: EquipmentRecord): void {
    this.state.equipment = this.state.equipment.map((e) => (e.id === eq.id ? eq : e));
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ equipment?: EquipmentRecord }>(`/api/owner/equipment/${eq.id}`, eq)
        .then((res) => {
          if (res?.equipment) {
            this.state.equipment = this.state.equipment.map((e) =>
              e.id === eq.id ? res.equipment! : e
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update equipment', err));
    }
  }

  // --- Classes, Attendance & Transactions ---
  public getSharedClasses<T = OwnerSharedClass>(fallback: T[] = [], branchId?: string): T[] {
    const list = this.state.hydrated ? this.state.classes : (fallback as unknown as OwnerSharedClass[]);
    if (branchId && branchId !== 'all') {
      return list.filter((c) => !c.branchId || c.branchId === branchId) as unknown as T[];
    }
    return list as unknown as T[];
  }

  public createSharedClass(classPayload: Record<string, unknown>): void {
    const tempId = 'cls-tmp-' + Date.now();
    const optimistic: OwnerSharedClass = {
      id: tempId,
      title: String(classPayload.title || 'Group Class'),
      type: String(classPayload.type || 'Strength & Conditioning'),
      trainerName: String(classPayload.trainerName || 'Coach Marcus Vance'),
      branchId: String(classPayload.branchId || 'br-downtown'),
      branchName: String(classPayload.branchName || 'Downtown Metro Flagship'),
      date: String(classPayload.date || 'Friday, Nov 02'),
      startTime: String(classPayload.startTime || '09:00 AM'),
      endTime: String(classPayload.endTime || '10:00 AM'),
      location: String(classPayload.location || 'Main Floor'),
      spotsTotal: Number(classPayload.spotsTotal || 16),
      spotsRemaining: Number(classPayload.spotsRemaining ?? classPayload.spotsTotal ?? 16),
      description: String(classPayload.description || ''),
      difficulty: String(classPayload.difficulty || 'All Levels'),
    };
    this.state.classes = [optimistic, ...this.state.classes];
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .post<{ classSession?: OwnerSharedClass }>('/api/owner/classes', classPayload)
        .then((res) => {
          if (res?.classSession) {
            this.state.classes = this.state.classes.map((c) =>
              c.id === tempId ? res.classSession! : c
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('create class session', err));
    }
  }

  public getSharedAttendance<T = OwnerSharedAttendance>(fallback: T[] = [], branchId?: string): T[] {
    const list = this.state.hydrated ? this.state.attendance : (fallback as unknown as OwnerSharedAttendance[]);
    if (branchId && branchId !== 'all') {
      return list.filter((a) => !a.branchId || a.branchId === branchId) as unknown as T[];
    }
    return list as unknown as T[];
  }

  public getSharedTransactions<T = OwnerSharedTransaction>(fallback: T[] = [], branchId?: string): T[] {
    const list = this.state.hydrated ? this.state.transactions : (fallback as unknown as OwnerSharedTransaction[]);
    if (branchId && branchId !== 'all') {
      return list.filter((t) => !t.branchId || t.branchId === branchId) as unknown as T[];
    }
    return list as unknown as T[];
  }

  public getIssueTickets(branchId?: string): IssueTicket[] {
    if (branchId && branchId !== 'all') {
      return this.state.tickets.filter((t) => !t.branchId || t.branchId === branchId);
    }
    return this.state.tickets;
  }

  public updateTicketStatus(
    ticketId: string,
    status: IssueTicket['status'],
    staffNotes?: string
  ): void {
    this.state.tickets = this.state.tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status,
            ...(staffNotes ? { adminNotes: staffNotes, staffNotesVisibleToMember: staffNotes } : {}),
          }
        : t
    );
    this.notifyListeners();

    if (authService.isOwner()) {
      void apiClient
        .patch<{ ticket: IssueTicket }>(`/api/owner/tickets/${ticketId}`, { status, staffNotes })
        .then(() => this.hydrateOwnerPortal())
        .catch((err) => this.handleSyncError('update ticket status', err));
    }
  }

  // --- Branch Comparison & Analytics ---
  public getBranchComparisonMetrics(_datePeriod: string = 'October 2026'): BranchComparisonMetrics[] {
    const branches = this.getBranches();
    if (branches.length === 0) {
      return [];
    }
    return branches.map((b, idx) => {
      const revenuePerMember = b.activeMembersCount > 0 ? Number((b.monthlyRevenue / b.activeMembersCount).toFixed(2)) : 0;
      return {
        branchId: b.id,
        branchName: b.name,
        activeMembers: b.activeMembersCount,
        newJoins: [38, 29, 22][idx % 3],
        cancellations: [5, 4, 3][idx % 3],
        revenueCollected: b.monthlyRevenue,
        outstandingDues: [4850, 3100, 2450][idx % 3],
        retentionRate: [98.8, 98.7, 98.8][idx % 3],
        avgDailyAttendance: [245, 198, 162][idx % 3],
        classOccupancyRate: [88.5, 92.4, 79.1][idx % 3],
        trainerUtilizationRate: [91.2, 86.8, 82.5][idx % 3],
        openMaintenanceTickets: b.openTicketsCount,
        avgResolutionHours: [14.5, 11.2, 18.0][idx % 3],
        revenuePerMember,
        attendancePerMember: [16.2, 17.8, 18.4][idx % 3],
      };
    });
  }
}

export const ownerDataService = new OwnerDataService();
