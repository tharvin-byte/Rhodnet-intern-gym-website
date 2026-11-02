import React, { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Dumbbell,
  Bookmark,
  Send,
  Activity,
} from 'lucide-react';
import type { TrainerAssignedWorkoutPlan } from '../../../types/portal';

interface WorkoutPlanPreviewProps {
  plan: TrainerAssignedWorkoutPlan;
  onBackToEditor: () => void;
  onSaveAsDraft: () => void;
  onPublish: () => void;
}

export const WorkoutPlanPreview: React.FC<WorkoutPlanPreviewProps> = ({
  plan,
  onBackToEditor,
  onSaveAsDraft,
  onPublish,
}) => {
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(
    plan.days[0]?.dayNumber || 1
  );

  const selectedDay = plan.days.find(d => d.dayNumber === selectedDayNumber) || plan.days[0];
  const trainingDaysCount = plan.days.filter(d => !d.isRestDay).length;
  const restDaysCount = plan.days.filter(d => d.isRestDay).length;
  const totalExercises = plan.days.reduce((acc, d) => acc + (d.exercises ? d.exercises.length : 0), 0);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Bar with Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl sticky top-4 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToEditor}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Editor</span>
          </button>
          <div className="hidden sm:block w-[1px] h-6 bg-white/10" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-[#f97316] tracking-wider">
                Full Plan High-Fidelity Preview
              </span>
              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-white/10 text-zinc-300">
                {plan.status} Mode
              </span>
            </div>
            <h1 className="text-xl font-black text-white font-teko uppercase truncate max-w-md">
              {plan.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={onSaveAsDraft}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-zinc-400" />
            <span>Save as Draft</span>
          </button>
          <button
            onClick={onPublish}
            className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#f97316]/20 transition-all hover:scale-[1.02]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish Plan</span>
          </button>
        </div>
      </div>

      {/* Program High-Level Summary Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20">
                {plan.fitnessGoal || 'Strength & Hypertrophy'}
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase bg-white/10 text-zinc-300">
                Difficulty: {plan.difficulty || 'Intermediate'}
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase bg-white/10 text-zinc-300">
                Split: {plan.weeklySplitName || `${plan.days.length}-Day Split`}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white font-teko uppercase">
              {plan.name}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {plan.description}
            </p>
            {plan.coachingObjective && (
              <p className="text-xs text-zinc-400 pt-1">
                <strong className="text-zinc-200">Coaching Objective:</strong> {plan.coachingObjective}
              </p>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-black/40 p-4 rounded-2xl border border-white/5 text-center shrink-0">
            <div className="p-2">
              <span className="text-[10px] font-bold uppercase text-zinc-500 block">Duration</span>
              <span className="text-xl font-black text-white">{plan.durationWeeks} Weeks</span>
            </div>
            <div className="p-2">
              <span className="text-[10px] font-bold uppercase text-zinc-500 block">Training Days</span>
              <span className="text-xl font-black text-[#f97316]">{trainingDaysCount} / wk</span>
            </div>
            <div className="p-2">
              <span className="text-[10px] font-bold uppercase text-zinc-500 block">Rest Days</span>
              <span className="text-xl font-black text-zinc-400">{restDaysCount} / wk</span>
            </div>
            <div className="p-2">
              <span className="text-[10px] font-bold uppercase text-zinc-500 block">Exercises</span>
              <span className="text-xl font-black text-white">{totalExercises}</span>
            </div>
          </div>
        </div>

        {/* Progression Phases if defined */}
        {plan.phases && plan.phases.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-black uppercase text-zinc-400 tracking-wider">
              Mesocycle Progression Phases
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {plan.phases.map((ph, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-white">{ph.name}</span>
                    <span className="text-[#f97316] font-mono">{ph.weeksRange}</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-relaxed">{ph.focus}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Training Split Navigation Tabs */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {plan.days.map((day) => {
            const isSelected = selectedDay.dayNumber === day.dayNumber;
            return (
              <button
                key={day.dayNumber}
                onClick={() => setSelectedDayNumber(day.dayNumber)}
                className={`p-3.5 rounded-2xl border text-left transition-all min-w-[160px] cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#1c1c24] border-[#f97316] shadow-xl shadow-[#f97316]/10'
                    : 'bg-[#121217] border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-black uppercase ${isSelected ? 'text-[#f97316]' : 'text-zinc-400'}`}>
                    {day.dayLabel} {day.dayOfWeek ? `• ${day.dayOfWeek}` : ''}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                    day.isRestDay ? 'bg-zinc-800 text-zinc-400' : 'bg-emerald-500/10 text-emerald-400'
                  }`}>
                    {day.isRestDay ? (day.recoveryType || 'Rest') : `${day.exercises.length} Ex`}
                  </span>
                </div>
                <h4 className="font-bold text-xs text-white truncate">{day.sessionTitle}</h4>
                <span className="text-[10px] text-zinc-500 mt-0.5 block">{day.estimatedDuration}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Full Exercise Prescriptions */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-[#f97316]">
                  {selectedDay.dayLabel} {selectedDay.dayOfWeek ? `(${selectedDay.dayOfWeek})` : ''}
                </span>
                <span className="text-zinc-500">•</span>
                <span className="text-xs text-zinc-400">{selectedDay.category}</span>
                <span className="text-zinc-500">•</span>
                <span className="text-xs text-zinc-400">{selectedDay.targetArea}</span>
              </div>
              <h3 className="text-2xl font-black text-white font-teko uppercase mt-1">
                {selectedDay.sessionTitle}
              </h3>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-white/5 text-zinc-300 font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-500" />
                <span>{selectedDay.estimatedDuration}</span>
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-white/5 text-zinc-300 font-bold flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-[#f97316]" />
                <span>{selectedDay.exercises.length} Prescribed Movements</span>
              </span>
            </div>
          </div>

          {selectedDay.trainerDayNotes && (
            <div className="p-4 rounded-2xl bg-[#f97316]/5 border border-[#f97316]/15 text-xs text-zinc-300">
              <strong className="text-[#f97316] font-bold block mb-0.5">Trainer Day Coaching Cues:</strong>
              {selectedDay.trainerDayNotes}
            </div>
          )}

          {selectedDay.isRestDay ? (
            <div className="p-12 text-center rounded-2xl bg-zinc-950/40 border border-dashed border-white/10 space-y-2">
              <Activity className="w-10 h-10 mx-auto text-[#f97316] opacity-40 mb-2" />
              <h4 className="text-base font-bold text-white">
                {selectedDay.recoveryType === 'Active Recovery' ? 'Active Recovery & Tissue Regeneration' : 'Full Scheduled Rest Day'}
              </h4>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                {selectedDay.recoveryType === 'Active Recovery'
                  ? 'Light zone-1 cardiovascular flush, foam rolling, dynamic hip openers and joint decompressive protocols.'
                  : 'Complete physiological nervous system rest. Prioritize sleep hygiene, hydration, and nutritional recovery.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedDay.exercises.map((ex, exIdx) => (
                <div
                  key={ex.id || exIdx}
                  className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={ex.thumbnail}
                        alt={ex.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-1 ring-white/10 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="w-6 h-6 rounded-full bg-[#f97316] text-black font-black text-xs flex items-center justify-center shrink-0">
                            {ex.order || exIdx + 1}
                          </span>
                          <h4 className="text-lg font-black text-white font-teko uppercase tracking-wide">
                            {ex.name}
                          </h4>
                          {ex.equipment && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-white/10 text-zinc-300">
                              {ex.equipment}
                            </span>
                          )}
                          {ex.supersetGroup && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              {ex.supersetGroup}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#f97316] font-semibold">
                          Target Muscle: {ex.targetMuscle}
                        </p>

                        <div className="flex items-center gap-4 text-[11px] text-zinc-400 pt-0.5">
                          <span>Prescribed Sets: <strong className="text-white">{ex.prescribedSets.length}</strong></span>
                          <span>•</span>
                          <span>Rest Interval: <strong className="text-white">{ex.restSeconds} Seconds</strong></span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Individual Set Prescription Table */}
                  <div className="overflow-x-auto rounded-xl border border-white/5 bg-black/40">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[10px] uppercase font-bold text-zinc-400 bg-white/5 border-b border-white/5">
                        <tr>
                          <th className="py-2.5 px-3">Set</th>
                          <th className="py-2.5 px-3">Target Weight</th>
                          <th className="py-2.5 px-3">Prescribed Reps</th>
                          <th className="py-2.5 px-3">Target Intensity (RPE / RIR)</th>
                          <th className="py-2.5 px-3">Tempo</th>
                          <th className="py-2.5 px-3 text-right">Rest</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                        {ex.prescribedSets.map((set) => (
                          <tr key={set.setNumber} className="hover:bg-white/5">
                            <td className="py-2 px-3 font-bold text-white">Set {set.setNumber}</td>
                            <td className="py-2 px-3 text-[#f97316] font-bold">{set.prescribedWeight}</td>
                            <td className="py-2 px-3 text-white font-bold">{set.prescribedReps} Reps</td>
                            <td className="py-2 px-3 text-zinc-300">{set.targetRpe || set.rir || 'RPE 8'}</td>
                            <td className="py-2 px-3 text-zinc-400">{set.tempo || '2-0-1-0'}</td>
                            <td className="py-2 px-3 text-right text-zinc-400">{set.restSeconds || ex.restSeconds}s</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Biomechanical Instructions & Cues */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                    {ex.instructions && (
                      <div className="p-3 rounded-xl bg-black/30 border border-white/5 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                          Client Execution Instructions:
                        </span>
                        <p className="text-zinc-300 leading-relaxed text-[11px]">{ex.instructions}</p>
                      </div>
                    )}
                    {ex.trainerNotes && (
                      <div className="p-3 rounded-xl bg-[#f97316]/5 border border-[#f97316]/10 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-[#f97316] block">
                          Trainer Coaching Cues:
                        </span>
                        <p className="text-zinc-300 leading-relaxed text-[11px]">{ex.trainerNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
