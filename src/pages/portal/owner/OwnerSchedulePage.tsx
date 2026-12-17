import React, { useState, useEffect } from 'react';
import {
  Clock,
  Building2,
  Plus,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerSchedulePageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

interface ClassItem {
  id: string;
  name: string;
  category: 'Strength' | 'HIIT' | 'Mobility' | 'Olympic Lifting';
  branchId: string;
  branchName: string;
  room: string;
  instructorName: string;
  date: string;
  time: string;
  durationMinutes: number;
  capacity: number;
  bookedCount: number;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  enrolledMembers?: Array<{
    bookingId: string;
    clientId: string;
    clientName: string;
    memberNumber: string;
    status: string;
  }>;
}

const INITIAL_CLASSES: ClassItem[] = [
  {
    id: 'cls-01',
    name: 'Power HIIT & Metabolic Burn',
    category: 'HIIT',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    room: 'Turf Performance Track',
    instructorName: 'Sarah Lin',
    date: 'Today',
    time: '07:00 AM - 08:00 AM',
    durationMinutes: 60,
    capacity: 20,
    bookedCount: 19,
    status: 'Scheduled',
  },
  {
    id: 'cls-02',
    name: 'Olympic Snatch & Clean Seminar',
    category: 'Olympic Lifting',
    branchId: 'br-downtown',
    branchName: 'Downtown Metro Flagship',
    room: 'High Performance Lifting Bay',
    instructorName: 'Coach Marcus Vance',
    date: 'Today',
    time: '09:30 AM - 11:00 AM',
    durationMinutes: 90,
    capacity: 12,
    bookedCount: 12,
    status: 'Scheduled',
  },
  {
    id: 'cls-03',
    name: 'Spinal Decompression & Recovery Flow',
    category: 'Mobility',
    branchId: 'br-westend',
    branchName: 'West End Recovery Club',
    room: 'Hydro & Recovery Studio',
    instructorName: 'Emily Torres',
    date: 'Today',
    time: '12:00 PM - 12:45 PM',
    durationMinutes: 45,
    capacity: 16,
    bookedCount: 14,
    status: 'Scheduled',
  },
  {
    id: 'cls-04',
    name: 'Deadlift Velocity & Bar Speed',
    category: 'Strength',
    branchId: 'br-olympic',
    branchName: 'Olympic District Hub',
    room: 'Strength Arena B',
    instructorName: 'David Chen',
    date: 'Today',
    time: '05:30 PM - 06:45 PM',
    durationMinutes: 75,
    capacity: 15,
    bookedCount: 13,
    status: 'Scheduled',
  },
];

const INITIAL_ATTENDANCE = [
  { id: 'att-1', time: '08:42 AM', memberName: 'Alex Morgan', memberNumber: 'FC-84920', branch: 'Downtown Metro Flagship', method: 'Turnstile QR Scan', type: 'Self-Directed Training' },
  { id: 'att-2', time: '08:30 AM', memberName: 'Samantha Wright', memberNumber: 'FC-77410', branch: 'Olympic District Hub', method: 'Mobile Digital Pass', type: 'Class Booking' },
  { id: 'att-3', time: '07:55 AM', memberName: 'Carlos Mendoza', memberNumber: 'FC-65230', branch: 'Downtown Metro Flagship', method: 'Turnstile QR Scan', type: 'PT 1-on-1 Session' },
  { id: 'att-4', time: '07:15 AM', memberName: 'David Miller', memberNumber: 'FC-99120', branch: 'Downtown Metro Flagship', method: 'Front Desk Check-in', type: 'Self-Directed Training' },
  { id: 'att-5', time: '06:48 AM', memberName: 'Jessica Taylor', memberNumber: 'FC-54120', branch: 'West End Recovery Club', method: 'Mobile Digital Pass', type: 'Cryo Spa Session' },
];

export const OwnerSchedulePage: React.FC<OwnerSchedulePageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'calendar' | 'classes' | 'pt' | 'attendance'>('calendar');
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const shared = ownerDataService.getSharedClasses<any>([], selectedBranchId);
  const classesList: ClassItem[] = shared.length > 0
    ? shared.map((c: any) => ({
        id: c.id,
        name: c.title || c.name,
        category: (
          c.type?.includes('Mobility') || c.type?.includes('Recovery')
            ? 'Mobility'
            : c.type?.includes('Cardio') || c.type?.includes('Conditioning') || c.type?.includes('HIIT')
            ? 'HIIT'
            : c.type?.includes('Olympic')
            ? 'Olympic Lifting'
            : 'Strength'
        ) as ClassItem['category'],
        branchId: c.branchId || 'br-downtown',
        branchName: c.branchName || 'Downtown Metro Flagship',
        room: c.location || 'Main Floor',
        instructorName: c.trainerName || 'Coach Marcus Vance',
        date: c.date || 'Today',
        time: `${c.startTime || '08:00 AM'} - ${c.endTime || '09:00 AM'}`,
        durationMinutes: 60,
        capacity: c.spotsTotal ?? 16,
        bookedCount: Math.max(0, (c.spotsTotal ?? 16) - (c.spotsRemaining ?? 0)),
        status: 'Scheduled',
        enrolledMembers: Array.isArray(c.enrolledMembers) ? c.enrolledMembers : [],
      }))
    : INITIAL_CLASSES;

  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [isCreateClassOpen, setIsCreateClassOpen] = useState(false);

  // New Class Form states
  const [newClassName, setNewClassName] = useState('');
  const [newClassCategory, setNewClassCategory] = useState<ClassItem['category']>('Strength');
  const [newClassRoom, setNewClassRoom] = useState('');
  const [newClassInstructor, setNewClassInstructor] = useState('Coach Marcus Vance');
  const [newClassTime, setNewClassTime] = useState('06:00 PM - 07:00 PM');
  const [newClassCapacity, setNewClassCapacity] = useState(18);

  const branches = ownerDataService.getBranches();
  const staff = ownerDataService.getStaff(selectedBranchId);

  const filteredClasses = classesList.filter((c) => {
    if (selectedBranchId !== 'all') {
      return c.branchId === selectedBranchId;
    }
    return true;
  });

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) {
      toast.error('Class title is required.');
      return;
    }

    const branch = branches.find((b) => b.id === (selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId)) || branches[0];
    const branchId = branch?.id || 'br-downtown';
    const branchName = branch?.name || 'Downtown Metro Flagship';

    ownerDataService.createSharedClass({
      title: newClassName.trim(),
      type: newClassCategory,
      trainerName: newClassInstructor,
      branchId,
      branchName,
      date: 'Today',
      startTime: newClassTime.split('-')[0]?.trim() || '06:00 PM',
      endTime: newClassTime.split('-')[1]?.trim() || '07:00 PM',
      location: newClassRoom.trim() || 'Main Studio Floor',
      spotsTotal: Number(newClassCapacity),
      spotsRemaining: Number(newClassCapacity),
    });
    toast.success(`Class "${newClassName.trim()}" scheduled at ${branchName}.`);
    setIsCreateClassOpen(false);
    setNewClassName('');
    setNewClassRoom('');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Schedule & Operations
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Provide a gym-wide operations calendar across classes, personal coaching, staff coverage and attendance check-ins.
          </p>
        </div>

        <button
          onClick={() => setIsCreateClassOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>+ Create Class Session</span>
        </button>
      </div>

      {/* 2. Internal Tabs (Exact 4 Tabs) */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'calendar'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Operations Calendar
        </button>
        <button
          onClick={() => setActiveTab('classes')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'classes'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Group Classes ({filteredClasses.length})
        </button>
        <button
          onClick={() => setActiveTab('pt')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'pt'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Personal Training Sessions (28)
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'attendance'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Live Attendance Log
        </button>
      </div>

      {/* =========================================================================
          TAB 1: CALENDAR VIEW
          ========================================================================= */}
      {activeTab === 'calendar' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-bold text-white text-sm">October 31, 2026</span>
              <span className="text-[10px] font-black uppercase text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                Today
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 font-medium">Facility Floor:</span>
              <span className="text-xs font-bold text-white bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">
                {selectedBranchId === 'all' ? 'All 3 Facilities' : branches.find((b) => b.id === selectedBranchId)?.name}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {filteredClasses.map((cls) => (
              <div
                key={cls.id}
                onClick={() => setSelectedClass(cls)}
                className="p-5 rounded-2xl bg-[#121217] border border-white/10 hover:border-amber-500/40 transition-all cursor-pointer shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">
                      {cls.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {cls.category}
                    </span>
                  </div>

                  <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      {cls.time}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                      {cls.branchName} ({cls.room})
                    </span>
                    <span>•</span>
                    <span className="text-amber-400 font-medium">
                      Coach {cls.instructorName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs font-bold text-white">
                      {cls.bookedCount} / {cls.capacity} Booked
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {cls.bookedCount >= cls.capacity ? 'Full Capacity' : `${cls.capacity - cls.bookedCount} slots left`}
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                    {cls.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: CLASSES MANAGEMENT
          ========================================================================= */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Class Session</th>
                  <th className="py-3 px-4">Branch & Room</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4">Time Slot</th>
                  <th className="py-3 px-4">Enrollment</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {filteredClasses.map((cls) => (
                  <tr key={cls.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {cls.name}
                      <span className="block text-[10px] text-amber-400 font-mono">{cls.category}</span>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300">
                      {cls.branchName}
                      <span className="block text-[10px] text-zinc-500">{cls.room}</span>
                    </td>
                    <td className="py-3.5 px-4 text-white font-medium">{cls.instructorName}</td>
                    <td className="py-3.5 px-4 font-mono text-zinc-300">{cls.time}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white">{cls.bookedCount}</span> / {cls.capacity}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                        {cls.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: PERSONAL TRAINING SESSIONS
          ========================================================================= */}
      {activeTab === 'pt' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
              Confirmed 1-on-1 Personal Training Appointments
            </h3>
            <p className="text-xs text-zinc-400">
              Synchronized with certified trainers' working calendars and athlete bookings.
            </p>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Athlete / Member</th>
                  <th className="py-3 px-4">Coach</th>
                  <th className="py-3 px-4">Facility & Bay</th>
                  <th className="py-3 px-4">Appointment Time</th>
                  <th className="py-3 px-4">Focus</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">
                    Alex Morgan
                    <span className="block text-[10px] text-zinc-500 font-mono">FC-84920</span>
                  </td>
                  <td className="py-3.5 px-4 text-amber-400 font-semibold">Coach Marcus Vance</td>
                  <td className="py-3.5 px-4 text-zinc-300">Downtown • Platform 4</td>
                  <td className="py-3.5 px-4 font-mono">10:00 AM - 11:00 AM</td>
                  <td className="py-3.5 px-4">Posterior Chain & Eccentric Squats</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                      Confirmed
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">
                    Samantha Wright
                    <span className="block text-[10px] text-zinc-500 font-mono">FC-77410</span>
                  </td>
                  <td className="py-3.5 px-4 text-amber-400 font-semibold">Sarah Lin</td>
                  <td className="py-3.5 px-4 text-zinc-300">Olympic • Lifting Studio 2</td>
                  <td className="py-3.5 px-4 font-mono">01:30 PM - 02:30 PM</td>
                  <td className="py-3.5 px-4">Snatch Pull Mechanics</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                      Confirmed
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">
                    Carlos Mendoza
                    <span className="block text-[10px] text-zinc-500 font-mono">FC-65230</span>
                  </td>
                  <td className="py-3.5 px-4 text-amber-400 font-semibold">Coach Marcus Vance</td>
                  <td className="py-3.5 px-4 text-zinc-300">Downtown • Power Rack 1</td>
                  <td className="py-3.5 px-4 font-mono">04:00 PM - 05:00 PM</td>
                  <td className="py-3.5 px-4">Bench Press Bar Path Optimization</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                      Confirmed
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: ATTENDANCE LOG
          ========================================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black uppercase text-white font-teko mb-0.5">
                Real-Time Turnstile & Class Attendance
              </h3>
              <p className="text-xs text-zinc-400">
                Verified member facility access recorded via contactless QR code or concierge desk.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-green-400 font-bold bg-green-500/10 px-2.5 py-1 rounded-lg border border-green-500/20">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span>Live Synced</span>
            </div>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Check-in Time</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Facility</th>
                  <th className="py-3 px-4">Access Point / Method</th>
                  <th className="py-3 px-4">Visit Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {(() => {
                  const sharedAtt = ownerDataService.getSharedAttendance<any>([], selectedBranchId);
                  const mappedAtt = sharedAtt.map((a: any) => ({
                    id: a.id,
                    time: `${a.date} ${a.time}`,
                    memberName: a.memberName || 'Member',
                    memberNumber: a.memberNumber || 'FC-84920',
                    branch: a.branchName || 'Downtown Metro Flagship',
                    method: a.location || 'QR Mobile Pass',
                    type: a.type || 'Facility Check-in',
                  }));
                  const mergedAtt = mappedAtt.length > 0 ? mappedAtt : INITIAL_ATTENDANCE;
                  return mergedAtt.map((att) => (
                  <tr key={att.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono text-zinc-400">{att.time}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {att.memberName}
                      <span className="block text-[10px] text-zinc-500 font-mono">{att.memberNumber}</span>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300">{att.branch}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 border border-white/10">
                        {att.method}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-amber-400 font-medium">{att.type}</td>
                  </tr>
                ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CREATE CLASS
          ========================================================================= */}
      <AnimatePresence>
        {isCreateClassOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateClassOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-xl font-black uppercase text-white font-teko">
                  Schedule Group Class Session
                </h3>
                <button
                  onClick={() => setIsCreateClassOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateClass} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Class Title</label>
                  <input
                    type="text"
                    required
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="e.g. Barbell Snatch Masterclass"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Category</label>
                    <select
                      value={newClassCategory}
                      onChange={(e) => setNewClassCategory(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Strength">Strength</option>
                      <option value="HIIT">HIIT</option>
                      <option value="Mobility">Mobility</option>
                      <option value="Olympic Lifting">Olympic Lifting</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Instructor</label>
                    <select
                      value={newClassInstructor}
                      onChange={(e) => setNewClassInstructor(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {staff.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Room / Studio</label>
                    <input
                      type="text"
                      value={newClassRoom}
                      onChange={(e) => setNewClassRoom(e.target.value)}
                      placeholder="e.g. Turf Performance Bay"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Max Capacity</label>
                    <input
                      type="number"
                      value={newClassCapacity}
                      onChange={(e) => setNewClassCapacity(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Time Window</label>
                  <input
                    type="text"
                    value={newClassTime}
                    onChange={(e) => setNewClassTime(e.target.value)}
                    placeholder="e.g. 06:30 PM - 07:30 PM"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateClassOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Confirm Schedule
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
        {/* View Class Details Modal */}
        {selectedClass && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-[#121217] border border-white/10 rounded-2xl p-6 shadow-2xl relative"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    {selectedClass.category} Class
                  </span>
                  <h3 className="text-xl font-black text-white font-teko uppercase tracking-wide mt-1">
                    {selectedClass.name}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedClass(null)}
                  className="p-1 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-zinc-400">Instructor</span>
                  <span className="text-white font-semibold">{selectedClass.instructorName}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-zinc-400">Branch & Studio</span>
                  <span className="text-white font-semibold">{selectedClass.branchName} • {selectedClass.room}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-zinc-400">Scheduled Time</span>
                  <span className="text-white font-semibold">{selectedClass.time}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-white/5">
                  <span className="text-zinc-400">Capacity &amp; Roster</span>
                  <span className="text-amber-400 font-bold">{selectedClass.bookedCount} / {selectedClass.capacity} Registered</span>
                </div>

                {/* Live Member Reservations Synced from Client Portal */}
                <div className="pt-2 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Live Portal Reservations ({selectedClass.enrolledMembers?.length || 0})
                  </span>
                  {selectedClass.enrolledMembers && selectedClass.enrolledMembers.length > 0 ? (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {selectedClass.enrolledMembers.map((m) => (
                        <div
                          key={m.bookingId}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10"
                        >
                          <div>
                            <span className="text-white font-semibold block">{m.clientName}</span>
                            <span className="text-[10px] text-zinc-400 font-mono">{m.memberNumber}</span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                            {m.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500 italic">
                      No new portal reservations logged yet for this session.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toast.success(`Notifications broadcasted to roster of ${selectedClass.name}`);
                    setSelectedClass(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold uppercase tracking-wide cursor-pointer"
                >
                  Broadcast Roster Alert
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClass(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
