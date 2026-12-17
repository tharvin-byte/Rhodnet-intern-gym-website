import React, { useState, useEffect } from 'react';
import {
  Dumbbell,
  Clock,
  ArrowRight,
  TrendingUp,
  Target,
  CheckCircle2,
  History,
  User,
  ClipboardList,
  Coffee,
  X,
} from 'lucide-react';
import type { Workout, TrainerAssignedWorkoutPlan, WorkoutHistoryRecord } from '../../types/portal';
import { portalDataService } from '../../services/portalDataService';

interface MyFitnessPageProps {
  onOpenWorkout: (workoutId: string) => void;
}

export const MyFitnessPage: React.FC<MyFitnessPageProps> = ({ onOpenWorkout }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'progress'>('overview');
  const [assignedPlan, setAssignedPlan] = useState<TrainerAssignedWorkoutPlan | null>(null);
  const [todayWorkout, setTodayWorkout] = useState<Workout | null>(null);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryRecord[]>([]);
  const [inspectedDayNumber, setInspectedDayNumber] = useState<number | null>(null);

  useEffect(() => {
    const refresh = () => {
      setAssignedPlan(portalDataService.getAssignedPlanForClient());
      setTodayWorkout(portalDataService.getTodayWorkout());
      setWorkoutHistory(portalDataService.getWorkoutHistory());
    };
    refresh();
    const unsub = portalDataService.subscribe(refresh);
    return () => unsub();
  }, []);

  const inspectedDay = assignedPlan?.days.find(d => d.dayNumber === inspectedDayNumber);

  // Real completed day numbers for the currently active assigned plan
  const completedDayNumbers = new Set(
    workoutHistory
      .filter((h) => h.status === 'Completed' && (!assignedPlan || !h.planId || h.planId === assignedPlan.id))
      .map((h) => h.dayNumber)
      .filter((n): n is number => typeof n === 'number')
  );
  const trainingDays = assignedPlan ? assignedPlan.days.filter((d) => !d.isRestDay) : [];
  const completedTrainingDaysCount = trainingDays.filter((d) => completedDayNumbers.has(d.dayNumber)).length;
  const planCompletionPercent =
    trainingDays.length > 0 ? Math.round((completedTrainingDaysCount / trainingDays.length) * 100) : 0;

  const handleLaunchSpecificDay = async (dayNumber: number) => {
    const loaded = await portalDataService.selectWorkoutDay(dayNumber);
    if (loaded) {
      onOpenWorkout(loaded.id);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f97316] mb-1.5">
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Trainer-Prescribed Progression</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white leading-tight">
            My Fitness
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Assigned training split, live workout execution, and verifiable athletic milestones.
          </p>
        </div>

        {/* Athletic Tab Switcher */}
        <div className="flex p-1 bg-zinc-950/80 rounded-2xl border border-white/10 w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'overview' as const, label: 'My Plan / Overview', icon: Dumbbell },
            { id: 'history' as const, label: 'Workout History', icon: History },
            { id: 'progress' as const, label: 'Goals & Progress', icon: TrendingUp },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: MY PLAN / TRAINING OVERVIEW
         ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {!assignedPlan ? (
            /* EMPTY STATE: No Trainer Workout Assigned */
            <div className="bg-[#121217] rounded-3xl p-8 sm:p-14 border border-white/10 text-center shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 text-[#f97316] mx-auto flex items-center justify-center mb-5">
                <ClipboardList className="w-8 h-8" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mb-3">
                No Plan Assigned Yet
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed mb-6">
                No workout plan has been assigned yet. Your trainer will share your personalized training plan here.
              </p>
              <div className="inline-flex items-center gap-2 text-xs text-zinc-500 bg-white/5 px-4 py-2 rounded-xl border border-white/10">
                <Clock className="w-3.5 h-3.5 text-[#f97316]" />
                <span>Check back once your coach finalizes your fitness intake review.</span>
              </div>
            </div>
          ) : (
            <>
              {/* Active Training Split Overview Card (Trainer's Plan) */}
              <div className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316]">
                        Active Mesocycle (Week {assignedPlan.currentWeek} of {assignedPlan.durationWeeks})
                      </span>
                      {assignedPlan.isDemonstrationAssignment && (
                        <span className="text-[9px] font-mono uppercase bg-white/5 text-zinc-400 px-2 py-0.5 rounded border border-white/10">
                          Trainer Blueprint
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-tight text-white">
                      {assignedPlan.name}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-300 bg-white/5 px-3.5 py-1.5 rounded-xl border border-white/10">
                    <User className="w-3.5 h-3.5 text-[#f97316]" />
                    <span>{assignedPlan.trainerName}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl mb-4">
                  {assignedPlan.description}
                </p>

                {/* Real Weekly Cycle Progress Bar */}
                <div className="mb-5 p-3.5 rounded-2xl bg-zinc-950/70 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-white">
                      Split Progress:{' '}
                      <span className="text-emerald-400">
                        {completedTrainingDaysCount} of {trainingDays.length} Training Days Completed
                      </span>
                    </span>
                    {assignedPlan.startDate && assignedPlan.endDate && (
                      <span className="hidden md:inline-block text-[11px] font-mono text-zinc-500">
                        ({assignedPlan.startDate} → {assignedPlan.endDate})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 sm:w-52">
                    <div className="flex-1 h-2 bg-zinc-900 rounded-full overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                        style={{ width: `${planCompletionPercent}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-emerald-400 w-9 text-right">
                      {planCompletionPercent}%
                    </span>
                  </div>
                </div>

                {/* Trainer's Prescribed Split Schedule Days (Real Completion State) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-3">
                  {assignedPlan.days.map((item) => {
                    const isCompleted = !item.isRestDay && completedDayNumbers.has(item.dayNumber);
                    const isUpNext =
                      !item.isRestDay &&
                      !isCompleted &&
                      (todayWorkout?.planId === assignedPlan.id
                        ? todayWorkout.dayNumber === item.dayNumber
                        : item.dayNumber === trainingDays.find((d) => !completedDayNumbers.has(d.dayNumber))?.dayNumber);
                    const isInspected = inspectedDayNumber === item.dayNumber;

                    return (
                      <div
                        key={item.dayNumber}
                        role="button"
                        tabIndex={0}
                        aria-expanded={isInspected}
                        onClick={() => setInspectedDayNumber(isInspected ? null : item.dayNumber)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInspectedDayNumber(isInspected ? null : item.dayNumber);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer select-none group flex flex-col justify-between min-h-[130px] ${isCompleted
                          ? 'bg-emerald-500/10 border-emerald-500/40 shadow-md shadow-emerald-500/10'
                          : isUpNext
                            ? 'bg-[#f97316]/10 border-[#f97316] shadow-lg shadow-[#f97316]/15 ring-1 ring-[#f97316]/40'
                            : isInspected
                              ? 'bg-zinc-900 border-[#f97316]/80 shadow-md ring-1 ring-[#f97316]/30'
                              : 'bg-zinc-950/80 border-white/10 hover:border-white/25 hover:bg-zinc-900/60'
                          }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-2">
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider ${isCompleted
                                ? 'text-emerald-400'
                                : isUpNext
                                  ? 'text-[#f97316]'
                                  : 'text-zinc-400'
                                }`}
                            >
                              {item.dayLabel} {item.dayOfWeek ? `• ${item.dayOfWeek.slice(0, 3)}` : ''}
                            </span>
                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                Done
                              </span>
                            ) : isUpNext ? (
                              <span className="text-[9px] font-black uppercase bg-[#f97316] text-black px-1.5 py-0.5 rounded shadow-xs">
                                Up Next
                              </span>
                            ) : item.isRestDay ? (
                              <span className="text-[9px] font-bold uppercase bg-zinc-800/90 text-zinc-300 border border-white/10 px-1.5 py-0.5 rounded">
                                Rest
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold uppercase bg-white/5 text-zinc-400 border border-white/10 px-1.5 py-0.5 rounded">
                                Upcoming
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs font-bold text-white line-clamp-2 leading-snug group-hover:text-amber-200 transition-colors min-h-[2rem]">
                            {item.sessionTitle}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono pt-2 mt-2 border-t border-white/5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#f97316]/80" />
                            {item.estimatedDuration}
                          </span>
                          {item.exercises.length > 0 ? (
                            <span className="text-zinc-300 font-semibold">{item.exercises.length} moves</span>
                          ) : (
                            <span className="text-zinc-500">Recovery</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Day Prescription Inspection Drawer */}
                {inspectedDay && (
                  <div className="mt-6 p-6 rounded-3xl bg-zinc-950/90 border border-white/10 shadow-2xl animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f97316]/10 border border-[#f97316]/20 text-[10px] font-black uppercase tracking-widest text-[#f97316] mb-1.5">
                          <Target className="w-3 h-3" />
                          <span>Trainer Prescription • {inspectedDay.dayLabel} {inspectedDay.dayOfWeek && `(${inspectedDay.dayOfWeek})`}</span>
                        </div>
                        <h4 className="text-xl sm:text-2xl font-black uppercase text-white font-display tracking-tight">
                          {inspectedDay.sessionTitle}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        {!inspectedDay.isRestDay && (
                          <button
                            type="button"
                            onClick={() => void handleLaunchSpecificDay(inspectedDay.dayNumber)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md shadow-[#f97316]/20"
                          >
                            <span>
                              {completedDayNumbers.has(inspectedDay.dayNumber)
                                ? 'Repeat This Session'
                                : 'Start This Session'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInspectedDayNumber(null)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer border border-white/10"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </button>
                      </div>
                    </div>

                    {inspectedDay.trainerDayNotes && (
                      <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-[#f97316]/10 via-zinc-900/50 to-transparent border-l-4 border-l-[#f97316] border-y border-r border-white/10 flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[#f97316]/20 text-[#f97316] flex items-center justify-center shrink-0 mt-0.5">
                          <Target className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] block mb-0.5">
                            Coach Biomechanical Focus
                          </span>
                          <p className="text-xs sm:text-[13px] text-zinc-200 leading-relaxed">
                            {inspectedDay.trainerDayNotes}
                          </p>
                        </div>
                      </div>
                    )}

                    {inspectedDay.exercises.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {inspectedDay.exercises.map((ex, i) => {
                          const isOddLast = inspectedDay.exercises.length % 2 !== 0 && i === inspectedDay.exercises.length - 1;
                          return (
                            <div
                              key={ex.id}
                              className={`p-4 rounded-2xl bg-[#121217] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between gap-3 shadow-sm ${isOddLast ? 'sm:col-span-2 sm:flex-row sm:items-center' : ''
                                }`}
                            >
                              <div className="flex items-start gap-3">
                                <span className="w-7 h-7 rounded-xl bg-[#f97316]/10 border border-[#f97316]/30 text-[#f97316] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                                  {String(i + 1).padStart(2, '0')}
                                </span>
                                <div>
                                  <span className="font-black text-sm text-white uppercase tracking-tight block">
                                    {ex.name}
                                  </span>
                                  <span className="text-[11px] text-zinc-400 font-medium block mt-0.5">
                                    Target: {ex.targetMuscle}
                                  </span>
                                </div>
                              </div>

                              {/* Formatted Metric Pills */}
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-2 border-t border-white/5 sm:border-0 sm:pt-0">
                                <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-zinc-200 font-mono text-[11px] font-semibold">
                                  {ex.prescribedSets.length} Sets
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316] font-mono text-[11px] font-bold">
                                  {ex.prescribedSets[0]?.prescribedWeight || 'Bodyweight'}
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-zinc-200 font-mono text-[11px] font-semibold">
                                  {ex.prescribedSets[0]?.prescribedReps} Reps
                                </span>
                                <span className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-zinc-300 font-mono text-[11px] flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#f97316]" />
                                  {ex.restSeconds}s Rest
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-400">
                        Rest and active regeneration day. Prioritize hydration, walking, and mobility.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Today's Prescribed Session Card */}
              {todayWorkout && (
                todayWorkout.isRestDay ? (
                  /* REST DAY VIEW */
                  <div className="bg-gradient-to-br from-[#16161f] via-[#121217] to-zinc-950 rounded-3xl p-6 sm:p-8 border border-white/15 shadow-2xl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300 bg-white/10 px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1.5">
                        <Coffee className="w-3 h-3 text-amber-400" />
                        <span>Scheduled Rest Day</span>
                      </span>
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight text-white mb-2 font-display">
                      Rest Day
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed mb-4">
                      Active recovery, hydration, and central nervous system regeneration. No lifting session prescribed for today.
                    </p>
                    {todayWorkout.trainerNotes && (
                      <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 text-xs text-zinc-300 max-w-xl">
                        <strong className="text-[#f97316]">Trainer Rest Guidance:</strong> {todayWorkout.trainerNotes}
                      </div>
                    )}
                  </div>
                ) : (
                  /* ACTIVE WORKOUT SESSION VIEW */
                  <div className="bg-gradient-to-br from-[#16161f] via-[#121217] to-zinc-950 rounded-3xl p-6 sm:p-8 border border-white/15 shadow-2xl">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex-1 space-y-3">
                        {/* Badges Row */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full border border-[#f97316]/25">
                            Prescribed Session For Today
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>{todayWorkout.status}</span>
                            <span className="text-amber-300 font-mono font-bold">({todayWorkout.progressPercent}%)</span>
                          </span>
                        </div>

                        {/* Workout Title */}
                        <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white leading-tight font-display">
                          {todayWorkout.title}
                        </h3>

                        {/* Structured Exercise Chips Ribbon */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                            <Dumbbell className="w-3.5 h-3.5 text-[#f97316]" />
                            <span>{todayWorkout.exercises.length} Prescribed Movements:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {todayWorkout.exercises.slice(0, 3).map((e) => (
                              <span
                                key={e.id}
                                className="text-[11px] font-medium text-zinc-200 bg-zinc-950/80 border border-white/10 px-2.5 py-1 rounded-lg"
                              >
                                {e.name}
                              </span>
                            ))}
                            {todayWorkout.exercises.length > 3 && (
                              <span className="text-[11px] font-mono font-bold text-[#f97316] bg-[#f97316]/10 border border-[#f97316]/20 px-2.5 py-1 rounded-lg">
                                +{todayWorkout.exercises.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Visual Progress Bar */}
                        <div className="max-w-md pt-1">
                          <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/10">
                            <div
                              className="h-full bg-gradient-to-r from-[#ea580c] to-[#f97316] rounded-full transition-all duration-300"
                              style={{ width: `${todayWorkout.progressPercent}%` }}
                            />
                          </div>
                        </div>

                        {/* Metadata Chips */}
                        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                          <div className="inline-flex items-center gap-1.5 bg-zinc-950/80 border border-white/10 px-3 py-1.5 rounded-xl text-zinc-300">
                            <Clock className="w-3.5 h-3.5 text-[#f97316]" />
                            <span className="font-medium">{todayWorkout.estimatedDuration}</span>
                          </div>
                          <div className="inline-flex items-center gap-1.5 bg-zinc-950/80 border border-white/10 px-3 py-1.5 rounded-xl text-zinc-300">
                            <Target className="w-3.5 h-3.5 text-[#f97316]" />
                            <span className="font-medium">{todayWorkout.difficulty}</span>
                          </div>
                          <div className="inline-flex items-center gap-1.5 bg-zinc-950/80 border border-white/10 px-3 py-1.5 rounded-xl text-zinc-300">
                            <User className="w-3.5 h-3.5 text-[#f97316]" />
                            <span className="font-mono text-zinc-300">
                              {(todayWorkout.trainerName || assignedPlan.trainerName).startsWith('Coach')
                                ? (todayWorkout.trainerName || assignedPlan.trainerName)
                                : `Coach ${todayWorkout.trainerName || assignedPlan.trainerName}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Primary CTA */}
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenWorkout(todayWorkout.id)}
                          className="w-full sm:w-auto py-4 px-8 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-[#f97316]/25 hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <span>Launch &amp; Log Sets</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: WORKOUT HISTORY
         ========================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
            <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mb-1 font-display">
              Logged Training Sessions
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 mb-6">
              Verified sets, reps, and tonnage recorded during workout executions.
            </p>

            {workoutHistory.length === 0 ? (
              <p className="text-xs text-zinc-400 py-8 text-center bg-zinc-950/50 rounded-2xl border border-white/5">
                No completed workout sessions recorded yet. Completed workouts will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {workoutHistory.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-4 rounded-2xl bg-zinc-950/70 border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-sm font-black text-white uppercase tracking-tight">{sess.name}</span>
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{sess.status}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-300">
                        <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/5 font-mono">{sess.date}</span>
                        <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/5 font-mono">{sess.duration}</span>
                        <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/5 font-medium">{sess.exercisesCount} Exercises Logged</span>
                        <span className="px-2.5 py-1 rounded-lg bg-[#f97316]/10 border border-[#f97316]/20 font-mono text-[#f97316] font-bold">{sess.tonnage}</span>
                        {sess.trainerName && (
                          <span className="text-zinc-400 font-mono">
                            {sess.trainerName.startsWith('Coach') ? sess.trainerName : `Coach ${sess.trainerName}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="text-[11px] text-zinc-400 self-start sm:self-auto font-mono bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
                      Archived Log
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: GOALS & PROGRESS
         ========================================================================= */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          {/* Target Goals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-2">
                  Compound Strength Goal
                </span>
                <h4 className="text-lg font-black uppercase text-white mb-1 font-display">Bench Press 225 lbs</h4>
                <p className="text-xs text-zinc-300 mb-4">Target: 3 unbroken reps with pauses.</p>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Status</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Achieved (Oct 24)
                </span>
              </div>
            </div>

            <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-2">
                  Composition Goal
                </span>
                <h4 className="text-lg font-black uppercase text-white mb-1 font-display">Body Mass Recomposition</h4>
                <p className="text-xs text-zinc-300 mb-4">Lean mass gain with steady visceral fat reduction.</p>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Progress</span>
                <span className="text-[#f97316] font-mono font-bold">+4.5 lbs Lean Mass</span>
              </div>
            </div>

            <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-xl flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-2">
                  Consistency Goal
                </span>
                <h4 className="text-lg font-black uppercase text-white mb-1 font-display">5-Day Training Split</h4>
                <p className="text-xs text-zinc-300 mb-4">Adherence to weekly prescribed sessions.</p>
              </div>
              <div className="p-3 rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-between text-xs">
                <span className="text-zinc-400">Monthly Adherence</span>
                <span className="text-emerald-400 font-mono font-bold">92% On-Track</span>
              </div>
            </div>
          </div>

          {/* Strength Progression Visual Chart */}
          <div className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
                  Overload Metrics
                </span>
                <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-display">
                  Trap Bar Deadlift 1RM Progression (lbs)
                </h3>
              </div>
              <span className="text-xs text-zinc-300 font-mono">
                From 315 lbs → <strong className="text-emerald-400 font-bold">405 lbs (+90 lbs)</strong>
              </span>
            </div>

            {/* SVG Visual Progression Line Graph */}
            <div className="w-full h-48 sm:h-56 relative bg-zinc-950/80 rounded-2xl p-4 border border-white/5 flex items-end justify-between">
              {[
                { month: 'May', weight: 315, heightPct: 40 },
                { month: 'Jun', weight: 335, heightPct: 50 },
                { month: 'Jul', weight: 350, heightPct: 60 },
                { month: 'Aug', weight: 365, heightPct: 70 },
                { month: 'Sep', weight: 385, heightPct: 82 },
                { month: 'Oct', weight: 405, heightPct: 95 },
              ].map((pt, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                  <span className="text-[11px] font-mono font-bold text-zinc-300 group-hover:text-[#f97316] transition-colors">
                    {pt.weight}
                  </span>
                  <div className="w-8 sm:w-12 bg-zinc-900 rounded-t-xl overflow-hidden h-32 flex items-end">
                    <div
                      className="w-full bg-gradient-to-t from-[#ea580c] to-[#f97316] rounded-t-xl group-hover:brightness-125 transition-all duration-300"
                      style={{ height: `${pt.heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold uppercase text-zinc-400">{pt.month}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-400 mt-3 text-center">
              *All 1RM progression data verified by FitClub coaching staff during monthly biomechanical review.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};