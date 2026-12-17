import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Repeat,
  Tag,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import { getSessionBadgeStyle } from '../../../types/portal';
import type { TrainerTab, TrainerScheduleSession } from '../../../types/portal';
import { portalDataService } from '../../../services/portalDataService';
import { toast } from 'sonner';

export const AVAILABLE_FOCUS_TAGS = [
  'Strength & Hypertrophy',
  'Conditioning / Cardio',
  'Mobility & Recovery',
  'Biomechanics & Form',
  'Core & Stability',
  'High Intensity',
  'General Fitness',
  'Assessment Check',
];

interface TrainerSchedulePageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: TrainerTab, param?: string) => void;
}

export const TrainerSchedulePage: React.FC<TrainerSchedulePageProps> = ({
  currentUser,
  onNavigateTab,
}) => {
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [sessions, setSessions] = useState<TrainerScheduleSession[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedSession, setSelectedSession] = useState<TrainerScheduleSession | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New session form state
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<string>('Personal Training');
  const [customTypeName, setCustomTypeName] = useState('');
  const [selectedFocusTags, setSelectedFocusTags] = useState<string[]>([]);
  const [isMultiSession, setIsMultiSession] = useState(false);
  const [repeatFrequency, setRepeatFrequency] = useState<'weekly' | 'daily' | 'biweekly'>('weekly');
  const [sessionCount, setSessionCount] = useState<number>(3);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:00');
  const [newLocation, setNewLocation] = useState('Platform 4 - High Performance Zone');
  const [newClientId, setNewClientId] = useState('usr-client-01');
  const [newNotes, setNewNotes] = useState('');

  const toggleFocusTag = (tag: string) => {
    setSelectedFocusTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  useEffect(() => {
    loadSessions();
    const unsub = portalDataService.subscribe(loadSessions);
    return () => unsub();
  }, [currentUser.id]);

  const loadSessions = () => {
    const list = portalDataService.getTrainerSessions(currentUser.id);
    setSessions(list);
    if (list.length > 0 && !selectedSession) {
      setSelectedSession(list[0]);
    }
  };

  const handlePrevDate = () => {
    const next = new Date(selectedDate);
    if (viewMode === 'day') next.setDate(next.getDate() - 1);
    else if (viewMode === 'week') next.setDate(next.getDate() - 7);
    else next.setMonth(next.getMonth() - 1);
    setSelectedDate(next);
  };

  const handleNextDate = () => {
    const next = new Date(selectedDate);
    if (viewMode === 'day') next.setDate(next.getDate() + 1);
    else if (viewMode === 'week') next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
    setSelectedDate(next);
  };

  const handleAttendance = (status: 'Attended' | 'No-Show' | 'Cancelled') => {
    if (!selectedSession) return;
    const updated = portalDataService.recordSessionAttendance(selectedSession.id, status);
    if (updated) {
      setSelectedSession({ ...updated });
      loadSessions();
      toast.success(`Attendance recorded as "${status}" for ${updated.title}`);
    }
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error('Session title is required');
      return;
    }

    const clients = portalDataService.getTrainerClients(currentUser.id);
    const client = clients.find(c => c.id === newClientId);
    const finalType = newType === 'Custom' ? (customTypeName.trim() || 'Custom Gym Session') : newType;

    if (isMultiSession && sessionCount > 1) {
      const batchId = 'batch-' + Date.now();
      const sessionsToCreate = [];

      for (let i = 0; i < sessionCount; i++) {
        // Calculate date offset
        const base = new Date(newDate + 'T12:00:00');
        let dayOffset = 0;
        if (repeatFrequency === 'daily') {
          dayOffset = i;
        } else if (repeatFrequency === 'weekly') {
          dayOffset = i * 7;
        } else if (repeatFrequency === 'biweekly') {
          dayOffset = Math.floor(i / 2) * 7 + (i % 2 === 1 ? 3 : 0);
        }
        base.setDate(base.getDate() + dayOffset);
        const y = base.getFullYear();
        const m = String(base.getMonth() + 1).padStart(2, '0');
        const d = String(base.getDate()).padStart(2, '0');
        const calculatedDate = `${y}-${m}-${d}`;

        sessionsToCreate.push({
          title: `${newTitle.trim()} (Session ${i + 1}/${sessionCount})`,
          type: finalType,
          focusTags: selectedFocusTags.length > 0 ? [...selectedFocusTags] : undefined,
          date: calculatedDate,
          startTime: newStartTime,
          endTime: newEndTime,
          durationMinutes: 60,
          location: newLocation,
          trainerId: currentUser.id,
          trainerName: currentUser.name,
          clientId: client?.id,
          clientName: client?.name,
          clientMemberNumber: client?.memberNumber,
          clientGoal: client?.goal,
          bookingStatus: 'Confirmed' as const,
          attendanceStatus: 'Pending' as const,
          notes: newNotes.trim() || undefined,
          isRecurring: true,
          recurrenceFrequency: repeatFrequency,
          recurrenceCount: sessionCount,
          batchId,
          batchIndex: i + 1,
        });
      }

      const createdList = portalDataService.createMultipleScheduleSessions(sessionsToCreate);
      toast.success(`Successfully booked ${createdList.length} sessions for ${client?.name || 'Athlete'}!`);
      setIsAddModalOpen(false);
      loadSessions();
      if (createdList.length > 0) {
        setSelectedSession(createdList[0]);
      }
    } else {
      const created = portalDataService.createScheduleSession({
        title: newTitle.trim(),
        type: finalType,
        focusTags: selectedFocusTags.length > 0 ? [...selectedFocusTags] : undefined,
        date: newDate,
        startTime: newStartTime,
        endTime: newEndTime,
        durationMinutes: 60,
        location: newLocation,
        trainerId: currentUser.id,
        trainerName: currentUser.name,
        clientId: client?.id,
        clientName: client?.name,
        clientMemberNumber: client?.memberNumber,
        clientGoal: client?.goal,
        bookingStatus: 'Confirmed',
        attendanceStatus: 'Pending',
        notes: newNotes.trim() || undefined,
      });

      toast.success('Training session scheduled successfully!');
      setIsAddModalOpen(false);
      loadSessions();
      setSelectedSession(created);
    }

    // Reset form
    setNewTitle('');
    setCustomTypeName('');
    setSelectedFocusTags([]);
    setIsMultiSession(false);
    setNewNotes('');
  };

  const filteredSessions = sessions.filter(s => {
    if (typeFilter !== 'all') {
      const matchType = (s.type || '').toLowerCase().includes(typeFilter.toLowerCase());
      const matchTags = s.focusTags?.some(t => (t || '').toLowerCase().includes(typeFilter.toLowerCase()));
      if (!matchType && !matchTags) return false;
    }
    if (statusFilter !== 'all') {
      if (statusFilter === 'Attended' && s.attendanceStatus !== 'Attended') return false;
      if (statusFilter === 'Pending' && s.attendanceStatus !== 'Pending') return false;
      if (statusFilter === 'No-Show' && s.attendanceStatus !== 'No-Show') return false;
      if (statusFilter === 'Cancelled' && (s.attendanceStatus !== 'Cancelled' && s.bookingStatus !== 'Cancelled')) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* =========================================================================
          PAGE HEADER & VIEW CONTROLS
         ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            My Schedule & Sessions
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage your personal training consultations, group classes, and verify athlete attendance.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="self-start sm:self-auto px-4 py-2.5 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-[#f97316]/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Session</span>
        </button>
      </div>

      {/* Date Navigation & Filters Toolbar */}
      <div className="p-4 rounded-3xl bg-[#121217] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* View Mode Toggle: Day / Week / Month */}
        <div className="flex items-center p-1 rounded-2xl bg-black/40 border border-white/5 self-stretch sm:self-auto justify-center">
          <button
            onClick={() => setViewMode('day')}
            className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
              viewMode === 'day' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Day View
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
              viewMode === 'week' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Week View
          </button>
          <button
            onClick={() => setViewMode('month')}
            className={`px-4 py-1.5 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
              viewMode === 'month' ? 'bg-[#f97316] text-black shadow' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Month View
          </button>
        </div>

        {/* Date Pager */}
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrevDate}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/5 cursor-pointer"
            aria-label="Previous date"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs sm:text-sm font-black text-white min-w-[140px] text-center">
            {viewMode === 'day' && selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            {viewMode === 'week' && `Week of ${selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
            {viewMode === 'month' && selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={handleNextDate}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/5 cursor-pointer"
            aria-label="Next date"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Type & Status Filters */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#f97316]"
          >
            <option value="all">All Session Types</option>
            <option value="Personal Training">Personal Training</option>
            <option value="Strength & Conditioning">Strength & Conditioning</option>
            <option value="General Gym Workout">General Gym Workout (Normal Gym)</option>
            <option value="Group Class">Group Class</option>
            <option value="HIIT & Functional">HIIT & Functional</option>
            <option value="Calisthenics">Calisthenics</option>
            <option value="Assessment">Assessment</option>
            <option value="Mobility & Recovery">Mobility & Recovery</option>
            <option value="Consultation">Consultation</option>
            <option value="Olympic Weightlifting">Olympic Weightlifting</option>
            <option value="Prenatal & Postnatal">Prenatal & Postnatal</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#f97316]"
          >
            <option value="all">All Attendance</option>
            <option value="Pending">Scheduled (Pending)</option>
            <option value="Attended">Attended</option>
            <option value="No-Show">No-Show</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* =========================================================================
          MAIN SCHEDULE SPLIT: CALENDAR LIST + SELECTED SESSION DRAWER
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Sessions List (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {filteredSessions.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#121217] border border-white/5 text-center text-zinc-500">
              <CalendarIcon className="w-10 h-10 mx-auto mb-3 opacity-30 text-[#f97316]" />
              <h3 className="text-base font-bold text-white mb-1">No Sessions Match Your Filter</h3>
              <p className="text-xs text-zinc-400">
                You have no scheduled appointments for this day or filter criteria.
              </p>
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isSelected = selectedSession?.id === session.id;
              return (
                <div
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  className={`p-4 rounded-3xl border transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'bg-[#181820] border-[#f97316] shadow-xl shadow-[#f97316]/10'
                      : 'bg-[#121217] border-white/5 hover:border-white/15'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-[#f97316]" />
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="text-center shrink-0 w-16 py-2 px-1 rounded-2xl bg-black/50 border border-white/5">
                        <span className="block text-xs font-black text-white">{session.startTime}</span>
                        <span className="block text-[10px] text-zinc-400 font-semibold">{session.endTime}</span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white">{session.title}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${getSessionBadgeStyle(session.type)}`}>
                            {session.type}
                          </span>
                          {session.batchIndex && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20 flex items-center gap-1">
                              <Repeat className="w-2.5 h-2.5" /> Part {session.batchIndex}
                            </span>
                          )}
                          {session.focusTags?.map(tag => (
                            <span key={tag} className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-white/5 text-zinc-300 border border-white/10">
                              #{tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-zinc-400 flex-wrap">
                          {session.clientName && (
                            <span className="text-zinc-200 font-semibold flex items-center gap-1">
                              <User className="w-3.5 h-3.5 text-[#f97316]" /> {session.clientName}
                            </span>
                          )}
                          {session.roster && (
                            <span className="text-zinc-300 flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-purple-400" /> {session.roster.length} Athletes
                            </span>
                          )}
                          <span className="flex items-center gap-1 text-zinc-400">
                            <MapPin className="w-3 h-3 text-zinc-500" /> {session.location}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1.5">
                      <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase ${
                        session.attendanceStatus === 'Attended'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : session.attendanceStatus === 'No-Show'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                          : session.attendanceStatus === 'Cancelled'
                          ? 'bg-zinc-800 text-zinc-400'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {session.attendanceStatus}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {session.date}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side: Selected Session Details & Attendance Panel (5 cols) */}
        <div className="lg:col-span-5 sticky top-20">
          {selectedSession ? (
            <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-white/5">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#f97316] block mb-1">
                    Selected Appointment
                  </span>
                  <h2 className="text-xl font-black text-white">
                    {selectedSession.title}
                  </h2>
                </div>
                <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase ${
                  selectedSession.attendanceStatus === 'Attended'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : selectedSession.attendanceStatus === 'No-Show'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  {selectedSession.attendanceStatus}
                </span>
              </div>

              {/* Session Type & Focus Tags Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase ${getSessionBadgeStyle(selectedSession.type)}`}>
                  {selectedSession.type}
                </span>
                {selectedSession.batchIndex && (
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20 flex items-center gap-1">
                    <Repeat className="w-3 h-3" /> Session {selectedSession.batchIndex} of Series
                  </span>
                )}
                {selectedSession.focusTags?.map(tag => (
                  <span key={tag} className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white/5 text-zinc-300 border border-white/10 flex items-center gap-1">
                    <Tag className="w-2.5 h-2.5 text-[#f97316]" /> {tag}
                  </span>
                ))}
              </div>

              {/* Time & Location Details */}
              <div className="space-y-3 bg-black/40 p-4 rounded-2xl border border-white/5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-zinc-500" /> Time & Duration:
                  </span>
                  <span className="font-bold text-white">
                    {selectedSession.startTime} - {selectedSession.endTime} ({selectedSession.durationMinutes}m)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5 text-zinc-500" /> Date:
                  </span>
                  <span className="font-bold text-white">{selectedSession.date}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-500" /> Training Zone:
                  </span>
                  <span className="font-bold text-white">{selectedSession.location}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-zinc-500" /> Supervising Coach:
                  </span>
                  <span className="font-bold text-white">{selectedSession.trainerName}</span>
                </div>
              </div>

              {/* Client or Roster Info */}
              {selectedSession.clientName && (
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-[10px] font-black uppercase text-zinc-400">Assigned Athlete</span>
                    <button
                      onClick={() => onNavigateTab('clients', selectedSession.clientId)}
                      className="text-[11px] font-bold text-[#f97316] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      View Profile <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f97316] to-amber-700 text-black font-black flex items-center justify-center text-sm">
                      {selectedSession.clientName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-white text-sm block">{selectedSession.clientName}</span>
                      <span className="text-[11px] text-zinc-400">{selectedSession.clientMemberNumber} · {selectedSession.clientGoal}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Group Roster if applicable */}
              {selectedSession.roster && (
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <span className="text-[10px] font-black uppercase text-zinc-400">
                      Participant Roster ({selectedSession.roster.length} Confirmed)
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {selectedSession.roster.map(r => (
                      <div key={r.id} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-black/30">
                        <span className="font-medium text-zinc-200">{r.name}</span>
                        <span className="text-[10px] text-zinc-400 font-mono">{r.memberNumber}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Trainer Session Notes */}
              {selectedSession.notes && (
                <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 text-xs">
                  <span className="text-[10px] font-black uppercase text-zinc-400 block mb-1">Session Notes & Biomechanical Focus</span>
                  <p className="text-zinc-200 leading-relaxed">{selectedSession.notes}</p>
                </div>
              )}

              {/* Record Attendance Action Hub */}
              <div className="pt-2 border-t border-white/5 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-white block">
                  Record Athlete Attendance
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => handleAttendance('Attended')}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      selectedSession.attendanceStatus === 'Attended'
                        ? 'bg-emerald-500 text-black font-black ring-2 ring-emerald-400'
                        : 'bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Attended</span>
                  </button>

                  <button
                    onClick={() => handleAttendance('No-Show')}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      selectedSession.attendanceStatus === 'No-Show'
                        ? 'bg-red-500 text-white font-black ring-2 ring-red-400'
                        : 'bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-500/30'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>No-Show</span>
                  </button>

                  <button
                    onClick={() => handleAttendance('Cancelled')}
                    className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      selectedSession.attendanceStatus === 'Cancelled'
                        ? 'bg-zinc-700 text-white font-black ring-2 ring-zinc-500'
                        : 'bg-white/5 hover:bg-white/10 text-zinc-400 border border-white/10'
                    }`}
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Cancelled</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#121217] rounded-3xl p-8 border border-white/5 text-center text-zinc-500 text-xs">
              Select a session from the list to view athlete details and record attendance.
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          ADD SESSION MODAL
         ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl relative space-y-4"
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-black text-white font-teko uppercase">
                  Schedule Training Session
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Prescribe single or multiple recurring workout sessions
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1 font-semibold">Session Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1-on-1 Deadlift Mechanics & Bracing"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Session Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                  >
                    <optgroup label="Standard Coaching & Floor Formats">
                      <option value="Personal Training">Personal Training</option>
                      <option value="Strength & Conditioning">Strength & Conditioning</option>
                      <option value="General Gym Workout">General Gym Workout (Normal Gym)</option>
                      <option value="Group Class">Group Class</option>
                    </optgroup>
                    <optgroup label="Specialized Disciplines">
                      <option value="HIIT & Functional">HIIT & Functional Circuit</option>
                      <option value="Calisthenics">Calisthenics & Bodyweight</option>
                      <option value="Assessment">Assessment</option>
                      <option value="Mobility & Recovery">Mobility & Recovery</option>
                      <option value="Consultation">Consultation</option>
                      <option value="Olympic Weightlifting">Olympic Weightlifting & Powerlifting</option>
                      <option value="Prenatal & Postnatal">Prenatal & Postnatal Coaching</option>
                    </optgroup>
                    <optgroup label="Custom Discipline">
                      <option value="Custom">Custom / Other Discipline...</option>
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Athlete / Client</label>
                  <select
                    value={newClientId}
                    onChange={(e) => setNewClientId(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                  >
                    {portalDataService.getTrainerClients(currentUser.id).map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.memberNumber})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Custom Session Type Input if "Custom" selected */}
              {newType === 'Custom' && (
                <div className="p-3 rounded-2xl bg-orange-500/10 border border-[#f97316]/30 space-y-1">
                  <label className="block text-[#f97316] font-semibold text-[11px] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Specify Custom Session Type
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Normal Gym, Boxing Conditioning, Kettlebell Complex"
                    value={customTypeName}
                    onChange={(e) => setCustomTypeName(e.target.value)}
                    className="w-full bg-black/60 border border-[#f97316] rounded-xl p-2.5 text-white focus:outline-none text-xs"
                  />
                </div>
              )}

              {/* Multi-discipline / Focus Tags (Multiple Session Types) */}
              <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <label className="text-zinc-300 font-semibold flex items-center gap-1.5 text-[11px]">
                    <Tag className="w-3 h-3 text-[#f97316]" /> Session Focus Tags & Disciplines (Optional)
                  </label>
                  <span className="text-[10px] text-zinc-500">Multi-select</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_FOCUS_TAGS.map((tag) => {
                    const isSelected = selectedFocusTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleFocusTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#f97316] text-black ring-1 ring-[#f97316]'
                            : 'bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/5'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Schedule Multiple Sessions / Recurring Batch */}
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5 text-[#f97316]" /> Schedule Multiple Sessions
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      Book recurring training sessions in a batch
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setIsMultiSession(false)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        !isMultiSession
                          ? 'bg-[#f97316] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMultiSession(true)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        isMultiSession
                          ? 'bg-[#f97316] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Multiple Batch
                    </button>
                  </div>
                </div>

                {isMultiSession && (
                  <div className="space-y-3 pt-2 border-t border-white/5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold text-[11px]">Repeat Frequency</label>
                        <select
                          value={repeatFrequency}
                          onChange={(e) => setRepeatFrequency(e.target.value as any)}
                          className="w-full bg-black/60 border border-white/10 rounded-xl p-2 text-white focus:outline-none focus:border-[#f97316] text-xs"
                        >
                          <option value="weekly">Weekly (Same Day Each Week)</option>
                          <option value="daily">Daily (Consecutive Days)</option>
                          <option value="biweekly">Twice a Week (e.g. Mon & Thu)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold text-[11px]">Total Sessions</label>
                        <div className="flex items-center gap-1.5">
                          {[2, 3, 4, 6].map(num => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setSessionCount(num)}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                sessionCount === num
                                  ? 'bg-[#f97316] text-black'
                                  : 'bg-white/5 text-zinc-400 hover:text-white'
                              }`}
                            >
                              {num}x
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[11px] text-[#f97316] flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Will automatically create and schedule <strong>{sessionCount} sessions</strong> starting on <strong>{newDate}</strong> ({repeatFrequency} at {newStartTime}).
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Date</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">Start Time</label>
                  <input
                    type="time"
                    required
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-semibold">End Time</label>
                  <input
                    type="time"
                    required
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold">Training Area / Station</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-semibold">Coaching Cues / Notes (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Specific workout prescription or biomechanical focus..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-[#f97316]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-[#f97316]/20"
                >
                  Confirm & Schedule
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
