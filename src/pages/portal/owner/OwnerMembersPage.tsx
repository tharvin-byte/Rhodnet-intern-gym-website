import React, { useState } from 'react';
import {
  Search,
  UserPlus,
  Shield,
  CheckCircle2,
  X,
  Edit2,
  Check,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { OwnerMemberRecord, MembershipPlanConfig } from '../../../types/owner';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerMembersPageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

export const OwnerMembersPage: React.FC<OwnerMembersPageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'members' | 'plans' | 'renewals' | 'requests'>('members');

  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [planFilter, setPlanFilter] = useState('All');

  // Modals
  const [selectedMember, setSelectedMember] = useState<OwnerMemberRecord | null>(null);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlanConfig | null>(null);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [requestActionModal, setRequestActionModal] = useState<{ id: string; action: 'Approve' | 'Decline'; title: string } | null>(null);
  const [requestNotes, setRequestNotes] = useState('');

  // Form states for Add Member
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberBranch, setNewMemberBranch] = useState(selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId);
  const [newMemberPlan, setNewMemberPlan] = useState('Elite Plan');
  const [newMemberTrainerId, setNewMemberTrainerId] = useState('tr-marcus');

  // Form states for Edit/Create Plan
  const [planFormId, setPlanFormId] = useState('');
  const [planFormName, setPlanFormName] = useState('');
  const [planFormTier, setPlanFormTier] = useState<'Basic' | 'Premium' | 'Elite' | 'Specialized'>('Premium');
  const [planFormMonthly, setPlanFormMonthly] = useState(149);
  const [planFormQuarterly, setPlanFormQuarterly] = useState(419);
  const [planFormAnnual, setPlanFormAnnual] = useState(1499);
  const [planFormDesc, setPlanFormDesc] = useState('');
  const [planFormBenefits, setPlanFormBenefits] = useState<string>('');

  const branches = ownerDataService.getBranches();
  const members = ownerDataService.getMembers(selectedBranchId);
  const plans = ownerDataService.getMembershipPlans();
  const trainers = ownerDataService.getStaff().filter((s) => s.role === 'Trainer');
  const renewals = ownerDataService.getRenewals(selectedBranchId);
  const expiringRenewals = renewals.filter((r) => r.dueInDays <= 30);
  const requests = ownerDataService.getRequests(selectedBranchId);

  // Filtered members list
  const filteredMembers = members.filter((m) => {
    const matchesQuery =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.memberNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || m.status === statusFilter;
    const matchesPlan = planFilter === 'All' || m.planName === planFilter;
    return matchesQuery && matchesStatus && matchesPlan;
  });

  const handleOpenPlanModal = (plan?: MembershipPlanConfig) => {
    if (plan) {
      setEditingPlan(plan);
      setPlanFormId(plan.id);
      setPlanFormName(plan.name);
      setPlanFormTier(plan.tier);
      setPlanFormMonthly(plan.monthlyRate);
      setPlanFormQuarterly(plan.quarterlyRate);
      setPlanFormAnnual(plan.annualRate);
      setPlanFormDesc(plan.description);
      setPlanFormBenefits(plan.benefits.join('\n'));
    } else {
      setEditingPlan(null);
      setPlanFormId('plan-' + Date.now().toString().slice(-4));
      setPlanFormName('');
      setPlanFormTier('Premium');
      setPlanFormMonthly(149);
      setPlanFormQuarterly(419);
      setPlanFormAnnual(1499);
      setPlanFormDesc('');
      setPlanFormBenefits('24/7 Access\nPersonal Trainer Consultation\nComplimentary Guest Passes');
    }
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planFormName.trim()) {
      toast.error('Plan name is required.');
      return;
    }

    const benefitsArray = planFormBenefits
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean);

    const updatedPlan: MembershipPlanConfig = {
      id: planFormId,
      name: planFormName.trim(),
      tier: planFormTier,
      monthlyRate: Number(planFormMonthly),
      quarterlyRate: Number(planFormQuarterly),
      annualRate: Number(planFormAnnual),
      description: planFormDesc.trim(),
      benefits: benefitsArray,
      eligibleBranches: ['all'],
      ptSessionsIncluded: planFormTier === 'Elite' ? 4 : planFormTier === 'Premium' ? 2 : 0,
      recoverySessionsIncluded: planFormTier === 'Elite' ? 30 : planFormTier === 'Premium' ? 8 : 0,
      guestPassesPerMonth: planFormTier === 'Elite' ? 99 : planFormTier === 'Premium' ? 2 : 0,
      isActive: true,
      memberCount: editingPlan ? editingPlan.memberCount : 0,
    };

    ownerDataService.saveMembershipPlan(updatedPlan);
    toast.success(`Plan "${updatedPlan.name}" saved to central pricing registry.`);
    setIsPlanModalOpen(false);
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) {
      toast.error('Member name and email are required.');
      return;
    }

    const branch = branches.find((b) => b.id === newMemberBranch) || branches[0];
    const selectedPlanObj = plans.find((p) => p.name === newMemberPlan) || plans[0];
    const selectedTrainerObj = trainers.find((t) => t.id === newMemberTrainerId);
    const newMember = ownerDataService.addMember({
      memberNumber: 'FC-' + Math.floor(10000 + Math.random() * 90000),
      name: newMemberName.trim(),
      email: newMemberEmail.trim(),
      phone: newMemberPhone.trim() || '(555) 000-0000',
      branchId: branch?.id || 'br-downtown',
      branchName: branch?.name || 'Downtown Metro Flagship',
      planName: selectedPlanObj?.name || newMemberPlan,
      planTier: selectedPlanObj?.tier || (newMemberPlan.includes('Elite') ? 'Elite' : newMemberPlan.includes('Premium') ? 'Premium' : 'Basic'),
      status: 'Active',
      assignedTrainerId: selectedTrainerObj?.id,
      assignedTrainerName: selectedTrainerObj?.name,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      renewalDue: new Date(Date.now() + 350 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      monthlyRate: selectedPlanObj?.monthlyRate || (newMemberPlan.includes('Elite') ? 189 : newMemberPlan.includes('Premium') ? 149 : 79),
      attendanceCountThisMonth: 0,
      completedWorkoutsCount: 0,
    });

    toast.success(`Member account created for ${newMember.name} (${newMember.memberNumber}).`);
    setIsAddMemberOpen(false);
    setNewMemberName('');
    setNewMemberEmail('');
    setNewMemberPhone('');
  };

  const [, setSyncTick] = useState(0);

  React.useEffect(() => {
    const unsub = ownerDataService.subscribe(() => {
      setSyncTick((t) => t + 1);
    });
    return () => unsub();
  }, []);

  React.useEffect(() => {
    if (activeTab === 'requests') {
      void ownerDataService.hydrateOwnerPortal();
    }
    const handleFocus = () => {
      if (activeTab === 'requests') {
        void ownerDataService.hydrateOwnerPortal();
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [activeTab]);

  const handleConfirmRequest = () => {
    if (!requestActionModal) return;
    ownerDataService.handleRequest(requestActionModal.id, requestActionModal.action, requestNotes.trim());
    toast.success(`Request ${requestActionModal.action === 'Approve' ? 'Approved' : 'Declined'}. Audit record updated.`);
    setRequestActionModal(null);
    setRequestNotes('');
    setTimeout(() => {
      void ownerDataService.hydrateOwnerPortal();
    }, 300);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Members & Memberships
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage the gym's member roster, membership plan configurations, upcoming renewals and member service requests.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'plans' ? (
            <button
              onClick={() => handleOpenPlanModal()}
              className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 shadow-lg shadow-amber-500/20"
            >
              <span>+ Create Plan</span>
            </button>
          ) : (
            <button
              onClick={() => setIsAddMemberOpen(true)}
              className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 shadow-lg shadow-amber-500/20"
            >
              <UserPlus className="w-4 h-4 text-black" />
              <span>+ Add Member</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Internal Tabs (Exact 4 Tabs) */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('members')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'members'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          All Members ({members.length})
        </button>
        <button
          onClick={() => setActiveTab('plans')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'plans'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Membership Plans ({plans.length})
        </button>
        <button
          onClick={() => setActiveTab('renewals')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'renewals'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Renewals ({expiringRenewals.length})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'requests'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Requests ({requests.filter((r) => r.status === 'Submitted').length} Pending)
        </button>
      </div>

      {/* =========================================================================
          TAB 1: ALL MEMBERS
          ========================================================================= */}
      {activeTab === 'members' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">Active Members</span>
              <div className="text-2xl font-black text-white font-teko mt-1">
                {members.filter((m) => m.status === 'Active').length}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">Expiring Soon (&lt;14 Days)</span>
              <div className="text-2xl font-black text-orange-400 font-teko mt-1">
                {members.filter((m) => m.status === 'Expiring Soon').length}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">Expired Memberships</span>
              <div className="text-2xl font-black text-red-400 font-teko mt-1">
                {members.filter((m) => m.status === 'Expired').length}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">New Joins (This Month)</span>
              <div className="text-2xl font-black text-green-400 font-teko mt-1">
                +{selectedBranchId === 'all' ? 38 : 14}
              </div>
            </div>
          </div>

          {/* Controls: Search & Filters */}
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search member, ID or email..."
                className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Expiring Soon">Expiring Soon</option>
                <option value="Paused">Paused</option>
                <option value="Expired">Expired</option>
              </select>

              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-300 focus:border-amber-400 outline-none cursor-pointer"
              >
                <option value="All">All Membership Plans</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Member Directory Table */}
          <div className="border border-white/10 rounded-3xl overflow-hidden bg-[#121217] shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-zinc-950/90 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-4">Member</th>
                    <th className="py-3.5 px-4">Member ID</th>
                    <th className="py-3.5 px-4">Branch</th>
                    <th className="py-3.5 px-4">Membership Plan</th>
                    <th className="py-3.5 px-4">Assigned Trainer</th>
                    <th className="py-3.5 px-4">Expiry Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-zinc-500">
                        No member records match the selected search and filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member) => (
                      <tr key={member.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-white">
                          <div>{member.name}</div>
                          <div className="text-[10px] text-zinc-500">{member.email}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-zinc-400 text-[11px]">
                          {member.memberNumber}
                        </td>
                        <td className="py-3.5 px-4 text-zinc-300 text-[11px]">
                          {member.branchName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-white">{member.planName}</span>
                          <span className="block text-[10px] text-zinc-500">${member.monthlyRate}/mo</span>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-300 text-[11px]">
                          {member.assignedTrainerName || 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-zinc-400 text-[11px]">
                          {member.expiryDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              member.status === 'Active'
                                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                                : member.status === 'Expiring Soon'
                                ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                                : member.status === 'Paused'
                                ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}
                          >
                            {member.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedMember(member)}
                            className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
                          >
                            View Profile
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: MEMBERSHIP PLANS (Single Source of Truth Configuration)
          ========================================================================= */}
      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-zinc-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Central Plan Registry:</strong> Plans configured here synchronize across the public marketing website, client Explore Plans tab, and membership contracts.
              </span>
            </div>
            <span className="hidden sm:inline-block text-[10px] font-black uppercase text-amber-400 px-2 py-0.5 rounded bg-black/40">
              Live Synced
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((p) => (
              <div
                key={p.id}
                className="p-6 rounded-3xl bg-[#121217] border border-white/10 flex flex-col justify-between shadow-xl hover:border-amber-500/30 transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                      Tier: {p.tier}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                      {p.memberCount} Members
                    </span>
                  </div>

                  <h3 className="text-2xl font-black uppercase text-white font-teko mb-1">
                    {p.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mb-4 line-clamp-2">{p.description}</p>

                  <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5 mb-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white font-teko">${p.monthlyRate}</span>
                      <span className="text-xs text-zinc-500">/ month</span>
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      Quarterly: ${p.quarterlyRate} • Annual: ${p.annualRate}
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-6 text-xs text-zinc-300">
                    <div className="text-[10px] uppercase font-bold text-zinc-500 mb-1">Included Entitlements:</div>
                    {p.benefits.slice(0, 4).map((b, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-green-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                    Active Plan
                  </span>
                  <button
                    onClick={() => handleOpenPlanModal(p)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Edit2 className="w-3 h-3 text-amber-400" />
                    <span>Edit Plan</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: RENEWALS (Only Expiring & Non-Renewing Memberships)
          ========================================================================= */}
      {activeTab === 'renewals' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
                Expiring Memberships & Non-Renewals
              </h3>
              <p className="text-xs text-zinc-400">
                Members with contracts expiring in the next 30 days that are not renewing automatically. Outreach and retention list.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20 text-xs font-bold">
                {expiringRenewals.length} Expiring Soon
              </span>
            </div>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Current Plan</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Days Left</th>
                  <th className="py-3 px-4">Renewal Preference</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {expiringRenewals.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-zinc-500">
                      No memberships currently expiring within the next 30 days.
                    </td>
                  </tr>
                ) : (
                  expiringRenewals.map(({ member, dueInDays, status }) => (
                    <tr key={member.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {member.name}
                        <span className="block text-[10px] text-zinc-500 font-mono">{member.memberNumber}</span>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">{member.branchName}</td>
                      <td className="py-3.5 px-4">{member.planName} (${member.monthlyRate}/mo)</td>
                      <td className="py-3.5 px-4 font-mono">{member.renewalDue}</td>
                      <td className="py-3.5 px-4">
                        <span className={`font-bold ${dueInDays < 0 ? 'text-red-400' : dueInDays <= 14 ? 'text-orange-400' : 'text-zinc-300'}`}>
                          {dueInDays < 0 ? `${Math.abs(dueInDays)} days overdue` : `${dueInDays} days`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[11px] text-zinc-400 flex items-center gap-1.5 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                          Not Renewing (Manual)
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-500/10 text-orange-400 border border-orange-500/20">
                          {status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => {
                            ownerDataService.processRenewal(member.id);
                            toast.success(`Renewed ${member.name}'s membership for 12 months.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-extrabold transition-colors cursor-pointer"
                        >
                          Renew
                        </button>
                        <button
                          onClick={() => setSelectedMember(member)}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          View Member
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: REQUESTS (Centralized Member Service Requests)
          ========================================================================= */}
      {activeTab === 'requests' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
              Member Service & Policy Requests
            </h3>
            <p className="text-xs text-zinc-400">
              Review and act upon coach-change submissions, membership pauses, cancellations, and support inquiries.
            </p>
          </div>

          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 bg-[#121217] border border-white/10 rounded-3xl">
                No active member requests pending review.
              </div>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{req.subject}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        {req.type}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">ID: {req.id}</span>
                    </div>

                    <div className="text-xs text-zinc-300 space-y-1">
                      {(req.details.memberName || req.details['Client Name']) && (
                        <div className="text-[11px] text-zinc-400">
                          Athlete:{' '}
                          <span className="text-white font-semibold">
                            {req.details.memberName || req.details['Client Name']}
                          </span>
                          {(req.details.memberNumber || req.details['Member Number']) && (
                            <span className="ml-1.5 font-mono text-zinc-500">
                              ({req.details.memberNumber || req.details['Member Number']})
                            </span>
                          )}
                        </div>
                      )}
                      {req.details.currentCoach && req.details.requestedCoach && (
                        <div className="text-[11px] text-zinc-400">
                          Reassignment:{' '}
                          <span className="text-zinc-300">{req.details.currentCoach}</span>
                          {' → '}
                          <span className="text-amber-400 font-semibold">{req.details.requestedCoach}</span>
                        </div>
                      )}
                      <p>
                        {req.details.reason ||
                          req.details.Reason ||
                          req.details.message ||
                          req.details.Summary ||
                          req.details['Preferred Focus'] ||
                          req.details['Coach Instructions'] ||
                          'Member submitted service request.'}
                      </p>
                    </div>

                    <div className="text-[10px] text-zinc-500">
                      Submitted: {req.createdAt} • Status: <span className="font-semibold text-zinc-300">{req.status}</span>
                      {req.staffNotesVisibleToMember && (
                        <span className="ml-2 text-amber-400/90 font-medium">
                          Note: "{req.staffNotesVisibleToMember}"
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.status === 'Submitted' ? (
                      <>
                        <button
                          onClick={() => setRequestActionModal({ id: req.id, action: 'Approve', title: req.subject })}
                          className="px-3.5 py-1.5 rounded-xl bg-green-500 hover:bg-green-400 text-black text-xs font-bold cursor-pointer transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => setRequestActionModal({ id: req.id, action: 'Decline', title: req.subject })}
                          className="px-3.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Decline
                        </button>
                      </>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-white/5 text-zinc-400 border border-white/10">
                        Resolved: {req.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: VIEW MEMBER PROFILE (With Protected Health Data & Full Tabs)
          ========================================================================= */}
      <AnimatePresence>
        {selectedMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMember(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-[#121217] border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 font-black flex items-center justify-center font-teko text-xl">
                    {selectedMember.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase text-white font-teko">
                      {selectedMember.name}
                    </h3>
                    <div className="text-xs text-zinc-400 font-mono">
                      {selectedMember.memberNumber} • {selectedMember.branchName}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedMember(null)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Plan Tier</span>
                  <div className="font-bold text-white mt-0.5">{selectedMember.planTier}</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Monthly Dues</span>
                  <div className="font-bold text-green-400 mt-0.5">${selectedMember.monthlyRate}/mo</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Check-ins This Mo</span>
                  <div className="font-bold text-white mt-0.5">{selectedMember.attendanceCountThisMonth}</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/5">
                  <span className="text-zinc-500 text-[10px] uppercase font-bold">Assigned Trainer</span>
                  <div className="font-bold text-amber-400 mt-0.5">{selectedMember.assignedTrainerName || 'None'}</div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/5 space-y-2">
                  <div className="font-bold text-white text-xs uppercase tracking-wider">
                    Membership & Billing Details
                  </div>
                  <div className="text-zinc-400 leading-relaxed text-[11px]">
                    Current contract enrolled on <span className="text-white">{selectedMember.joinedDate}</span>. Next auto-renewal scheduled for <span className="text-white">{selectedMember.renewalDue}</span>. Good standing.
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-zinc-300">
                  <div className="font-bold text-amber-400 mb-1 flex items-center gap-1.5 text-xs">
                    <Shield className="w-3.5 h-3.5" /> Biometrics & Private Health Shielding
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Personal body composition and movement evaluations are protected under medical privacy protocols. Only assigned certified trainers have clinical access to private coaching notes.
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-white/10">
                <button
                  onClick={() => setSelectedMember(null)}
                  className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  Close Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 2: ADD MEMBER
          ========================================================================= */}
      <AnimatePresence>
        {isAddMemberOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddMemberOpen(false)}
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
                  Enroll New Member
                </h3>
                <button
                  onClick={() => setIsAddMemberOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateMember} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Benjamin Ross"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="benjamin.r@example.com"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={newMemberPhone}
                      onChange={(e) => setNewMemberPhone(e.target.value)}
                      placeholder="(555) 012-3456"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Home Branch</label>
                    <select
                      value={newMemberBranch}
                      onChange={(e) => setNewMemberBranch(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Membership Plan</label>
                    <select
                      value={newMemberPlan}
                      onChange={(e) => setNewMemberPlan(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} (${p.monthlyRate}/mo)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Assigned Coach / Trainer</label>
                  <select
                    value={newMemberTrainerId}
                    onChange={(e) => setNewMemberTrainerId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.branchName})
                      </option>
                    ))}
                    <option value="">Unassigned (Self-Directed)</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddMemberOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Enroll Member
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 3: EDIT / CREATE MEMBERSHIP PLAN
          ========================================================================= */}
      <AnimatePresence>
        {isPlanModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPlanModalOpen(false)}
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
                  {editingPlan ? 'Edit Membership Plan' : 'Create New Membership Plan'}
                </h3>
                <button
                  onClick={() => setIsPlanModalOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Plan Name</label>
                  <input
                    type="text"
                    required
                    value={planFormName}
                    onChange={(e) => setPlanFormName(e.target.value)}
                    placeholder="e.g. Executive Longevity Tier"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Tier Category</label>
                    <select
                      value={planFormTier}
                      onChange={(e) => setPlanFormTier(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Basic">Basic</option>
                      <option value="Premium">Premium</option>
                      <option value="Elite">Elite</option>
                      <option value="Specialized">Specialized</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Monthly Rate ($)</label>
                    <input
                      type="number"
                      required
                      value={planFormMonthly}
                      onChange={(e) => setPlanFormMonthly(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Quarterly Rate ($)</label>
                    <input
                      type="number"
                      required
                      value={planFormQuarterly}
                      onChange={(e) => setPlanFormQuarterly(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Annual Rate ($)</label>
                    <input
                      type="number"
                      required
                      value={planFormAnnual}
                      onChange={(e) => setPlanFormAnnual(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Short Description</label>
                  <input
                    type="text"
                    value={planFormDesc}
                    onChange={(e) => setPlanFormDesc(e.target.value)}
                    placeholder="Brief description for members & website"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">
                    Included Benefits (One per line)
                  </label>
                  <textarea
                    rows={4}
                    value={planFormBenefits}
                    onChange={(e) => setPlanFormBenefits(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 font-mono text-[11px]"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlanModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Save Plan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL 4: REQUEST ACTION CONFIRMATION (Approve / Decline with Notes)
          ========================================================================= */}
      <AnimatePresence>
        {requestActionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRequestActionModal(null)}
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
                  {requestActionModal.action} Member Request
                </h3>
                <button
                  onClick={() => setRequestActionModal(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-zinc-300">
                  You are about to <strong className="text-white">{requestActionModal.action.toLowerCase()}</strong> the request:{' '}
                  <span className="text-amber-400 font-semibold">{requestActionModal.title}</span>.
                </p>

                <div>
                  <label className="block text-zinc-400 font-bold uppercase mb-1">
                    Staff Notes / Resolution Reason (Visible to Member)
                  </label>
                  <textarea
                    rows={3}
                    value={requestNotes}
                    onChange={(e) => setRequestNotes(e.target.value)}
                    placeholder="Enter reason for approval or decline..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRequestActionModal(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmRequest}
                  className={`px-5 py-2 rounded-xl text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md ${
                    requestActionModal.action === 'Approve'
                      ? 'bg-green-500 hover:bg-green-400 shadow-green-500/20'
                      : 'bg-red-500 hover:bg-red-400 shadow-red-500/20'
                  }`}
                >
                  Confirm {requestActionModal.action}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
