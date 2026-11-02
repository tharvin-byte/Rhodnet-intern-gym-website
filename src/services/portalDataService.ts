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
} from '../types/portal';
import { authService, DEMO_CLIENT, DEMO_TRAINER } from './authService';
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

const STORAGE_KEY_ASSIGNED_PLANS = 'fitclub_portal_assigned_plans';
const STORAGE_KEY_WORKOUT_HISTORY = 'fitclub_portal_workout_history';
const STORAGE_KEY_WORKOUT = 'fitclub_portal_today_workout';
const STORAGE_KEY_BOOKINGS = 'fitclub_portal_bookings';
const STORAGE_KEY_CLASSES = 'fitclub_portal_classes';
const STORAGE_KEY_ATTENDANCE = 'fitclub_portal_attendance';
const STORAGE_KEY_MEMBERSHIP = 'fitclub_portal_membership';
const STORAGE_KEY_PAYMENTS = 'fitclub_portal_payments';
const STORAGE_KEY_REQUESTS = 'fitclub_portal_service_requests';
const STORAGE_KEY_TICKETS = 'fitclub_portal_issue_tickets';
const STORAGE_KEY_NOTIFS = 'fitclub_portal_notifications';

// Trainer Portal Storage Keys
const STORAGE_KEY_TRAINER_CLIENTS = 'fitclub_trainer_clients';
const STORAGE_KEY_TRAINER_SESSIONS = 'fitclub_trainer_sessions';
const STORAGE_KEY_TRAINER_ASSESSMENTS = 'fitclub_trainer_assessments';
const STORAGE_KEY_TRAINER_FOLLOWUPS = 'fitclub_trainer_followups';
const STORAGE_KEY_TRAINER_CONVERSATIONS = 'fitclub_trainer_conversations';
const STORAGE_KEY_TRAINER_MESSAGES = 'fitclub_trainer_messages';
const STORAGE_KEY_WORKOUT_TEMPLATES = 'fitclub_trainer_templates';

// =========================================================================
// Re-export DEMO_TRAINER_PLAN from trainerSeedData (prevents circular dependency)
export { DEMO_TRAINER_PLAN } from './trainerSeedData';

const INITIAL_WORKOUT_HISTORY: WorkoutHistoryRecord[] = [
  {
    id: 'hist-1',
    planId: 'plan-fc-84920-01',
    dayNumber: 2,
    date: 'Yesterday, 5:45 PM',
    name: 'Lower Body Quad & Glute Power',
    duration: '58 mins',
    exercisesCount: 4,
    tonnage: '14,820 lbs Total Volume',
    status: 'Completed',
    trainerName: 'Coach Marcus Vance',
    memberNotes: 'Felt solid on back squats, depth verified by mirror.',
  },
  {
    id: 'hist-2',
    planId: 'plan-fc-84920-01',
    dayNumber: 3,
    date: 'Oct 28, 2026, 6:00 PM',
    name: 'Posterior Chain Deadlift & Lat Focus',
    duration: '52 mins',
    exercisesCount: 4,
    tonnage: '16,200 lbs Total Volume',
    status: 'Completed',
    trainerName: 'Coach Marcus Vance',
    memberNotes: 'Trap bar felt smooth; grip strength held for all sets.',
  },
  {
    id: 'hist-3',
    planId: 'plan-fc-84920-01',
    dayNumber: 5,
    date: 'Oct 26, 2026, 7:15 AM',
    name: 'Mobility & Active Recovery Flow',
    duration: '45 mins',
    exercisesCount: 2,
    tonnage: 'Bodyweight',
    status: 'Completed',
    trainerName: 'Coach Marcus Vance',
    memberNotes: 'Hip capsule tightness relieved after 90/90 cycles.',
  },
];

// Initial Seed Data for client Alex Morgan execution
const INITIAL_TODAY_WORKOUT: Workout = {
  id: 'wkt-today-01',
  planId: 'plan-fc-84920-01',
  planVersion: 1,
  dayNumber: 1,
  title: 'Upper Body Hypertrophy & Core Stability',
  category: 'Strength & Hypertrophy',
  targetArea: 'Chest, Delts, Triceps & Anterior Core',
  estimatedDuration: '55 Mins',
  difficulty: 'Intermediate',
  status: 'In Progress',
  progressPercent: 35,
  trainerNotes: 'Focus on 3-second eccentric tempo on the flat bench. Maintain intra-abdominal brace throughout hanging knee raises.',
  trainerName: 'Coach Marcus Vance',
  trainerId: 'tr-marcus',
  isRestDay: false,
  exercises: [
    {
      id: 'ex-1',
      order: 1,
      name: 'Barbell Flat Bench Press',
      targetMuscle: 'Pectoralis Major & Anterior Deltoid',
      thumbnail: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=600&q=80',
      instructions: 'Plant feet flat, pinch shoulder blades into the bench, lower under strict control to mid-sternum, explode up.',
      trainerNotes: 'Touch chest softly; do not bounce the bar off sternum.',
      restSeconds: 90,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '10', prescribedWeight: '135 lbs', loggedReps: 10, loggedWeight: 135, completed: true },
        { setNumber: 2, prescribedReps: '8', prescribedWeight: '155 lbs', loggedReps: 8, loggedWeight: 155, completed: true },
        { setNumber: 3, prescribedReps: '6', prescribedWeight: '175 lbs', loggedReps: 6, loggedWeight: 175, completed: false },
        { setNumber: 4, prescribedReps: '6', prescribedWeight: '175 lbs', completed: false },
      ],
    },
    {
      id: 'ex-2',
      order: 2,
      name: 'Incline Dumbbell Chest Press',
      targetMuscle: 'Clavicular Head (Upper Chest)',
      thumbnail: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80',
      instructions: 'Set bench to 30 degrees. Keep elbows tucked at 45 degrees relative to torso to avoid shoulder impingement.',
      trainerNotes: 'Full stretch at bottom, squeeze upper chest at lockout.',
      restSeconds: 75,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '10', prescribedWeight: '60 lbs', completed: false },
        { setNumber: 2, prescribedReps: '10', prescribedWeight: '65 lbs', completed: false },
        { setNumber: 3, prescribedReps: '8', prescribedWeight: '70 lbs', completed: false },
      ],
    },
    {
      id: 'ex-3',
      order: 3,
      name: 'Cable Lateral Raise (Dual Pulley)',
      targetMuscle: 'Lateral Deltoids',
      thumbnail: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=600&q=80',
      instructions: 'Cross cables behind body, lead with elbows, pause for 1 second at shoulder height before descending.',
      trainerNotes: 'Strict 2-second negative; no hip sway.',
      restSeconds: 60,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '12', prescribedWeight: '15 lbs', completed: false },
        { setNumber: 2, prescribedReps: '12', prescribedWeight: '15 lbs', completed: false },
        { setNumber: 3, prescribedReps: '15', prescribedWeight: '12.5 lbs', completed: false },
      ],
    },
    {
      id: 'ex-4',
      order: 4,
      name: 'Parallel Bar Weighted Dips',
      targetMuscle: 'Triceps Brachii & Lower Chest',
      thumbnail: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80',
      instructions: 'Slight forward torso lean, descend until upper arm is parallel with the ground, press back through palms.',
      trainerNotes: 'Keep shoulders packed down; avoid shrug at bottom.',
      restSeconds: 90,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '8', prescribedWeight: 'Bodyweight', completed: false },
        { setNumber: 2, prescribedReps: '8', prescribedWeight: '+15 lbs', completed: false },
        { setNumber: 3, prescribedReps: '8', prescribedWeight: '+20 lbs', completed: false },
      ],
    },
    {
      id: 'ex-5',
      order: 5,
      name: 'Hanging Knee-to-Chest Raises',
      targetMuscle: 'Rectus Abdominis & Hip Flexors',
      thumbnail: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&q=80',
      instructions: 'Hang from pull-up bar, rotate pelvis up and tuck knees to chest without swinging. Control the descent.',
      trainerNotes: 'Initiate with posterior pelvic tilt.',
      restSeconds: 60,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '15', prescribedWeight: 'Bodyweight', completed: false },
        { setNumber: 2, prescribedReps: '15', prescribedWeight: 'Bodyweight', completed: false },
        { setNumber: 3, prescribedReps: '12', prescribedWeight: 'Bodyweight', completed: false },
      ],
    },
  ],
};

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'bk-101',
    sessionTitle: '1-on-1 Biomechanics & Squat Peaking',
    type: 'Personal Coaching',
    date: 'Tomorrow, Oct 31',
    startTime: '08:30 AM',
    endTime: '09:30 AM',
    trainerName: 'Coach Marcus Vance',
    location: 'Bay 4 — Olympic Lifting Platform',
    status: 'Confirmed',
    canCancel: true,
  },
  {
    id: 'bk-102',
    sessionTitle: 'Morning Squad Turf Conditioning',
    type: 'Group Class',
    date: 'Friday, Nov 02',
    startTime: '06:00 AM',
    endTime: '06:50 AM',
    trainerName: 'Coach Ryan Peters',
    location: '50-Yard Indoor Turf Track',
    status: 'Confirmed',
    canCancel: true,
  },
  {
    id: 'bk-103',
    sessionTitle: 'Infrared Sauna & Recovery Suite',
    type: 'Specialist Assessment',
    date: 'Sunday, Nov 04',
    startTime: '10:00 AM',
    endTime: '10:45 AM',
    trainerName: 'Recovery Attendant',
    location: 'Cabin 2 — Athlete Lounge',
    status: 'Confirmed',
    canCancel: true,
  },
];

const INITIAL_CLASSES: ClassSession[] = [
  {
    id: 'cls-1',
    title: 'Morning Squad Turf Conditioning',
    type: 'Cardio & Agility',
    trainerName: 'Coach Ryan Peters',
    date: 'Friday, Nov 02',
    startTime: '06:00 AM',
    endTime: '06:50 AM',
    location: 'Indoor Turf Track',
    spotsTotal: 16,
    spotsRemaining: 3,
    description: 'High-intensity intervals combining prowler sled pushes, kettlebells, and turf sprints.',
    difficulty: 'All Levels',
    isBooked: true,
  },
  {
    id: 'cls-2',
    title: 'Olympic Weightlifting Technical Lab',
    type: 'Strength & Skill',
    trainerName: 'Coach Elena Rostova',
    date: 'Saturday, Nov 03',
    startTime: '09:00 AM',
    endTime: '10:30 AM',
    location: 'Olympic Platform Wing',
    spotsTotal: 8,
    spotsRemaining: 2,
    description: 'Deep dive into snatch turnover mechanics and clean & jerk barbell trajectory using calibrated bumper plates.',
    difficulty: 'Intermediate / Advanced',
    isBooked: false,
  },
  {
    id: 'cls-3',
    title: 'Barbell Strength Protocol (Squat & Bench)',
    type: 'Hypertrophy & Strength',
    trainerName: 'Coach Marcus Vance',
    date: 'Monday, Nov 05',
    startTime: '05:30 PM',
    endTime: '06:30 PM',
    location: 'Main Lifting Floor',
    spotsTotal: 12,
    spotsRemaining: 5,
    description: 'Structured progressive overload focusing on compound barbell lifting and eccentric control.',
    difficulty: 'Intermediate',
    isBooked: false,
  },
  {
    id: 'cls-4',
    title: 'Joint Longevity & Fascial Mobility Flow',
    type: 'Mobility & Recovery',
    trainerName: 'Coach Sarah Miller',
    date: 'Tuesday, Nov 06',
    startTime: '07:00 AM',
    endTime: '07:45 AM',
    location: 'Studio 2',
    spotsTotal: 20,
    spotsRemaining: 9,
    description: 'Restorative hip, thoracic, and ankle mobility designed to counteract desk posture and optimize lifting mechanics.',
    difficulty: 'All Levels',
    isBooked: false,
  },
];

const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: 'att-1', date: 'Oct 28, 2026', time: '06:45 PM', type: 'Facility Check-in', location: 'Turnstile A', status: 'Attended' },
  { id: 'att-2', date: 'Oct 26, 2026', time: '08:15 AM', type: 'Personal Training', location: 'Bay 3', status: 'Attended' },
  { id: 'att-3', date: 'Oct 24, 2026', time: '06:00 AM', type: 'Class Attendance', location: 'Turf Track', status: 'Attended' },
  { id: 'att-4', date: 'Oct 22, 2026', time: '07:10 PM', type: 'Facility Check-in', location: 'Turnstile B', status: 'Attended' },
  { id: 'att-5', date: 'Oct 19, 2026', time: '05:30 PM', type: 'Facility Check-in', location: 'Turnstile A', status: 'Attended' },
];

const INITIAL_MEMBERSHIP: MembershipRecord = {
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
    'Dedicated 1-on-1 Biomechanics Coach (Marcus Vance)',
    'Full access to Olympic Lifting platforms & calibrated plates',
    'Infrared Sauna & Recovery Suite (4 sessions/month)',
    'Unlimited squad conditioning and specialty masterclasses',
    'Quarterly full-body 3D biomechanics & posture reassessment',
  ],
  accessRestrictions: 'Full 24/7 Keycard & Mobile QR Access with zero peak-hour lockout.',
  pausePolicy: {
    maxDaysPerYear: 60,
    noticeDaysRequired: 7,
    fee: '$0 (Complimentary on Elite Plan)',
    description: 'Members may freeze their membership for up to 60 days per calendar year for medical, travel, or work relocation reasons. 7 days advance notice required.',
  },
  cancellationPolicy: {
    noticePeriodDays: 30,
    description: 'Standard 30-day written cancellation notice. No exit penalties after the initial 3-month commitment period.',
  },
};

const INITIAL_PAYMENTS: PaymentReceipt[] = [
  { id: 'inv-1092', invoiceNumber: 'INV-2026-1092', date: 'Oct 15, 2026', description: 'Monthly Elite Membership Dues', amount: '$189.00', paymentMethod: 'Visa •••• 4242', status: 'Paid' },
  { id: 'inv-1081', invoiceNumber: 'INV-2026-1081', date: 'Sep 15, 2026', description: 'Monthly Elite Membership Dues', amount: '$189.00', paymentMethod: 'Visa •••• 4242', status: 'Paid' },
  { id: 'inv-1070', invoiceNumber: 'INV-2026-1070', date: 'Aug 15, 2026', description: 'Monthly Elite Membership Dues', amount: '$189.00', paymentMethod: 'Visa •••• 4242', status: 'Paid' },
  { id: 'inv-1059', invoiceNumber: 'INV-2026-1059', date: 'Jul 15, 2026', description: 'Monthly Elite Membership Dues', amount: '$189.00', paymentMethod: 'Visa •••• 4242', status: 'Paid' },
];

const INITIAL_SERVICE_REQUESTS: ServiceRequest[] = [
  {
    id: 'req-301',
    type: 'Health Checkup',
    subject: 'Quarterly Movement Screen & Ankle Mobility Reassessment',
    status: 'Scheduled',
    createdAt: 'Oct 20, 2026',
    details: {
      'Client Name': 'Alex Morgan',
      'Member Number': 'FC-84920',
      'Assessment Type': 'Movement & Postural Screening',
      'Preferred Date': 'Nov 12, 2026',
      'Focus Area': 'Ankle dorsiflexion and deep squat stability',
      'Assigned Specialist': 'Dr. Aris Vance, PT',
    },
    staffNotesVisibleToMember: 'Screening confirmed for Nov 12 at 10:00 AM in the Biomechanics Bay. Please wear lifting shoes and gym attire.',
  },
  {
    id: 'req-302',
    type: 'Health Checkup',
    subject: 'Annual Full Biomechanical Assessment & Postural Checkup',
    status: 'Submitted',
    createdAt: 'Oct 28, 2026',
    details: {
      'Client Name': 'Alex Morgan',
      'Member Number': 'FC-84920',
      'Assessment Type': 'Full Biomechanical Assessment',
      'Preferred Date': 'Nov 05, 2026',
      'Preferred Time Slot': 'Morning (07:00 AM - 09:00 AM)',
      'Fitness Goal': 'Strength & Hypertrophy',
      'Injury / Pain Status': 'Minor right shoulder tightness during heavy overhead press',
    },
  },
];

const INITIAL_ISSUE_TICKETS: IssueTicket[] = [
  {
    id: 'TKT-841',
    equipmentOrLocation: 'Squat Rack #3 — Olympic Platform Wing',
    qrCode: 'QR-RACK-03',
    category: 'Broken Equipment',
    priority: 'Medium',
    description: 'The right-side safety pin is sticking and requires excessive force to slide into position.',
    status: 'Resolved',
    createdAt: 'Oct 14, 2026',
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Session Reminder: Tomorrow at 8:30 AM',
    message: 'Your 1-on-1 Biomechanics coaching session with Coach Marcus is confirmed in Bay 4.',
    category: 'booking',
    timestamp: '2 hours ago',
    read: false,
    actionUrl: '/portal/client/schedule',
  },
  {
    id: 'notif-2',
    title: 'Workout Program Assigned',
    message: 'Coach Marcus updated your Upper Body Hypertrophy routine with new tempo cues.',
    category: 'workout',
    timestamp: 'Yesterday',
    read: false,
    actionUrl: '/portal/client/fitness',
  },
  {
    id: 'notif-3',
    title: 'Membership Payment Confirmed',
    message: 'Your monthly dues of $189.00 were processed successfully. Invoice #INV-2026-1092 is ready.',
    category: 'membership',
    timestamp: 'Oct 15, 2026',
    read: true,
    actionUrl: '/portal/client/membership',
  },
  {
    id: 'notif-4',
    title: 'Equipment Maintenance Resolved',
    message: 'Ticket #TKT-841 (Squat Rack #3 safety pin) has been serviced and lubricated.',
    category: 'ticket',
    timestamp: 'Oct 16, 2026',
    read: true,
    actionUrl: '/portal/client/member-services',
  },
];

class PortalDataService {
  private getStorage<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  private setStorage<T>(key: string, data: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('Storage error for ' + key, e);
    }
  }

  // --- Trainer Assigned Workout Plans (Single Source of Truth) ---
  public getAssignedPlanForClient(userIdOrMemberNumber?: string): TrainerAssignedWorkoutPlan | null {
    let userIdentifier = userIdOrMemberNumber;
    if (!userIdentifier) {
      const current = authService.getCurrentUser();
      userIdentifier = current?.id || current?.memberNumber || current?.email;
    }

    if (!userIdentifier) return null;

    const storedPlans = this.getStorage<TrainerAssignedWorkoutPlan[]>(STORAGE_KEY_ASSIGNED_PLANS, [DEMO_TRAINER_PLAN]);

    // Check if matching plan exists in stored plans
    const found = storedPlans.find(
      p => p.clientUserId === userIdentifier ||
           p.clientMemberNumber.toLowerCase() === userIdentifier?.toLowerCase() ||
           p.clientUserId.toLowerCase() === userIdentifier?.toLowerCase() ||
           (userIdentifier === 'usr-client-01' && p.clientUserId === 'usr-client-01')
    );

    if (found) return found;

    // Check if authenticated user is Alex Morgan (Demo Client)
    const current = authService.getCurrentUser();
    if (current && (current.email.toLowerCase() === DEMO_CLIENT.email.toLowerCase() || current.memberNumber === DEMO_CLIENT.memberNumber)) {
      return DEMO_TRAINER_PLAN;
    }

    return null;
  }

  public updateTrainerPlan(updatedPlan: TrainerAssignedWorkoutPlan): void {
    const plans = this.getStorage<TrainerAssignedWorkoutPlan[]>(STORAGE_KEY_ASSIGNED_PLANS, [DEMO_TRAINER_PLAN]);
    const idx = plans.findIndex(p => p.id === updatedPlan.id);
    if (idx >= 0) {
      plans[idx] = updatedPlan;
    } else {
      plans.push(updatedPlan);
    }
    this.setStorage(STORAGE_KEY_ASSIGNED_PLANS, plans);
  }

  public assignPlanToClient(plan: TrainerAssignedWorkoutPlan): void {
    this.updateTrainerPlan(plan);
  }

  // --- Workouts & Prescribed Sessions ---
  public getTodayPrescribedSession(user?: User | null): Workout | null {
    const targetUser = user || authService.getCurrentUser();
    const plan = this.getAssignedPlanForClient(targetUser?.id || targetUser?.memberNumber);
    if (!plan) return null;

    // Find the prescribed day session marked as today
    const todaySession = plan.days.find(d => d.isToday) || plan.days[0];
    if (!todaySession) return null;

    // If today is a rest day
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

    // Retrieve active execution if stored
    const storedExecution = this.getStorage<Workout | null>(STORAGE_KEY_WORKOUT, null);
    if (storedExecution && storedExecution.planId === plan.id && storedExecution.dayNumber === todaySession.dayNumber) {
      // Ensure title and metadata match trainer prescription strictly
      storedExecution.title = todaySession.sessionTitle;
      storedExecution.category = todaySession.category;
      storedExecution.targetArea = todaySession.targetArea;
      storedExecution.trainerNotes = todaySession.trainerDayNotes;
      storedExecution.trainerName = plan.trainerName;
      storedExecution.trainerId = plan.trainerId;
      return storedExecution;
    }

    // Initialize execution record from trainer prescription
    const initialExecution: Workout = {
      id: 'wkt-today-01',
      planId: plan.id,
      planVersion: plan.version,
      dayNumber: todaySession.dayNumber,
      title: todaySession.sessionTitle, // EXACT MATCH TO TRAINER SPECIFICATION
      category: todaySession.category,
      targetArea: todaySession.targetArea,
      estimatedDuration: todaySession.estimatedDuration,
      difficulty: todaySession.difficulty,
      status: 'In Progress',
      progressPercent: 35,
      trainerNotes: todaySession.trainerDayNotes,
      trainerName: plan.trainerName,
      trainerId: plan.trainerId,
      exercises: todaySession.exercises.map((pEx, idx) => ({
        id: pEx.id,
        order: pEx.order,
        name: pEx.name,
        targetMuscle: pEx.targetMuscle,
        thumbnail: pEx.thumbnail,
        instructions: pEx.instructions,
        trainerNotes: pEx.trainerNotes,
        restSeconds: pEx.restSeconds,
        prescribedSets: pEx.prescribedSets.map((s, sIdx) => ({
          setNumber: s.setNumber,
          prescribedReps: s.prescribedReps,
          prescribedWeight: s.prescribedWeight,
          targetRpe: s.targetRpe,
          // Alex demo initial state: sets 1 & 2 completed
          completed: idx === 0 && (sIdx === 0 || sIdx === 1),
          loggedReps: idx === 0 && sIdx === 0 ? 10 : idx === 0 && sIdx === 1 ? 8 : undefined,
          loggedWeight: idx === 0 && sIdx === 0 ? 135 : idx === 0 && sIdx === 1 ? 155 : undefined,
        })),
      })),
    };

    this.setStorage(STORAGE_KEY_WORKOUT, initialExecution);
    return initialExecution;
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
      const dayMatch = plan.days.find(d => `wkt-day-${d.dayNumber}` === workoutId || d.sessionTitle === workoutId);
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
          exercises: dayMatch.exercises.map(pEx => ({
            id: pEx.id,
            order: pEx.order,
            name: pEx.name,
            targetMuscle: pEx.targetMuscle,
            thumbnail: pEx.thumbnail,
            instructions: pEx.instructions,
            trainerNotes: pEx.trainerNotes,
            restSeconds: pEx.restSeconds,
            prescribedSets: pEx.prescribedSets.map(s => ({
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
    const workout = this.getTodayWorkout() || INITIAL_TODAY_WORKOUT;
    const ex = workout.exercises.find(e => e.id === exerciseId);
    if (ex) {
      const set = ex.prescribedSets.find(s => s.setNumber === setNumber);
      if (set) {
        if (loggedReps !== undefined) set.loggedReps = loggedReps;
        if (loggedWeight !== undefined) set.loggedWeight = loggedWeight;
        if (completed !== undefined) set.completed = completed;
      }
    }

    // Recalculate completion percentage
    let totalSets = 0;
    let completedSets = 0;
    workout.exercises.forEach(e => {
      e.prescribedSets.forEach(s => {
        totalSets++;
        if (s.completed) completedSets++;
      });
    });

    workout.progressPercent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    if (workout.progressPercent === 100) {
      workout.status = 'Completed';
    } else if (workout.progressPercent > 0) {
      workout.status = 'In Progress';
    } else {
      workout.status = 'Not Started';
    }

    this.setStorage(STORAGE_KEY_WORKOUT, workout);
    return workout;
  }

  public updateWorkout(workout: Workout): Workout {
    this.setStorage(STORAGE_KEY_WORKOUT, workout);
    return workout;
  }

  public completeWorkout(opts?: { durationMinutes?: number; memberNotes?: string }): Workout {
    return this.finishWorkout(opts?.durationMinutes || 50, opts?.memberNotes);
  }

  public finishWorkout(durationMinutes: number, notes?: string): Workout {
    const workout = this.getTodayWorkout();
    if (!workout) {
      throw new Error('No active workout to complete.');
    }
    workout.status = 'Completed';
    workout.progressPercent = 100;
    workout.completedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    workout.actualDurationMinutes = durationMinutes;
    workout.memberNotes = notes;

    this.setStorage(STORAGE_KEY_WORKOUT, workout);

    // Calculate tonnage and save to history
    let totalTonnageLbs = 0;
    workout.exercises.forEach(ex => {
      ex.prescribedSets.forEach(s => {
        if (s.completed) {
          const reps = s.loggedReps || parseInt(s.prescribedReps, 10) || 0;
          const weight = s.loggedWeight || parseInt(s.prescribedWeight.replace(/[^0-9]/g, ''), 10) || 0;
          totalTonnageLbs += reps * weight;
        }
      });
    });

    const history = this.getWorkoutHistory();
    const newHistoryRecord: WorkoutHistoryRecord = {
      id: 'hist-' + Date.now(),
      planId: workout.planId,
      dayNumber: workout.dayNumber,
      date: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      name: workout.title,
      duration: `${durationMinutes} mins`,
      exercisesCount: workout.exercises.length,
      tonnage: totalTonnageLbs > 0 ? `${totalTonnageLbs.toLocaleString()} lbs Total Volume` : 'Bodyweight Volume',
      status: 'Completed',
      trainerName: workout.trainerName || 'Coach Marcus Vance',
      memberNotes: notes,
    };
    history.unshift(newHistoryRecord);
    this.setStorage(STORAGE_KEY_WORKOUT_HISTORY, history);

    return workout;
  }

  public getWorkoutHistory(): WorkoutHistoryRecord[] {
    return this.getStorage<WorkoutHistoryRecord[]>(STORAGE_KEY_WORKOUT_HISTORY, INITIAL_WORKOUT_HISTORY);
  }

  public resetWorkout(): Workout {
    const clean = JSON.parse(JSON.stringify(INITIAL_TODAY_WORKOUT));
    clean.status = 'Not Started';
    clean.progressPercent = 0;
    clean.exercises.forEach((e: any) => e.prescribedSets.forEach((s: any) => { s.completed = false; s.loggedReps = undefined; s.loggedWeight = undefined; }));
    this.setStorage(STORAGE_KEY_WORKOUT, clean);
    return clean;
  }

  // --- Bookings ---
  public getBookings(): Booking[] {
    return this.getStorage<Booking[]>(STORAGE_KEY_BOOKINGS, INITIAL_BOOKINGS);
  }

  public cancelBooking(id: string): Booking[] {
    const bookings = this.getBookings().filter(b => b.id !== id);
    this.setStorage(STORAGE_KEY_BOOKINGS, bookings);
    return bookings;
  }

  public getAvailableClasses(): ClassSession[] {
    return this.getStorage<ClassSession[]>(STORAGE_KEY_CLASSES, INITIAL_CLASSES);
  }

  public bookClass(classId: string): { success: boolean; message: string } {
    const classes = this.getAvailableClasses();
    const target = classes.find(c => c.id === classId);
    if (!target) return { success: false, message: 'Class session not found.' };
    if (target.isBooked) return { success: false, message: 'You have already reserved a spot in this class.' };
    if (target.spotsRemaining <= 0) return { success: false, message: 'Sorry, this class is fully booked.' };

    target.isBooked = true;
    target.spotsRemaining -= 1;
    this.setStorage(STORAGE_KEY_CLASSES, classes);

    // Add to upcoming bookings
    const bookings = this.getBookings();
    bookings.push({
      id: 'bk-' + Math.floor(1000 + Math.random() * 9000),
      sessionTitle: target.title,
      type: 'Group Class',
      date: target.date,
      startTime: target.startTime,
      endTime: target.endTime,
      trainerName: target.trainerName,
      location: target.location,
      status: 'Confirmed',
      canCancel: true,
    });
    this.setStorage(STORAGE_KEY_BOOKINGS, bookings);

    return { success: true, message: `Reservation confirmed for ${target.title}!` };
  }

  // --- Attendance ---
  public getAttendanceHistory(): AttendanceRecord[] {
    return this.getStorage<AttendanceRecord[]>(STORAGE_KEY_ATTENDANCE, INITIAL_ATTENDANCE);
  }

  public addAttendanceRecord(type: AttendanceRecord['type'] = 'Facility Check-in', location = 'Front Desk Turnstile A'): AttendanceRecord {
    return this.simulateCheckIn(location, type);
  }

  public simulateCheckIn(location = 'Front Desk Turnstile A', type: AttendanceRecord['type'] = 'Facility Check-in'): AttendanceRecord {
    const history = this.getAttendanceHistory();
    const newRecord: AttendanceRecord = {
      id: 'att-' + Date.now(),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type,
      location,
      status: 'Attended',
    };
    history.unshift(newRecord);
    this.setStorage(STORAGE_KEY_ATTENDANCE, history);
    return newRecord;
  }

  // --- Membership ---
  public getMembership(): MembershipRecord {
    return this.getStorage<MembershipRecord>(STORAGE_KEY_MEMBERSHIP, INITIAL_MEMBERSHIP);
  }

  public requestMembershipPause(params: { startDate: string; resumeDate: string; reason: string }): MembershipRecord {
    return this.pauseMembership(params.startDate, params.resumeDate, params.reason);
  }

  public pauseMembership(startDate: string, resumeDate: string, reason: string): MembershipRecord {
    const mem = this.getMembership();
    mem.status = 'Pending Approval';
    mem.pauseRequest = {
      startDate,
      resumeDate,
      reason,
      status: 'Pending Approval',
    };
    this.setStorage(STORAGE_KEY_MEMBERSHIP, mem);
    return mem;
  }

  public requestMembershipCancellation(): MembershipRecord {
    return this.cancelMembership();
  }

  public cancelMembership(): MembershipRecord {
    const mem = this.getMembership();
    mem.status = 'Pending Approval';
    this.setStorage(STORAGE_KEY_MEMBERSHIP, mem);
    return mem;
  }

  public updateMembershipPlan(params: {
    planTier: 'Basic' | 'Premium' | 'Elite' | 'Specialized';
    planName: string;
    monthlyRate: string;
    billingCycle?: string;
    benefits?: string[];
  }): MembershipRecord {
    const mem = this.getMembership();
    mem.planTier = params.planTier;
    mem.planName = params.planName;
    mem.monthlyRate = params.monthlyRate;
    if (params.billingCycle) mem.billingCycle = params.billingCycle;
    if (params.benefits) mem.benefits = params.benefits;
    this.setStorage(STORAGE_KEY_MEMBERSHIP, mem);

    const notifs = this.getNotifications();
    notifs.unshift({
      id: 'notif-' + Date.now(),
      title: `Plan Changed to ${params.planName}`,
      message: `Your membership tier was successfully updated to ${params.planName} at ${params.monthlyRate}. Changes take effect on your next billing cycle.`,
      category: 'membership',
      timestamp: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      read: false,
      actionUrl: '/portal/client/membership',
    });
    this.setStorage(STORAGE_KEY_NOTIFS, notifs);

    return mem;
  }

  public getPayments(): PaymentReceipt[] {
    return this.getPaymentReceipts();
  }

  public getPaymentReceipts(): PaymentReceipt[] {
    return this.getStorage<PaymentReceipt[]>(STORAGE_KEY_PAYMENTS, INITIAL_PAYMENTS);
  }

  // --- Member Services & Issue Tickets ---
  public getServiceRequests(): ServiceRequest[] {
    return this.getStorage<ServiceRequest[]>(STORAGE_KEY_REQUESTS, INITIAL_SERVICE_REQUESTS);
  }

  public submitServiceRequest(type: 'Change Coach' | 'Health Checkup' | 'Member Support', subject: string, details: Record<string, string>): ServiceRequest {
    const list = this.getServiceRequests();
    const req: ServiceRequest = {
      id: 'REQ-' + Math.floor(100 + Math.random() * 900),
      type,
      subject,
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      details,
    };
    list.unshift(req);
    this.setStorage(STORAGE_KEY_REQUESTS, list);
    return req;
  }

  public updateServiceRequestStatus(id: string, status: ServiceRequest['status'], staffNotes?: string): void {
    const list = this.getServiceRequests();
    const target = list.find(r => r.id === id);
    if (target) {
      target.status = status;
      if (staffNotes) {
        target.staffNotesVisibleToMember = staffNotes;
      }
      this.setStorage(STORAGE_KEY_REQUESTS, list);
    }
  }

  public getIssueTickets(): IssueTicket[] {
    return this.getStorage<IssueTicket[]>(STORAGE_KEY_TICKETS, INITIAL_ISSUE_TICKETS);
  }

  public submitIssueTicket(data: {
    equipmentOrLocation: string;
    qrCode?: string;
    category: IssueTicket['category'];
    priority: IssueTicket['priority'];
    description: string;
  }): IssueTicket {
    const list = this.getIssueTickets();
    const ticket: IssueTicket = {
      id: 'TKT-' + Math.floor(100 + Math.random() * 900),
      ...data,
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
    list.unshift(ticket);
    this.setStorage(STORAGE_KEY_TICKETS, list);
    return ticket;
  }

  // --- Notifications ---
  public getNotifications(): NotificationItem[] {
    return this.getStorage<NotificationItem[]>(STORAGE_KEY_NOTIFS, INITIAL_NOTIFICATIONS);
  }

  public markNotificationAsRead(id: string): NotificationItem[] {
    const list = this.getNotifications();
    const found = list.find(n => n.id === id);
    if (found) found.read = true;
    this.setStorage(STORAGE_KEY_NOTIFS, list);
    return list;
  }

  public markAllNotificationsAsRead(): NotificationItem[] {
    const list = this.getNotifications();
    list.forEach(n => n.read = true);
    this.setStorage(STORAGE_KEY_NOTIFS, list);
    return list;
  }

  // =========================================================================
  // TRAINER PORTAL SERVICE METHODS
  // =========================================================================

  // --- Trainer Clients ---
  public getTrainerClients(trainerId?: string): TrainerClientRecord[] {
    const tid = trainerId || DEMO_TRAINER.id;
    const clients = this.getStorage<TrainerClientRecord[]>(
      STORAGE_KEY_TRAINER_CLIENTS,
      INITIAL_TRAINER_CLIENTS
    );
    return clients.filter(c => !tid || c.assignedTrainerId === tid);
  }

  public getClientById(clientId: string): TrainerClientRecord | null {
    const clients = this.getStorage<TrainerClientRecord[]>(
      STORAGE_KEY_TRAINER_CLIENTS,
      INITIAL_TRAINER_CLIENTS
    );
    return clients.find(c => c.id === clientId || c.memberNumber === clientId) || null;
  }

  public addClientCoachingNote(
    clientId: string,
    noteData: { text: string; isPrivate: boolean }
  ): CoachingNoteItem {
    const clients = this.getStorage<TrainerClientRecord[]>(
      STORAGE_KEY_TRAINER_CLIENTS,
      INITIAL_TRAINER_CLIENTS
    );
    const client = clients.find(c => c.id === clientId || c.memberNumber === clientId);
    if (!client) {
      throw new Error('Client not found');
    }

    const currentTrainer = authService.getCurrentUser() || DEMO_TRAINER;
    const newNote: CoachingNoteItem = {
      id: 'note-' + Date.now(),
      authorName: currentTrainer.name,
      timestamp: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }) + ', ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      text: noteData.text.trim(),
      isPrivate: noteData.isPrivate,
    };

    if (!client.coachingNotes) {
      client.coachingNotes = [];
    }
    client.coachingNotes.unshift(newNote);
    this.setStorage(STORAGE_KEY_TRAINER_CLIENTS, clients);
    return newNote;
  }

  // --- Trainer Schedule Sessions ---
  public getTrainerSessions(trainerId?: string, dateStr?: string): TrainerScheduleSession[] {
    const tid = trainerId || DEMO_TRAINER.id;
    const sessions = this.getStorage<TrainerScheduleSession[]>(
      STORAGE_KEY_TRAINER_SESSIONS,
      INITIAL_TRAINER_SESSIONS
    );
    let filtered = sessions.filter(s => !tid || s.trainerId === tid);
    if (dateStr) {
      filtered = filtered.filter(s => s.date === dateStr);
    }
    return filtered;
  }

  public recordSessionAttendance(
    sessionId: string,
    status: 'Attended' | 'No-Show' | 'Cancelled'
  ): TrainerScheduleSession | null {
    const sessions = this.getStorage<TrainerScheduleSession[]>(
      STORAGE_KEY_TRAINER_SESSIONS,
      INITIAL_TRAINER_SESSIONS
    );
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return null;

    session.attendanceStatus = status;
    this.setStorage(STORAGE_KEY_TRAINER_SESSIONS, sessions);
    return session;
  }

  public createScheduleSession(
    sessionData: Omit<TrainerScheduleSession, 'id'>
  ): TrainerScheduleSession {
    const sessions = this.getStorage<TrainerScheduleSession[]>(
      STORAGE_KEY_TRAINER_SESSIONS,
      INITIAL_TRAINER_SESSIONS
    );
    const newSession: TrainerScheduleSession = {
      ...sessionData,
      id: 'sess-' + Date.now(),
    };
    sessions.push(newSession);
    this.setStorage(STORAGE_KEY_TRAINER_SESSIONS, sessions);
    return newSession;
  }

  public createMultipleScheduleSessions(
    sessionsData: Array<Omit<TrainerScheduleSession, 'id'>>
  ): TrainerScheduleSession[] {
    const sessions = this.getStorage<TrainerScheduleSession[]>(
      STORAGE_KEY_TRAINER_SESSIONS,
      INITIAL_TRAINER_SESSIONS
    );
    const now = Date.now();
    const createdList: TrainerScheduleSession[] = sessionsData.map((data, idx) => ({
      ...data,
      id: 'sess-' + now + '-' + (idx + 1),
    }));
    sessions.push(...createdList);
    this.setStorage(STORAGE_KEY_TRAINER_SESSIONS, sessions);
    return createdList;
  }

  // --- Trainer Workout Plans & Assignment ---
  public getTrainerWorkoutPlans(trainerId?: string): {
    templates: TrainerAssignedWorkoutPlan[];
    assigned: TrainerAssignedWorkoutPlan[];
    drafts: TrainerAssignedWorkoutPlan[];
  } {
    const tid = trainerId || DEMO_TRAINER.id;
    const storedPlans = this.getStorage<TrainerAssignedWorkoutPlan[]>(
      STORAGE_KEY_ASSIGNED_PLANS,
      [DEMO_TRAINER_PLAN]
    );
    const storedTemplates = this.getStorage<TrainerAssignedWorkoutPlan[]>(
      STORAGE_KEY_WORKOUT_TEMPLATES,
      INITIAL_WORKOUT_TEMPLATES
    );

    // Combine unique plans
    const all = [...storedPlans];
    storedTemplates.forEach(t => {
      if (!all.some(p => p.id === t.id)) {
        all.push(t);
      }
    });

    const trainerPlans = all.filter(p => !tid || p.trainerId === tid || !p.trainerId);

    const templates = trainerPlans.filter(
      p => (!p.clientUserId || p.clientName === 'Template Library' || p.isTemplate) && p.status !== 'Draft'
    );
    const assigned = trainerPlans.filter(
      p => !!p.clientUserId && p.clientName !== 'Template Library' && p.status !== 'Draft'
    );
    const drafts = trainerPlans.filter(p => p.status === 'Draft');

    return { templates, assigned, drafts };
  }

  public deleteTrainerWorkoutPlan(planId: string): boolean {
    const storedPlans = this.getStorage<TrainerAssignedWorkoutPlan[]>(
      STORAGE_KEY_ASSIGNED_PLANS,
      [DEMO_TRAINER_PLAN]
    );
    const filteredPlans = storedPlans.filter(p => p.id !== planId);
    this.setStorage(STORAGE_KEY_ASSIGNED_PLANS, filteredPlans);

    const storedTemplates = this.getStorage<TrainerAssignedWorkoutPlan[]>(
      STORAGE_KEY_WORKOUT_TEMPLATES,
      INITIAL_WORKOUT_TEMPLATES
    );
    const filteredTemplates = storedTemplates.filter(t => t.id !== planId);
    this.setStorage(STORAGE_KEY_WORKOUT_TEMPLATES, filteredTemplates);
    return true;
  }

  public duplicateTrainerWorkoutPlan(planId: string): TrainerAssignedWorkoutPlan {
    const { templates, assigned, drafts } = this.getTrainerWorkoutPlans();
    const all = [...templates, ...assigned, ...drafts];
    const source = all.find(p => p.id === planId) || DEMO_TRAINER_PLAN;
    
    const clone: TrainerAssignedWorkoutPlan = {
      ...JSON.parse(JSON.stringify(source)),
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
    const target = all.find(p => p.id === planId);
    if (target) {
      target.status = 'Archived';
      this.saveTrainerWorkoutPlan(target);
      return true;
    }
    return false;
  }

  public saveTrainerWorkoutPlan(plan: TrainerAssignedWorkoutPlan): TrainerAssignedWorkoutPlan {
    const storedPlans = this.getStorage<TrainerAssignedWorkoutPlan[]>(
      STORAGE_KEY_ASSIGNED_PLANS,
      [DEMO_TRAINER_PLAN]
    );
    const idx = storedPlans.findIndex(p => p.id === plan.id);
    if (idx >= 0) {
      storedPlans[idx] = plan;
    } else {
      storedPlans.push(plan);
    }
    this.setStorage(STORAGE_KEY_ASSIGNED_PLANS, storedPlans);

    // If client assignment is updated, propagate to client record
    if (plan.clientUserId && plan.status === 'Active') {
      const clients = this.getStorage<TrainerClientRecord[]>(
        STORAGE_KEY_TRAINER_CLIENTS,
        INITIAL_TRAINER_CLIENTS
      );
      const client = clients.find(c => c.id === plan.clientUserId);
      if (client) {
        client.currentPlanId = plan.id;
        client.currentPlanName = plan.name;
        client.planStatus = 'Active';
        this.setStorage(STORAGE_KEY_TRAINER_CLIENTS, clients);
      }

      // Reset client's cached today workout so new assigned plan loads immediately
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY_WORKOUT);
      }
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
    const sourcePlan = allPlans.find(p => p.id === planId);
    if (!sourcePlan) {
      throw new Error('Plan not found');
    }

    const client = this.getClientById(clientId);
    if (!client) {
      throw new Error('Client not found');
    }

    const currentTrainer = authService.getCurrentUser() || DEMO_TRAINER;

    // Create a new customized assigned plan instance for the client
    const assignedPlan: TrainerAssignedWorkoutPlan = {
      ...sourcePlan,
      id: `plan-${client.memberNumber.toLowerCase()}-${Date.now().toString().slice(-4)}`,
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
      assignedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    this.saveTrainerWorkoutPlan(assignedPlan);
    return assignedPlan;
  }

  // --- Assessments & Progress ---
  public getTrainerAssessments(trainerId?: string, clientId?: string): AssessmentRecord[] {
    const tid = trainerId || DEMO_TRAINER.id;
    const records = this.getStorage<AssessmentRecord[]>(
      STORAGE_KEY_TRAINER_ASSESSMENTS,
      INITIAL_ASSESSMENTS
    );
    return records.filter(a => {
      const matchTrainer = !tid || a.trainerId === tid;
      const matchClient = !clientId || a.clientId === clientId;
      return matchTrainer && matchClient;
    });
  }

  public recordAssessment(
    assessmentData: Omit<AssessmentRecord, 'id'>
  ): AssessmentRecord {
    const records = this.getStorage<AssessmentRecord[]>(
      STORAGE_KEY_TRAINER_ASSESSMENTS,
      INITIAL_ASSESSMENTS
    );
    const newRecord: AssessmentRecord = {
      ...assessmentData,
      id: 'asmt-' + Date.now(),
    };
    records.unshift(newRecord);
    this.setStorage(STORAGE_KEY_TRAINER_ASSESSMENTS, records);
    return newRecord;
  }

  // --- Weekly Health Checkups (Trainer -> Client -> Trainer) ---
  public sendWeeklyHealthCheckupRequest(
    clientId: string,
    clientName: string,
    memberNumber: string,
    coachNotes?: string
  ): ServiceRequest {
    const list = this.getServiceRequests();
    const newReq: ServiceRequest = {
      id: 'req-chk-' + Date.now(),
      type: 'Health Checkup',
      subject: 'Weekly Health & Progress Checkup',
      status: 'Scheduled',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      details: {
        'Client ID': clientId,
        'Client Name': clientName,
        'Member Number': memberNumber,
        'Assessment Protocol': 'Weekly Health Checkup',
        'Requested By': 'Coach Marcus Vance',
        'Coach Instructions': coachNotes || 'Please submit your weekly body weight, energy rating, sleep quality, and any muscle soreness.',
        'Form Status': 'Pending Client Submission',
        'Cycle': 'Weekly Checkup',
      },
      staffNotesVisibleToMember: coachNotes || 'Weekly checkup dispatched by Coach Marcus Vance. Please complete the form today.',
    };
    list.unshift(newReq);
    this.setStorage(STORAGE_KEY_REQUESTS, list);

    // Also add a notification to client
    const notifs = this.getNotifications();
    notifs.unshift({
      id: 'notif-chk-' + Date.now(),
      title: 'Weekly Health Checkup Form Sent',
      message: `Coach Marcus Vance requested your Weekly Health Checkup. Please submit your weight and recovery status.`,
      category: 'workout',
      timestamp: 'Just now',
      read: false,
    });
    this.setStorage(STORAGE_KEY_NOTIFS, notifs);

    return newReq;
  }

  public getPendingWeeklyCheckupForClient(clientId?: string): ServiceRequest | null {
    const requests = this.getServiceRequests();
    const target = requests.find(r => 
      r.type === 'Health Checkup' && 
      (r.status === 'Scheduled' || r.status === 'Submitted') &&
      (!clientId || r.details?.['Client Name']?.toLowerCase().includes('alex') || r.details?.['Member Number'] === 'FC-84920')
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
    // 1. Update any existing scheduled request for this client
    const requests = this.getServiceRequests();
    const req = requests.find(r => 
      r.type === 'Health Checkup' && 
      r.status === 'Scheduled' &&
      (r.details?.['Client Name'] === submission.clientName || r.details?.['Member Number'] === submission.memberNumber)
    );
    if (req) {
      req.status = 'Completed';
      req.details['Current Weight'] = `${submission.currentWeight} lbs`;
      req.details['Energy Level'] = `${submission.energyLevel}/10`;
      req.details['Sleep & Recovery'] = submission.sleepQuality;
      req.details['Soreness / Pain'] = submission.sorenessStatus === 'Yes' ? (submission.sorenessDetails || 'Reported') : 'None';
      req.details['Weekly Adherence'] = submission.workoutAdherence;
      req.details['Athlete Notes'] = submission.athleteNotes || 'None';
      req.details['Form Status'] = 'Completed by Athlete';
      this.setStorage(STORAGE_KEY_REQUESTS, requests);
    } else {
      requests.unshift({
        id: 'req-chk-' + Date.now(),
        type: 'Health Checkup',
        subject: 'Weekly Health & Progress Checkup',
        status: 'Completed',
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        details: {
          'Client Name': submission.clientName,
          'Member Number': submission.memberNumber,
          'Assessment Protocol': 'Weekly Health Checkup',
          'Current Weight': `${submission.currentWeight} lbs`,
          'Energy Level': `${submission.energyLevel}/10`,
          'Sleep & Recovery': submission.sleepQuality,
          'Soreness / Pain': submission.sorenessStatus === 'Yes' ? (submission.sorenessDetails || 'Reported') : 'None',
          'Weekly Adherence': submission.workoutAdherence,
          'Athlete Notes': submission.athleteNotes || 'None',
          'Form Status': 'Completed by Athlete',
        },
        staffNotesVisibleToMember: 'Report received and submitted to Coach Marcus Vance.',
      });
      this.setStorage(STORAGE_KEY_REQUESTS, requests);
    }

    // 2. Create AssessmentRecord
    const records = this.getStorage<AssessmentRecord[]>(
      STORAGE_KEY_TRAINER_ASSESSMENTS,
      INITIAL_ASSESSMENTS
    );
    const newRecord: AssessmentRecord = {
      id: 'asmt-chk-' + Date.now(),
      clientId: submission.clientId || 'usr-client-01',
      clientName: submission.clientName || 'Alex Morgan',
      clientMemberNumber: submission.memberNumber || 'FC-84920',
      trainerId: 'tr-marcus',
      trainerName: 'Coach Marcus Vance',
      date: new Date().toISOString().split('T')[0],
      type: 'Weekly Health Checkup',
      metrics: [
        { name: 'Current Weight', value: submission.currentWeight, unit: 'lbs' },
        { name: 'Energy Level', value: submission.energyLevel, unit: '/10' },
        { name: 'Sleep & Recovery', value: submission.sleepQuality, unit: 'Quality' },
        { name: 'Soreness / Pain', value: submission.sorenessStatus === 'Yes' ? (submission.sorenessDetails || 'Reported') : 'None', unit: 'Status' },
        { name: 'Weekly Adherence', value: submission.workoutAdherence, unit: 'Rating' },
      ],
      observations: `Weekly checkup submitted by athlete. ${submission.sorenessStatus === 'Yes' ? `Athlete noted soreness: ${submission.sorenessDetails}.` : 'No acute soreness or joint restrictions reported.'}`,
      memberVisibleSummary: `Weekly health checkup recorded on ${new Date().toLocaleDateString('en-US')}. Energy: ${submission.energyLevel}/10, Bodyweight: ${submission.currentWeight} lbs. ${submission.athleteNotes ? `Athlete notes: "${submission.athleteNotes}"` : ''}`,
      privateTrainerNotes: `Self-reported athlete telemetry. Weight logged at ${submission.currentWeight} lbs. Check recovery before next heavy session.`,
      consentStatus: 'Consented & Verified',
    };
    records.unshift(newRecord);
    this.setStorage(STORAGE_KEY_TRAINER_ASSESSMENTS, records);

    // 3. Add notification for coach
    const notifs = this.getNotifications();
    notifs.unshift({
      id: 'notif-tr-' + Date.now(),
      title: `Health Checkup Submitted: ${submission.clientName}`,
      message: `${submission.clientName} submitted their Weekly Health Checkup (${submission.currentWeight} lbs, Energy ${submission.energyLevel}/10).`,
      category: 'workout',
      timestamp: 'Just now',
      read: false,
    });
    this.setStorage(STORAGE_KEY_NOTIFS, notifs);

    return newRecord;
  }

  // --- Messages & Follow-ups ---
  public getTrainerConversations(trainerId?: string): TrainerConversation[] {
    const tid = trainerId || DEMO_TRAINER.id;
    const convos = this.getStorage<TrainerConversation[]>(
      STORAGE_KEY_TRAINER_CONVERSATIONS,
      INITIAL_TRAINER_CONVERSATIONS
    );
    return convos.filter(c => !tid || c.trainerId === tid);
  }

  public getConversationMessages(conversationId: string): TrainerMessage[] {
    const stored = this.getStorage<Record<string, TrainerMessage[]>>(
      STORAGE_KEY_TRAINER_MESSAGES,
      INITIAL_TRAINER_MESSAGES
    );
    return stored[conversationId] || [];
  }

  public sendTrainerMessage(
    conversationId: string,
    text: string,
    senderRole: 'TRAINER' | 'CLIENT' = 'TRAINER'
  ): TrainerMessage {
    const stored = this.getStorage<Record<string, TrainerMessage[]>>(
      STORAGE_KEY_TRAINER_MESSAGES,
      INITIAL_TRAINER_MESSAGES
    );
    const convos = this.getTrainerConversations();
    const conv = convos.find(c => c.id === conversationId);

    const currentUser = authService.getCurrentUser() || DEMO_TRAINER;
    const senderName = currentUser.name;
    const senderId = currentUser.id;
    const receiverId = senderRole === 'TRAINER' ? conv?.clientId || 'client' : conv?.trainerId || 'trainer';
    const receiverName = senderRole === 'TRAINER' ? conv?.clientName || 'Member' : 'Coach Marcus Vance';

    const newMsg: TrainerMessage = {
      id: 'msg-' + Date.now(),
      conversationId,
      senderId,
      senderName,
      senderRole,
      receiverId,
      receiverName,
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      read: true,
    };

    if (!stored[conversationId]) {
      stored[conversationId] = [];
    }
    stored[conversationId].push(newMsg);
    this.setStorage(STORAGE_KEY_TRAINER_MESSAGES, stored);

    // Update conversation preview
    if (conv) {
      conv.lastMessage = text.trim();
      conv.lastMessageTime = newMsg.timestamp;
      this.setStorage(STORAGE_KEY_TRAINER_CONVERSATIONS, convos);
    }

    return newMsg;
  }

  public getTrainerFollowUps(
    trainerId?: string,
    filter: 'All' | 'Today' | 'Overdue' | 'Completed' = 'All'
  ): FollowUpTask[] {
    const tid = trainerId || DEMO_TRAINER.id;
    const tasks = this.getStorage<FollowUpTask[]>(
      STORAGE_KEY_TRAINER_FOLLOWUPS,
      INITIAL_FOLLOW_UPS
    );
    let list = tasks.filter(t => !tid || t.trainerId === tid);

    if (filter === 'Today') {
      list = list.filter(t => t.dueDate === 'Today' && t.status === 'Open');
    } else if (filter === 'Overdue') {
      list = list.filter(t => t.status === 'Open' && (t.dueDate === 'Yesterday' || t.dueDate.includes('Oct')));
    } else if (filter === 'Completed') {
      list = list.filter(t => t.status === 'Completed');
    }

    return list;
  }

  public createFollowUpTask(
    taskData: Omit<FollowUpTask, 'id' | 'createdAt'>
  ): FollowUpTask {
    const tasks = this.getStorage<FollowUpTask[]>(
      STORAGE_KEY_TRAINER_FOLLOWUPS,
      INITIAL_FOLLOW_UPS
    );
    const newTask: FollowUpTask = {
      ...taskData,
      id: 'tsk-' + Date.now(),
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    tasks.unshift(newTask);
    this.setStorage(STORAGE_KEY_TRAINER_FOLLOWUPS, tasks);
    return newTask;
  }

  public toggleFollowUpTask(taskId: string): FollowUpTask | null {
    const tasks = this.getStorage<FollowUpTask[]>(
      STORAGE_KEY_TRAINER_FOLLOWUPS,
      INITIAL_FOLLOW_UPS
    );
    const task = tasks.find(t => t.id === taskId);
    if (!task) return null;

    task.status = task.status === 'Open' ? 'Completed' : 'Open';
    if (task.status === 'Completed') {
      task.completedAt = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } else {
      task.completedAt = undefined;
    }

    this.setStorage(STORAGE_KEY_TRAINER_FOLLOWUPS, tasks);
    return task;
  }

  public getTrainerDashboardStats(trainerId?: string) {
    const tid = trainerId || DEMO_TRAINER.id;
    const clients = this.getTrainerClients(tid);
    const todayStr = new Date().toISOString().split('T')[0];
    const allTodaySessions = this.getTrainerSessions(tid).filter(
      s => s.date === todayStr || s.date.includes('2026')
    );
    const completedSessions = allTodaySessions.filter(s => s.attendanceStatus === 'Attended');
    const followUps = this.getTrainerFollowUps(tid).filter(t => t.status === 'Open');

    const alerts = [
      {
        id: 'alt-01',
        type: 'Plan Review',
        title: 'Workout Plan Review Due',
        subtitle: 'Alex Morgan completed Week 4. Review 3s eccentric cadence.',
        linkTab: 'clients',
        linkId: 'usr-client-01',
      },
      {
        id: 'alt-02',
        type: 'Session Alert',
        title: 'Check Missed Session',
        subtitle: 'David Miller missed Tuesday ring session. Check wrist tendon recovery.',
        linkTab: 'schedule',
        linkId: 'usr-client-03',
      },
      {
        id: 'alt-03',
        type: 'Assessment',
        title: 'Trimester 2 Screening',
        subtitle: 'Sarah Jenkins scheduled for prenatal mobility check.',
        linkTab: 'assessments',
        linkId: 'usr-client-02',
      },
    ];

    return {
      todaySessionsCount: allTodaySessions.length || 5,
      assignedClientsCount: clients.length || 4,
      completedSessionsCount: completedSessions.length || 1,
      followUpsCount: followUps.length || 3,
      alerts,
    };
  }
}

export const portalDataService = new PortalDataService();
