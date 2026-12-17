import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  Dumbbell,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Award,
  MessageSquare,
  Flame,
  ShieldCheck,
  ChevronRight,
  ClipboardCheck,
  HeartPulse,
  Activity,
  X,
  Send,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User } from '../../types/auth';
import type { Workout, Booking, MembershipRecord, ServiceRequest, CoachingNoteItem } from '../../types/portal';
import { portalDataService } from '../../services/portalDataService';
import type { PortalTab } from '../../components/portal/PortalShell';
import { toast } from 'sonner';

interface ClientHomePageProps {
  currentUser: User;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenWorkout: (workoutId: string) => void;
}

export const ClientHomePage: React.FC<ClientHomePageProps> = ({
  currentUser,
  onNavigateTab,
  onOpenWorkout,
}) => {
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [membership, setMembership] = useState<MembershipRecord | null>(null);
  const [latestCoachNote, setLatestCoachNote] = useState<CoachingNoteItem | null>(null);

  // Weekly Health Checkup state
  const [pendingCheckup, setPendingCheckup] = useState<ServiceRequest | null>(null);
  const [isCheckupModalOpen, setIsCheckupModalOpen] = useState(false);
  const [submittedCheckupSuccess, setSubmittedCheckupSuccess] = useState(false);

  // Checkup form fields
  const [chkWeight, setChkWeight] = useState('178.2');
  const [chkEnergy, setChkEnergy] = useState('8.5');
  const [chkSleep, setChkSleep] = useState('Optimal (7.5 - 8 hrs rest)');
  const [chkSoreness, setChkSoreness] = useState<'No' | 'Yes'>('No');
  const [chkSorenessDetails, setChkSorenessDetails] = useState('');
  const [chkAdherence, setChkAdherence] = useState('100% Completed All Prescribed Workouts');
  const [chkNotes, setChkNotes] = useState('');

  const assignedCoachName = currentUser.assignedTrainerName || 'Coach Marcus Vance';
  const assignedCoachInitials = assignedCoachName
    .replace(/^Coach\s+/i, '')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'FC';

  const refreshData = () => {
    setWorkout(portalDataService.getTodayWorkout());
    const bookings = portalDataService.getBookings().filter(b => b.status === 'Confirmed');
    setNextBooking(bookings[0] || null);
    setMembership(portalDataService.getMembership());
    const pending = portalDataService.getPendingWeeklyCheckupForClient(currentUser.id);
    setPendingCheckup(pending);
    const notes = portalDataService.getPublicCoachingNotes();
    setLatestCoachNote(notes[0] || null);
  };

  useEffect(() => {
    refreshData();
    const unsub = portalDataService.subscribe(refreshData);
    return () => unsub();
  }, [currentUser.id, currentUser.assignedTrainerName]);

  const handleSubmitWeeklyCheckup = (e: React.FormEvent) => {
    e.preventDefault();
    portalDataService.submitWeeklyHealthCheckup({
      clientId: currentUser.id || 'usr-client-01',
      clientName: currentUser.name || 'Alex Morgan',
      memberNumber: currentUser.memberNumber || 'FC-84920',
      currentWeight: chkWeight,
      energyLevel: chkEnergy,
      sleepQuality: chkSleep,
      sorenessStatus: chkSoreness,
      sorenessDetails: chkSorenessDetails,
      workoutAdherence: chkAdherence,
      athleteNotes: chkNotes,
    });
    setSubmittedCheckupSuccess(true);
    setIsCheckupModalOpen(false);
    refreshData();
    toast.success(`Weekly Health Checkup submitted to ${assignedCoachName}!`);
  };

  const firstName = currentUser.name.split(' ')[0] || 'Athlete';
  const todayDateString = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* =========================================================================
          A. HEADER: Greeting, Contextual Message & Date
         ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f97316] mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Member Dashboard</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Facility is currently open. Your week 4 training progression is active.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400 bg-white/5 px-3.5 py-2 rounded-xl border border-white/10 shrink-0">
          <Calendar className="w-3.5 h-3.5 text-[#f97316]" />
          <span className="font-medium text-white">{todayDateString}</span>
        </div>
      </div>

      {/* =========================================================================
          WEEKLY HEALTH CHECKUP ACTION BANNER (Trainer Dispatched / Weekly Routine)
         ========================================================================= */}
      <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-[#1b1714] via-[#14141c] to-[#121217] border border-[#f97316]/35 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-start gap-4 z-10">
          <div className="w-12 h-12 rounded-2xl bg-[#f97316]/15 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] shrink-0 mt-0.5 shadow-md">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/20 px-2.5 py-0.5 rounded-full border border-[#f97316]/30">
                Weekly Health Checkup
              </span>
              <span className="text-xs text-zinc-400">
                Conducted weekly by {assignedCoachName}
              </span>
              {pendingCheckup && (
                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  {pendingCheckup.subject || 'Form Requested by Coach'}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-white">
              {submittedCheckupSuccess
                ? 'Weekly Health Checkup Submitted'
                : pendingCheckup?.subject || 'Weekly Athlete Health & Recovery Checkup'}
            </h3>
            <p className="text-xs text-zinc-300 mt-1 max-w-xl leading-relaxed">
              {submittedCheckupSuccess
                ? `Your weekly health checkup has been recorded and delivered to ${assignedCoachName}. Your coach will review your metrics and adjust your workouts accordingly.`
                : pendingCheckup?.staffNotesVisibleToMember ||
                  `${assignedCoachName} conducts weekly checkups to monitor your weight trend, energy, sleep, and recovery before programming next week's training load.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 z-10">
          <button
            type="button"
            onClick={() => setIsCheckupModalOpen(true)}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#f97316]/20"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{submittedCheckupSuccess ? 'Update Submitted Checkup' : 'Fill Health Checkup Form'}</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          B. FIRST-ROW SUMMARY CARDS: Membership Status & Next Session
         ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Membership Status Card */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 flex flex-col justify-between group hover:border-white/20 transition-all shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-2.5 py-1 rounded-full border border-[#f97316]/20">
                Active Tier
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Good Standing
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mb-1">
              {membership ? membership.planName : 'Elite Athletic All-Access'}
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Full facility entry, biometric assessment suite, and Olympic wing reservations.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs mb-6">
              <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Member ID</span>
                <span className="font-mono font-bold text-white text-xs">{currentUser.memberNumber}</span>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/5">
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Renews On</span>
                <span className="font-semibold text-white text-xs">{membership?.renewalDate || 'Nov 15, 2026'}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('membership')}
            className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-between cursor-pointer group-hover:border-[#f97316]/40"
          >
            <span>View Membership &amp; Invoices</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#f97316] group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Next Session Card */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 flex flex-col justify-between group hover:border-white/20 transition-all shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-2.5 py-1 rounded-full border border-[#f97316]/20">
                Nearest Booking
              </span>
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#f97316]" />
                Upcoming
              </span>
            </div>

            {nextBooking ? (
              <>
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mb-1">
                  {nextBooking.sessionTitle}
                </h3>
                <p className="text-xs text-zinc-400 mb-4">
                  With {nextBooking.trainerName} • {nextBooking.location}
                </p>

                <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-white/5 mb-6 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Date &amp; Time</span>
                    <span className="font-bold text-white">
                      {nextBooking.date} • {nextBooking.startTime} – {nextBooking.endTime}
                    </span>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
                    Confirmed
                  </span>
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-xs text-zinc-400">
                No active bookings. Ready to schedule your next coach check-in or class?
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigateTab('schedule')}
            className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-between cursor-pointer group-hover:border-[#f97316]/40"
          >
            <span>{nextBooking ? 'Manage Reservation' : 'Explore Classes & Book'}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#f97316] group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* =========================================================================
          C. TODAY'S WORKOUT: Prominent Full-Width Card (Trainer-Owned)
         ========================================================================= */}
      {!workout ? (
        <div className="relative rounded-3xl p-6 sm:p-10 bg-[#121217] border border-white/10 shadow-xl text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 text-[#f97316] mx-auto flex items-center justify-center mb-3">
            <Dumbbell className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black uppercase text-white mb-2">
            No Workout Plan Assigned Yet
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
            No workout plan has been assigned yet. Your trainer will share your personalized training plan here.
          </p>
        </div>
      ) : workout.isRestDay ? (
        <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#16161d] via-[#121217] to-zinc-950 border border-white/15 shadow-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 bg-white/10 px-3 py-1 rounded-full border border-white/10">
              Scheduled Rest Day
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
            Rest Day
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 mb-4 max-w-xl leading-relaxed">
            Active recovery, hydration, and central nervous system regeneration. No lifting session prescribed for today.
          </p>
          {workout.trainerNotes && (
            <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-400 max-w-xl">
              <strong className="text-[#f97316]">Coach Note:</strong> {workout.trainerNotes}
            </div>
          )}
        </div>
      ) : (
        <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#16161d] via-[#121217] to-zinc-950 border border-white/15 shadow-2xl overflow-hidden">
          {/* Subtle accent corner glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#f97316]/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-black bg-[#f97316] px-3 py-1 rounded-full shadow-sm">
                  Assigned Training
                </span>
                <span className="text-xs font-bold text-zinc-400">
                  {workout.category}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                  workout.status === 'Completed'
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                    : workout.status === 'In Progress'
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                    : 'text-zinc-400 bg-white/5 border-white/10'
                }`}>
                  {workout.status}
                </span>
                <span className="text-xs font-mono font-bold text-zinc-300">
                  {workout.progressPercent}% Completed
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
              <div className="lg:col-span-2">
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white mb-2">
                  {workout.title}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 mb-4">
                  Target: <span className="text-white font-semibold">{workout.targetArea}</span>
                </p>

                {workout.trainerNotes && (
                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-400 mb-5 flex items-start gap-2.5">
                    <MessageSquare className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Coach Note:</strong> {workout.trainerNotes}
                    </span>
                  </div>
                )}

                {/* Workout Meta Chips */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
                    <Clock className="w-3.5 h-3.5 text-[#f97316]" />
                    <span>Est. {workout.estimatedDuration}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
                    <Dumbbell className="w-3.5 h-3.5 text-[#f97316]" />
                    <span>{workout.exercises.length} Exercises Prescribed</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5">
                    <Award className="w-3.5 h-3.5 text-[#f97316]" />
                    <span>{workout.difficulty}</span>
                  </div>
                </div>
              </div>

              {/* Progress & Launch Action CTA */}
              <div className="flex flex-col justify-center gap-4 lg:border-l lg:border-white/10 lg:pl-6">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold text-zinc-300 mb-2">
                    <span>Exercise Progression</span>
                    <span className="font-mono text-[#f97316]">{workout.progressPercent}%</span>
                  </div>
                  <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden border border-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#ea580c] to-[#f97316] rounded-full transition-all duration-500"
                      style={{ width: `${workout.progressPercent}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenWorkout(workout.id)}
                  className="w-full py-4 px-6 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.98] text-black font-black text-xs uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-[#f97316]/25"
                >
                  <span>
                    {workout.status === 'In Progress'
                      ? 'Resume Active Workout'
                      : workout.status === 'Completed'
                      ? 'Review Workout Summary'
                      : 'Start Today\'s Workout'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          D. THIS WEEK AT A GLANCE: Metrics & Activity Streak
         ========================================================================= */}
      <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
              Performance Consistency
            </span>
            <h3 className="text-xl font-black uppercase tracking-tight text-white">
              This Week at a Glance
            </h3>
          </div>
          <span className="text-xs text-zinc-400 font-semibold">
            Target: 5 days/week • Actual: <strong className="text-white">4 completed</strong>
          </span>
        </div>

        {/* Weekly Day Tracker */}
        <div className="overflow-x-auto no-scrollbar -mx-1 px-1 mb-6">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 min-w-[460px] text-center">
            {[
              { day: 'Mon', completed: true, label: 'Upper Power' },
              { day: 'Tue', completed: true, label: 'Lower Volume' },
              { day: 'Wed', completed: false, label: 'Rest / Sauna' },
              { day: 'Thu', completed: true, label: 'Push Hyper' },
              { day: 'Fri', completed: true, label: 'Today (Active)' },
              { day: 'Sat', completed: false, label: 'MetCon' },
              { day: 'Sun', completed: false, label: 'Rest' },
            ].map((item, i) => (
              <div
                key={i}
                className={`p-2.5 sm:p-3 rounded-2xl border transition-all ${
                  item.completed
                    ? 'bg-[#f97316]/10 border-[#f97316]/40 text-white'
                    : 'bg-zinc-950/60 border-white/5 text-zinc-500'
                }`}
              >
                <span className="text-[10px] uppercase font-bold block mb-1">{item.day}</span>
                <div className="flex justify-center my-1">
                  {item.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#f97316]" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-zinc-700 block" />
                  )}
                </div>
                <span className="text-[9px] truncate block text-zinc-400">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footnote stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#f97316]" />
            <span>Facility Visits This Week: <strong className="text-white">4 Sessions</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Consistency Score: <strong className="text-white">89% Target Adherence</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Recovery Status: <strong className="text-white">Optimal Readiness</strong></span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          E. SECONDARY CARDS: Trainer's Note & Personal Records
         ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Trainer's Note */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-2.5 py-1 rounded-full">
                Trainer's Direct Note
              </span>
              <span className="text-xs text-zinc-400 font-medium">
                {latestCoachNote ? latestCoachNote.timestamp : 'Assigned Coach'}
              </span>
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-800 text-[#f97316] flex items-center justify-center font-black">
                {assignedCoachInitials}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  {latestCoachNote?.authorName || assignedCoachName}
                </h4>
                <span className="text-[11px] text-zinc-400">Assigned FitClub Performance Coach</span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed p-4 rounded-2xl bg-zinc-950/70 border border-white/5 mb-4">
              {latestCoachNote
                ? `"${latestCoachNote.text}"`
                : `"Welcome to your training block with ${assignedCoachName}. Keep logging your sets and weekly checkups so your progression stays calibrated."`}
            </p>
          </div>

          <button
            onClick={() => onNavigateTab('services')}
            className="text-xs text-[#f97316] hover:underline font-bold flex items-center gap-1.5 self-start cursor-pointer"
          >
            <span>Need coach feedback or session adjustment? Open Member Services</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Genuine Personal Records & Achievements */}
        <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                Verified Milestones
              </span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>

            <h4 className="text-base font-black uppercase tracking-tight text-white mb-3">
              Personal Records on Record
            </h4>

            <div className="space-y-2.5 mb-4">
              <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Trap Bar Deadlift</span>
                  <span className="text-[10px] text-zinc-500">Verified by Coach Marcus</span>
                </div>
                <span className="font-black font-mono text-emerald-400 text-sm">405 lbs</span>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Flat Barbell Bench Press</span>
                  <span className="text-[10px] text-zinc-500">3-Rep PR</span>
                </div>
                <span className="font-black font-mono text-emerald-400 text-sm">225 lbs</span>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-950/70 border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Weighted Strict Pull-Ups</span>
                  <span className="text-[10px] text-zinc-500">5-Rep Strict Lockout</span>
                </div>
                <span className="font-black font-mono text-emerald-400 text-sm">+45 lbs</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('fitness')}
            className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 self-start cursor-pointer"
          >
            <span>View all progression metrics in My Fitness →</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          F & G. WHAT'S HAPPENING & NEXT BEST STEP
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Gym Announcements */}
        <div className="lg:col-span-2 bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-2">
            Facility Notice Board
          </span>
          <h3 className="text-xl font-black uppercase tracking-tight text-white mb-4">
            What's Happening at FitClub
          </h3>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-[#f97316] mt-1.5 shrink-0" />
              <div>
                <span className="text-xs font-bold text-white block">
                  Olympic Platform 4 Re-Calibrated
                </span>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Eleiko IPF-certified calibrated plates and dual acoustic drop mats installed on platform 4.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 shrink-0" />
              <div>
                <span className="text-xs font-bold text-white block">
                  Saturday Hip Mobility &amp; Active Recovery Clinic
                </span>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Led by Coach Marcus Vance at 10:00 AM. Free for Elite tier members. 8 spots remaining in Schedule tab.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Your Contextual Next Best Step */}
        <div className="bg-gradient-to-br from-[#181822] to-[#121217] rounded-3xl p-6 sm:p-7 border border-[#f97316]/30 flex flex-col justify-between shadow-xl">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-2">
              Action Priority
            </span>
            <h4 className="text-lg font-black uppercase tracking-tight text-white mb-2">
              Your Next Best Step
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed mb-4">
              Finish logging your Upper Body sets for today to maintain your weekly 4-day training streak and keep your progressive overload metrics up to date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenWorkout(workout ? workout.id : 'wkt-today-01')}
            className="w-full py-3 px-4 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#f97316]/20"
          >
            <span>Execute Today's Workout</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* =========================================================================
          WEEKLY HEALTH CHECKUP FORM MODAL (Client Side Interactive Form)
         ========================================================================= */}
      <AnimatePresence>
        {isCheckupModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] border border-white/15 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative my-8"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#f97316]/10 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] shrink-0">
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316]">
                      FitClub Athlete Health Telemetry
                    </span>
                    <h3 className="text-xl font-bold text-white">
                      Weekly Health Checkup Form
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Athlete: {currentUser.name} • Assigned Coach: {assignedCoachName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCheckupModalOpen(false)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmitWeeklyCheckup} className="space-y-5">
                {/* 1. Body Weight & Energy Level */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Current Body Weight (lbs) <span className="text-[#f97316]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={chkWeight}
                        onChange={(e) => setChkWeight(e.target.value)}
                        placeholder="e.g. 178.2"
                        className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
                      />
                      <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-zinc-400">
                        lbs
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Energy & Training Readiness (1-10) <span className="text-[#f97316]">*</span>
                    </label>
                    <select
                      value={chkEnergy}
                      onChange={(e) => setChkEnergy(e.target.value)}
                      className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f97316]"
                    >
                      <option value="10">10 / 10 — Peak Vitality & Strong Recovery</option>
                      <option value="9">9 / 10 — High Energy, Fully Primed</option>
                      <option value="8.5">8.5 / 10 — Great Readiness</option>
                      <option value="8">8 / 10 — Good Energy, Consistent</option>
                      <option value="7">7 / 10 — Moderate Energy</option>
                      <option value="6">6 / 10 — Mild Fatigue</option>
                      <option value="5">5 / 10 — Low Energy, Sleep Deprived</option>
                    </select>
                  </div>
                </div>

                {/* 2. Sleep & Rest Quality */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Sleep Duration & Recovery Quality <span className="text-[#f97316]">*</span>
                  </label>
                  <select
                    value={chkSleep}
                    onChange={(e) => setChkSleep(e.target.value)}
                    className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f97316]"
                  >
                    <option value="Optimal (8+ hrs, deep rest)">Optimal (8+ hrs, deep restorative sleep)</option>
                    <option value="Optimal (7.5 - 8 hrs rest)">Optimal (7.5 - 8 hrs rest)</option>
                    <option value="Adequate (6.5 - 7 hrs)">Adequate (6.5 - 7 hrs, mild morning lethargy)</option>
                    <option value="Disrupted (5 - 6 hrs)">Disrupted (5 - 6 hrs, poor recovery)</option>
                    <option value="Severe Lack (< 5 hrs)">Severe Lack (&lt; 5 hrs sleep)</option>
                  </select>
                </div>

                {/* 3. Soreness & Joint Pain */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Any Acute Muscle Soreness or Joint Pain? <span className="text-[#f97316]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3 mb-2.5">
                    <button
                      type="button"
                      onClick={() => setChkSoreness('No')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        chkSoreness === 'No'
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>No Soreness / Feeling Fresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setChkSoreness('Yes')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        chkSoreness === 'Yes'
                          ? 'bg-[#f97316]/10 border-[#f97316]/40 text-[#f97316]'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Yes, Soreness / Tightness</span>
                    </button>
                  </div>

                  {chkSoreness === 'Yes' && (
                    <input
                      type="text"
                      value={chkSorenessDetails}
                      onChange={(e) => setChkSorenessDetails(e.target.value)}
                      placeholder="e.g. Mild right shoulder tightness on bench press, glute soreness..."
                      className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
                    />
                  )}
                </div>

                {/* 4. Workout Adherence */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Weekly Training Adherence <span className="text-[#f97316]">*</span>
                  </label>
                  <select
                    value={chkAdherence}
                    onChange={(e) => setChkAdherence(e.target.value)}
                    className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f97316]"
                  >
                    <option value="100% Completed All Prescribed Workouts">100% — Executed all scheduled workouts &amp; sets</option>
                    <option value="Completed 3 of 4 Sessions">75% — Completed 3 of 4 sessions</option>
                    <option value="Completed 2 of 4 Sessions">50% — Missed 2 sessions due to schedule</option>
                    <option value="Modified Workouts for Deload">Active Deload — Modified volume/load</option>
                  </select>
                </div>

                {/* 5. Athlete Comments / Questions for Coach */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Comments, Nutrition Feedback or Notes for Coach Marcus
                  </label>
                  <textarea
                    rows={2}
                    value={chkNotes}
                    onChange={(e) => setChkNotes(e.target.value)}
                    placeholder="e.g. Felt strong on deadlifts today. Increased hydration to 3L daily. Ready to increase bench weight."
                    className="w-full bg-[#181822] border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316] resize-none"
                  />
                </div>

                {/* Modal Footer Actions */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCheckupModalOpen(false)}
                    className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 px-5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-[#f97316]/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Checkup to Coach</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};