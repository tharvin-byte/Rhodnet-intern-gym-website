import React, { useState } from 'react';
import {
  Search,
  Dumbbell,
  Plus,
  Info,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EXERCISE_LIBRARY } from '../../../data/exerciseLibraryData';
import type { LibraryExercise, PrescribedExercise } from '../../../types/portal';

interface ExerciseLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  dayLabel: string;
  onSelectExercise: (exercise: PrescribedExercise) => void;
}

const CATEGORIES = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Legs',
  'Glutes',
  'Biceps',
  'Triceps',
  'Core',
  'Cardio',
  'Mobility',
  'Functional Training',
  'Rehabilitation',
];

export const ExerciseLibraryModal: React.FC<ExerciseLibraryModalProps> = ({
  isOpen,
  onClose,
  dayLabel,
  onSelectExercise,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('All');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(null);

  // Custom Exercise Form State
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState('');
  const [customEquipment, setCustomEquipment] = useState('Barbell');
  const [customInstructions, setCustomInstructions] = useState('');
  const [customRest, setCustomRest] = useState(90);

  if (!isOpen) return null;

  const filteredExercises = EXERCISE_LIBRARY.filter((ex) => {
    if (selectedCategory !== 'All' && ex.category !== selectedCategory) return false;
    if (equipmentFilter !== 'All' && ex.equipment !== equipmentFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = ex.name.toLowerCase().includes(q);
      const matchMuscle = ex.primaryMuscle.toLowerCase().includes(q);
      const matchEquip = ex.equipment.toLowerCase().includes(q);
      if (!matchName && !matchMuscle && !matchEquip) return false;
    }
    return true;
  });

  const handleAddFromLibrary = (libEx: LibraryExercise) => {
    const prescribedEx: PrescribedExercise = {
      id: `ex-${libEx.id}-${Date.now().toString().slice(-4)}`,
      order: 1, // Will be set by caller
      name: libEx.name,
      category: libEx.category,
      targetMuscle: libEx.primaryMuscle,
      secondaryMuscles: libEx.secondaryMuscles,
      equipment: libEx.equipment,
      movementType: libEx.movementType,
      thumbnail: libEx.thumbnail,
      instructions: libEx.instructions,
      precautions: libEx.precautions,
      restSeconds: libEx.defaultRestSeconds,
      prescribedSets: libEx.defaultSets.map(s => ({ ...s })),
      exerciseType: libEx.exerciseType,
    };
    onSelectExercise(prescribedEx);
    onClose();
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const prescribedEx: PrescribedExercise = {
      id: `ex-custom-${Date.now()}`,
      order: 1,
      name: customName.trim(),
      category: 'Custom Movement',
      targetMuscle: customMuscle.trim() || 'General Musculature',
      equipment: customEquipment,
      thumbnail: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=600&q=80',
      instructions: customInstructions.trim() || 'Execute with strict biomechanical form.',
      restSeconds: customRest,
      prescribedSets: [
        { setNumber: 1, prescribedReps: '10', prescribedWeight: '100 lbs', targetRpe: 'RPE 8' },
        { setNumber: 2, prescribedReps: '10', prescribedWeight: '100 lbs', targetRpe: 'RPE 8' },
        { setNumber: 3, prescribedReps: '10', prescribedWeight: '100 lbs', targetRpe: 'RPE 8.5' },
      ],
      exerciseType: 'weight',
    };
    onSelectExercise(prescribedEx);
    onClose();
    // Reset custom form
    setCustomName('');
    setCustomMuscle('');
    setCustomInstructions('');
    setIsCustomMode(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-5xl w-full shadow-2xl flex flex-col max-h-[92vh] overflow-hidden relative"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-[#f97316] tracking-wider">
                Exercise Library & Biomechanical Database
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-mono text-[10px]">
                Target: {dayLabel}
              </span>
            </div>
            <h2 className="text-2xl font-black text-white font-teko uppercase">
              Select Exercise to Prescribe
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCustomMode(!isCustomMode)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isCustomMode
                  ? 'bg-[#f97316] text-black'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isCustomMode ? 'Browse Library' : '+ Custom Exercise'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Area */}
        {isCustomMode ? (
          /* Custom Exercise Form */
          <div className="py-6 overflow-y-auto space-y-4">
            <div className="p-4 rounded-2xl bg-orange-500/10 border border-[#f97316]/20 text-xs text-[#f97316] flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                Can't find your specialized movement? Create a custom exercise prescription below with tailored biomechanical parameters.
              </span>
            </div>

            <form onSubmit={handleAddCustom} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Exercise Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deficit Trap Bar Deadlift"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Target Muscle Group *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Posterior Chain, Glutes, Hamstrings"
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Equipment</label>
                  <select
                    value={customEquipment}
                    onChange={(e) => setCustomEquipment(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-[#f97316]"
                  >
                    <option value="Barbell">Barbell</option>
                    <option value="Dumbbells">Dumbbells</option>
                    <option value="Cables">Cables</option>
                    <option value="Machine">Machine</option>
                    <option value="Bodyweight">Bodyweight</option>
                    <option value="Kettlebell">Kettlebell</option>
                    <option value="Bands">Resistance Bands</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Default Rest Period (Seconds)</label>
                  <input
                    type="number"
                    min={15}
                    max={300}
                    value={customRest}
                    onChange={(e) => setCustomRest(Number(e.target.value))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold">Execution Instructions & Cues</label>
                <textarea
                  rows={3}
                  placeholder="Technical setup, breathing protocols, and joint safety markers..."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsCustomMode(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-[#f97316]/20"
                >
                  Add Custom Exercise to {dayLabel}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Standard Library Browser */
          <div className="flex flex-col flex-1 overflow-hidden space-y-3 pt-3">
            {/* Search & Filters Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 shrink-0">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search exercise by name, muscle (e.g. Lat, Glute) or equipment..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-black/50 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
                />
              </div>
              <div className="sm:col-span-4">
                <select
                  value={equipmentFilter}
                  onChange={(e) => setEquipmentFilter(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-2.5 px-3 text-xs text-white focus:outline-none focus:border-[#f97316]"
                >
                  <option value="All">All Equipment</option>
                  <option value="Barbell">Barbell</option>
                  <option value="Dumbbells">Dumbbells</option>
                  <option value="Cables">Cables</option>
                  <option value="Machine">Machines</option>
                  <option value="Bodyweight">Bodyweight</option>
                  <option value="Kettlebell">Kettlebell</option>
                  <option value="Cardio Equipment">Cardio Equipment</option>
                </select>
              </div>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0 no-scrollbar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/20'
                      : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Exercise Cards Grid */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
              {filteredExercises.length === 0 ? (
                <div className="py-16 text-center text-zinc-500 text-xs">
                  <Dumbbell className="w-10 h-10 mx-auto mb-2 opacity-30 text-[#f97316]" />
                  <p className="font-bold text-white text-sm mb-1">No Exercises Found</p>
                  <p className="text-zinc-400 mb-4">Try clearing your filters or create a custom exercise.</p>
                  <button
                    onClick={() => setIsCustomMode(true)}
                    className="px-4 py-2 rounded-xl bg-[#f97316] text-black font-black uppercase text-xs cursor-pointer"
                  >
                    + Create Custom Exercise
                  </button>
                </div>
              ) : (
                filteredExercises.map((ex) => {
                  const isExpanded = expandedExerciseId === ex.id;
                  return (
                    <div
                      key={ex.id}
                      className="p-3.5 sm:p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/15 transition-all flex flex-col gap-2.5 group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <img
                            src={ex.thumbnail}
                            alt={ex.name}
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover shrink-0 ring-1 ring-white/10 group-hover:ring-[#f97316]/40 transition-all"
                          />
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-black text-sm text-white group-hover:text-[#f97316] transition-colors">
                                {ex.name}
                              </h4>
                              <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-white/10 text-zinc-300">
                                {ex.category}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20">
                                {ex.equipment}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-zinc-800 text-zinc-400">
                                {ex.difficulty}
                              </span>
                            </div>

                            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                              <span className="font-semibold text-zinc-300">Prime Mover:</span>
                              <span>{ex.primaryMuscle}</span>
                            </p>

                            {ex.secondaryMuscles.length > 0 && (
                              <p className="text-[11px] text-zinc-500">
                                Synergists: {ex.secondaryMuscles.join(', ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedExerciseId(isExpanded ? null : ex.id)}
                            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                            title="View instructions & precautions"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddFromLibrary(ex)}
                            className="px-3.5 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#f97316]/20 transition-all group-hover:scale-105"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>

                      {/* Expandable Technical Details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="pt-2 border-t border-white/5 space-y-2 text-xs"
                          >
                            <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                              <span className="text-[10px] font-bold uppercase text-[#f97316] block">
                                Biomechanical Setup & Execution
                              </span>
                              <p className="text-zinc-300 leading-relaxed text-[11px]">{ex.instructions}</p>
                            </div>

                            {ex.precautions && (
                              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                                <strong>Safety Precaution:</strong> {ex.precautions}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                              <span>Default Rest: <strong>{ex.defaultRestSeconds}s</strong></span>
                              <span>Sets: <strong>{ex.defaultSets.length} Prescribed</strong></span>
                              <span>Movement Type: <strong>{ex.movementType}</strong></span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
