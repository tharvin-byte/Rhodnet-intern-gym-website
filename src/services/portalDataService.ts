import { toast } from 'sonner';
import type {
  Workout,
  Booking,
  ClassSession,
  AttendanceRecord,
  MembershipRecord,
  PaymentReceipt,
  ServiceRequest,
  IssueTicket,
  NotificationItem,
  TrainerAssignedWorkoutPlan,
  WorkoutHistoryRecord,
  TrainerClientRecord,
  TrainerScheduleSession,
  AssessmentRecord,
  FollowUpTask,
  TrainerConversation,
  TrainerMessage,
  CoachingNoteItem,
  CoachOption,
  ClientAssessmentSummary,
} from '../types/portal';
import { authService, DEMO_CLIENT, DEMO_TRAINER, SESSION_RESET_EVENT } from './authService';
import { apiClient } from './apiClient';
import type { User } from '../types/auth';
import {
  DEMO_TRAINER_PLAN,
  INITIAL_TRAINER_CLIENTS,
  INITIAL_TRAINER_SESSIONS,
  INITIAL_ASSESSMENTS,
  INITIAL_FOLLOW_UPS,
  INITIAL_TRAINER_CONVERSATIONS,
  INITIAL_TRAINER_MESSAGES,
  INITIAL_WORKOUT_TEMPLATES,
} from './trainerSeedData';

export { DEMO_TRAINER_PLAN } from './trainerSeedData';

const DEFAULT_COACHES: CoachOption[] = [
  {
    id: 'tr-marcus',
    name: 'Coach Marcus Vance',
    specialization: 'Strength & Hypertrophy, Biomechanical Optimization',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    status: 'On Duty',
  },
  {
    id: 'tr-ryan',
    name: 'Coach Ryan Blake',
    specialization: 'Functional Strength, Turf Conditioning & Mobility',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    status: 'On Duty',
  },
  {
    id: 'tr-sarah',
    name: 'Coach Sarah Lin',
    specialization: 'Olympic Weightlifting & Athletic Performance',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    status: 'On Duty',
  },
  {
    id: 'tr-david',
    name: 'Coach David Chen',
    specialization: 'Conditioning, VO2 Max Protocols & Speed Development',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    status: 'On Duty',
  },
];

const DEFAULT_MEMBERSHIP: MembershipRecord = {
  id: 'mem-84920',
  memberNumber: 'FC-84920',
  planName: 'Elite Coaching & Recovery Plan',
  planTier: 'Elite',
  status: 'Active',
  memberSince: 'Jan 15, 2024',
  startDate: 'Jan 15, 2026',
  renewalDate: 'Jan 15, 2027',
  monthlyRate: '$189 / month',
  billingCycle: 'Annual Membership (Monthly Autopay)',
  benefits: [
    '24/7 Unlimited Facility Access across all locations',
    'Dedicated 1-on-1 Biomechanics Coach',
    'Full access to Olympic Lifting platforms & calibrated plates',
    'Infrared Sauna & Recovery Suite (4 sessions/month)',
  ],
  accessRestrictions: 'Full 24/7 Keycard & Mobile QR Access with zero peak-hour lockout.',
  pausePolicy: {
    maxDaysPerYear: 60,
    noticeDaysRequired: 7,
    fee: '$0 (Complimentary on Elite Plan)',
    description:
      'Members may freeze their membership for up to 60 days per calendar year for medical, travel, or work relocation reasons. 7 days advance notice required.',
  },
  cancellationPolicy: {
    noticePeriodDays: 30,
    description:
      'Standard 30-day written cancellation notice. No exit penalties after the initial 3-month commitment period.',
  },
};

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function parseFirstNumber(raw: string | number | undefined): number {
  if (raw === undefined || raw === null) return 0;
  if (typeof raw === 'number') return raw;
  const match = String(raw).match(/\d+(?:\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

interface ClientStoreState {
  hydrated: boolean;
  assignedPlan: TrainerAssignedWorkoutPlan | null;
  todayWorkout: Workout | null;
  workoutHistory: WorkoutHistoryRecord[];
  bookings: Booking[];
  classes: ClassSession[];
  attendance: AttendanceRecord[];
  membership: MembershipRecord;
  payments: PaymentReceipt[];
  serviceRequests: ServiceRequest[];
  issueTickets: IssueTicket[];
  notifications: NotificationItem[];
  coaches: CoachOption[];
  publicCoachingNotes: CoachingNoteItem[];
  assessments: ClientAssessmentSummary[];
}

interface TrainerStoreState {
  hydrated: boolean;
  clients: TrainerClientRecord[];
  sessions: TrainerScheduleSession[];
  assignedPlans: TrainerAssignedWorkoutPlan[];
  templates: TrainerAssignedWorkoutPlan[];
  assessments: AssessmentRecord[];
  followUps: FollowUpTask[];
  serviceRequests: ServiceRequest[];
  clientWorkoutHistory: Record<string, WorkoutHistoryRecord[]>;
  notifications: NotificationItem[];
  conversations: TrainerConversation[];
  messages: Record<string, TrainerMessage[]>;
}

function createInitialClientState(): ClientStoreState {
  return {
    hydrated: false,
    assignedPlan: null,
    todayWorkout: null,
    workoutHistory: [],
    bookings: [],
    classes: [],
    attendance: [],
    membership: deepClone(DEFAULT_MEMBERSHIP),
    payments: [],
    serviceRequests: [],
    issueTickets: [],
    notifications: [],
    coaches: deepClone(DEFAULT_COACHES),
    publicCoachingNotes: [],
    assessments: [],
  };
}

function createInitialTrainerState(): TrainerStoreState {
  return {
    hydrated: false,
    clients: deepClone(INITIAL_TRAINER_CLIENTS),
    sessions: deepClone(INITIAL_TRAINER_SESSIONS),
    assignedPlans: [deepClone(DEMO_TRAINER_PLAN)],
    templates: deepClone(INITIAL_WORKOUT_TEMPLATES),
    assessments: deepClone(INITIAL_ASSESSMENTS),
    followUps: deepClone(INITIAL_FOLLOW_UPS),
    serviceRequests: [],
    clientWorkoutHistory: {},
    notifications: [],
    conversations: deepClone(INITIAL_TRAINER_CONVERSATIONS),
    messages: deepClone(INITIAL_TRAINER_MESSAGES),
  };
}

class PortalDataService {
  private listeners: Array<() => void> = [];
  private isHydratingClient = false;
  private isHydratingTrainer = false;
  private clientState: ClientStoreState = createInitialClientState();
  private trainerState: TrainerStoreState = createInitialTrainerState();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_RESET_EVENT, () => {
        this.resetStore();
      });
    }
  }

  public resetStore(): void {
    this.clientState = createInitialClientState();
    this.trainerState = createInitialTrainerState();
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

  private handleSyncError(actionLabel: string, err: unknown, rehydrateRole?: 'CLIENT' | 'TRAINER'): void {
    const msg = err instanceof Error ? err.message : `Failed to ${actionLabel}`;
    console.error(`[PortalDataService] ${actionLabel} failed:`, err);
    toast.error(msg);
    if (rehydrateRole === 'CLIENT') {
      void this.hydrateClientPortal();
    } else if (rehydrateRole === 'TRAINER') {
      void this.hydrateTrainerPortal();
    }
  }

  // =========================================================================
  // HYDRATION (Single Source of Truth from FastAPI SQLite DB)
  // =========================================================================

  public async hydrateClientPortal(): Promise<void> {
    if (typeof window === 'undefined' || this.isHydratingClient || !authService.isClient()) return;
    this.isHydratingClient = true;
    try {
      const data = await apiClient.get<{
        assignedPlan: TrainerAssignedWorkoutPlan | null;
        todayWorkout: Workout | null;
        workoutHistory: WorkoutHistoryRecord[];
        bookings: Booking[];
        classes: ClassSession[];
        attendance: AttendanceRecord[];
        membership: MembershipRecord;
        payments: PaymentReceipt[];
        serviceRequests: ServiceRequest[];
        issueTickets: IssueTicket[];
        notifications: NotificationItem[];
        coaches?: CoachOption[];
        publicCoachingNotes?: CoachingNoteItem[];
        assessments?: ClientAssessmentSummary[];
      }>('/api/client/bootstrap');

      this.clientState = {
        hydrated: true,
        assignedPlan: data.assignedPlan ?? null,
        todayWorkout: data.todayWorkout ?? null,
        workoutHistory: Array.isArray(data.workoutHistory) ? data.workoutHistory : [],
        bookings: Array.isArray(data.bookings) ? data.bookings : [],
        classes: Array.isArray(data.classes) ? data.classes : [],
        attendance: Array.isArray(data.attendance) ? data.attendance : [],
        membership: data.membership || deepClone(DEFAULT_MEMBERSHIP),
        payments: Array.isArray(data.payments) ? data.payments : [],
        serviceRequests: Array.isArray(data.serviceRequests) ? data.serviceRequests : [],
        issueTickets: Array.isArray(data.issueTickets) ? data.issueTickets : [],
        notifications: Array.isArray(data.notifications) ? data.notifications : [],
        coaches: Array.isArray(data.coaches) && data.coaches.length > 0 ? data.coaches : deepClone(DEFAULT_COACHES),
        publicCoachingNotes: Array.isArray(data.publicCoachingNotes) ? data.publicCoachingNotes : [],
        assessments: Array.isArray(data.assessments) ? data.assessments : [],
      };
      this.notifyListeners();
    } catch (err) {
      console.error('[PortalDataService] Client bootstrap failed:', err);
    } finally {
      this.isHydratingClient = false;
    }
  }

  public async hydrateTrainerPortal(): Promise<void> {
    if (typeof window === 'undefined' || this.isHydratingTrainer || !authService.isTrainer()) return;
    this.isHydratingTrainer = true;
    try {
      const data = await apiClient.get<{
        clients: TrainerClientRecord[];
        sessions: TrainerScheduleSession[];
        plans: TrainerAssignedWorkoutPlan[];
        assessments: AssessmentRecord[];
        followUps: FollowUpTask[];
        serviceRequests: ServiceRequest[];
        clientWorkoutHistory?: Record<string, WorkoutHistoryRecord[]>;
        notifications?: NotificationItem[];
      }>('/api/trainer/bootstrap');

      const allPlans = Array.isArray(data.plans) ? data.plans : [];
      const assigned = allPlans.filter((p) => !!p.clientUserId && p.clientName !== 'Template Library');
      const templates = allPlans.filter((p) => !p.clientUserId || p.clientName === 'Template Library');

      this.trainerState = {
        ...this.trainerState,
        hydrated: true,
        clients: Array.isArray(data.clients) ? data.clients : [],
        sessions: Array.isArray(data.sessions) ? data.sessions : [],
        assignedPlans: assigned,
        templates,
        assessments: Array.isArray(data.assessments) ? data.assessments : [],
        followUps: Array.isArray(data.followUps) ? data.followUps : [],
        serviceRequests: Array.isArray(data.serviceRequests) ? data.serviceRequests : [],
        clientWorkoutHistory: data.clientWorkoutHistory || {},
        notifications: Array.isArray(data.notifications) ? data.notifications : [],
      };
      this.notifyListeners();
    } catch (err) {
      console.error('[PortalDataService] Trainer bootstrap failed:', err);
    } finally {
      this.isHydratingTrainer = false;
    }
  }

  // =========================================================================
  // CLIENT PORTAL READERS & MUTATIONS
  // =========================================================================

  public getCoaches(): CoachOption[] {
    return this.clientState.coaches;
  }

  public getPublicCoachingNotes(): CoachingNoteItem[] {
    return this.clientState.publicCoachingNotes;
  }

  public getClientAssessments(): ClientAssessmentSummary[] {
    return this.clientState.assessments;
  }

  public getAssignedPlanForClient(userIdOrMemberNumber?: string): TrainerAssignedWorkoutPlan | null {
    if (authService.isTrainer()) {
      const target = userIdOrMemberNumber;
      if (!target) return null;
      const matches = this.trainerState.assignedPlans
        .filter(
          (p) =>
            p.clientUserId === target ||
            p.clientMemberNumber.toLowerCase() === target.toLowerCase()
        )
        .sort((a, b) => {
          const rank = (s?: string) => (s === 'Active' ? 0 : s === 'Draft' ? 1 : 2);
          const diff = rank(a.status) - rank(b.status);
          return diff !== 0 ? diff : (b.version || 0) - (a.version || 0);
        });
      return matches[0] || null;
    }

    if (this.clientState.hydrated) {
      return this.clientState.assignedPlan;
    }

    const current = authService.getCurrentUser();
    if (
      current &&
      (current.email.toLowerCase() === DEMO_CLIENT.email.toLowerCase() ||
        current.memberNumber === DEMO_CLIENT.memberNumber)
    ) {
      return DEMO_TRAINER_PLAN;
    }
    return this.clientState.assignedPlan;
  }

  public updateTrainerPlan(updatedPlan: TrainerAssignedWorkoutPlan): void {
    this.saveTrainerWorkoutPlan(updatedPlan);
  }

  public assignPlanToClient(plan: TrainerAssignedWorkoutPlan): void {
    this.saveTrainerWorkoutPlan(plan);
  }

  public getTodayPrescribedSession(user?: User | null): Workout | null {
    const targetUser = user || authService.getCurrentUser();
    if (this.clientState.todayWorkout) {
      return this.clientState.todayWorkout;
    }

    const plan = this.getAssignedPlanForClient(targetUser?.id || targetUser?.memberNumber);
    if (!plan) return null;

    const todaySession = plan.days.find((d) => d.isToday) || plan.days[0];
    if (!todaySession) return null;

    if (todaySession.isRestDay) {
      return {
        id: `rest-day-${plan.id}-${todaySession.dayNumber}`,
        planId: plan.id,
        planVersion: plan.version,
        dayNumber: todaySession.dayNumber,
        title: todaySession.sessionTitle || 'Rest Day',
        category: todaySession.category || 'Rest & Active Recovery',
        targetArea: todaySession.targetArea || 'Systemic Recovery',
        estimatedDuration: 'Rest',
        difficulty: 'Beginner',
        status: 'Not Started',
        progressPercent: 0,
        trainerNotes: todaySession.trainerDayNotes,
        trainerName: plan.trainerName,
        trainerId: plan.trainerId,
        exercises: [],
        isRestDay: true,
      };
    }

    return {
      id: 'wkt-today-01',
      planId: plan.id,
      planVersion: plan.version,
      dayNumber: todaySession.dayNumber,
      title: todaySession.sessionTitle,
      category: todaySession.category,
      targetArea: todaySession.targetArea,
      estimatedDuration: todaySession.estimatedDuration,
      difficulty: todaySession.difficulty,
      status: 'Not Started',
      progressPercent: 0,
      trainerNotes: todaySession.trainerDayNotes,
      trainerName: plan.trainerName,
      trainerId: plan.trainerId,
      exercises: todaySession.exercises.map((pEx) => ({
        id: pEx.id,
        order: pEx.order,
        name: pEx.name,
        targetMuscle: pEx.targetMuscle,
        thumbnail: pEx.thumbnail,
        instructions: pEx.instructions,
        trainerNotes: pEx.trainerNotes,
        restSeconds: pEx.restSeconds,
        prescribedSets: pEx.prescribedSets.map((s) => ({
          setNumber: s.setNumber,
          prescribedReps: s.prescribedReps,
          prescribedWeight: s.prescribedWeight,
          targetRpe: s.targetRpe,
          completed: false,
        })),
      })),
    };
  }

  public getTodayWorkout(): Workout | null {
    return this.getTodayPrescribedSession();
  }

  public getWorkoutById(workoutId: string): Workout | null {
    const today = this.getTodayWorkout();
    if (today && (today.id === workoutId || workoutId === 'wkt-today-01')) {
      return today;
    }
    const plan = this.getAssignedPlanForClient();
    if (plan) {
      const dayMatch = plan.days.find(
        (d) => `wkt-day-${d.dayNumber}` === workoutId || d.sessionTitle === workoutId
      );
      if (dayMatch) {
        return {
          id: `wkt-day-${dayMatch.dayNumber}`,
          planId: plan.id,
          planVersion: plan.version,
          dayNumber: dayMatch.dayNumber,
          title: dayMatch.sessionTitle,
          category: dayMatch.category,
          targetArea: dayMatch.targetArea,
          estimatedDuration: dayMatch.estimatedDuration,
          difficulty: dayMatch.difficulty,
          status: 'Not Started',
          progressPercent: 0,
          trainerNotes: dayMatch.trainerDayNotes,
          trainerName: plan.trainerName,
          trainerId: plan.trainerId,
          exercises: dayMatch.exercises.map((pEx) => ({
            id: pEx.id,
            order: pEx.order,
            name: pEx.name,
            targetMuscle: pEx.targetMuscle,
            thumbnail: pEx.thumbnail,
            instructions: pEx.instructions,
            trainerNotes: pEx.trainerNotes,
            restSeconds: pEx.restSeconds,
            prescribedSets: pEx.prescribedSets.map((s) => ({
              setNumber: s.setNumber,
              prescribedReps: s.prescribedReps,
              prescribedWeight: s.prescribedWeight,
              completed: false,
            })),
          })),
        };
      }
    }
    return today;
  }

  public updateWorkoutSet(
    exerciseId: string,
    setNumber: number,
    loggedReps?: number,
    loggedWeight?: number,
    completed?: boolean
  ): Workout {
    const base = this.getTodayWorkout();
    if (!base) {
      throw new Error('No active workout session found.');
    }
    const workout = deepClone(base);
    const ex = workout.exercises.find((e) => e.id === exerciseId);
    if (ex) {
      const set = ex.prescribedSets.find((s) => s.setNumber === setNumber);
      if (set) {
        if (loggedReps !== undefined) set.loggedReps = loggedReps;
        if (loggedWeight !== undefined) set.loggedWeight = loggedWeight;
        if (completed !== undefined) set.completed = completed;
      }
    }

    let totalSets = 0;
    let completedSets = 0;
    workout.exercises.forEach((e) => {
      e.prescribedSets.forEach((s) => {
        totalSets++;
        if (s.completed) completedSets++;
      });
    });

    workout.progressPercent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    workout.status =
      workout.progressPercent === 100
        ? 'Completed'
        : workout.progressPercent > 0
        ? 'In Progress'
        : 'Not Started';

    this.clientState.todayWorkout = workout;
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .patch<{ workout: Workout }>(`/api/client/workouts/${workout.id}`, {
          exercises: workout.exercises,
          status: workout.status,
          progressPercent: workout.progressPercent,
        })
        .then((res) => {
          if (res?.workout) {
            this.clientState.todayWorkout = res.workout;
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('save set progress', err, 'CLIENT'));
    }
    return workout;
  }

  public updateWorkout(workout: Workout): Workout {
    this.clientState.todayWorkout = deepClone(workout);
    this.notifyListeners();
    if (authService.isClient()) {
      void apiClient
        .patch<{ workout: Workout }>(`/api/client/workouts/${workout.id}`, {
          exercises: workout.exercises,
          status: workout.status,
          progressPercent: workout.progressPercent,
        })
        .then((res) => {
          if (res?.workout) {
            this.clientState.todayWorkout = res.workout;
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update workout', err, 'CLIENT'));
    }
    return workout;
  }

  public completeWorkout(opts?: { durationMinutes?: number; memberNotes?: string }): Workout {
    return this.finishWorkout(opts?.durationMinutes || 50, opts?.memberNotes);
  }

  public finishWorkout(durationMinutes: number, notes?: string): Workout {
    const base = this.getTodayWorkout();
    if (!base) {
      throw new Error('No active workout to complete.');
    }
    const workout = deepClone(base);
    workout.status = 'Completed';
    workout.progressPercent = 100;
    workout.completedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    workout.actualDurationMinutes = durationMinutes;
    workout.memberNotes = notes;
    this.clientState.todayWorkout = workout;

    let totalTonnageLbs = 0;
    workout.exercises.forEach((ex) => {
      ex.prescribedSets.forEach((s) => {
        if (s.completed) {
          const reps = s.loggedReps ?? parseFirstNumber(s.prescribedReps);
          const weight = s.loggedWeight ?? parseFirstNumber(s.prescribedWeight);
          totalTonnageLbs += reps * weight;
        }
      });
    });

    const tempHistId = 'hist-' + Date.now();
    const optimisticHistory: WorkoutHistoryRecord = {
      id: tempHistId,
      planId: workout.planId,
      dayNumber: workout.dayNumber,
      date: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      name: workout.title,
      duration: `${durationMinutes} mins`,
      exercisesCount: workout.exercises.length,
      tonnage:
        totalTonnageLbs > 0
          ? `${Math.round(totalTonnageLbs).toLocaleString()} lbs Total Volume`
          : 'Bodyweight Volume',
      status: 'Completed',
      trainerName: workout.trainerName || authService.getCurrentUser()?.assignedTrainerName || 'Coach Marcus Vance',
      memberNotes: notes,
    };
    this.clientState.workoutHistory = [optimisticHistory, ...this.clientState.workoutHistory];
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{
          workout: Workout;
          historyRecord?: WorkoutHistoryRecord | null;
          alreadyCompleted?: boolean;
          advancedToNextDay?: boolean;
        }>(
          `/api/client/workouts/${workout.id}/complete`,
          { durationMinutes, memberNotes: notes }
        )
        .then((res) => {
          if (res?.workout) this.clientState.todayWorkout = res.workout;
          if (res?.alreadyCompleted) {
            this.clientState.workoutHistory = this.clientState.workoutHistory.filter(
              (h) => h.id !== tempHistId
            );
          } else if (res?.historyRecord) {
            this.clientState.workoutHistory = this.clientState.workoutHistory.map((h) =>
              h.id === tempHistId ? res.historyRecord! : h
            );
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('complete workout', err, 'CLIENT'));
    }

    return workout;
  }

  public async selectWorkoutDay(dayNumber: number): Promise<Workout | null> {
    if (authService.isClient()) {
      try {
        const res = await apiClient.post<{ workout: Workout }>('/api/client/workouts/select-day', {
          dayNumber,
        });
        if (res?.workout) {
          this.clientState.todayWorkout = res.workout;
          this.notifyListeners();
          return res.workout;
        }
      } catch (err) {
        this.handleSyncError('switch workout day', err, 'CLIENT');
      }
    }
    return this.clientState.todayWorkout;
  }

  public getWorkoutHistory(): WorkoutHistoryRecord[] {
    return this.clientState.workoutHistory;
  }

  public getClientWorkoutHistory(clientId: string): WorkoutHistoryRecord[] {
    if (authService.isTrainer()) {
      return this.trainerState.clientWorkoutHistory[clientId] || [];
    }
    return this.clientState.workoutHistory;
  }

  public resetWorkout(): Workout {
    const current = this.getTodayWorkout();
    if (!current) {
      throw new Error('No active workout to reset.');
    }
    const clean = deepClone(current);
    clean.status = 'Not Started';
    clean.progressPercent = 0;
    clean.exercises.forEach((e) =>
      e.prescribedSets.forEach((s) => {
        s.completed = false;
        s.loggedReps = undefined;
        s.loggedWeight = undefined;
      })
    );
    this.clientState.todayWorkout = clean;
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ workout: Workout }>('/api/client/workouts/reset')
        .then((res) => {
          if (res?.workout) {
            this.clientState.todayWorkout = res.workout;
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('reset workout', err, 'CLIENT'));
    }
    return clean;
  }

  // --- Bookings & Classes ---
  public getBookings(): Booking[] {
    return this.clientState.bookings;
  }

  public cancelBooking(id: string): Booking[] {
    const cancelled = this.clientState.bookings.find((b) => b.id === id);
    this.clientState.bookings = this.clientState.bookings.filter((b) => b.id !== id);
    if (cancelled) {
      this.clientState.classes = this.clientState.classes.map((c) =>
        c.title === cancelled.sessionTitle && c.isBooked
          ? { ...c, isBooked: false, spotsRemaining: Math.min(c.spotsTotal, c.spotsRemaining + 1) }
          : c
      );
    }
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .delete(`/api/client/bookings/${id}`)
        .then(() => this.hydrateClientPortal())
        .catch((err) => this.handleSyncError('cancel booking', err, 'CLIENT'));
    }
    return this.clientState.bookings;
  }

  public getAvailableClasses(): ClassSession[] {
    return this.clientState.classes;
  }

  public bookClass(classId: string): { success: boolean; message: string } {
    const target = this.clientState.classes.find((c) => c.id === classId);
    if (!target) return { success: false, message: 'Class session not found.' };
    if (target.isBooked) return { success: false, message: 'You have already reserved a spot in this class.' };
    if (target.spotsRemaining <= 0) return { success: false, message: 'Sorry, this class is fully booked.' };

    const tempBookingId = 'bk-tmp-' + Date.now();
    this.clientState.classes = this.clientState.classes.map((c) =>
      c.id === classId ? { ...c, isBooked: true, spotsRemaining: Math.max(0, c.spotsRemaining - 1) } : c
    );
    const optimisticBooking: Booking = {
      id: tempBookingId,
      sessionTitle: target.title,
      type: 'Group Class',
      date: target.date,
      startTime: target.startTime,
      endTime: target.endTime,
      trainerName: target.trainerName,
      location: target.location,
      status: 'Confirmed',
      canCancel: true,
    };
    this.clientState.bookings = [optimisticBooking, ...this.clientState.bookings];
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ success: boolean; message: string; booking?: Booking; classSession?: ClassSession }>(
          `/api/client/classes/${classId}/book`
        )
        .then((res) => {
          if (!res.success) {
            toast.error(res.message);
            void this.hydrateClientPortal();
            return;
          }
          if (res.booking) {
            this.clientState.bookings = this.clientState.bookings.map((b) =>
              b.id === tempBookingId ? res.booking! : b
            );
          }
          if (res.classSession) {
            this.clientState.classes = this.clientState.classes.map((c) =>
              c.id === classId ? res.classSession! : c
            );
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('book class', err, 'CLIENT'));
    }

    return { success: true, message: `Reservation confirmed for ${target.title}!` };
  }

  // --- Attendance ---
  public getAttendanceHistory(): AttendanceRecord[] {
    return this.clientState.attendance;
  }

  public addAttendanceRecord(
    type: AttendanceRecord['type'] = 'Facility Check-in',
    location = 'Front Desk Turnstile A'
  ): AttendanceRecord {
    return this.simulateCheckIn(location, type);
  }

  public simulateCheckIn(
    location = 'Front Desk Turnstile A',
    type: AttendanceRecord['type'] = 'Facility Check-in'
  ): AttendanceRecord {
    const tempId = 'att-tmp-' + Date.now();
    const newRecord: AttendanceRecord = {
      id: tempId,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type,
      location,
      status: 'Attended',
    };
    this.clientState.attendance = [newRecord, ...this.clientState.attendance];
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ record: AttendanceRecord }>('/api/client/attendance/checkin', { type, location })
        .then((res) => {
          if (res?.record) {
            this.clientState.attendance = this.clientState.attendance.map((a) =>
              a.id === tempId ? res.record : a
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('record check-in', err, 'CLIENT'));
    }
    return newRecord;
  }

  // --- Membership ---
  public getMembership(): MembershipRecord {
    return this.clientState.membership;
  }

  public requestMembershipPause(params: {
    startDate: string;
    resumeDate: string;
    reason: string;
  }): MembershipRecord {
    return this.pauseMembership(params.startDate, params.resumeDate, params.reason);
  }

  public pauseMembership(startDate: string, resumeDate: string, reason: string): MembershipRecord {
    const mem: MembershipRecord = {
      ...this.clientState.membership,
      status: 'Pending Approval',
      pauseRequest: { startDate, resumeDate, reason, status: 'Pending Approval' },
    };
    this.clientState.membership = mem;
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ membership: MembershipRecord; request?: ServiceRequest }>('/api/client/membership/pause', {
          startDate,
          resumeDate,
          reason,
        })
        .then((res) => {
          if (res?.membership) this.clientState.membership = res.membership;
          if (res?.request) {
            this.clientState.serviceRequests = [res.request, ...this.clientState.serviceRequests];
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('submit membership pause', err, 'CLIENT'));
    }
    return mem;
  }

  public requestMembershipCancellation(): MembershipRecord {
    return this.cancelMembership();
  }

  public cancelMembership(): MembershipRecord {
    const mem: MembershipRecord = {
      ...this.clientState.membership,
      status: 'Pending Approval',
    };
    this.clientState.membership = mem;
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ membership: MembershipRecord; request?: ServiceRequest }>('/api/client/membership/cancel')
        .then((res) => {
          if (res?.membership) this.clientState.membership = res.membership;
          if (res?.request) {
            this.clientState.serviceRequests = [res.request, ...this.clientState.serviceRequests];
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('submit membership cancellation', err, 'CLIENT'));
    }
    return mem;
  }

  public updateMembershipPlan(params: {
    planTier: 'Basic' | 'Premium' | 'Elite' | 'Specialized';
    planName: string;
    monthlyRate: string;
    billingCycle?: string;
    benefits?: string[];
  }): MembershipRecord {
    const mem: MembershipRecord = {
      ...this.clientState.membership,
      planTier: params.planTier,
      planName: params.planName,
      monthlyRate: params.monthlyRate,
      billingCycle: params.billingCycle || this.clientState.membership.billingCycle,
      benefits: params.benefits || this.clientState.membership.benefits,
    };
    this.clientState.membership = mem;
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .patch<{ membership: MembershipRecord; payment?: PaymentReceipt }>('/api/client/membership/plan', params)
        .then((res) => {
          if (res?.membership) this.clientState.membership = res.membership;
          if (res?.payment) {
            this.clientState.payments = [res.payment, ...this.clientState.payments];
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('switch membership plan', err, 'CLIENT'));
    }
    return mem;
  }

  public getPayments(): PaymentReceipt[] {
    return this.clientState.payments;
  }

  public getPaymentReceipts(): PaymentReceipt[] {
    return this.clientState.payments;
  }

  // --- Member Services & Issue Tickets ---
  public getServiceRequests(): ServiceRequest[] {
    if (authService.isTrainer()) {
      return this.trainerState.serviceRequests;
    }
    return this.clientState.serviceRequests;
  }

  public submitServiceRequest(
    type: 'Change Coach' | 'Health Checkup' | 'Member Support',
    subject: string,
    details: Record<string, string>
  ): ServiceRequest {
    const tempId = 'REQ-TMP-' + Date.now();
    const req: ServiceRequest = {
      id: tempId,
      type,
      subject,
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      details,
    };
    this.clientState.serviceRequests = [req, ...this.clientState.serviceRequests];
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ request: ServiceRequest }>('/api/client/requests', { type, subject, details })
        .then((res) => {
          if (res?.request) {
            this.clientState.serviceRequests = this.clientState.serviceRequests.map((r) =>
              r.id === tempId ? res.request : r
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('submit service request', err, 'CLIENT'));
    }
    return req;
  }

  public async submitServiceRequestAsync(
    type: 'Change Coach' | 'Health Checkup' | 'Member Support',
    subject: string,
    details: Record<string, string>
  ): Promise<ServiceRequest> {
    if (authService.isClient()) {
      const res = await apiClient.post<{ request: ServiceRequest }>('/api/client/requests', {
        type,
        subject,
        details,
      });
      this.clientState.serviceRequests = [res.request, ...this.clientState.serviceRequests];
      this.notifyListeners();
      return res.request;
    }
    return this.submitServiceRequest(type, subject, details);
  }

  public updateServiceRequestStatus(
    id: string,
    status: ServiceRequest['status'],
    staffNotes?: string
  ): void {
    this.trainerState.serviceRequests = this.trainerState.serviceRequests.map((r) =>
      r.id === id ? { ...r, status, ...(staffNotes ? { staffNotesVisibleToMember: staffNotes } : {}) } : r
    );
    this.clientState.serviceRequests = this.clientState.serviceRequests.map((r) =>
      r.id === id ? { ...r, status, ...(staffNotes ? { staffNotesVisibleToMember: staffNotes } : {}) } : r
    );
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .patch<{
          request: ServiceRequest;
          assessment?: AssessmentRecord | null;
          removedAssessmentId?: string | null;
        }>(`/api/trainer/requests/${id}`, { status, staffNotes })
        .then((res) => {
          if (res?.request) {
            this.trainerState.serviceRequests = this.trainerState.serviceRequests.map((r) =>
              r.id === id ? res.request : r
            );
          }
          if (res?.assessment) {
            const existsInTrainer = this.trainerState.assessments.some(
              (a) => a.id === res.assessment!.id
            );
            this.trainerState.assessments = existsInTrainer
              ? this.trainerState.assessments.map((a) =>
                  a.id === res.assessment!.id ? res.assessment! : a
                )
              : [res.assessment, ...this.trainerState.assessments];

            const existsInClient = this.clientState.assessments.some(
              (a) => a.id === res.assessment!.id
            );
            this.clientState.assessments = existsInClient
              ? this.clientState.assessments.map((a) =>
                  a.id === res.assessment!.id ? res.assessment! : a
                )
              : [res.assessment, ...this.clientState.assessments];
          }
          if (res?.removedAssessmentId) {
            this.trainerState.assessments = this.trainerState.assessments.filter(
              (a) => a.id !== res.removedAssessmentId
            );
            this.clientState.assessments = this.clientState.assessments.filter(
              (a) => a.id !== res.removedAssessmentId
            );
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('update request status', err, 'TRAINER'));
    }
  }

  public getIssueTickets(): IssueTicket[] {
    return this.clientState.issueTickets;
  }

  public submitIssueTicket(data: {
    equipmentOrLocation: string;
    qrCode?: string;
    category: IssueTicket['category'];
    priority: IssueTicket['priority'];
    description: string;
  }): IssueTicket {
    const tempId = 'TKT-TMP-' + Date.now();
    const ticket: IssueTicket = {
      id: tempId,
      ...data,
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    this.clientState.issueTickets = [ticket, ...this.clientState.issueTickets];
    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{ ticket: IssueTicket }>('/api/client/tickets', data)
        .then((res) => {
          if (res?.ticket) {
            this.clientState.issueTickets = this.clientState.issueTickets.map((t) =>
              t.id === tempId ? res.ticket : t
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('submit facility ticket', err, 'CLIENT'));
    }
    return ticket;
  }

  public async submitIssueTicketAsync(data: {
    equipmentOrLocation: string;
    qrCode?: string;
    category: IssueTicket['category'];
    priority: IssueTicket['priority'];
    description: string;
  }): Promise<IssueTicket> {
    if (authService.isClient()) {
      const res = await apiClient.post<{ ticket: IssueTicket }>('/api/client/tickets', data);
      this.clientState.issueTickets = [res.ticket, ...this.clientState.issueTickets];
      this.notifyListeners();
      return res.ticket;
    }
    return this.submitIssueTicket(data);
  }

  // --- Notifications ---
  public getNotifications(): NotificationItem[] {
    if (authService.isTrainer()) {
      return this.trainerState.notifications;
    }
    return this.clientState.notifications;
  }

  public markNotificationAsRead(id: string): NotificationItem[] {
    if (authService.isTrainer()) {
      this.trainerState.notifications = this.trainerState.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
    } else {
      this.clientState.notifications = this.clientState.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
    }
    this.notifyListeners();
    void apiClient.patch(`/api/notifications/${id}/read`).catch(() => undefined);
    return this.getNotifications();
  }

  public markAllNotificationsAsRead(): NotificationItem[] {
    if (authService.isTrainer()) {
      this.trainerState.notifications = this.trainerState.notifications.map((n) => ({ ...n, read: true }));
    } else {
      this.clientState.notifications = this.clientState.notifications.map((n) => ({ ...n, read: true }));
    }
    this.notifyListeners();
    void apiClient.post('/api/notifications/read-all').catch(() => undefined);
    return this.getNotifications();
  }

  // =========================================================================
  // TRAINER PORTAL SERVICE METHODS
  // =========================================================================

  public getTrainerClients(trainerId?: string): TrainerClientRecord[] {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    return this.trainerState.clients.filter((c) => !tid || c.assignedTrainerId === tid);
  }

  public getClientById(clientId: string): TrainerClientRecord | null {
    return (
      this.trainerState.clients.find((c) => c.id === clientId || c.memberNumber === clientId) || null
    );
  }

  public addClientCoachingNote(
    clientId: string,
    noteData: { text: string; isPrivate: boolean }
  ): CoachingNoteItem {
    const client = this.getClientById(clientId);
    if (!client) {
      throw new Error('Client not found');
    }

    const currentTrainer = authService.getCurrentUser() || DEMO_TRAINER;
    const tempId = 'note-tmp-' + Date.now();
    const newNote: CoachingNoteItem = {
      id: tempId,
      authorName: currentTrainer.name,
      timestamp:
        new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ', ' +
        new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      text: noteData.text.trim(),
      isPrivate: noteData.isPrivate,
    };

    this.trainerState.clients = this.trainerState.clients.map((c) =>
      c.id === client.id ? { ...c, coachingNotes: [newNote, ...(c.coachingNotes || [])] } : c
    );
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ note: CoachingNoteItem }>(`/api/trainer/clients/${client.id}/notes`, noteData)
        .then((res) => {
          if (res?.note) {
            this.trainerState.clients = this.trainerState.clients.map((c) =>
              c.id === client.id
                ? {
                    ...c,
                    coachingNotes: (c.coachingNotes || []).map((n) => (n.id === tempId ? res.note : n)),
                  }
                : c
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('save coaching note', err, 'TRAINER'));
    }
    return newNote;
  }

  public getTrainerSessions(trainerId?: string, dateStr?: string): TrainerScheduleSession[] {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    const assignedClientIds = new Set(
      this.trainerState.clients
        .filter((c) => !tid || c.assignedTrainerId === tid)
        .map((c) => c.id)
    );
    let filtered = this.trainerState.sessions.filter(
      (s) =>
        !tid ||
        s.trainerId === tid ||
        (s.type === 'Group Class' && !!s.clientId && assignedClientIds.has(s.clientId))
    );
    if (dateStr) {
      filtered = filtered.filter((s) => s.date === dateStr);
    }
    return filtered;
  }

  public recordSessionAttendance(
    sessionId: string,
    status: 'Attended' | 'No-Show' | 'Cancelled'
  ): TrainerScheduleSession | null {
    const existing = this.trainerState.sessions.find((s) => s.id === sessionId);
    if (!existing) return null;

    const updated = { ...existing, attendanceStatus: status };
    this.trainerState.sessions = this.trainerState.sessions.map((s) =>
      s.id === sessionId ? updated : s
    );
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .patch<{ session: TrainerScheduleSession }>(`/api/trainer/sessions/${sessionId}/attendance`, {
          status,
        })
        .then((res) => {
          if (res?.session) {
            this.trainerState.sessions = this.trainerState.sessions.map((s) =>
              s.id === sessionId ? res.session : s
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('update attendance', err, 'TRAINER'));
    }
    return updated;
  }

  public createScheduleSession(sessionData: Omit<TrainerScheduleSession, 'id'>): TrainerScheduleSession {
    const tempId = 'sess-tmp-' + Date.now();
    const newSession: TrainerScheduleSession = {
      ...sessionData,
      id: tempId,
    };
    this.trainerState.sessions = [...this.trainerState.sessions, newSession];
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ session: TrainerScheduleSession }>('/api/trainer/sessions', sessionData)
        .then((res) => {
          if (res?.session) {
            this.trainerState.sessions = this.trainerState.sessions.map((s) =>
              s.id === tempId ? res.session : s
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('schedule session', err, 'TRAINER'));
    }
    return newSession;
  }

  public createMultipleScheduleSessions(
    sessionsData: Array<Omit<TrainerScheduleSession, 'id'>>
  ): TrainerScheduleSession[] {
    const now = Date.now();
    const tempIds = sessionsData.map((_, idx) => `sess-tmp-${now}-${idx + 1}`);
    const createdList: TrainerScheduleSession[] = sessionsData.map((data, idx) => ({
      ...data,
      id: tempIds[idx],
    }));
    this.trainerState.sessions = [...this.trainerState.sessions, ...createdList];
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ sessions: TrainerScheduleSession[] }>('/api/trainer/sessions/batch', {
          sessions: sessionsData,
        })
        .then((res) => {
          if (Array.isArray(res?.sessions)) {
            const tempSet = new Set(tempIds);
            this.trainerState.sessions = [
              ...this.trainerState.sessions.filter((s) => !tempSet.has(s.id)),
              ...res.sessions,
            ];
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('create recurring sessions', err, 'TRAINER'));
    }
    return createdList;
  }

  public getTrainerWorkoutPlans(trainerId?: string): {
    templates: TrainerAssignedWorkoutPlan[];
    assigned: TrainerAssignedWorkoutPlan[];
    drafts: TrainerAssignedWorkoutPlan[];
  } {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    const all = [...this.trainerState.assignedPlans];
    this.trainerState.templates.forEach((t) => {
      if (!all.some((p) => p.id === t.id)) {
        all.push(t);
      }
    });

    const trainerPlans = all.filter((p) => !tid || p.trainerId === tid || !p.trainerId);
    const statusRank = (s?: string) => (s === 'Active' ? 0 : s === 'Draft' ? 1 : 2);
    const sortPlans = (list: TrainerAssignedWorkoutPlan[]) =>
      [...list].sort((a, b) => {
        const diff = statusRank(a.status) - statusRank(b.status);
        return diff !== 0 ? diff : (b.version || 0) - (a.version || 0);
      });

    const templates = sortPlans(
      trainerPlans.filter(
        (p) => (!p.clientUserId || p.clientName === 'Template Library' || p.isTemplate) && p.status !== 'Draft'
      )
    );
    const assigned = sortPlans(
      trainerPlans.filter(
        (p) => !!p.clientUserId && p.clientName !== 'Template Library' && p.status !== 'Draft'
      )
    );
    const drafts = sortPlans(trainerPlans.filter((p) => p.status === 'Draft'));

    return { templates, assigned, drafts };
  }

  public deleteTrainerWorkoutPlan(planId: string): boolean {
    this.trainerState.assignedPlans = this.trainerState.assignedPlans.filter((p) => p.id !== planId);
    this.trainerState.templates = this.trainerState.templates.filter((t) => t.id !== planId);
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .delete(`/api/trainer/plans/${planId}`)
        .catch((err) => this.handleSyncError('delete workout plan', err, 'TRAINER'));
    }
    return true;
  }

  public duplicateTrainerWorkoutPlan(planId: string): TrainerAssignedWorkoutPlan {
    const { templates, assigned, drafts } = this.getTrainerWorkoutPlans();
    const all = [...templates, ...assigned, ...drafts];
    const source = all.find((p) => p.id === planId) || DEMO_TRAINER_PLAN;

    const clone: TrainerAssignedWorkoutPlan = {
      ...deepClone(source),
      id: `plan-copy-${Date.now().toString().slice(-5)}`,
      name: `${source.name} (Copy)`,
      status: 'Draft',
      clientUserId: '',
      clientName: source.clientName === 'Template Library' ? 'Template Library' : '',
      clientMemberNumber: '',
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    this.saveTrainerWorkoutPlan(clone);
    return clone;
  }

  public archiveTrainerWorkoutPlan(planId: string): boolean {
    const { templates, assigned, drafts } = this.getTrainerWorkoutPlans();
    const all = [...templates, ...assigned, ...drafts];
    const target = all.find((p) => p.id === planId);
    if (target) {
      this.saveTrainerWorkoutPlan({ ...target, status: 'Archived' });
      return true;
    }
    return false;
  }

  public saveTrainerWorkoutPlan(plan: TrainerAssignedWorkoutPlan): TrainerAssignedWorkoutPlan {
    const isTemplate = !plan.clientUserId || plan.clientName === 'Template Library';

    // Remove from the opposite list in case a template was newly assigned to a client (or vice versa)
    if (isTemplate) {
      this.trainerState.assignedPlans = this.trainerState.assignedPlans.filter((p) => p.id !== plan.id);
    } else {
      this.trainerState.templates = this.trainerState.templates.filter((p) => p.id !== plan.id);
      if (plan.status === 'Active') {
        // Archive any prior Active plan locally for this same athlete
        this.trainerState.assignedPlans = this.trainerState.assignedPlans.map((p) =>
          p.id !== plan.id && p.clientUserId === plan.clientUserId && p.status === 'Active'
            ? { ...p, status: 'Archived' as const }
            : p
        );
      }
    }

    const targetList = isTemplate ? this.trainerState.templates : this.trainerState.assignedPlans;
    const idx = targetList.findIndex((p) => p.id === plan.id);
    if (idx >= 0) {
      targetList[idx] = plan;
    } else {
      targetList.push(plan);
    }

    if (plan.clientUserId && plan.status === 'Active') {
      this.trainerState.clients = this.trainerState.clients.map((c) =>
        c.id === plan.clientUserId
          ? { ...c, currentPlanId: plan.id, currentPlanName: plan.name, planStatus: 'Active' }
          : c
      );
    }
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ plan: TrainerAssignedWorkoutPlan }>('/api/trainer/plans', plan)
        .then((res) => {
          if (res?.plan) {
            const serverIsTemplate =
              !res.plan.clientUserId || res.plan.clientName === 'Template Library';
            const list = serverIsTemplate
              ? this.trainerState.templates
              : this.trainerState.assignedPlans;
            const i = list.findIndex((p) => p.id === plan.id || p.id === res.plan.id);
            if (i >= 0) list[i] = res.plan;
            else list.push(res.plan);
            if (res.plan.clientUserId && res.plan.status === 'Active') {
              this.trainerState.clients = this.trainerState.clients.map((c) =>
                c.id === res.plan.clientUserId
                  ? { ...c, currentPlanId: res.plan.id, currentPlanName: res.plan.name, planStatus: 'Active' }
                  : c
              );
            }
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('save workout plan', err, 'TRAINER'));
    }

    return plan;
  }

  public assignPlanToClientWithDates(
    planId: string,
    clientId: string,
    startDate: string,
    endDate: string
  ): TrainerAssignedWorkoutPlan {
    const plansResult = this.getTrainerWorkoutPlans();
    const allPlans = [...plansResult.templates, ...plansResult.assigned, ...plansResult.drafts];
    const sourcePlan = allPlans.find((p) => p.id === planId);
    if (!sourcePlan) throw new Error('Plan not found');

    const client = this.getClientById(clientId);
    if (!client) throw new Error('Client not found');

    const currentTrainer = authService.getCurrentUser() || DEMO_TRAINER;
    const tempId = `plan-tmp-${Date.now()}`;

    const optimisticPlan: TrainerAssignedWorkoutPlan = {
      ...deepClone(sourcePlan),
      id: tempId,
      version: (sourcePlan.version || 1) + 1,
      clientUserId: client.id,
      clientMemberNumber: client.memberNumber,
      clientName: client.name,
      trainerId: currentTrainer.id,
      trainerName: currentTrainer.name,
      startDate,
      endDate,
      status: 'Active',
      isDemonstrationAssignment: false,
      assignedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };

    // Archive prior active plans locally for this client and insert optimistic plan
    this.trainerState.assignedPlans = [
      ...this.trainerState.assignedPlans.map((p) =>
        p.clientUserId === client.id && p.status === 'Active' ? { ...p, status: 'Archived' as const } : p
      ),
      optimisticPlan,
    ];
    this.trainerState.clients = this.trainerState.clients.map((c) =>
      c.id === client.id
        ? { ...c, currentPlanId: tempId, currentPlanName: sourcePlan.name, planStatus: 'Active' }
        : c
    );
    this.notifyListeners();

    // Single authoritative API call (NO double-write!)
    if (authService.isTrainer()) {
      void apiClient
        .post<{ plan: TrainerAssignedWorkoutPlan }>(`/api/trainer/plans/${planId}/assign`, {
          clientId,
          startDate,
          endDate,
        })
        .then((res) => {
          if (res?.plan) {
            this.trainerState.assignedPlans = this.trainerState.assignedPlans.map((p) =>
              p.id === tempId ? res.plan : p
            );
            this.trainerState.clients = this.trainerState.clients.map((c) =>
              c.id === client.id
                ? { ...c, currentPlanId: res.plan.id, currentPlanName: res.plan.name, planStatus: 'Active' }
                : c
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('assign workout plan', err, 'TRAINER'));
    }
    return optimisticPlan;
  }

  // --- Assessments & Weekly Checkups ---
  public getTrainerAssessments(trainerId?: string, clientId?: string): AssessmentRecord[] {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    return this.trainerState.assessments.filter((a) => {
      const matchTrainer = !tid || a.trainerId === tid;
      const matchClient = !clientId || a.clientId === clientId;
      return matchTrainer && matchClient;
    });
  }

  public recordAssessment(
    assessmentData: Omit<AssessmentRecord, 'id'> & { requestId?: string }
  ): AssessmentRecord {
    const tempId = 'asmt-tmp-' + Date.now();
    const newRecord: AssessmentRecord = {
      ...assessmentData,
      id: tempId,
    };
    this.trainerState.assessments = [newRecord, ...this.trainerState.assessments];
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ assessment: AssessmentRecord; updatedRequest?: ServiceRequest | null }>(
          '/api/trainer/assessments',
          assessmentData
        )
        .then((res) => {
          if (res?.assessment) {
            this.trainerState.assessments = this.trainerState.assessments.map((a) =>
              a.id === tempId ? res.assessment : a
            );
          }
          if (res?.updatedRequest) {
            this.trainerState.serviceRequests = this.trainerState.serviceRequests.map((r) =>
              r.id === res.updatedRequest!.id ? res.updatedRequest! : r
            );
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('record assessment', err, 'TRAINER'));
    }
    return newRecord;
  }

  public sendWeeklyHealthCheckupRequest(
    clientId: string,
    clientName: string,
    memberNumber: string,
    coachNotes?: string,
    checkupCycle?: string
  ): ServiceRequest {
    const cycleLabel = (checkupCycle || 'Weekly Health & Recovery Checkup — Week 4').trim();
    const currentTrainer = authService.getCurrentUser() || DEMO_TRAINER;
    const tempId = 'req-chk-tmp-' + Date.now();
    const newReq: ServiceRequest = {
      id: tempId,
      userId: clientId,
      type: 'Health Checkup',
      subject: cycleLabel,
      status: 'Scheduled',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      details: {
        'Client ID': clientId,
        'Client Name': clientName,
        'Member Number': memberNumber,
        'Assessment Protocol': 'Weekly Health Checkup',
        'Requested By': currentTrainer.name,
        'Coach Instructions':
          coachNotes || 'Please submit your weekly body weight, energy rating, sleep quality, and any muscle soreness.',
        'Form Status': 'Pending Client Submission',
        Cycle: cycleLabel,
      },
      staffNotesVisibleToMember:
        coachNotes || `Weekly checkup dispatched by ${currentTrainer.name}. Please complete the form today.`,
    };
    this.trainerState.serviceRequests = [newReq, ...this.trainerState.serviceRequests];
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ request: ServiceRequest }>('/api/trainer/checkups/request', {
          clientId,
          clientName,
          memberNumber,
          coachNotes,
          checkupCycle: cycleLabel,
        })
        .then((res) => {
          if (res?.request) {
            this.trainerState.serviceRequests = this.trainerState.serviceRequests.map((r) =>
              r.id === tempId ? res.request : r
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('dispatch weekly checkup', err, 'TRAINER'));
    }

    return newReq;
  }

  public getPendingWeeklyCheckupForClient(clientId?: string): ServiceRequest | null {
    const current = authService.getCurrentUser();
    const targetId = clientId || current?.id;
    const requests = this.clientState.serviceRequests;
    const target = requests.find(
      (r) =>
        r.type === 'Health Checkup' &&
        (r.status === 'Scheduled' || r.status === 'Submitted') &&
        r.details?.['Assessment Protocol'] === 'Weekly Health Checkup' &&
        (!targetId || !r.userId || r.userId === targetId || r.details?.['Client ID'] === targetId)
    );
    return target || null;
  }

  public submitWeeklyHealthCheckup(submission: {
    clientId: string;
    clientName: string;
    memberNumber: string;
    currentWeight: string;
    energyLevel: string;
    sleepQuality: string;
    sorenessStatus: string;
    sorenessDetails?: string;
    workoutAdherence: string;
    athleteNotes?: string;
  }): AssessmentRecord {
    const currentUser = authService.getCurrentUser();
    const trainerId = currentUser?.assignedTrainerId || 'tr-marcus';
    const trainerName = currentUser?.assignedTrainerName || 'Coach Marcus Vance';

    // Update local pending weekly checkup immediately
    const pending = this.getPendingWeeklyCheckupForClient(submission.clientId);
    if (pending) {
      this.clientState.serviceRequests = this.clientState.serviceRequests.map((r) =>
        r.id === pending.id
          ? {
              ...r,
              status: 'Completed',
              details: {
                ...r.details,
                'Current Weight': `${submission.currentWeight} lbs`,
                'Energy Level': `${submission.energyLevel}/10`,
                'Sleep & Recovery': submission.sleepQuality,
                'Soreness / Pain':
                  submission.sorenessStatus === 'Yes' ? submission.sorenessDetails || 'Reported' : 'None',
                'Weekly Adherence': submission.workoutAdherence,
                'Athlete Notes': submission.athleteNotes || 'None',
                'Form Status': 'Completed by Athlete',
              },
            }
          : r
      );
    }

    const newRecord: AssessmentRecord = {
      id: 'asmt-chk-' + Date.now(),
      clientId: submission.clientId || currentUser?.id || 'usr-client-01',
      clientName: submission.clientName || currentUser?.name || 'Alex Morgan',
      clientMemberNumber: submission.memberNumber || currentUser?.memberNumber || 'FC-84920',
      trainerId,
      trainerName,
      date: new Date().toISOString().split('T')[0],
      type: 'Weekly Health Checkup',
      metrics: [
        { name: 'Current Weight', value: submission.currentWeight, unit: 'lbs' },
        { name: 'Energy Level', value: submission.energyLevel, unit: '/10' },
        { name: 'Sleep & Recovery', value: submission.sleepQuality, unit: 'Quality' },
        {
          name: 'Soreness / Pain',
          value: submission.sorenessStatus === 'Yes' ? submission.sorenessDetails || 'Reported' : 'None',
          unit: 'Status',
        },
        { name: 'Weekly Adherence', value: submission.workoutAdherence, unit: 'Rating' },
      ],
      observations: `Weekly checkup submitted by athlete.`,
      memberVisibleSummary: `Weekly checkup recorded. Energy: ${submission.energyLevel}/10, Bodyweight: ${submission.currentWeight} lbs.`,
      privateTrainerNotes: `Self-reported athlete telemetry.`,
      consentStatus: 'Consented & Verified',
    };

    this.notifyListeners();

    if (authService.isClient()) {
      void apiClient
        .post<{
          ok: boolean;
          assessmentId: string;
          request?: ServiceRequest;
          assessment?: ClientAssessmentSummary;
        }>('/api/client/checkups/weekly', {
          currentWeight: submission.currentWeight,
          energyLevel: submission.energyLevel,
          sleepQuality: submission.sleepQuality,
          sorenessStatus: submission.sorenessStatus,
          sorenessDetails: submission.sorenessDetails,
          workoutAdherence: submission.workoutAdherence,
          athleteNotes: submission.athleteNotes,
        })
        .then((res) => {
          if (res?.request) {
            const exists = this.clientState.serviceRequests.some((r) => r.id === res.request!.id);
            this.clientState.serviceRequests = exists
              ? this.clientState.serviceRequests.map((r) => (r.id === res.request!.id ? res.request! : r))
              : [res.request, ...this.clientState.serviceRequests];
          }
          if (res?.assessment) {
            this.clientState.assessments = [res.assessment, ...this.clientState.assessments];
          }
          this.notifyListeners();
        })
        .catch((err) => this.handleSyncError('submit weekly checkup', err, 'CLIENT'));
    }

    return newRecord;
  }

  // --- Messages & Follow-ups ---
  public getTrainerConversations(trainerId?: string): TrainerConversation[] {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    return this.trainerState.conversations.filter((c) => !tid || c.trainerId === tid);
  }

  public getConversationMessages(conversationId: string): TrainerMessage[] {
    return this.trainerState.messages[conversationId] || [];
  }

  public sendTrainerMessage(
    conversationId: string,
    text: string,
    senderRole: 'TRAINER' | 'CLIENT' = 'TRAINER'
  ): TrainerMessage {
    const conv = this.trainerState.conversations.find((c) => c.id === conversationId);
    const currentUser = authService.getCurrentUser() || DEMO_TRAINER;

    const newMsg: TrainerMessage = {
      id: 'msg-' + Date.now(),
      conversationId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole,
      receiverId: senderRole === 'TRAINER' ? conv?.clientId || 'client' : conv?.trainerId || 'trainer',
      receiverName: senderRole === 'TRAINER' ? conv?.clientName || 'Member' : 'Coach Marcus Vance',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      read: true,
    };

    const existing = this.trainerState.messages[conversationId] || [];
    this.trainerState.messages = {
      ...this.trainerState.messages,
      [conversationId]: [...existing, newMsg],
    };
    if (conv) {
      this.trainerState.conversations = this.trainerState.conversations.map((c) =>
        c.id === conversationId ? { ...c, lastMessage: text.trim(), lastMessageTime: newMsg.timestamp } : c
      );
    }
    this.notifyListeners();
    return newMsg;
  }

  public getTrainerFollowUps(
    trainerId?: string,
    filter: 'All' | 'Today' | 'Overdue' | 'Completed' = 'All'
  ): FollowUpTask[] {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    let list = this.trainerState.followUps.filter((t) => !tid || t.trainerId === tid);
    if (filter === 'Today') {
      list = list.filter((t) => t.dueDate === 'Today' && t.status === 'Open');
    } else if (filter === 'Overdue') {
      list = list.filter((t) => t.status === 'Open' && (t.dueDate === 'Yesterday' || t.dueDate.includes('Oct')));
    } else if (filter === 'Completed') {
      list = list.filter((t) => t.status === 'Completed');
    }
    return list;
  }

  public createFollowUpTask(taskData: Omit<FollowUpTask, 'id' | 'createdAt'>): FollowUpTask {
    const tempId = 'tsk-tmp-' + Date.now();
    const newTask: FollowUpTask = {
      ...taskData,
      id: tempId,
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    this.trainerState.followUps = [newTask, ...this.trainerState.followUps];
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .post<{ ok: boolean; id: string; task?: FollowUpTask }>('/api/trainer/followups', taskData)
        .then((res) => {
          if (res?.task) {
            this.trainerState.followUps = this.trainerState.followUps.map((t) =>
              t.id === tempId ? res.task! : t
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('create follow-up task', err, 'TRAINER'));
    }
    return newTask;
  }

  public toggleFollowUpTask(taskId: string): FollowUpTask | null {
    const existing = this.trainerState.followUps.find((t) => t.id === taskId);
    if (!existing) return null;

    const nextStatus = existing.status === 'Open' ? 'Completed' : 'Open';
    const updated: FollowUpTask = {
      ...existing,
      status: nextStatus,
      completedAt:
        nextStatus === 'Completed'
          ? new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : undefined,
    };
    this.trainerState.followUps = this.trainerState.followUps.map((t) => (t.id === taskId ? updated : t));
    this.notifyListeners();

    if (authService.isTrainer()) {
      void apiClient
        .patch<{ ok: boolean; task?: FollowUpTask }>(`/api/trainer/followups/${taskId}/toggle`)
        .then((res) => {
          if (res?.task) {
            this.trainerState.followUps = this.trainerState.followUps.map((t) =>
              t.id === taskId ? res.task! : t
            );
            this.notifyListeners();
          }
        })
        .catch((err) => this.handleSyncError('toggle follow-up task', err, 'TRAINER'));
    }
    return updated;
  }

  public getTrainerDashboardStats(trainerId?: string) {
    const tid = trainerId || authService.getCurrentUser()?.id || DEMO_TRAINER.id;
    const clients = this.getTrainerClients(tid);
    const allSessions = this.getTrainerSessions(tid);
    const completedSessions = allSessions.filter((s) => s.attendanceStatus === 'Attended');
    const followUps = this.getTrainerFollowUps(tid).filter((t) => t.status === 'Open');

    const alerts = clients
      .filter((c) => c.needsFollowUp)
      .slice(0, 3)
      .map((c, idx) => ({
        id: `alt-${idx + 1}`,
        type: c.planStatus === 'Active' ? 'Plan Review' : 'Assessment',
        title: `Follow-up: ${c.name}`,
        subtitle: c.followUpReason || `${c.name} (${c.memberNumber}) requires coach review.`,
        linkTab: 'clients',
        linkId: c.id,
      }));

    return {
      todaySessionsCount: allSessions.length,
      assignedClientsCount: clients.length,
      completedSessionsCount: completedSessions.length,
      followUpsCount: followUps.length,
      alerts,
    };
  }
}

export const portalDataService = new PortalDataService();
