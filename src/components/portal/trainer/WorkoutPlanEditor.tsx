import React, { useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Eye,
  Bookmark,
  Send,
  Dumbbell,
  Activity,
  UserCheck,
} from 'lucide-react';
import type { User as AuthUser } from '../../../types/auth';
import type {
  TrainerAssignedWorkoutPlan,
  TrainerClientRecord,
  PlanDaySession,
  PrescribedExercise,
  PrescribedExerciseSet,
  ProgramPhase,
} from '../../../types/portal';
import { ExerciseLibraryModal } from './ExerciseLibraryModal';
import { toast } from 'sonner';

interface WorkoutPlanEditorProps {
  initialPlan?: TrainerAssignedWorkoutPlan | null;
  currentUser: AuthUser;
  clients: TrainerClientRecord[];
  onBack: () => void;
  onPreview: (plan: TrainerAssignedWorkoutPlan) => void;
  onSave: (plan: TrainerAssignedWorkoutPlan, asDraft: boolean) => void;
}

const FITNESS_GOALS = [
  'Muscle Gain',
  'Fat Loss',
  'Strength Development',
  'Endurance',
  'General Fitness',
  'Mobility and Recovery',
  'Athletic Performance',
];

const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Core',
  'Full Body',
];

const DEFAULT_DAYS: PlanDaySession[] = [
  {
    dayNumber: 1,
    dayLabel: 'Day 1',
    dayOfWeek: 'Monday',
    isRestDay: false,
    sessionTitle: 'Upper Body Power & Core Stabilization',
    category: 'Strength & Hypertrophy',
    targetArea: 'Chest, Back & Core',
    estimatedDuration: '55 Mins',
    difficulty: 'Intermediate',
    trainerDayNotes: 'Strict 3-second eccentric tempo on main press.',
    exercises: [
      {
        id: 'ex-bench-01',
        order: 1,
        name: 'Barbell Flat Bench Press',
        targetMuscle: 'Pectoralis Major & Anterior Deltoid',
        equipment: 'Barbell',
        thumbnail: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=600&q=80',
        instructions: 'Retract scapulae, touch sternum softly, explode upwards.',
        trainerNotes: 'Touch chest softly; do not bounce the bar off sternum.',
        restSeconds: 90,
        prescribedSets: [
          { setNumber: 1, prescribedReps: '10', prescribedWeight: '135 lbs', targetRpe: 'RPE 7.5', tempo: '3-0-1-0' },
          { setNumber: 2, prescribedReps: '8', prescribedWeight: '155 lbs', targetRpe: 'RPE 8', tempo: '3-0-1-0' },
          { setNumber: 3, prescribedReps: '6', prescribedWeight: '175 lbs', targetRpe: 'RPE 8.5', tempo: '3-0-1-0' },
        ],
      },
    ],
  },
  {
    dayNumber: 2,
    dayLabel: 'Day 2',
    dayOfWeek: 'Tuesday',
    isRestDay: false,
    sessionTitle: 'Lower Body Quad & Posterior Kinetic Chain',
    category: 'Strength & Hypertrophy',
    targetArea: 'Quadriceps, Hamstrings, Glutes',
    estimatedDuration: '60 Mins',
    difficulty: 'Intermediate',
    trainerDayNotes: 'Maintain neutral spine throughout squat sets.',
    exercises: [
      {
        id: 'ex-squat-01',
        order: 1,
        name: 'Barbell Back Squat',
        targetMuscle: 'Quadriceps & Gluteus Maximus',
        equipment: 'Barbell',
        thumbnail: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=600&q=80',
        instructions: 'Drive knees out, maintain 3-point foot tripod.',
        trainerNotes: 'Maintain intra-abdominal brace.',
        restSeconds: 120,
        prescribedSets: [
          { setNumber: 1, prescribedReps: '8', prescribedWeight: '225 lbs', targetRpe: 'RPE 8', tempo: '3-1-1-0' },
          { setNumber: 2, prescribedReps: '8', prescribedWeight: '245 lbs', targetRpe: 'RPE 8.5', tempo: '3-1-1-0' },
          { setNumber: 3, prescribedReps: '6', prescribedWeight: '265 lbs', targetRpe: 'RPE 9', tempo: '3-1-1-0' },
        ],
      },
    ],
  },
  {
    dayNumber: 3,
    dayLabel: 'Day 3',
    dayOfWeek: 'Wednesday',
    isRestDay: true,
    recoveryType: 'Active Recovery',
    sessionTitle: 'Scheduled Active Recovery & Mobility',
    category: 'Recovery',
    targetArea: 'Systemic Regeneration',
    estimatedDuration: '0 Mins',
    difficulty: 'Beginner',
    trainerDayNotes: 'Light walking and foam rolling. No heavy axial loading.',
    exercises: [],
  },
];

export const WorkoutPlanEditor: React.FC<WorkoutPlanEditorProps> = ({
  initialPlan,
  currentUser,
  clients,
  onBack,
  onPreview,
  onSave,
}) => {
  // Assignment Target State ('' = Reusable Template Library)
  const [assignedClientId, setAssignedClientId] = useState<string>(
    initialPlan?.clientUserId || ''
  );
  const [startDate, setStartDate] = useState<string>(
    initialPlan?.startDate || new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(
    initialPlan?.endDate ||
      new Date(Date.now() + (initialPlan?.durationWeeks || 8) * 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]
  );

  const selectedClient = clients.find((c) => c.id === assignedClientId) || null;

  // Plan Metadata State
  const [name, setName] = useState(initialPlan?.name || 'New Mesocycle Training Program');
  const [description, setDescription] = useState(
    initialPlan?.description ||
      'Custom periodized training block designed to maximize strength adaptation, progressive tension overload, and biomechanical health.'
  );
  const [coachingObjective, setCoachingObjective] = useState(
    initialPlan?.coachingObjective ||
      'Stimulate targeted myofibrillar hypertrophy while optimizing joint recovery and movement competency.'
  );
  const [fitnessGoal, setFitnessGoal] = useState(initialPlan?.fitnessGoal || 'Strength Development');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    initialPlan?.difficulty || 'Intermediate'
  );
  const [durationWeeks, setDurationWeeks] = useState(initialPlan?.durationWeeks || 8);
  const [weeklySplitName, setWeeklySplitName] = useState(
    initialPlan?.weeklySplitName || '4-Day Strength & Hypertrophy Split'
  );
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>(
    initialPlan?.targetMuscleGroups || ['Chest', 'Back', 'Quadriceps', 'Hamstrings', 'Core']
  );

  // Split Days State
  const [days, setDays] = useState<PlanDaySession[]>(
    initialPlan?.days && initialPlan.days.length > 0 ? [...initialPlan.days] : DEFAULT_DAYS
  );

  // Active Day index for focused editing
  const [activeDayIdx, setActiveDayIdx] = useState(0);

  // Exercise Library Modal State
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [targetDayIndexForLibrary, setTargetDayIndexForLibrary] = useState<number>(0);

  // Progression phases
  const [enablePhases, setEnablePhases] = useState(Boolean(initialPlan?.phases && initialPlan.phases.length > 0));
  const [phases, setPhases] = useState<ProgramPhase[]>(
    initialPlan?.phases || [
      { name: 'Phase 1: Foundation & Acclimation', weeksRange: 'Weeks 1–2', focus: 'Movement patterning, sub-maximal volume' },
      { name: 'Phase 2: Progressive Overload', weeksRange: 'Weeks 3–5', focus: 'Load progression, mechanical tension' },
      { name: 'Phase 3: Intensification', weeksRange: 'Weeks 6–7', focus: 'High intensity sets, peak tonnage' },
      { name: 'Phase 4: Deload & Supercompensation', weeksRange: 'Week 8', focus: 'Systemic fatigue reduction, recovery' },
    ]
  );

  const toggleMuscle = (muscle: string) => {
    setSelectedMuscles((prev) =>
      prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]
    );
  };

  const buildPlanObject = (status: 'Active' | 'Draft'): TrainerAssignedWorkoutPlan => {
    const resolvedClient = clients.find((c) => c.id === assignedClientId);
    const resolvedClientUserId = resolvedClient
      ? resolvedClient.id
      : assignedClientId && initialPlan?.clientUserId === assignedClientId
      ? initialPlan.clientUserId
      : '';
    const resolvedClientName = resolvedClient
      ? resolvedClient.name
      : resolvedClientUserId
      ? initialPlan?.clientName || 'Assigned Athlete'
      : 'Template Library';
    const resolvedClientMemberNumber = resolvedClient
      ? resolvedClient.memberNumber
      : resolvedClientUserId
      ? initialPlan?.clientMemberNumber || ''
      : '';

    return {
      id: initialPlan?.id || `plan-custom-${Date.now().toString().slice(-6)}`,
      version: (initialPlan?.version || 0) + 1,
      name: name.trim(),
      description: description.trim(),
      coachingObjective: coachingObjective.trim(),
      fitnessGoal,
      difficulty,
      targetMuscleGroups: selectedMuscles,
      trainingFrequency: `${days.filter((d) => !d.isRestDay).length} Days / Week`,
      clientUserId: resolvedClientUserId,
      clientMemberNumber: resolvedClientMemberNumber,
      clientName: resolvedClientName,
      trainerId: currentUser.id,
      trainerName: currentUser.name,
      trainerTitle: 'Head Strength & Biomechanics Coach',
      durationWeeks,
      currentWeek: initialPlan?.currentWeek || 1,
      weeklySplitName: weeklySplitName.trim(),
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate:
        endDate ||
        new Date(Date.now() + durationWeeks * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: status,
      days: days.map((d) => ({
        ...d,
        exercises: d.isRestDay ? [] : d.exercises,
      })),
      phases: enablePhases ? phases : undefined,
      isTemplate: !resolvedClientUserId,
      assignedAt: initialPlan?.assignedAt || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
  };

  const handleSaveDraft = () => {
    if (!name.trim()) {
      toast.error('Plan name is required');
      return;
    }
    const plan = buildPlanObject('Draft');
    onSave(plan, true);
  };

  const handlePublish = () => {
    if (!name.trim()) {
      toast.error('Plan name is required');
      return;
    }
    if (days.filter((d) => !d.isRestDay).length === 0) {
      toast.error('Please configure at least one active training day before publishing.');
      return;
    }
    const plan = buildPlanObject('Active');
    onSave(plan, false);
  };

  const handleOpenPreview = () => {
    if (!name.trim()) {
      toast.error('Plan name is required');
      return;
    }
    const plan = buildPlanObject('Active');
    onPreview(plan);
  };

  // Day Split Handlers
  const handleAddTrainingDay = () => {
    const nextNum = days.length + 1;
    const newDay: PlanDaySession = {
      dayNumber: nextNum,
      dayLabel: `Day ${nextNum}`,
      isRestDay: false,
      sessionTitle: `Training Session ${nextNum}`,
      category: 'Strength & Hypertrophy',
      targetArea: 'Full Body Work Capacity',
      estimatedDuration: '55 Mins',
      difficulty: 'Intermediate',
      exercises: [],
    };
    setDays([...days, newDay]);
    setActiveDayIdx(days.length);
    toast.success(`Training Day ${nextNum} added to split`);
  };

  const handleAddRestDay = () => {
    const nextNum = days.length + 1;
    const newDay: PlanDaySession = {
      dayNumber: nextNum,
      dayLabel: `Day ${nextNum}`,
      isRestDay: true,
      recoveryType: 'Full Rest',
      sessionTitle: `Scheduled Rest & Recovery`,
      category: 'Recovery',
      targetArea: 'Systemic Regeneration',
      estimatedDuration: '0 Mins',
      difficulty: 'Beginner',
      trainerDayNotes: 'Complete physiological nervous system rest.',
      exercises: [],
    };
    setDays([...days, newDay]);
    setActiveDayIdx(days.length);
    toast.success(`Rest Day ${nextNum} added to split`);
  };

  const handleDuplicateDay = (dayIdx: number) => {
    const sourceDay = days[dayIdx];
    const nextNum = days.length + 1;
    const duplicated: PlanDaySession = {
      ...sourceDay,
      dayNumber: nextNum,
      dayLabel: `Day ${nextNum}`,
      sessionTitle: `${sourceDay.sessionTitle} (Copy)`,
      exercises: sourceDay.exercises.map((ex, idx) => ({
        ...ex,
        id: `ex-copy-${Date.now()}-${idx}`,
        prescribedSets: ex.prescribedSets.map((s) => ({ ...s })),
      })),
    };
    setDays([...days, duplicated]);
    setActiveDayIdx(days.length);
    toast.success(`Duplicated Day ${sourceDay.dayNumber} as Day ${nextNum}`);
  };

  const handleRemoveDay = (dayIdx: number) => {
    if (days.length <= 1) {
      toast.error('At least one day must remain in the weekly split.');
      return;
    }
    const filtered = days.filter((_, idx) => idx !== dayIdx);
    // Renumber days
    const renumbered = filtered.map((d, idx) => ({
      ...d,
      dayNumber: idx + 1,
      dayLabel: `Day ${idx + 1}`,
    }));
    setDays(renumbered);
    setActiveDayIdx(Math.max(0, dayIdx - 1));
    toast.info('Day removed from split.');
  };

  const handleMoveDay = (dayIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? dayIdx - 1 : dayIdx + 1;
    if (targetIdx < 0 || targetIdx >= days.length) return;
    const updated = [...days];
    const temp = updated[dayIdx];
    updated[dayIdx] = updated[targetIdx];
    updated[targetIdx] = temp;
    // Renumber
    const renumbered = updated.map((d, idx) => ({
      ...d,
      dayNumber: idx + 1,
      dayLabel: `Day ${idx + 1}`,
    }));
    setDays(renumbered);
    setActiveDayIdx(targetIdx);
  };

  // Exercise Handlers for Active Day
  const handleOpenLibrary = (dayIdx: number) => {
    setTargetDayIndexForLibrary(dayIdx);
    setIsLibraryOpen(true);
  };

  const handleAddExerciseFromLibrary = (exercise: PrescribedExercise) => {
    const updated = [...days];
    const targetDay = updated[targetDayIndexForLibrary];
    if (targetDay.isRestDay) {
      toast.error('Rest days cannot contain active exercise prescriptions.');
      return;
    }
    exercise.order = targetDay.exercises.length + 1;
    targetDay.exercises.push(exercise);
    setDays(updated);
    toast.success(`Added "${exercise.name}" to ${targetDay.dayLabel}`);
  };

  const handleRemoveExercise = (dayIdx: number, exIdx: number) => {
    const updated = [...days];
    updated[dayIdx].exercises = updated[dayIdx].exercises.filter((_, idx) => idx !== exIdx);
    // Reorder
    updated[dayIdx].exercises.forEach((ex, idx) => {
      ex.order = idx + 1;
    });
    setDays(updated);
  };

  const handleMoveExercise = (dayIdx: number, exIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? exIdx - 1 : exIdx + 1;
    const exList = days[dayIdx].exercises;
    if (targetIdx < 0 || targetIdx >= exList.length) return;
    const updated = [...days];
    const temp = updated[dayIdx].exercises[exIdx];
    updated[dayIdx].exercises[exIdx] = updated[dayIdx].exercises[targetIdx];
    updated[dayIdx].exercises[targetIdx] = temp;
    // Reorder
    updated[dayIdx].exercises.forEach((ex, idx) => {
      ex.order = idx + 1;
    });
    setDays(updated);
  };

  // Set-by-Set Handlers
  const handleAddSet = (dayIdx: number, exIdx: number) => {
    const updated = [...days];
    const ex = updated[dayIdx].exercises[exIdx];
    const lastSet = ex.prescribedSets[ex.prescribedSets.length - 1];
    const nextSetNumber = ex.prescribedSets.length + 1;
    const newSet: PrescribedExerciseSet = {
      setNumber: nextSetNumber,
      prescribedReps: lastSet ? lastSet.prescribedReps : '10',
      prescribedWeight: lastSet ? lastSet.prescribedWeight : '100 lbs',
      targetRpe: lastSet?.targetRpe || 'RPE 8',
      tempo: lastSet?.tempo || '2-0-1-0',
      restSeconds: ex.restSeconds,
    };
    ex.prescribedSets.push(newSet);
    setDays(updated);
  };

  const handleRemoveSet = (dayIdx: number, exIdx: number, setIdx: number) => {
    const updated = [...days];
    const ex = updated[dayIdx].exercises[exIdx];
    if (ex.prescribedSets.length <= 1) {
      toast.error('Each exercise must have at least one prescribed set.');
      return;
    }
    ex.prescribedSets = ex.prescribedSets.filter((_, idx) => idx !== setIdx);
    ex.prescribedSets.forEach((s, idx) => {
      s.setNumber = idx + 1;
    });
    setDays(updated);
  };

  const handleUpdateSet = (
    dayIdx: number,
    exIdx: number,
    setIdx: number,
    field: keyof PrescribedExerciseSet,
    val: string | number
  ) => {
    const updated = [...days];
    const set = updated[dayIdx].exercises[exIdx].prescribedSets[setIdx];
    (set as any)[field] = val;
    setDays(updated);
  };

  const currentActiveDay = days[activeDayIdx] || days[0];

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* =========================================================================
          TOP STICKY WORKSPACE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl lg:sticky lg:top-4 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Plans</span>
          </button>
          <div className="hidden sm:block w-[1px] h-6 bg-white/10 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] font-black uppercase text-[#f97316] tracking-wider block truncate">
              Professional Prescription Workspace
            </span>
            <h1 className="text-xl font-black text-white font-teko uppercase truncate max-w-md">
              {name || 'Untitled Workout Plan'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={handleOpenPreview}
            className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer border border-white/10 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-zinc-400" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-zinc-400" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#f97316]/20 transition-all hover:scale-[1.02]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{selectedClient ? `Save & Assign to ${selectedClient.name.split(' ')[0]}` : 'Save & Publish'}</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          SECTION 1: PLAN INFORMATION & METADATA
         ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-[#f97316]/10 text-[#f97316] flex items-center justify-center font-black text-xs">
              1
            </span>
            <h2 className="text-xl font-black text-white font-teko uppercase">
              Plan Information & Coaching Objectives
            </h2>
          </div>
          <span className="text-[11px] text-zinc-400">Step 1 of 3: Program Parameters</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
          {/* Assign To Athlete / Template Library Selector */}
          <div className="md:col-span-12 p-4 rounded-2xl bg-black/40 border border-[#f97316]/25 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className={selectedClient ? 'md:col-span-6 space-y-1' : 'md:col-span-12 space-y-1'}>
                <label className="flex items-center gap-1.5 text-[#f97316] font-bold uppercase text-[11px]">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Assign Workout Plan To *</span>
                </label>
                <select
                  value={assignedClientId}
                  onChange={(e) => setAssignedClientId(e.target.value)}
                  className="w-full bg-[#121217] border border-white/15 rounded-xl p-3 text-white text-sm font-semibold focus:outline-none focus:border-[#f97316]"
                >
                  <option value="">Save as Reusable Template (Template Library — Unassigned)</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.memberNumber}) — {c.goal}
                    </option>
                  ))}
                </select>
              </div>

              {selectedClient && (
                <>
                  <div className="md:col-span-3 space-y-1">
                    <label className="block text-zinc-300 font-bold uppercase text-[11px]">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-[#121217] border border-white/15 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-[#f97316]"
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <label className="block text-zinc-300 font-bold uppercase text-[11px]">
                      Target End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-[#121217] border border-white/15 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-[#f97316]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 text-[11px]">
              {selectedClient ? (
                <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Publishing will immediately sync this plan &amp; Day 1 workout to{' '}
                  <strong className="text-white">{selectedClient.name}</strong>&apos;s Client Portal (My Fitness &amp; Home).
                </span>
              ) : (
                <span className="text-zinc-400">
                  Select an athlete above to publish directly to their portal, or leave unassigned to store in My Templates.
                </span>
              )}
            </div>
          </div>

          <div className="md:col-span-8 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Plan Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 5-Day Hypertrophy & Biomechanical Foundation"
              className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm font-semibold focus:outline-none focus:border-[#f97316]"
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Program Duration (Weeks) *
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(Math.max(1, Number(e.target.value)))}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm font-mono focus:outline-none focus:border-[#f97316]"
            />
          </div>

          <div className="md:col-span-6 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Weekly Split Name
            </label>
            <input
              type="text"
              value={weeklySplitName}
              onChange={(e) => setWeeklySplitName(e.target.value)}
              placeholder="e.g. 4-Day Upper/Lower Strength Split"
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            />
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Fitness Goal
            </label>
            <select
              value={fitnessGoal}
              onChange={(e) => setFitnessGoal(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            >
              {FITNESS_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Difficulty Level
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="md:col-span-6 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Short Program Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="High-level overview visible to the athlete in their portal..."
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            />
          </div>

          <div className="md:col-span-6 space-y-1">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Coaching Objective & Stimulus
            </label>
            <textarea
              rows={2}
              value={coachingObjective}
              onChange={(e) => setCoachingObjective(e.target.value)}
              placeholder="Specific mechanical tension goals, volume targets, and fatigue management..."
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            />
          </div>

          {/* Target Muscle Groups Chips */}
          <div className="md:col-span-12 space-y-2 pt-2 border-t border-white/5">
            <label className="block text-zinc-300 font-bold uppercase text-[11px]">
              Target Muscle Focus Groups
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_GROUPS.map((m) => {
                const isSelected = selectedMuscles.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMuscle(m)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                        : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SECTION 2: WEEKLY TRAINING SPLIT & DAYS BUILDER
         ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-[#f97316]/10 text-[#f97316] flex items-center justify-center font-black text-xs">
              2
            </span>
            <div>
              <h2 className="text-xl font-black text-white font-teko uppercase">
                Weekly Training Split ({days.length} Days Configured)
              </h2>
              <p className="text-[11px] text-zinc-400">
                {days.filter((d) => !d.isRestDay).length} Active Training Days • {days.filter((d) => d.isRestDay).length} Rest / Recovery Days
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddTrainingDay}
              className="px-3.5 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#f97316]/20"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Training Day</span>
            </button>
            <button
              type="button"
              onClick={handleAddRestDay}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase flex items-center gap-1.5 border border-white/10 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Rest Day</span>
            </button>
          </div>
        </div>

        {/* Days Horizontal Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {days.map((day, dIdx) => {
            const isActive = activeDayIdx === dIdx;
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => setActiveDayIdx(dIdx)}
                className={`p-3.5 rounded-2xl border text-left transition-all min-w-[170px] cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#1c1c24] border-[#f97316] shadow-xl shadow-[#f97316]/10'
                    : 'bg-black/40 border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-black uppercase ${isActive ? 'text-[#f97316]' : 'text-zinc-400'}`}>
                    {day.dayLabel} {day.dayOfWeek ? `(${day.dayOfWeek.slice(0, 3)})` : ''}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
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

        {/* Active Day Detailed Configuration Card */}
        {currentActiveDay && (
          <div className="p-5 sm:p-6 rounded-2xl bg-white/5 border border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-[#f97316] text-black font-black text-xs uppercase">
                  {currentActiveDay.dayLabel}
                </span>
                <h3 className="text-xl font-black text-white font-teko uppercase">
                  {currentActiveDay.sessionTitle}
                </h3>
              </div>

              {/* Day actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMoveDay(activeDayIdx, 'up')}
                  disabled={activeDayIdx === 0}
                  className="p-1.5 rounded-lg bg-black/40 hover:bg-black/80 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Move Day Left"
                >
                  <ChevronUp className="w-4 h-4 rotate-[-90deg]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveDay(activeDayIdx, 'down')}
                  disabled={activeDayIdx === days.length - 1}
                  className="p-1.5 rounded-lg bg-black/40 hover:bg-black/80 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  title="Move Day Right"
                >
                  <ChevronDown className="w-4 h-4 rotate-[-90deg]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateDay(activeDayIdx)}
                  className="p-1.5 rounded-lg bg-black/40 hover:bg-black/80 text-zinc-400 hover:text-white cursor-pointer"
                  title="Duplicate this day"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveDay(activeDayIdx)}
                  className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer"
                  title="Remove this day"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Day settings grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
              <div className="sm:col-span-5 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Workout Title *
                </label>
                <input
                  type="text"
                  value={currentActiveDay.sessionTitle}
                  onChange={(e) => {
                    const updated = [...days];
                    updated[activeDayIdx].sessionTitle = e.target.value;
                    setDays(updated);
                  }}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white font-bold focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Assigned Weekday
                </label>
                <select
                  value={currentActiveDay.dayOfWeek || 'Monday'}
                  onChange={(e) => {
                    const updated = [...days];
                    updated[activeDayIdx].dayOfWeek = e.target.value;
                    setDays(updated);
                  }}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Est. Duration
                </label>
                <input
                  type="text"
                  value={currentActiveDay.estimatedDuration}
                  onChange={(e) => {
                    const updated = [...days];
                    updated[activeDayIdx].estimatedDuration = e.target.value;
                    setDays(updated);
                  }}
                  placeholder="55 Mins"
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Day Type
                </label>
                <select
                  value={
                    currentActiveDay.isRestDay
                      ? currentActiveDay.recoveryType === 'Active Recovery'
                        ? 'active_recovery'
                        : 'full_rest'
                      : 'training'
                  }
                  onChange={(e) => {
                    const updated = [...days];
                    const val = e.target.value;
                    if (val === 'training') {
                      updated[activeDayIdx].isRestDay = false;
                      updated[activeDayIdx].recoveryType = undefined;
                    } else if (val === 'active_recovery') {
                      updated[activeDayIdx].isRestDay = true;
                      updated[activeDayIdx].recoveryType = 'Active Recovery';
                    } else {
                      updated[activeDayIdx].isRestDay = true;
                      updated[activeDayIdx].recoveryType = 'Full Rest';
                    }
                    setDays(updated);
                  }}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                >
                  <option value="training">Training Day</option>
                  <option value="active_recovery">Active Recovery</option>
                  <option value="full_rest">Full Rest Day</option>
                </select>
              </div>

              <div className="sm:col-span-6 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Target Muscle / Kinetic Area
                </label>
                <input
                  type="text"
                  value={currentActiveDay.targetArea}
                  onChange={(e) => {
                    const updated = [...days];
                    updated[activeDayIdx].targetArea = e.target.value;
                    setDays(updated);
                  }}
                  placeholder="e.g. Chest, Triceps & Anterior Core"
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="sm:col-span-6 space-y-1">
                <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                  Coach Day Notes & Technical Cues
                </label>
                <input
                  type="text"
                  value={currentActiveDay.trainerDayNotes || ''}
                  onChange={(e) => {
                    const updated = [...days];
                    updated[activeDayIdx].trainerDayNotes = e.target.value;
                    setDays(updated);
                  }}
                  placeholder="e.g. Focus on 3-second eccentric tempo on main compound."
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>

            {/* Exercises Prescriptions Section for this day */}
            {currentActiveDay.isRestDay ? (
              <div className="p-8 rounded-2xl bg-black/40 border border-dashed border-white/10 text-center space-y-2">
                <Activity className="w-8 h-8 mx-auto text-[#f97316] opacity-40 mb-1" />
                <h4 className="font-bold text-white text-sm">
                  {currentActiveDay.recoveryType === 'Active Recovery'
                    ? 'Active Recovery Day Configured'
                    : 'Full Rest Day Configured'}
                </h4>
                <p className="text-zinc-400 text-xs max-w-md mx-auto">
                  {currentActiveDay.recoveryType === 'Active Recovery'
                    ? 'Athlete is prescribed light foam rolling, dynamic hip mobility, and zone 1 aerobic flushing. No heavy resistance exercises permitted.'
                    : 'Scheduled physiological rest. No exercises are prescribed on rest days.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4 pt-3 border-t border-white/5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black uppercase text-white tracking-wider">
                      Prescribed Exercises ({currentActiveDay.exercises.length})
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      Configure set-by-set targets, weight loads, repetitions, tempo and coaching cues
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenLibrary(activeDayIdx)}
                    className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#f97316]/20 transition-all hover:scale-105"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Exercise from Library</span>
                  </button>
                </div>

                {currentActiveDay.exercises.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-black/40 border border-dashed border-white/10 text-center space-y-3">
                    <Dumbbell className="w-8 h-8 mx-auto text-zinc-600 mb-1" />
                    <p className="text-xs text-zinc-400 font-semibold">
                      No exercises prescribed for {currentActiveDay.dayLabel} yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenLibrary(activeDayIdx)}
                      className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#f97316] font-bold text-xs uppercase border border-white/10 cursor-pointer"
                    >
                      Browse Exercise Library
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {currentActiveDay.exercises.map((ex, exIdx) => (
                      <div
                        key={ex.id || exIdx}
                        className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-4 transition-all"
                      >
                        {/* Exercise Card Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-[#f97316] text-black font-black text-xs flex items-center justify-center shrink-0">
                              {ex.order || exIdx + 1}
                            </span>
                            <img
                              src={ex.thumbnail}
                              alt={ex.name}
                              className="w-10 h-10 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
                            />
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-black text-sm text-white">{ex.name}</h5>
                                {ex.equipment && (
                                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-white/10 text-zinc-300">
                                    {ex.equipment}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-[#f97316]">
                                Target: {ex.targetMuscle}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => handleMoveExercise(activeDayIdx, exIdx, 'up')}
                              disabled={exIdx === 0}
                              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Move Exercise Up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveExercise(activeDayIdx, exIdx, 'down')}
                              disabled={exIdx === currentActiveDay.exercises.length - 1}
                              className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Move Exercise Down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveExercise(activeDayIdx, exIdx)}
                              className="p-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer ml-1"
                              title="Delete Exercise"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Individual Sets Table */}
                        <div className="space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <span className="text-[10px] font-bold uppercase text-zinc-400">
                              Set-By-Set Target Prescription
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddSet(activeDayIdx, exIdx)}
                              className="text-[11px] text-[#f97316] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Add Set {ex.prescribedSets.length + 1}
                            </button>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-white/5">
                            <table className="w-full text-xs text-left">
                              <thead className="text-[9px] uppercase font-bold text-zinc-400 bg-white/5 border-b border-white/5">
                                <tr>
                                  <th className="py-2 px-3">Set</th>
                                  <th className="py-2 px-3">Target Weight / Load</th>
                                  <th className="py-2 px-3">Prescribed Reps</th>
                                  <th className="py-2 px-3">Target RPE / RIR</th>
                                  <th className="py-2 px-3">Tempo</th>
                                  <th className="py-2 px-3">Rest</th>
                                  <th className="py-2 px-3 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                                {ex.prescribedSets.map((set, sIdx) => (
                                  <tr key={sIdx} className="hover:bg-white/5">
                                    <td className="py-1.5 px-3 font-bold text-white">
                                      Set {set.setNumber}
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <input
                                        type="text"
                                        value={set.prescribedWeight}
                                        onChange={(e) =>
                                          handleUpdateSet(activeDayIdx, exIdx, sIdx, 'prescribedWeight', e.target.value)
                                        }
                                        placeholder="e.g. 155 lbs"
                                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-xs text-[#f97316] font-bold w-24 focus:outline-none focus:border-[#f97316]"
                                      />
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <input
                                        type="text"
                                        value={set.prescribedReps}
                                        onChange={(e) =>
                                          handleUpdateSet(activeDayIdx, exIdx, sIdx, 'prescribedReps', e.target.value)
                                        }
                                        placeholder="e.g. 8-10"
                                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-xs text-white font-bold w-20 focus:outline-none focus:border-[#f97316]"
                                      />
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <input
                                        type="text"
                                        value={set.targetRpe || ''}
                                        onChange={(e) =>
                                          handleUpdateSet(activeDayIdx, exIdx, sIdx, 'targetRpe', e.target.value)
                                        }
                                        placeholder="RPE 8"
                                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 w-20 focus:outline-none focus:border-[#f97316]"
                                      />
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <input
                                        type="text"
                                        value={set.tempo || ''}
                                        onChange={(e) =>
                                          handleUpdateSet(activeDayIdx, exIdx, sIdx, 'tempo', e.target.value)
                                        }
                                        placeholder="3-0-1-0"
                                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-300 w-20 focus:outline-none focus:border-[#f97316]"
                                      />
                                    </td>
                                    <td className="py-1.5 px-3">
                                      <input
                                        type="number"
                                        value={set.restSeconds || ex.restSeconds}
                                        onChange={(e) =>
                                          handleUpdateSet(activeDayIdx, exIdx, sIdx, 'restSeconds', Number(e.target.value))
                                        }
                                        className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-400 w-16 focus:outline-none focus:border-[#f97316]"
                                      />
                                    </td>
                                    <td className="py-1.5 px-3 text-right">
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveSet(activeDayIdx, exIdx, sIdx)}
                                        className="text-zinc-500 hover:text-red-400 p-1 cursor-pointer"
                                        title="Delete Set"
                                      >
                                        ✕
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Instructions & Coaching Cues */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                              Execution Instructions (Shown to Client)
                            </label>
                            <textarea
                              rows={2}
                              value={ex.instructions}
                              onChange={(e) => {
                                const updated = [...days];
                                updated[activeDayIdx].exercises[exIdx].instructions = e.target.value;
                                setDays(updated);
                              }}
                              placeholder="Setup, scapular positioning, foot tripod, concentric cues..."
                              className="w-full bg-black/60 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                              Trainer Notes / Cues for Athlete
                            </label>
                            <textarea
                              rows={2}
                              value={ex.trainerNotes || ''}
                              onChange={(e) => {
                                const updated = [...days];
                                updated[activeDayIdx].exercises[exIdx].trainerNotes = e.target.value;
                                setDays(updated);
                              }}
                              placeholder="e.g. Strict 3-second negative; touch chest softly without bounce..."
                              className="w-full bg-black/60 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* =========================================================================
          SECTION 3: PROGRAM PROGRESSION PHASES (OPTIONAL)
         ========================================================================= */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-[#f97316]/10 text-[#f97316] flex items-center justify-center font-black text-xs">
              3
            </span>
            <div>
              <h2 className="text-xl font-black text-white font-teko uppercase">
                Program Progression Phases (Optional)
              </h2>
              <p className="text-[11px] text-zinc-400">
                Configure periodization mesocycle phases across the {durationWeeks}-week program
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enablePhases}
              onChange={(e) => setEnablePhases(e.target.checked)}
              className="rounded border-white/20 bg-black text-[#f97316] w-4 h-4"
            />
            <span>Enable Phase Periodization</span>
          </label>
        </div>

        {enablePhases && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            {phases.map((ph, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs">
                <input
                  type="text"
                  value={ph.name}
                  onChange={(e) => {
                    const updated = [...phases];
                    updated[idx].name = e.target.value;
                    setPhases(updated);
                  }}
                  className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 text-white font-bold"
                />
                <input
                  type="text"
                  value={ph.weeksRange}
                  onChange={(e) => {
                    const updated = [...phases];
                    updated[idx].weeksRange = e.target.value;
                    setPhases(updated);
                  }}
                  className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 text-[#f97316] font-mono text-[11px]"
                />
                <textarea
                  rows={2}
                  value={ph.focus}
                  onChange={(e) => {
                    const updated = [...phases];
                    updated[idx].focus = e.target.value;
                    setPhases(updated);
                  }}
                  className="w-full bg-black/60 border border-white/10 rounded-lg p-1.5 text-zinc-300 text-[11px]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-[#121217] border border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-xs uppercase cursor-pointer w-full sm:w-auto"
        >
          Cancel &amp; Discard
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={handleOpenPreview}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-zinc-400" />
            <span>Preview Plan</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5 text-zinc-400" />
            <span>Save as Draft</span>
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="px-6 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#f97316]/20 transition-all hover:scale-105"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Save & Publish Plan</span>
          </button>
        </div>
      </div>

      {/* Exercise Library Modal Component */}
      <ExerciseLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        dayLabel={days[targetDayIndexForLibrary]?.dayLabel || 'Training Day'}
        onSelectExercise={handleAddExerciseFromLibrary}
      />
    </div>
  );
};
