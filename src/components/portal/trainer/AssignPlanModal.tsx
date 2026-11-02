import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { TrainerAssignedWorkoutPlan, TrainerClientRecord } from '../../../types/portal';

interface AssignPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: TrainerAssignedWorkoutPlan;
  clients: TrainerClientRecord[];
  onConfirmAssign: (clientId: string, startDate: string, endDate: string, notes?: string) => void;
}

export const AssignPlanModal: React.FC<AssignPlanModalProps> = ({
  isOpen,
  onClose,
  plan,
  clients,
  onConfirmAssign,
}) => {
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || 'usr-client-01');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + (plan?.durationWeeks || 8) * 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0]
  );
  const [assignmentNote, setAssignmentNote] = useState('');

  useEffect(() => {
    if (clients.length > 0 && !clients.some(c => c.id === selectedClientId)) {
      setSelectedClientId(clients[0].id);
    }
  }, [clients]);

  // Recalculate end date whenever start date or duration changes
  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    if (newStart) {
      const startMs = new Date(newStart + 'T12:00:00').getTime();
      const calculatedEnd = new Date(startMs + (plan.durationWeeks || 8) * 7 * 24 * 60 * 60 * 1000);
      setEndDate(calculatedEnd.toISOString().split('T')[0]);
    }
  };

  if (!isOpen || !plan) return null;

  const selectedClient = clients.find(c => c.id === selectedClientId) || clients[0];
  const trainingDaysCount = plan.days.filter(d => !d.isRestDay).length;
  const totalExercises = plan.days.reduce((acc, d) => acc + (d.exercises ? d.exercises.length : 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;
    onConfirmAssign(selectedClientId, startDate, endDate, assignmentNote.trim() || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[92vh] overflow-y-auto space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <span className="text-[10px] font-black uppercase text-[#f97316] tracking-wider">
              Prescription Assignment Flow
            </span>
            <h3 className="text-2xl font-black text-white font-teko uppercase">
              Assign "{plan.name}" to Athlete
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Athlete Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-zinc-300 font-bold uppercase text-[10px]">
                Select Athlete from Your Authorized Roster *
              </label>
              <span className="text-[10px] text-zinc-500">
                {clients.length} Active Athletes Assigned to You
              </span>
            </div>

            <select
              required
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-xs font-semibold focus:outline-none focus:border-[#f97316]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.memberNumber}) — Current Goal: {c.goal}
                </option>
              ))}
            </select>

            {/* Selected Athlete Mini Card */}
            {selectedClient && (
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedClient.avatarUrl}
                    alt={selectedClient.name}
                    className="w-10 h-10 rounded-xl object-cover ring-1 ring-[#f97316]"
                  />
                  <div>
                    <h4 className="font-bold text-white text-xs">{selectedClient.name}</h4>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      ID: {selectedClient.memberNumber} • Goal: {selectedClient.goal}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-zinc-500 block">Current Plan</span>
                  <span className="text-xs font-semibold text-zinc-200">
                    {selectedClient.currentPlanName || 'None'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Date Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                Effective Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-zinc-400 font-bold uppercase text-[10px]">
                Expected End Date ({plan.durationWeeks} Weeks) *
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
              />
            </div>
          </div>

          {/* Optional Assignment Note */}
          <div className="space-y-1">
            <label className="block text-zinc-400 font-bold uppercase text-[10px]">
              Assignment Note / Coach Welcome (Optional)
            </label>
            <textarea
              rows={2}
              value={assignmentNote}
              onChange={(e) => setAssignmentNote(e.target.value)}
              placeholder="e.g. Welcome to Mesocycle 2! Focus heavily on the prescribed eccentric tempo on bench press and squats."
              className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
            />
          </div>

          {/* Pre-Assignment Summary Card */}
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
            <span className="text-[10px] font-bold uppercase text-zinc-400 block">
              Assignment Summary Verification
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
              <div className="p-2 rounded-xl bg-white/5">
                <span className="text-zinc-500 block text-[9px] uppercase font-bold">Duration</span>
                <span className="font-bold text-white">{plan.durationWeeks} Weeks</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5">
                <span className="text-zinc-500 block text-[9px] uppercase font-bold">Training Days</span>
                <span className="font-bold text-[#f97316]">{trainingDaysCount} Days / Wk</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5">
                <span className="text-zinc-500 block text-[9px] uppercase font-bold">Total Movements</span>
                <span className="font-bold text-white">{totalExercises} Exercises</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5">
                <span className="text-zinc-500 block text-[9px] uppercase font-bold">Client Target</span>
                <span className="font-bold text-emerald-400">{selectedClient?.name || 'Athlete'}</span>
              </div>
            </div>
          </div>

          {/* Single Source of Truth Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Single Source of Truth:</strong> Assigning this plan will immediately update the client's My Fitness page and Today's Workout session in their portal. All previous completed workout logs will remain securely preserved.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-[#f97316]/20 transition-all hover:scale-105"
            >
              Confirm & Assign Plan
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
