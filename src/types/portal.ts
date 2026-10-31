export type WorkoutStatus = 'Not Started' | 'In Progress' | 'Completed';

// =========================================================================
// TRAINER-ASSIGNED WORKOUT PLAN TYPES (Single Source of Truth)
// =========================================================================

export interface PrescribedExerciseSet {
  setNumber: number;
  prescribedReps: string;       // e.g. "8-10" or "6"
  prescribedWeight: string;     // e.g. "175 lbs" or "RPE 8" or "Bodyweight"
  targetRpe?: string;           // optional trainer target RPE
  tempo?: string;               // e.g. "3-0-1-0"
}

export interface PrescribedExercise {
  id: string;                   // stable exercise ID (e.g. "ex-bench-press")
  order: number;                // 1, 2, 3...
  name: string;                 // e.g. "Barbell Flat Bench Press"
  targetMuscle: string;         // e.g. "Pectoralis Major & Anterior Deltoid"
  thumbnail: string;
  instructions: string;         // trainer instructions & biomechanical cues
  trainerNotes?: string;        // specific cues for this client
  restSeconds: number;          // prescribed rest in seconds
  prescribedSets: PrescribedExerciseSet[];
}

export interface PlanDaySession {
  dayNumber: number;            // 1, 2, 3, 4, 5...
  dayLabel: string;             // e.g. "Day 1", "Day 2", etc.
  dayOfWeek?: string;           // e.g. "Monday", "Tuesday", etc.
  isRestDay: boolean;
  sessionTitle: string;         // e.g. "Upper Body Hypertrophy & Core Stability"
  category: string;             // e.g. "Strength & Hypertrophy"
  targetArea: string;           // e.g. "Chest, Delts, Triceps & Anterior Core"
  estimatedDuration: string;    // e.g. "55 Mins"
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  trainerDayNotes?: string;     // e.g. "Focus on 3-second eccentric tempo..."
  exercises: PrescribedExercise[];
  isToday?: boolean;
}

export interface TrainerAssignedWorkoutPlan {
  id: string;                   // stable plan ID, e.g. "plan-fc-84920-01"
  version: number;              // 1
  name: string;                 // e.g. "Hypertrophy & Biomechanical Foundation"
  description: string;          // mesocycle overview
  clientUserId: string;         // e.g. "usr-client-01"
  clientMemberNumber: string;   // e.g. "FC-84920"
  clientName: string;           // e.g. "Alex Morgan"
  trainerId: string;            // e.g. "tr-marcus"
  trainerName: string;          // e.g. "Coach Marcus Vance"
  trainerTitle?: string;        // e.g. "Head Strength & Biomechanics Coach"
  trainerAvatarUrl?: string;
  durationWeeks: number;        // e.g. 8
  currentWeek: number;          // e.g. 4
  weeklySplitName: string;      // e.g. "5-Day Upper/Lower Strength & Hypertrophy Split"
  startDate: string;            // e.g. "2026-10-01"
  endDate: string;              // e.g. "2026-11-26"
  status: 'Active' | 'Draft' | 'Completed' | 'Archived';
  days: PlanDaySession[];       // the exact days assigned by the trainer
  isDemonstrationAssignment?: boolean; // clearly flags demonstration data when real trainer data is unavailable
  assignedAt: string;
  updatedAt: string;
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
  type: 'Change Coach' | 'Health Checkup' | 'Member Support';
  subject: string;
  status: 'Submitted' | 'Under Review' | 'Scheduled' | 'Resolved' | 'Completed';
  createdAt: string;
  details: Record<string, string>;
  staffNotesVisibleToMember?: string;
}

export interface IssueTicket {
  id: string;
  equipmentOrLocation: string;
  qrCode?: string;
  category: 'Broken Equipment' | 'Cleanliness' | 'Damaged Facility' | 'Safety Concern' | 'Other';
  priority: 'Low' | 'Medium' | 'High';
  description: string;
  status: 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved' | 'Closed';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'booking' | 'membership' | 'workout' | 'announcement' | 'ticket';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

