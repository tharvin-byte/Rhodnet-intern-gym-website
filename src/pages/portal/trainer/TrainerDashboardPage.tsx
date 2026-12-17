import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Dumbbell,
  ClipboardCheck,
  ArrowRight,
  Search,
  ChevronRight,
  Flame,
  Activity,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import type { User as AuthUser } from '../../../types/auth';
import { getSessionBadgeStyle } from '../../../types/portal';
import type { TrainerTab, TrainerClientRecord, TrainerScheduleSession } from '../../../types/portal';
import { portalDataService } from '../../../services/portalDataService';

interface TrainerDashboardPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: TrainerTab, param?: string) => void;
  onOpenCreateWorkout?: () => void;
  onOpenNewAssessment?: () => void;
}

export const TrainerDashboardPage: React.FC<TrainerDashboardPageProps> = ({
  currentUser,
  onNavigateTab,
  onOpenCreateWorkout,
  onOpenNewAssessment,
}) => {
  const [stats, setStats] = useState({
    todaySessionsCount: 0,
    assignedClientsCount: 0,
    completedSessionsCount: 0,
    followUpsCount: 0,
    alerts: [] as Array<{
      id: string;
      type: string;
      title: string;
      subtitle: string;
      linkTab: string;
      linkId?: string;
    }>,
  });

  const [todaySessions, setTodaySessions] = useState<TrainerScheduleSession[]>([]);
  const [clients, setClients] = useState<TrainerClientRecord[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedSessionModal, setSelectedSessionModal] = useState<TrainerScheduleSession | null>(null);

  useEffect(() => {
    loadDashboardData();
    const unsub = portalDataService.subscribe(loadDashboardData);
    return () => unsub();
  }, [currentUser.id]);

  const loadDashboardData = () => {
    const dashboardStats = portalDataService.getTrainerDashboardStats(currentUser.id);
    setStats(dashboardStats);

    const sessions = portalDataService.getTrainerSessions(currentUser.id);
    setTodaySessions(sessions.slice(0, 5));

    const assignedClients = portalDataService.getTrainerClients(currentUser.id);
    setClients(assignedClients);
  };

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.memberNumber.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.goal.toLowerCase().includes(clientSearch.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* =========================================================================
          PAGE HEADER
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316] text-[11px] font-black uppercase tracking-wider mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>Staff Coaching Headquarters</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Trainer Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Welcome, <strong className="text-white">{currentUser.name}</strong>. Here is your daily operational schedule and athlete priority list.
          </p>
        </div>

        {/* Quick Date Badge */}
        <div className="flex items-center gap-3 self-start sm:self-auto bg-[#121217] px-4 py-2.5 rounded-2xl border border-white/5">
          <Calendar className="w-4 h-4 text-[#f97316]" />
          <div className="text-left">
            <span className="block text-[10px] uppercase font-bold text-zinc-400">Current Workday</span>
            <span className="text-xs font-black text-white">
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TODAY AT A GLANCE (4 SUMMARY METRIC CARDS)
         ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Today's Sessions */}
        <button
          onClick={() => onNavigateTab('schedule')}
          className="p-5 rounded-3xl bg-[#121217] border border-white/5 hover:border-[#f97316]/40 text-left transition-all group hover:scale-[1.01] cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Today's Sessions</span>
            <div className="p-2.5 rounded-2xl bg-[#f97316]/10 text-[#f97316] group-hover:bg-[#f97316] group-hover:text-black transition-colors">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {stats.todaySessionsCount}
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 group-hover:text-white transition-colors">
            View calendar schedule <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </span>
        </button>

        {/* 2. Assigned Clients */}
        <button
          onClick={() => onNavigateTab('clients')}
          className="p-5 rounded-3xl bg-[#121217] border border-white/5 hover:border-[#f97316]/40 text-left transition-all group hover:scale-[1.01] cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Assigned Clients</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 group-hover:bg-[#f97316] group-hover:text-black transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {stats.assignedClientsCount}
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 group-hover:text-white transition-colors">
            Manage active rosters <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </span>
        </button>

        {/* 3. Completed Sessions */}
        <button
          onClick={() => onNavigateTab('schedule')}
          className="p-5 rounded-3xl bg-[#121217] border border-white/5 hover:border-emerald-500/40 text-left transition-all group hover:scale-[1.01] cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Completed Today</span>
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-colors">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {stats.completedSessionsCount}
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 group-hover:text-white transition-colors">
            Attendance recorded <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </span>
        </button>

        {/* 4. Workout Plans */}
        <button
          onClick={() => onNavigateTab('workouts')}
          className="p-5 rounded-3xl bg-[#121217] border border-white/5 hover:border-[#f97316]/40 text-left transition-all group hover:scale-[1.01] cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Workout Plans</span>
            <div className="p-2.5 rounded-2xl bg-[#f97316]/10 text-[#f97316] group-hover:bg-[#f97316] group-hover:text-black transition-colors">
              <Dumbbell className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            {clients.length}
          </div>
          <span className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 group-hover:text-white transition-colors">
            Manage plans & splits <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </span>
        </button>
      </div>

      {/* =========================================================================
          MIDDLE SECTION: TODAY'S SCHEDULE & NEEDS YOUR ATTENTION
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Middle Left: Today's Schedule (7 cols) */}
        <div className="lg:col-span-7 bg-[#121217] rounded-3xl p-6 border border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#f97316]" /> Today's Schedule
              </h2>
              <p className="text-xs text-zinc-400">Chronological training and consultation line-up</p>
            </div>
            <button
              onClick={() => onNavigateTab('schedule')}
              className="text-xs font-bold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
            >
              View Full Schedule <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todaySessions.length === 0 ? (
            <div className="text-center py-10 text-zinc-500 text-xs">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
              You have no scheduled sessions on the calendar today.
            </div>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((session) => (
                <div
                  key={session.id}
                  className="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="text-center shrink-0 w-16 py-1.5 px-2 rounded-xl bg-black/40 border border-white/5">
                      <span className="block text-xs font-black text-white">{session.startTime}</span>
                      <span className="block text-[10px] text-zinc-400 font-semibold">{session.endTime}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-bold text-white group-hover:text-[#f97316] transition-colors">
                          {session.title}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${getSessionBadgeStyle(session.type)}`}>
                          {session.type}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-zinc-400 flex-wrap">
                        {session.clientName && (
                          <span className="text-zinc-200 font-semibold">
                            Client: {session.clientName}
                          </span>
                        )}
                        {session.roster && (
                          <span className="text-zinc-300">
                            Roster: {session.roster.length} Athletes
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-zinc-400">
                          <MapPin className="w-3 h-3 text-zinc-500" />
                          {session.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                      session.attendanceStatus === 'Attended'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {session.attendanceStatus === 'Attended' ? 'Attended' : 'Scheduled'}
                    </span>
                    <button
                      onClick={() => setSelectedSessionModal(session)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/10 cursor-pointer"
                    >
                      View Session
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Middle Right: Needs Your Attention (5 cols) */}
        <div className="lg:col-span-5 bg-[#121217] rounded-3xl p-6 border border-white/5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#f97316]" /> Needs Your Attention
                </h2>
                <p className="text-xs text-zinc-400">Real-time coaching alerts & review triggers</p>
              </div>
              <button
                onClick={() => onNavigateTab('workouts')}
                className="text-xs font-bold text-[#f97316] hover:underline cursor-pointer"
              >
                Review Plans
              </button>
            </div>

            <div className="space-y-3">
              {stats.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-[#f97316]/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#f97316] animate-pulse" />
                      <span className="text-xs font-black text-white">{alert.title}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[9px] font-extrabold uppercase bg-[#f97316]/15 text-[#f97316]">
                      {alert.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 mb-2 leading-relaxed">
                    {alert.subtitle}
                  </p>
                  <button
                    onClick={() => onNavigateTab(alert.linkTab as TrainerTab, alert.linkId)}
                    className="text-[11px] font-bold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Take action now <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Adherence Summary Box */}
          <div className="mt-5 p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-black border border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <span className="block text-xs font-bold text-white">Client Adherence Rate</span>
                <span className="text-[10px] text-zinc-400">92.4% weekly prescribed workout completion</span>
              </div>
            </div>
            <span className="text-lg font-black text-emerald-400">92.4%</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MY CLIENTS DIRECTORY PREVIEW
         ========================================================================= */}
      <div className="bg-[#121217] rounded-3xl p-6 border border-white/5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-black uppercase tracking-tight text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#f97316]" /> My Assigned Athletes
            </h2>
            <p className="text-xs text-zinc-400">Active roster members under your coaching supervision</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search athletes or goals..."
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
              />
            </div>
            <button
              onClick={() => onNavigateTab('clients')}
              className="text-xs font-bold text-[#f97316] hover:underline shrink-0 cursor-pointer"
            >
              View Full Directory →
            </button>
          </div>
        </div>

        {/* Clients Table */}
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/5 text-[10px] font-black uppercase tracking-wider text-zinc-500">
                <th className="pb-3 pl-2 pr-4 whitespace-nowrap">Athlete</th>
                <th className="pb-3 px-4 whitespace-nowrap">Goal Focus</th>
                <th className="pb-3 px-4 whitespace-nowrap">Current Plan</th>
                <th className="pb-3 px-4 whitespace-nowrap">Adherence</th>
                <th className="pb-3 px-4 whitespace-nowrap">Last Active</th>
                <th className="pb-3 pl-4 pr-2 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-white/5 transition-colors group">
                  <td className="py-3.5 pl-2 pr-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <img
                        src={client.avatarUrl}
                        alt={client.name}
                        className="w-8 h-8 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-white group-hover:text-[#f97316] transition-colors block">
                          {client.name}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {client.memberNumber}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-300 font-medium whitespace-nowrap">
                    {client.goal}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-white font-semibold block truncate max-w-[180px]">
                      {client.currentPlanName || 'No plan assigned'}
                    </span>
                    <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                      client.planStatus === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}>
                      {client.planStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden shrink-0">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-[#f97316]"
                          style={{ width: `${client.attendanceAdherence}%` }}
                        />
                      </div>
                      <span className="font-bold text-white text-[11px]">{client.attendanceAdherence}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-400 text-[11px] whitespace-nowrap">
                    {client.lastSessionDate}
                  </td>
                  <td className="py-3.5 pl-4 pr-2 text-right whitespace-nowrap">
                    <button
                      onClick={() => onNavigateTab('clients', client.id)}
                      className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-[#f97316] hover:text-black font-bold text-white text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
          QUICK ACTIONS BAR
         ========================================================================= */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-[#121217] via-[#16161d] to-[#121217] border border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#f97316] block">
            Operational Shortcuts
          </span>
          <span className="text-sm font-black uppercase text-white">
            Quick Actions For Today
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              if (onOpenCreateWorkout) onOpenCreateWorkout();
              else onNavigateTab('workouts');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#f97316]/20"
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Create Workout</span>
          </button>

          <button
            onClick={() => {
              if (onOpenNewAssessment) onOpenNewAssessment();
              else onNavigateTab('assessments');
            }}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 border border-white/10 transition-colors cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#f97316]" />
            <span>Record Assessment</span>
          </button>

          <button
            onClick={() => onNavigateTab('schedule')}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 border border-white/10 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
            <span>View Schedule</span>
          </button>

          <button
            onClick={() => onNavigateTab('clients')}
            className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 border border-white/10 transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-zinc-400" />
            <span>Manage Clients</span>
          </button>
        </div>
      </div>

      {/* Session Quick Modal */}
      {selectedSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121217] border border-white/10 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] font-black uppercase text-[#f97316]">
                  {selectedSessionModal.type}
                </span>
                <h3 className="text-lg font-black text-white">
                  {selectedSessionModal.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSessionModal(null)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs bg-black/40 p-4 rounded-2xl border border-white/5">
              <div className="flex justify-between">
                <span className="text-zinc-400">Date & Time:</span>
                <span className="text-white font-bold">{selectedSessionModal.date} · {selectedSessionModal.startTime} - {selectedSessionModal.endTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Location:</span>
                <span className="text-white font-bold">{selectedSessionModal.location}</span>
              </div>
              {selectedSessionModal.clientName && (
                <div className="flex justify-between">
                  <span className="text-zinc-400">Client:</span>
                  <span className="text-[#f97316] font-bold">{selectedSessionModal.clientName} ({selectedSessionModal.clientMemberNumber})</span>
                </div>
              )}
              {selectedSessionModal.notes && (
                <div className="pt-2 border-t border-white/5">
                  <span className="text-zinc-400 block mb-1">Trainer Session Notes:</span>
                  <p className="text-zinc-200">{selectedSessionModal.notes}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedSessionModal(null)}
                className="px-4 py-2 rounded-xl bg-white/5 text-zinc-300 font-bold text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelectedSessionModal(null);
                  onNavigateTab('schedule');
                }}
                className="px-4 py-2 rounded-xl bg-[#f97316] text-black font-black text-xs uppercase"
              >
                Open in Full Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
