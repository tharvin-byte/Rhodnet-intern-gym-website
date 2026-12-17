import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  CheckCircle2,
  AlertTriangle,
  Dumbbell,
  ClipboardCheck,
  ArrowLeft,
  Flame,
  Shield,
  Eye,
  Lock,
  Plus,
  Sparkles,
  Award,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { TrainerTab, TrainerClientRecord, TrainerAssignedWorkoutPlan, AssessmentRecord, WorkoutHistoryRecord } from '../../../types/portal';
import { portalDataService } from '../../../services/portalDataService';
import { toast } from 'sonner';

interface TrainerClientsPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: TrainerTab, param?: string) => void;
  initialSelectedClientId?: string;
}

export const TrainerClientsPage: React.FC<TrainerClientsPageProps> = ({
  currentUser,
  onNavigateTab,
  initialSelectedClientId,
}) => {
  const [clients, setClients] = useState<TrainerClientRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'review'>('all');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(initialSelectedClientId || null);
  const [profileSubTab, setProfileSubTab] = useState<'overview' | 'workout' | 'progress' | 'notes'>('overview');

  // Coaching note form state
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteIsPrivate, setNewNoteIsPrivate] = useState(true);

  useEffect(() => {
    loadClients();
    const unsub = portalDataService.subscribe(loadClients);
    return () => unsub();
  }, [currentUser.id]);

  useEffect(() => {
    if (initialSelectedClientId) {
      setSelectedClientId(initialSelectedClientId);
    }
  }, [initialSelectedClientId]);

  const loadClients = () => {
    const list = portalDataService.getTrainerClients(currentUser.id);
    setClients(list);
  };

  const selectedClient = clients.find(c => c.id === selectedClientId) || null;
  const clientPlan: TrainerAssignedWorkoutPlan | null = selectedClient
    ? portalDataService.getAssignedPlanForClient(selectedClient.id)
    : null;
  const clientAssessments: AssessmentRecord[] = selectedClient
    ? portalDataService.getTrainerAssessments(currentUser.id, selectedClient.id)
    : [];
  const clientWorkoutHistory: WorkoutHistoryRecord[] = selectedClient
    ? portalDataService.getClientWorkoutHistory(selectedClient.id)
    : [];

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !newNoteText.trim()) return;

    portalDataService.addClientCoachingNote(selectedClient.id, {
      text: newNoteText.trim(),
      isPrivate: newNoteIsPrivate,
    });

    toast.success(newNoteIsPrivate ? 'Private coach note saved.' : 'Coaching feedback published to client portal.');
    setNewNoteText('');
    loadClients();
  };

  const filteredClients = clients.filter(c => {
    const matchSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.memberNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.goal.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;
    if (filterTab === 'active' && c.planStatus !== 'Active') return false;
    if (filterTab === 'review' && c.planStatus !== 'Review Needed' && !c.needsFollowUp) return false;
    return true;
  });

  const activePlansCount = clients.filter(c => c.planStatus === 'Active').length;
  const reviewNeededCount = clients.filter(c => c.planStatus === 'Review Needed' || c.needsFollowUp).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* =========================================================================
          VIEW A: CLIENT DIRECTORY LIST (When no client is opened)
         ========================================================================= */}
      {!selectedClient ? (
        <>
          {/* Header */}
          <div className="pb-2 border-b border-white/5">
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
              My Assigned Clients
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Manage member profiles, prescribe training splits, and monitor physical progress.
            </p>
          </div>

          {/* 3 Metric Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-[#121217] border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-zinc-400 block mb-1">Total Athletes</span>
                <span className="text-3xl font-black text-white">{clients.length}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#f97316]/10 text-[#f97316]">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-zinc-400 block mb-1">Active Prescribed Plans</span>
                <span className="text-3xl font-black text-emerald-400">{activePlansCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-[#121217] border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-zinc-400 block mb-1">Review Needed</span>
                <span className="text-3xl font-black text-amber-400">{reviewNeededCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="p-4 rounded-3xl bg-[#121217] border border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search athlete by name, ID or goal..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-2xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
              />
            </div>

            <div className="flex items-center p-1 rounded-2xl bg-black/40 border border-white/5 self-stretch sm:self-auto overflow-x-auto no-scrollbar max-w-full">
              <button
                onClick={() => setFilterTab('all')}
                className={`px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  filterTab === 'all' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                All Athletes ({clients.length})
              </button>
              <button
                onClick={() => setFilterTab('active')}
                className={`px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  filterTab === 'active' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Active Plans ({activePlansCount})
              </button>
              <button
                onClick={() => setFilterTab('review')}
                className={`px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  filterTab === 'review' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Needs Review ({reviewNeededCount})
              </button>
            </div>
          </div>

          {/* Directory Table */}
          <div className="bg-[#121217] rounded-3xl border border-white/5 overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/5 bg-black/20 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    <th className="py-4 pl-6 pr-4 whitespace-nowrap">Client / Member</th>
                    <th className="py-4 px-4 whitespace-nowrap">Goal Focus</th>
                    <th className="py-4 px-4 whitespace-nowrap">Current Workout Plan</th>
                    <th className="py-4 px-4 whitespace-nowrap">Adherence</th>
                    <th className="py-4 px-4 whitespace-nowrap">Next Session</th>
                    <th className="py-4 pl-4 pr-6 text-right whitespace-nowrap">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredClients.map((client) => (
                    <tr key={client.id} className="hover:bg-white/5 transition-colors group">
                      <td className="py-4 pl-6 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={client.avatarUrl}
                            alt={client.name}
                            className="w-10 h-10 rounded-2xl object-cover ring-1 ring-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-sm text-white group-hover:text-[#f97316] transition-colors block">
                              {client.name}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {client.memberNumber} · {client.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-semibold text-zinc-300 whitespace-nowrap">
                        {client.goal}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="text-white font-bold block truncate max-w-[200px]">
                          {client.currentPlanName || 'No plan assigned'}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                            client.planStatus === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}>
                            {client.planStatus}
                          </span>
                          {client.needsFollowUp && (
                            <span className="text-[10px] text-amber-400 font-semibold">
                              • Follow-up flagged
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-20 h-2 rounded-full bg-white/10 overflow-hidden shrink-0">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-[#f97316]"
                              style={{ width: `${client.attendanceAdherence}%` }}
                            />
                          </div>
                          <span className="font-bold text-white">{client.attendanceAdherence}%</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-zinc-300 whitespace-nowrap">
                        <span className="font-medium text-white block">{client.nextSessionDate}</span>
                        <span className="text-[10px] text-zinc-500">Last: {client.lastSessionDate}</span>
                      </td>
                      <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedClientId(client.id)}
                          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-[#f97316] hover:text-black font-bold text-white text-xs transition-colors cursor-pointer whitespace-nowrap"
                        >
                          View Profile →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* =========================================================================
            VIEW B: CLIENT PROFILE CONTEXTUAL DETAIL VIEW (4 Sub-sections)
           ========================================================================= */
        <div className="space-y-6">
          {/* Back button & Athlete Title Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
            <button
              onClick={() => setSelectedClientId(null)}
              className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 self-start"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Client Directory</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onNavigateTab('workouts')}
                className="px-3.5 py-1.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase transition-colors cursor-pointer"
              >
                Assign / Update Plan
              </button>
              <button
                onClick={() => onNavigateTab('assessments')}
                className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase border border-white/10 transition-colors cursor-pointer"
              >
                Assessments
              </button>
            </div>
          </div>

          {/* Athlete Profile Header Card */}
          <div className="p-6 rounded-3xl bg-[#121217] border border-white/10 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src={selectedClient.avatarUrl}
                alt={selectedClient.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover ring-2 ring-[#f97316]"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-black text-white font-teko uppercase">
                    {selectedClient.name}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#f97316]/15 text-[#f97316] text-[10px] font-black uppercase border border-[#f97316]/30">
                    {selectedClient.memberNumber}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Goal Focus: <strong className="text-white">{selectedClient.goal}</strong>
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 pt-1">
                  <span>Assigned Coach: <strong className="text-white">{selectedClient.assignedTrainerName}</strong></span>
                  <span>•</span>
                  <span>Adherence: <strong className="text-emerald-400">{selectedClient.attendanceAdherence}%</strong></span>
                </div>
              </div>
            </div>

            {/* Health Consent & Status Badge */}
            <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-2 bg-black/40 p-4 rounded-2xl border border-white/5 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <Shield className="w-3.5 h-3.5" />
                <span>Health Information Consented</span>
              </div>
              <span className="text-zinc-400 text-[11px]">
                Completed Workouts: <strong className="text-white">{selectedClient.completedWorkoutsCount} sessions</strong>
              </span>
            </div>
          </div>

          {/* 4 Profile Subtabs */}
          <div className="flex border-b border-white/10 gap-1 sm:gap-2 overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'overview', label: 'A. Overview' },
              { id: 'workout', label: 'B. Workout Plan & Split' },
              { id: 'progress', label: 'C. Performance & Progress' },
              { id: 'notes', label: 'D. Coaching Notes & Feedback' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setProfileSubTab(tab.id as any)}
                className={`py-3 px-3.5 sm:px-4 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer relative whitespace-nowrap shrink-0 ${
                  profileSubTab === tab.id
                    ? 'text-[#f97316] font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
                {profileSubTab === tab.id && (
                  <motion.div
                    layoutId="profileSubtabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#f97316]"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Subtab 1: Overview */}
          {profileSubTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#f97316]" /> Fitness Objective & Adherence
                </h3>
                <div className="space-y-3 text-xs bg-black/40 p-4 rounded-2xl border border-white/5">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Primary Goal:</span>
                    <span className="text-white font-bold">{selectedClient.goal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Current Assigned Plan:</span>
                    <span className="text-[#f97316] font-bold">{selectedClient.currentPlanName || 'No plan assigned'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Workout Adherence:</span>
                    <span className="text-emerald-400 font-bold">{selectedClient.attendanceAdherence}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Next Scheduled Session:</span>
                    <span className="text-white font-bold">{selectedClient.nextSessionDate}</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#f97316]" /> Athlete Milestones & Badges
                </h3>
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-white/5 flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-[#f97316]/10 text-[#f97316]">
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-white text-xs block">4-Week Adherence Streak</span>
                      <span className="text-[11px] text-zinc-400">Logged 100% of prescribed sets without skipping a workout.</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-white text-xs block">Bench Press 1RM PR</span>
                      <span className="text-[11px] text-zinc-400">Increased maximum flat bench press to 245 lbs.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Subtab 2: Workout Plan */}
          {profileSubTab === 'workout' && (
            <div className="space-y-6">
              {clientPlan ? (() => {
                const completedLogByDay = new Map<number, WorkoutHistoryRecord>();
                clientWorkoutHistory.forEach((h) => {
                  if (
                    h.status === 'Completed' &&
                    typeof h.dayNumber === 'number' &&
                    (!h.planId || h.planId === clientPlan.id) &&
                    !completedLogByDay.has(h.dayNumber)
                  ) {
                    completedLogByDay.set(h.dayNumber, h);
                  }
                });
                const trainingDays = clientPlan.days.filter((d) => !d.isRestDay);
                const completedCount = trainingDays.filter((d) => completedLogByDay.has(d.dayNumber)).length;
                const progressPct =
                  trainingDays.length > 0 ? Math.round((completedCount / trainingDays.length) * 100) : 0;
                const nextPendingDayNum = trainingDays.find((d) => !completedLogByDay.has(d.dayNumber))?.dayNumber;

                return (
                  <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#f97316] block">
                          Prescribed Mesocycle (Version {clientPlan.version})
                        </span>
                        <h3 className="text-xl font-black text-white">{clientPlan.name}</h3>
                        <p className="text-xs text-zinc-400 mt-1 max-w-2xl">{clientPlan.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-white block">Week {clientPlan.currentWeek} of {clientPlan.durationWeeks}</span>
                        <span className="text-[11px] text-zinc-500 font-mono">{clientPlan.startDate} to {clientPlan.endDate}</span>
                      </div>
                    </div>

                    {/* Split Completion Bar */}
                    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-zinc-300 font-medium">
                          Athlete Progress:{' '}
                          <strong className="text-emerald-400">
                            {completedCount} of {trainingDays.length} Training Days Completed
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 sm:w-52">
                        <div className="flex-1 h-2 bg-zinc-900 rounded-full overflow-hidden border border-white/10">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono font-bold text-emerald-400 w-9 text-right">
                          {progressPct}%
                        </span>
                      </div>
                    </div>

                    {/* Days Split Cards */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                        Weekly Training Split ({clientPlan.days.length} Days Defined by Coach)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {clientPlan.days.map((day) => {
                          const completedLog = !day.isRestDay ? completedLogByDay.get(day.dayNumber) : undefined;
                          const isUpNext = !day.isRestDay && !completedLog && day.dayNumber === nextPendingDayNum;

                          return (
                            <div
                              key={day.dayNumber}
                              className={`p-4 rounded-2xl border transition-all ${
                                completedLog
                                  ? 'bg-emerald-500/10 border-emerald-500/35'
                                  : isUpNext
                                  ? 'bg-[#f97316]/10 border-[#f97316]/40'
                                  : day.isRestDay
                                  ? 'bg-zinc-950/40 border-dashed border-white/10'
                                  : 'bg-white/5 border-white/5'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span
                                  className={`text-xs font-black uppercase ${
                                    completedLog ? 'text-emerald-400' : 'text-[#f97316]'
                                  }`}
                                >
                                  {day.dayLabel} {day.dayOfWeek ? `(${day.dayOfWeek})` : ''}
                                </span>
                                {completedLog ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                    Completed
                                  </span>
                                ) : isUpNext ? (
                                  <span className="px-2 py-0.5 rounded bg-[#f97316] text-black text-[10px] font-black uppercase">
                                    Up Next
                                  </span>
                                ) : day.isRestDay ? (
                                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px] font-black uppercase">
                                    Rest Day
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-white/10 text-zinc-300 text-[10px] font-bold uppercase">
                                    Upcoming
                                  </span>
                                )}
                              </div>

                              <h5 className="font-bold text-sm text-white mb-2">{day.sessionTitle}</h5>

                              {day.isRestDay ? (
                                <p className="text-[11px] text-zinc-400">
                                  Scheduled active recovery. No strenuous loading.
                                </p>
                              ) : (
                                <div className="space-y-1.5 text-xs text-zinc-300">
                                  <span className="text-[10px] uppercase text-zinc-500 font-semibold block">
                                    {day.exercises.length} Prescribed Exercises • {day.estimatedDuration}
                                  </span>
                                  {day.exercises.map((ex) => (
                                    <div key={ex.id} className="flex justify-between py-1 border-b border-white/5 text-[11px]">
                                      <span className="font-medium text-white">{ex.name}</span>
                                      <span className="text-zinc-400">{ex.prescribedSets.length} sets</span>
                                    </div>
                                  ))}
                                  {completedLog && (
                                    <div className="mt-2 pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[10px] text-emerald-300 font-mono">
                                      <span>Logged: {completedLog.date}</span>
                                      <span className="font-bold">{completedLog.tonnage}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <div className="p-12 rounded-3xl bg-[#121217] border border-white/5 text-center text-zinc-500">
                  <Dumbbell className="w-10 h-10 mx-auto mb-3 opacity-30 text-[#f97316]" />
                  <h4 className="text-base font-bold text-white mb-1">No Workout Plan Assigned</h4>
                  <p className="text-xs text-zinc-400 mb-4">
                    This athlete currently does not have an active trainer-prescribed workout plan.
                  </p>
                  <button
                    onClick={() => onNavigateTab('workouts')}
                    className="px-4 py-2 rounded-xl bg-[#f97316] text-black font-black text-xs uppercase"
                  >
                    Assign a Workout Plan Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Subtab 3: Progress & History */}
          {profileSubTab === 'progress' && (
            <div className="space-y-6">
              <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/5">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-[#f97316]" /> Completed Workout History (Client Performance Logs)
                  </h3>
                  <span className="text-xs text-zinc-400">
                    Logged independently by athlete
                  </span>
                </div>

                {clientWorkoutHistory.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center">
                    No workout logs recorded for this client yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/5 text-[10px] font-black uppercase text-zinc-500">
                          <th className="pb-3">Date</th>
                          <th className="pb-3">Day &amp; Session</th>
                          <th className="pb-3">Exercises / Duration</th>
                          <th className="pb-3">Volume Tonnage</th>
                          <th className="pb-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {clientWorkoutHistory.map((h) => (
                          <tr key={h.id} className="hover:bg-white/5">
                            <td className="py-3 text-zinc-300 font-mono whitespace-nowrap">{h.date}</td>
                            <td className="py-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                {h.dayNumber && (
                                  <span className="px-2 py-0.5 rounded bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316] font-mono font-bold text-[10px]">
                                    Day {h.dayNumber}
                                  </span>
                                )}
                                <span className="text-white font-bold">{h.name}</span>
                              </div>
                              {h.memberNotes && (
                                <p className="text-[11px] text-zinc-400 italic mt-1">
                                  Athlete note: &ldquo;{h.memberNotes}&rdquo;
                                </p>
                              )}
                            </td>
                            <td className="py-3 text-zinc-400 whitespace-nowrap">
                              {h.exercisesCount} exercises • {h.duration}
                            </td>
                            <td className="py-3 text-[#f97316] font-bold whitespace-nowrap">{h.tonnage}</td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                {h.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Assessments preview */}
              <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/5">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Recorded Fitness Assessments ({clientAssessments.length})
                  </h3>
                  <button
                    onClick={() => onNavigateTab('assessments')}
                    className="text-xs font-bold text-[#f97316] hover:underline cursor-pointer"
                  >
                    Open Assessments Tab →
                  </button>
                </div>
                {clientAssessments.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">No assessments recorded for this client yet.</p>
                ) : (
                  <div className="space-y-3">
                    {clientAssessments.map(a => (
                      <div key={a.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex justify-between items-center text-xs">
                        <div>
                          <span className="text-[10px] font-black uppercase text-[#f97316] block">{a.type} · {a.date}</span>
                          <span className="font-bold text-white text-sm">{a.observations}</span>
                        </div>
                        <span className="px-2 py-1 rounded bg-black/40 text-zinc-300 font-mono text-[11px]">
                          {a.metrics.length} Metrics Tested
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Subtab 4: Coaching Notes & Feedback */}
          {profileSubTab === 'notes' && (
            <div className="space-y-6">
              {/* Add Note Form */}
              <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#f97316]" /> Record Coaching Observation or Feedback
                </h3>

                <form onSubmit={handleAddNote} className="space-y-4">
                  <textarea
                    rows={3}
                    required
                    placeholder="Document biomechanical cues, mobility observations, or nutritional advice..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={newNoteIsPrivate}
                        onChange={(e) => setNewNoteIsPrivate(e.target.checked)}
                        className="rounded border-white/20 bg-black text-[#f97316] focus:ring-[#f97316]"
                      />
                      <span className="font-medium">
                        {newNoteIsPrivate ? (
                          <span className="flex items-center gap-1 text-amber-400">
                            <Lock className="w-3.5 h-3.5" /> Private to Coaching Staff (Hidden from Member)
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-emerald-400">
                            <Eye className="w-3.5 h-3.5" /> Publish to Member Client Portal
                          </span>
                        )}
                      </span>
                    </label>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider cursor-pointer"
                    >
                      Save Coaching Note
                    </button>
                  </div>
                </form>
              </div>

              {/* Existing Notes Feed */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                  Recorded Coaching Log History
                </h4>
                {selectedClient.coachingNotes.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center">No notes recorded for this athlete.</p>
                ) : (
                  selectedClient.coachingNotes.map((note) => (
                    <div
                      key={note.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        note.isPrivate
                          ? 'bg-amber-950/15 border-amber-500/20'
                          : 'bg-emerald-950/15 border-emerald-500/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white">{note.authorName}</span>
                          <span className="text-[10px] text-zinc-500">{note.timestamp}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase flex items-center gap-1 ${
                          note.isPrivate
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {note.isPrivate ? <Lock className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                          {note.isPrivate ? 'Private Staff Note' : 'Member Visible Feedback'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-200 leading-relaxed">{note.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
