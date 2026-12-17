import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  UserPlus,
  Users,
  Calendar,
  Clock,
  Search,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { OwnerStaffMember, OwnerMemberRecord } from '../../../types/owner';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerStaffPageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

export const OwnerStaffPage: React.FC<OwnerStaffPageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'trainers' | 'ops' | 'roles'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  // Modals
  const [selectedStaff, setSelectedStaff] = useState<OwnerStaffMember | null>(null);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [reassignModalMember, setReassignModalMember] = useState<OwnerMemberRecord | null>(null);
  const [newTrainerId, setNewTrainerId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  // Form states for Add Staff
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<OwnerStaffMember['role']>('Trainer');
  const [newBranch, setNewBranch] = useState(selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId);
  const [newSpecialization, setNewSpecialization] = useState('');
  const [newWeeklyHours, setNewWeeklyHours] = useState(38);
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const branches = ownerDataService.getBranches();
  const staff = ownerDataService.getStaff(selectedBranchId);
  const members = ownerDataService.getMembers(selectedBranchId);

  const trainersList = staff.filter((s) => s.role === 'Trainer');
  const opsList = staff.filter((s) => s.role !== 'Trainer');

  // Filtered staff
  const filteredStaff = staff.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'All' || s.role === roleFilter;

    if (activeTab === 'trainers') return s.role === 'Trainer' && matchesQuery;
    if (activeTab === 'ops') return s.role !== 'Trainer' && matchesQuery;
    return matchesQuery && matchesRole;
  });

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      toast.error('Staff name and email are required.');
      return;
    }

    const branch = branches.find((b) => b.id === newBranch) || branches[0];
    const created = ownerDataService.addStaff({
      name: newName.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim() || '(555) 000-0000',
      role: newRole,
      branchId: branch.id,
      branchName: branch.name,
      status: 'On Duty',
      assignedClientsCount: newRole === 'Trainer' ? 0 : 0,
      weeklyHours: Number(newWeeklyHours),
      specialization: newSpecialization.trim() || 'General Fitness Operations',
    });

    toast.success(`Staff member ${created.name} (${created.role}) added to ${branch.name}.`);
    setIsAddStaffOpen(false);
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewSpecialization('');
  };

  const handleExecuteReassign = () => {
    if (!reassignModalMember || !newTrainerId) {
      toast.error('Please select a target trainer.');
      return;
    }

    const targetTrainer = staff.find((s) => s.id === newTrainerId);
    if (!targetTrainer) return;

    ownerDataService.reassignTrainer(
      reassignModalMember.id,
      targetTrainer.id,
      targetTrainer.name,
      reassignReason.trim()
    );

    toast.success(`Member ${reassignModalMember.name} successfully reassigned to ${targetTrainer.name}.`);
    setReassignModalMember(null);
    setNewTrainerId('');
    setReassignReason('');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Staff & Trainers
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage gym employees, personal trainers, shift status, member coaching assignments and access roles.
          </p>
        </div>

        <button
          onClick={() => setIsAddStaffOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 shadow-lg shadow-amber-500/20"
        >
          <UserPlus className="w-4 h-4 text-black" />
          <span>+ Add Staff Member</span>
        </button>
      </div>

      {/* 2. Top Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-zinc-400 uppercase font-bold">Total Staff</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko">{staff.length}</div>
          <div className="text-[10px] text-zinc-500">Across 3 gym locations</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-zinc-400 uppercase font-bold">Active Trainers</span>
            <UserCheck className="w-4 h-4 text-green-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-green-400 font-teko">{trainersList.length}</div>
          <div className="text-[10px] text-zinc-500">Certified strength coaches</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-zinc-400 uppercase font-bold">Staff On Duty Today</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko">
            {staff.filter((s) => s.status === 'On Duty').length}
          </div>
          <div className="text-[10px] text-blue-400 font-semibold">Active floor coverage</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-zinc-400 uppercase font-bold">Sessions Scheduled</span>
            <Calendar className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko">28</div>
          <div className="text-[10px] text-orange-400 font-medium">100% coach confirmation</div>
        </div>
      </div>

      {/* 3. Internal Tabs (Exact 4 Tabs) */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'all'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          All Staff ({staff.length})
        </button>
        <button
          onClick={() => setActiveTab('trainers')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'trainers'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Trainers ({trainersList.length})
        </button>
        <button
          onClick={() => setActiveTab('ops')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'ops'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Front Desk / Operations ({opsList.length})
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'roles'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Roles & Access Control
        </button>
      </div>

      {/* =========================================================================
          TAB CONTENT: STAFF DIRECTORY (All Staff / Trainers / Operations)
          ========================================================================= */}
      {activeTab !== 'roles' && (
        <div className="space-y-4">
          {/* Controls: Search and Role Filter */}
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name or role..."
                className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none"
              />
            </div>

            {activeTab === 'all' && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer w-full sm:w-auto"
              >
                <option value="All">All Job Roles</option>
                <option value="Trainer">Trainer</option>
                <option value="Operations Manager">Operations Manager</option>
                <option value="Facility Tech">Facility Tech</option>
                <option value="Front Desk">Front Desk</option>
                <option value="Nutritionist">Nutritionist</option>
              </select>
            )}
          </div>

          {/* Staff Table */}
          <div className="border border-white/10 rounded-3xl overflow-hidden bg-[#121217] shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-950/90 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-4">Shift Status</th>
                    <th className="py-3 px-4">Assigned Clients</th>
                    <th className="py-3 px-4">Weekly Hours</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-zinc-500">
                        No staff members found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((s) => (
                      <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-white">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold flex items-center justify-center text-xs">
                              {s.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div>{s.name}</div>
                              <div className="text-[10px] text-zinc-500">{s.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-white">{s.role}</span>
                          {s.specialization && (
                            <span className="block text-[10px] text-zinc-500 truncate max-w-[180px]">
                              {s.specialization}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-zinc-300">{s.branchName}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              s.status === 'On Duty'
                                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                : s.status === 'Off Duty'
                                ? 'bg-zinc-800 text-zinc-400 border border-white/5'
                                : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {s.role === 'Trainer' ? (
                            <span className="font-bold text-white">
                              {s.assignedClientsCount} athletes
                            </span>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-zinc-400">
                          {s.weeklyHours} hrs/wk
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedStaff(s)}
                            className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Trainer Assignment Table */}
          <div className="p-5 rounded-3xl bg-[#121217] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black uppercase text-white font-teko">
                  Trainer-Client Roster Management
                </h3>
                <p className="text-xs text-zinc-400">
                  Quickly reassign members between certified coaches or balance roster workloads.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {members.slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-white">{m.name}</div>
                    <div className="text-[10px] text-zinc-500">Coach: {m.assignedTrainerName || 'Unassigned'}</div>
                  </div>
                  <button
                    onClick={() => setReassignModalMember(m)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    Reassign
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: ROLES & ACCESS CONTROL MATRIX
          ========================================================================= */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
              Role-Based Access Governance
            </h3>
            <p className="text-xs text-zinc-400">
              Security permissions matrix defining authenticated capabilities across portals and APIs.
            </p>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Role Code</th>
                  <th className="py-3 px-4">Portal Route</th>
                  <th className="py-3 px-4">Revenue & Pricing Control</th>
                  <th className="py-3 px-4">Staff & Facility Ops</th>
                  <th className="py-3 px-4">Biometrics / Health Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                <tr>
                  <td className="py-3.5 px-4 font-bold text-amber-400">OWNER</td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">/portal/owner/*</td>
                  <td className="py-3.5 px-4 text-green-400 font-semibold">Full Read / Write</td>
                  <td className="py-3.5 px-4 text-green-400 font-semibold">Full Multi-Branch Control</td>
                  <td className="py-3.5 px-4 text-zinc-400">Aggregate Only (Privacy Shielded)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-bold text-[#f97316]">TRAINER</td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">/portal/trainer/*</td>
                  <td className="py-3.5 px-4 text-red-400/80">Restricted (Denied)</td>
                  <td className="py-3.5 px-4 text-zinc-400">Own Schedule & Clients Only</td>
                  <td className="py-3.5 px-4 text-green-400 font-semibold">Full Clinical Movement Access</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-bold text-blue-400">CLIENT</td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">/portal/client/*</td>
                  <td className="py-3.5 px-4 text-zinc-500">Own Invoices Only</td>
                  <td className="py-3.5 px-4 text-red-400/80">Restricted (Denied)</td>
                  <td className="py-3.5 px-4 text-zinc-400">Own Assessments Only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: VIEW STAFF MEMBER DETAILS
          ========================================================================= */}
      <AnimatePresence>
        {selectedStaff && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedStaff(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 font-black flex items-center justify-center font-teko text-xl">
                    {selectedStaff.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase text-white font-teko">
                      {selectedStaff.name}
                    </h3>
                    <div className="text-xs text-zinc-400">
                      {selectedStaff.role} • {selectedStaff.branchName}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStaff(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Shift Status</span>
                  <div className="font-bold text-green-400 mt-0.5">{selectedStaff.status}</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Scheduled Hours</span>
                  <div className="font-bold text-white mt-0.5">{selectedStaff.weeklyHours} hrs/week</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Assigned Athletes</span>
                  <div className="font-bold text-amber-400 mt-0.5">{selectedStaff.assignedClientsCount} Active</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Joined Facility</span>
                  <div className="font-bold text-white mt-0.5">{selectedStaff.joinedDate}</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-950 border border-white/5 space-y-1 text-xs">
                <div className="font-bold text-white text-[11px] uppercase">Specialization & Credentials</div>
                <p className="text-zinc-400 text-[11px] leading-relaxed">
                  {selectedStaff.specialization || 'Certified Strength and Conditioning Specialist.'}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  onClick={() => setSelectedStaff(null)}
                  className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 2: ADD STAFF MEMBER
          ========================================================================= */}
      <AnimatePresence>
        {isAddStaffOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddStaffOpen(false)}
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
                  Add Staff Member
                </h3>
                <button
                  onClick={() => setIsAddStaffOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddStaff} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Alex Henderson"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Work Email</label>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="alex.h@fitclub.com"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Phone</label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="(555) 000-0000"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Job Role</label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Trainer">Trainer / Strength Coach</option>
                      <option value="Operations Manager">Operations Manager</option>
                      <option value="Facility Tech">Facility Tech</option>
                      <option value="Front Desk">Front Desk Concierge</option>
                      <option value="Nutritionist">Nutritionist</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Home Facility</label>
                    <select
                      value={newBranch}
                      onChange={(e) => setNewBranch(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Specialization / Focus</label>
                    <input
                      type="text"
                      value={newSpecialization}
                      onChange={(e) => setNewSpecialization(e.target.value)}
                      placeholder="e.g. Olympic Weightlifting, High Performance Rehab"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Weekly Target Hours</label>
                    <input
                      type="number"
                      value={newWeeklyHours}
                      onChange={(e) => setNewWeeklyHours(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddStaffOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Add Staff Member
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 3: REASSIGN TRAINER
          ========================================================================= */}
      <AnimatePresence>
        {reassignModalMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReassignModalMember(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-xl font-black uppercase text-white font-teko">
                  Reassign Coach for {reassignModalMember.name}
                </h3>
                <button
                  onClick={() => setReassignModalMember(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold">Current Coach</span>
                  <div className="font-bold text-white mt-0.5">{reassignModalMember.assignedTrainerName || 'None'}</div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Select New Certified Coach</label>
                  <select
                    value={newTrainerId}
                    onChange={(e) => setNewTrainerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    <option value="">-- Choose Coach --</option>
                    {trainersList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.branchName} • {t.assignedClientsCount} clients)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Reassignment Reason / Audit Note</label>
                  <textarea
                    rows={2}
                    value={reassignReason}
                    onChange={(e) => setReassignReason(e.target.value)}
                    placeholder="Member schedule shift, goal specialization, etc."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReassignModalMember(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteReassign}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                >
                  Confirm Reassignment
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
