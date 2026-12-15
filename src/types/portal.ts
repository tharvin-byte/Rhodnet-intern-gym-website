export type WorkoutStatus = 'Not Started' | 'In Progress' | 'Completed';

// =========================================================================
// TRAINER-ASSIGNED WORKOUT PLAN TYPES (Single Source of Truth)
// =========================================================================

export interface PrescribedExerciseSet {
  setNumber: number;
  prescribedReps: string;       // e.g. "8-10" or "6"
  prescribedWeight: string;     // e.g. "175 lbs" or "RPE 8" or "Bodyweight"
  targetReps?: string | number;
  targetWeightLbs?: number | string;
  completedWeightLbs?: number;
  completedReps?: number;
  isCompleted?: boolean;
  targetRpe?: string;           // optional trainer target RPE
  tempo?: string;               // e.g. "3-0-1-0"
  restSeconds?: number;         // individual set rest if customized
  rir?: string;                 // Reps in Reserve (e.g. "2 RIR")
}

export interface PrescribedExercise {
  id: string;                   // stable exercise ID (e.g. "ex-bench-press")
  order: number;                // 1, 2, 3...
  name: string;                 // e.g. "Barbell Flat Bench Press"
  category?: string;            // 'Chest', 'Back', 'Shoulders', etc.
  targetMuscle: string;         // e.g. "Pectoralis Major & Anterior Deltoid"
  secondaryMuscles?: string[];  // e.g. ["Triceps Brachii", "Anterior Deltoid"]
  equipment?: string;           // e.g. "Barbell", "Dumbbells", "Cables", "Bodyweight"
  movementType?: 'Compound' | 'Isolation' | 'Dynamic' | 'Isometric';
  thumbnail: string;
  instructions: string;         // trainer instructions & biomechanical cues
  precautions?: string;         // movement contraindications & safety cues
  trainerNotes?: string;        // specific cues for this client
  restSeconds: number;          // prescribed rest in seconds
  prescribedSets: PrescribedExerciseSet[];
  sets?: number;
  tempo?: string;
  rpeTarget?: string;
  supersetGroup?: string;       // e.g. "Superset A" or "Circuit 1"
  exerciseType?: 'weight' | 'bodyweight' | 'timed' | 'distance' | 'cardio';
}

export interface PlanDaySession {
  dayNumber: number;            // 1, 2, 3, 4, 5...
  dayLabel: string;             // e.g. "Day 1", "Day 2", etc.
  dayOfWeek?: string;           // e.g. "Monday", "Tuesday", etc.
  isRestDay: boolean;
  recoveryType?: 'Full Rest' | 'Active Recovery';
  sessionTitle: string;         // e.g. "Upper Body Hypertrophy & Core Stability"
  category: string;             // e.g. "Strength & Hypertrophy"
  targetArea: string;           // e.g. "Chest, Delts, Triceps & Anterior Core"
  estimatedDuration: string;    // e.g. "55 Mins"
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  trainerDayNotes?: string;     // e.g. "Focus on 3-second eccentric tempo..."
  exercises: PrescribedExercise[];
  isToday?: boolean;
}

export interface ProgramPhase {
  name: string;                 // e.g. "Phase 1: Foundation"
  weeksRange: string;           // e.g. "Weeks 1–2"
  focus: string;                // e.g. "Volume accumulation & movement patterning"
  startWeek?: number;
  endWeek?: number;
}

export interface TrainerAssignedWorkoutPlan {
  id: string;                   // stable plan ID, e.g. "plan-fc-84920-01"
  version: number;              // 1
  name: string;                 // e.g. "Hypertrophy & Biomechanical Foundation"
  description: string;          // mesocycle overview
  coachingObjective?: string;   // specific target adaptations
  fitnessGoal?: 'Muscle Gain' | 'Fat Loss' | 'Strength Development' | 'Endurance' | 'General Fitness' | 'Mobility and Recovery' | 'Athletic Performance' | string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  targetMuscleGroups?: string[];
  trainingFrequency?: string;   // e.g. "4 Days / Week"
  clientUserId: string;         // e.g. "usr-client-01"
  clientMemberNumber: string;   // e.g. "FC-84920"
  clientName: string;           // e.g. "Alex Morgan"
  clientGoal?: string;
  trainerId: string;            // e.g. "tr-marcus"
  trainerName: string;          // e.g. "Coach Marcus Vance"
  trainerTitle?: string;        // e.g. "Head Strength & Biomechanics Coach"
  trainerAvatarUrl?: string;
  durationWeeks: number;        // e.g. 8
  currentWeek: number;          // e.g. 4
  weeklySplitName: string;      // e.g. "5-Day Upper/Lower Strength & Hypertrophy Split"
  startDate: string;            // e.g. "2026-10-01"
  endDate: string;              // e.g. "2026-11-26"
  status: 'Active' | 'Draft' | 'Completed' | 'Paused' | 'Scheduled' | 'Archived';
  days: PlanDaySession[];       // the exact days assigned by the trainer
  isTemplate?: boolean;         // template flag
  phases?: ProgramPhase[];      // optional progression phases
  isDemonstrationAssignment?: boolean; // clearly flags demonstration data when real trainer data is unavailable
  assignedAt: string;
  updatedAt: string;
}

export interface LibraryExercise {
  id: string;
  name: string;
  category:
    | 'Chest'
    | 'Back'
    | 'Shoulders'
    | 'Biceps'
    | 'Triceps'
    | 'Legs'
    | 'Glutes'
    | 'Core'
    | 'Cardio'
    | 'Mobility'
    | 'Functional Training'
    | 'Rehabilitation';
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: 'Barbell' | 'Dumbbells' | 'Cables' | 'Machine' | 'Bodyweight' | 'Kettlebell' | 'Bands' | 'Cardio Equipment';
  movementType: 'Compound' | 'Isolation' | 'Dynamic' | 'Isometric';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  thumbnail: string;
  instructions: string;
  precautions?: string;
  defaultRestSeconds: number;
  defaultSets: PrescribedExerciseSet[];
  exerciseType: 'weight' | 'bodyweight' | 'timed' | 'distance' | 'cardio';
}

export interface WorkoutHistoryRecord {
  id: string;
  planId?: string;
  dayNumber?: number;
  date: string;
  name: string;
  duration: string;
  exercisesCount: number;
  tonnage: string;
  status: 'Completed';
  trainerName?: string;
  memberNotes?: string;
}

// =========================================================================
// ACTIVE WORKOUT EXECUTION TYPES (Client Performance Recorded Separately)
// =========================================================================

export interface ExerciseSet {
  setNumber: number;
  prescribedReps: string;       // immutable target from trainer
  prescribedWeight: string;     // immutable target from trainer
  targetRpe?: string;
  loggedReps?: number;          // actual logged by client
  loggedWeight?: number;        // actual logged by client
  completed: boolean;
  completedAt?: string;
}

export interface Exercise {
  id: string;
  order?: number;
  name: string;
  targetMuscle: string;
  thumbnail: string;
  instructions: string;
  trainerNotes?: string;
  restSeconds: number;
  prescribedSets: ExerciseSet[];
}

export interface Workout {
  id: string;
  planId?: string;
  planVersion?: number;
  dayNumber?: number;
  title: string;
  category: string;
  targetArea: string;
  estimatedDuration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: WorkoutStatus;
  progressPercent: number;
  trainerNotes?: string;
  trainerName?: string;
  trainerId?: string;
  exercises: Exercise[];
  completedAt?: string;
  actualDurationMinutes?: number;
  memberNotes?: string;
  isRestDay?: boolean;
}

export interface Booking {
  id: string;
  sessionTitle: string;
  type: 'Personal Coaching' | 'Group Class' | 'Specialist Assessment';
  date: string;
  startTime: string;
  endTime: string;
  trainerName: string;
  location: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  canCancel: boolean;
}

export interface ClassSession {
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
  isBooked: boolean;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  time: string;
  type: 'Facility Check-in' | 'Class Attendance' | 'Personal Training';
  location: string;
  status: 'Attended';
}

export interface MembershipRecord {
  id: string;
  memberNumber: string;
  planName: string;
  planTier: 'Basic' | 'Premium' | 'Elite' | 'Specialized';
  status: 'Active' | 'Expiring Soon' | 'Paused' | 'Pending Approval' | 'Cancelled';
  memberSince: string;
  startDate: string;
  renewalDate: string;
  monthlyRate: string;
  billingCycle: string;
  benefits: string[];
  accessRestrictions: string;
  pausePolicy: {
    maxDaysPerYear: number;
    noticeDaysRequired: number;
    fee: string;
    description: string;
  };
  cancellationPolicy: {
    noticePeriodDays: number;
    description: string;
  };
  pauseRequest?: {
    startDate: string;
    resumeDate: string;
    reason: string;
    status: 'Pending Approval' | 'Active';
  };
}

export interface PaymentReceipt {
  id: string;
  invoiceNumber: string;
  date: string;
  description: string;
  amount: string;
  paymentMethod: string;
  status: 'Paid' | 'Pending' | 'Failed' | 'Refunded';
}

export interface ServiceRequest {
  id: string;
  userId?: string;
  type: 'Change Coach' | 'Health Checkup' | 'Member Support' | 'Membership Pause' | 'Membership Cancellation';
  subject: string;
  status: 'Submitted' | 'Under Review' | 'Scheduled' | 'Resolved' | 'Completed' | 'Declined';
  createdAt: string;
  details: Record<string, string>;
  staffNotesVisibleToMember?: string;
}

export interface IssueTicket {
  id: string;
  userId?: string;
  branchId?: string;
  equipmentOrLocation: string;
  qrCode?: string;
  category: 'Broken Equipment' | 'Cleanliness' | 'Damaged Facility' | 'Safety Concern' | 'Other';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  description: string;
  status: 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved' | 'Closed';
  createdAt: string;
  adminNotes?: string;
  staffNotesVisibleToMember?: string;
}

export interface CoachOption {
  id: string;
  name: string;
  specialization: string;
  branchId: string;
  branchName: string;
  status: string;
}

export interface ClientAssessmentSummary {
  id: string;
  date: string;
  type: string;
  trainerName: string;
  metrics: AssessmentMetricItem[];
  memberVisibleSummary: string;
  nextReviewDate?: string;
  consentStatus: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'booking' | 'membership' | 'workout' | 'announcement' | 'ticket';
  timestamp: string;
  createdAt?: string;
  read: boolean;
  actionUrl?: string;
}

// =========================================================================
// TRAINER PORTAL DATA TYPES
// =========================================================================

export type TrainerTab =
  | 'dashboard'
  | 'schedule'
  | 'clients'
  | 'workouts'
  | 'assessments';

export interface CoachingNoteItem {
  id: string;
  authorName: string;
  timestamp: string;
  text: string;
  isPrivate: boolean; // true = private to coach, false = visible to member
}

export interface TrainerClientRecord {
  id: string;                 // User ID (e.g. "usr-client-01")
  memberNumber: string;       // e.g. "FC-84920"
  name: string;               // e.g. "Alex Morgan"
  email: string;
  avatarUrl: string;
  goal: string;               // e.g. "Strength & Hypertrophy"
  currentPlanId?: string;
  currentPlanName?: string;
  planStatus: 'Active' | 'Review Needed' | 'No Plan' | 'Draft';
  lastSessionDate: string;    // e.g. "Oct 29, 2026"
  nextSessionDate: string;    // e.g. "Today, 10:00 AM"
  attendanceAdherence: number;// e.g. 94 (%)
  completedWorkoutsCount: number;
  needsFollowUp: boolean;
  followUpReason?: string;
  healthConsentGiven: boolean;
  assignedTrainerId: string;
  assignedTrainerName: string;
  coachingNotes: CoachingNoteItem[];
}

export interface TrainerScheduleSession {
  id: string;
  title: string;
  type: 'Personal Training' | 'Strength & Conditioning' | 'General Gym Workout' | 'Group Class' | 'HIIT & Functional' | 'Calisthenics' | 'Assessment' | 'Mobility & Recovery' | 'Consultation' | 'Olympic Weightlifting' | 'Prenatal & Postnatal' | string;
  focusTags?: string[];
  date: string;               // YYYY-MM-DD
  startTime: string;          // e.g. "08:00"
  endTime: string;            // e.g. "09:00"
  durationMinutes: number;
  location: string;
  trainerId: string;
  trainerName: string;
  clientId?: string;
  clientName?: string;
  clientMemberNumber?: string;
  clientGoal?: string;
  roster?: Array<{
    id: string;
    name: string;
    memberNumber: string;
    attendance: 'Pending' | 'Attended' | 'Absent' | 'Cancelled';
  }>;
  bookingStatus: 'Confirmed' | 'Pending' | 'Cancelled';
  attendanceStatus: 'Pending' | 'Attended' | 'No-Show' | 'Cancelled';
  planDayId?: string;
  notes?: string;
  isRecurring?: boolean;
  recurrenceFrequency?: 'daily' | 'weekly' | 'biweekly';
  recurrenceCount?: number;
  batchId?: string;
  batchIndex?: number;
}

export const getSessionBadgeStyle = (type: string) => {
  const t = (type || '').toLowerCase();
  if (t.includes('personal') || t.includes('1-on-1')) {
    return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
  }
  if (t.includes('group') || t.includes('class')) {
    return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
  }
  if (t.includes('assessment') || t.includes('fms')) {
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
  }
  if (t.includes('strength') || t.includes('weightlifting') || t.includes('powerlifting')) {
    return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
  }
  if (t.includes('general') || t.includes('normal') || t.includes('gym')) {
    return 'bg-orange-500/10 text-[#f97316] border border-[#f97316]/20';
  }
  if (t.includes('hiit') || t.includes('functional') || t.includes('circuit')) {
    return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
  }
  if (t.includes('calisthenic') || t.includes('bodyweight')) {
    return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
  }
  if (t.includes('mobility') || t.includes('recovery') || t.includes('stretch')) {
    return 'bg-teal-500/10 text-teal-400 border border-teal-500/20';
  }
  if (t.includes('consultation') || t.includes('goal')) {
    return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
  }
  return 'bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20';
};

export interface AssessmentMetricItem {
  name: string;
  value: string | number;
  unit: string;
  previousValue?: string | number;
  change?: string;
}

export interface AssessmentRecord {
  id: string;
  clientId: string;
  clientName: string;
  clientMemberNumber: string;
  trainerId: string;
  trainerName: string;
  date: string;               // YYYY-MM-DD
  type:
    | 'Body Composition'
    | 'Strength & 1RM'
    | 'Movement & Mobility'
    | 'Cardiorespiratory'
    | 'Health Checkup'
    | 'Full Biomechanical Assessment'
    | 'General Fitness'
    | string;
  metrics: AssessmentMetricItem[];
  observations: string;
  memberVisibleSummary: string;
  privateTrainerNotes: string;
  nextReviewDate?: string;
  consentStatus: 'Consented & Verified' | 'Pending Verification';
}

export interface FollowUpTask {
  id: string;
  trainerId: string;
  clientId: string;
  clientName: string;
  clientMemberNumber: string;
  title: string;
  description: string;
  dueDate: string;            // e.g. "Today" or YYYY-MM-DD
  priority: 'High' | 'Normal' | 'Low';
  status: 'Open' | 'Completed';
  category: 'Workout Review' | 'Assessment Due' | 'Missed Session' | 'Check-in';
  createdAt: string;
  completedAt?: string;
}

export interface TrainerMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: 'TRAINER' | 'CLIENT';
  receiverId: string;
  receiverName: string;
  text: string;
  timestamp: string;
  read: boolean;
}

export interface TrainerConversation {
  id: string;
  clientId: string;
  clientName: string;
  clientMemberNumber: string;
  clientAvatar: string;
  trainerId: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}


