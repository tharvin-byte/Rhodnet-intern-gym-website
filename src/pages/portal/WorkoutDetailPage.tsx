import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  MessageSquare,
  Check,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { Workout } from '../../types/portal';
import { portalDataService } from '../../services/portalDataService';

interface WorkoutDetailPageProps {
  workoutId: string;
  onBackToFitness: () => void;
  onCompleteSuccess: () => void;
}

export const WorkoutDetailPage: React.FC<WorkoutDetailPageProps> = ({
  workoutId,
  onBackToFitness,
  onCompleteSuccess,
}) => {
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [activeExerciseIndex, setActiveExerciseIndex] = useState(0);

  // Rest Timer State
  const [restSecondsRemaining, setRestSecondsRemaining] = useState<number>(90);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [initialRestDuration, setInitialRestDuration] = useState<number>(90);

  // Finish Workout Modal
  const [isFinishModalOpen, setIsFinishModalOpen] = useState<boolean>(false);
  const [memberNotes, setMemberNotes] = useState<string>('');

  useEffect(() => {
    const syncWorkout = () => {
      const loaded = portalDataService.getWorkoutById(workoutId) || portalDataService.getTodayWorkout();
      if (loaded) {
        setWorkout(loaded);
        if (loaded.exercises && loaded.exercises[0]) {
          setRestSecondsRemaining((prev) => (prev === 90 ? loaded.exercises[0].restSeconds : prev));
          setInitialRestDuration(loaded.exercises[0].restSeconds);
        }
      }
    };
    syncWorkout();
    const unsub = portalDataService.subscribe(syncWorkout);
    return () => unsub();
  }, [workoutId]);

  // Timer Interval
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isTimerRunning && restSecondsRemaining > 0) {
      interval = setInterval(() => {
        setRestSecondsRemaining((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, restSecondsRemaining]);

  const handleStartTimer = (seconds?: number) => {
    if (seconds) {
      setRestSecondsRemaining(seconds);
      setInitialRestDuration(seconds);
    }
    setIsTimerRunning(true);
  };

  const handlePauseTimer = () => {
    setIsTimerRunning(false);
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    setRestSecondsRemaining(initialRestDuration);
  };

  const handleToggleSetComplete = (exIdx: number, setIdx: number) => {
    if (!workout) return;
    const updated = { ...workout };
    const set = updated.exercises[exIdx].prescribedSets[setIdx];
    set.completed = !set.completed;

    if (set.completed && !set.loggedReps) {
      set.loggedReps = parseInt(set.prescribedReps, 10) || 10;
      const numWeight = parseInt(set.prescribedWeight.replace(/[^0-9]/g, ''), 10);
      set.loggedWeight = numWeight || 135;
    }

    // Auto trigger rest timer if set marked completed
    if (set.completed) {
      handleStartTimer(updated.exercises[exIdx].restSeconds);
    }

    // Recalculate progress
    let totalSets = 0;
    let completedSets = 0;
    updated.exercises.forEach(ex => {
      ex.prescribedSets.forEach(s => {
        totalSets++;
        if (s.completed) completedSets++;
      });
    });

    const pct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    updated.progressPercent = pct;
    // Keep status as 'In Progress' until the athlete explicitly clicks Finish Session
    updated.status = pct > 0 ? 'In Progress' : 'Not Started';

    setWorkout({ ...updated });
    portalDataService.updateWorkout(updated);
  };

  const handleUpdateSetField = (exIdx: number, setIdx: number, field: 'loggedReps' | 'loggedWeight', val: number) => {
    if (!workout) return;
    const updated = { ...workout };
    const set = updated.exercises[exIdx].prescribedSets[setIdx];
    set[field] = val;
    setWorkout({ ...updated });
    portalDataService.updateWorkout(updated);
  };

  const handleConfirmFinish = () => {
    if (!workout) return;
    const completed = portalDataService.completeWorkout({
      durationMinutes: 52,
      memberNotes,
    });
    setWorkout(completed);
    setIsFinishModalOpen(false);
    onCompleteSuccess();
  };

  if (!workout) {
    return (
      <div className="py-20 text-center text-zinc-400">
        Loading workout session details...
      </div>
    );
  }

  // Calculate totals
  let totalSets = 0;
  let completedSets = 0;
  let totalRepsCount = 0;
  workout.exercises.forEach(ex => {
    ex.prescribedSets.forEach(s => {
      totalSets++;
      if (s.completed) {
        completedSets++;
        totalRepsCount += s.loggedReps || parseInt(s.prescribedReps, 10) || 0;
      }
    });
  });

  const activeEx = workout.exercises[activeExerciseIndex] || workout.exercises[0];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* =========================================================================
          TOP NAVIGATION & HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/5">
        <button
          type="button"
          onClick={onBackToFitness}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold text-zinc-400 hover:text-white transition-colors cursor-pointer px-3.5 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to My Fitness</span>
        </button>

        <div className="flex items-center gap-3">
          <span className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border ${
            workout.status === 'Completed'
              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              : 'text-amber-400 bg-amber-500/10 border-amber-500/30'
          }`}>
            {workout.status}
          </span>
          <button
            type="button"
            disabled={workout.status === 'Completed'}
            onClick={() => setIsFinishModalOpen(true)}
            className={`py-2 px-4 rounded-xl font-black text-xs uppercase tracking-wider transition-all border flex items-center gap-1.5 ${
              workout.status === 'Completed'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 cursor-default'
                : 'bg-white/10 hover:bg-[#f97316] text-white hover:text-black cursor-pointer border-white/10 hover:border-transparent'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{workout.status === 'Completed' ? 'Session Completed' : 'Finish Session'}</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          WORKOUT OVERVIEW STRIP
         ========================================================================= */}
      <div className="bg-[#121217] rounded-3xl p-6 sm:p-7 border border-white/10 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block mb-1">
              Active Workout Execution
            </span>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
              {workout.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <span className="px-3 py-1 rounded-xl bg-zinc-950 border border-white/5 font-medium">
              Target: <strong className="text-white">{workout.targetArea}</strong>
            </span>
            <span className="px-3 py-1 rounded-xl bg-zinc-950 border border-white/5 font-medium">
              Est. <strong className="text-white">{workout.estimatedDuration}</strong>
            </span>
            <span className="px-3 py-1 rounded-xl bg-zinc-950 border border-white/5 font-medium">
              Level: <strong className="text-white">{workout.difficulty}</strong>
            </span>
          </div>
        </div>

        {/* Live Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-zinc-300 mb-2">
            <span>Session Progress: {completedSets} of {totalSets} Sets Logged</span>
            <span className="font-mono text-[#f97316]">{workout.progressPercent}%</span>
          </div>
          <div className="h-2.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#ea580c] to-[#f97316] rounded-full transition-all duration-300"
              style={{ width: `${workout.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          TWO-COLUMN WORKOUT WORKSPACE
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Ordered Exercise Cards (approx 68% / 8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {workout.exercises.map((ex, exIdx) => {
            const isSelected = activeExerciseIndex === exIdx;
            const exCompletedSets = ex.prescribedSets.filter(s => s.completed).length;
            const isExDone = exCompletedSets === ex.prescribedSets.length;

            return (
              <div
                key={ex.id}
                onClick={() => setActiveExerciseIndex(exIdx)}
                className={`bg-[#121217] rounded-3xl p-5 sm:p-6 border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#f97316] shadow-xl shadow-[#f97316]/10'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                {/* Exercise Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-zinc-800 text-[#f97316] font-black text-sm flex items-center justify-center shrink-0">
                      {exIdx + 1}
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black uppercase text-white">
                        {ex.name}
                      </h3>
                      <span className="text-xs text-zinc-400">
                        Primary: {ex.targetMuscle} • Rest: {ex.restSeconds}s
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isExDone ? (
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Exercise Completed
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-zinc-400">
                        {exCompletedSets}/{ex.prescribedSets.length} Sets
                      </span>
                    )}
                  </div>
                </div>

                {/* Form & Biomechanical Cues */}
                <div className="bg-zinc-950/70 p-3.5 rounded-2xl border border-white/5 mb-5 space-y-1.5">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    <strong className="text-[#f97316]">Execution Cue:</strong> {ex.instructions}
                  </p>
                  {ex.trainerNotes && (
                    <p className="text-xs text-amber-300/90 leading-relaxed pt-1.5 border-t border-white/5">
                      <strong className="text-amber-400">Coach Focus:</strong> {ex.trainerNotes}
                    </p>
                  )}
                </div>

                {/* Interactive Sets Table */}
                <div className="space-y-2.5 overflow-x-auto">
                  <div className="min-w-[360px]">
                    <div className="grid grid-cols-12 gap-2 text-[11px] font-black uppercase tracking-wider text-zinc-400 px-2 pb-1.5">
                      <span className="col-span-2">Set</span>
                      <span className="col-span-3">Prescribed</span>
                      <span className="col-span-3">Actual Lbs</span>
                      <span className="col-span-2">Reps</span>
                      <span className="col-span-2 text-right">Log</span>
                    </div>

                    {ex.prescribedSets.map((s, setIdx) => (
                      <div
                        key={s.setNumber}
                        className={`grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl border transition-all mb-2 ${
                          s.completed
                            ? 'bg-emerald-950/20 border-emerald-500/30 text-white shadow-sm'
                            : 'bg-zinc-950/70 border-white/10 text-zinc-300'
                        }`}
                      >
                        <div className="col-span-2 font-mono font-bold text-xs text-zinc-300 flex items-center gap-1">
                          <span className="w-5 h-5 rounded-md bg-zinc-800 flex items-center justify-center text-[10px] text-[#f97316]">
                            {s.setNumber}
                          </span>
                        </div>

                        <div className="col-span-3 text-xs font-mono text-zinc-300 font-medium">
                          <span>{s.prescribedWeight} × {s.prescribedReps}</span>
                        </div>

                        {/* Actual Weight Input */}
                        <div className="col-span-3">
                          <input
                            type="number"
                            aria-label={`Set ${s.setNumber} actual weight in pounds`}
                            value={s.loggedWeight || ''}
                            placeholder={s.prescribedWeight.replace(/[^0-9]/g, '') || '135'}
                            onChange={(e) => handleUpdateSetField(exIdx, setIdx, 'loggedWeight', parseInt(e.target.value, 10) || 0)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-zinc-900 border border-white/10 text-white text-xs font-mono outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]"
                          />
                        </div>

                        {/* Actual Reps Input */}
                        <div className="col-span-2">
                          <input
                            type="number"
                            aria-label={`Set ${s.setNumber} actual reps completed`}
                            value={s.loggedReps || ''}
                            placeholder={s.prescribedReps}
                            onChange={(e) => handleUpdateSetField(exIdx, setIdx, 'loggedReps', parseInt(e.target.value, 10) || 0)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-zinc-900 border border-white/10 text-white text-xs font-mono outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]"
                          />
                        </div>

                        {/* Checkbox Action */}
                        <div className="col-span-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleSetComplete(exIdx, setIdx)}
                            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-all cursor-pointer ${
                              s.completed
                                ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/25'
                                : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'
                            }`}
                            aria-label={`Mark set ${s.setNumber} complete`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Rest Timer & Coaching Focus (approx 32% / 4 cols) */}
        <div className="lg:col-span-4 space-y-6 sticky top-20">
          {/* Prescribed Rest Timer Widget */}
          <div className={`bg-[#121217] rounded-3xl p-6 border transition-all text-center ${
            isTimerRunning
              ? 'border-[#f97316]/50 shadow-2xl shadow-[#f97316]/15 ring-1 ring-[#f97316]/30'
              : 'border-white/10 shadow-xl'
          }`}>
            <div className="flex items-center justify-center gap-1.5 mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] bg-[#f97316]/10 px-3 py-1 rounded-full border border-[#f97316]/20 inline-flex items-center gap-1.5">
                {isTimerRunning && <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-ping" />}
                <span>{isTimerRunning ? 'Recovery Interval In Progress' : 'Recovery Rest Timer'}</span>
              </span>
            </div>

            {/* Countdown Digits */}
            <div className="text-5xl sm:text-6xl font-black font-mono tracking-tighter text-white my-3">
              {Math.floor(restSecondsRemaining / 60)}:
              {(restSecondsRemaining % 60).toString().padStart(2, '0')}
            </div>

            <p className="text-xs text-zinc-300 mb-5">
              Prescribed rest: <span className="text-white font-bold">{activeEx.restSeconds} seconds</span> between compound sets.
            </p>

            {/* Timer Controls */}
            <div className="flex items-center justify-center gap-2 mb-4">
              {isTimerRunning ? (
                <button
                  type="button"
                  onClick={handlePauseTimer}
                  className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartTimer()}
                  className="py-2.5 px-5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-[#f97316]/20"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Rest</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleResetTimer}
                className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Reset Timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setRestSecondsRemaining(prev => prev + 30)}
                className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-mono font-bold text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                +30s
              </button>
            </div>
          </div>

          {/* Biomechanical Cues Summary */}
          <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white mb-3">
              <MessageSquare className="w-3.5 h-3.5 text-[#f97316]" />
              <span>
                {(workout.trainerName || 'Marcus').startsWith('Coach')
                  ? `${workout.trainerName}'s Direct Cues`
                  : `Coach ${workout.trainerName || 'Marcus'}'s Direct Cues`}
              </span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed mb-4">
              &ldquo;{workout.trainerNotes || activeEx?.trainerNotes || activeEx?.instructions || 'Maintain controlled tempo, full range of motion, and steady breathing across every working set.'}&rdquo;
            </p>
            <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
              <span>Biometric Load Sync</span>
              <span className="text-emerald-400 font-semibold">Connected</span>
            </div>
          </div>

          {/* Bottom Action: Finish Workout Trigger */}
          <button
            type="button"
            disabled={workout.status === 'Completed'}
            onClick={() => setIsFinishModalOpen(true)}
            className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all border flex items-center justify-center gap-2 shadow-lg ${
              workout.status === 'Completed'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 cursor-default'
                : 'bg-white/10 hover:bg-[#f97316] text-white hover:text-black cursor-pointer border-white/10 hover:border-transparent'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {workout.status === 'Completed'
                ? 'Workout Completed & Logged'
                : 'Finish Workout & Save Metrics'}
            </span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          FINISH WORKOUT CONFIRMATION MODAL
         ========================================================================= */}
      <AnimatePresence>
        {isFinishModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-6 sm:p-8 border border-white/15 max-w-md w-full relative shadow-2xl"
            >
              <button
                onClick={() => setIsFinishModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30 mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-white mb-1">
                  Complete Session
                </h3>
                <p className="text-xs text-zinc-400">
                  Save your logged sets and push metrics to your workout history.
                </p>
              </div>

              {/* Logged Metrics Summary */}
              <div className="grid grid-cols-2 gap-3 mb-6 text-xs">
                <div className="p-3 rounded-2xl bg-zinc-950 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Sets Completed</span>
                  <span className="font-mono font-bold text-white text-sm">
                    {completedSets} of {totalSets}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-950 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Total Reps</span>
                  <span className="font-mono font-bold text-white text-sm">{totalRepsCount} Reps</span>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-950 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Duration</span>
                  <span className="font-mono font-bold text-white text-sm">52 Mins</span>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-950 border border-white/5">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 block">Completion</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    {workout.progressPercent}%
                  </span>
                </div>
              </div>

              {/* Optional Athlete Notes */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                  Member Session Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={memberNotes}
                  onChange={(e) => setMemberNotes(e.target.value)}
                  placeholder="e.g. Felt solid on bench press, slight shoulder fatigue on last set of dips."
                  className="w-full p-3 bg-zinc-950/80 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-600 outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsFinishModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFinish}
                  className="flex-1 py-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider transition-colors shadow-lg shadow-[#f97316]/25"
                >
                  Save &amp; Finish
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};