import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  X,
  LayoutGrid,
  List,
  Check,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { LeadItem } from '../../../types/owner';
import { ownerDataService } from '../../../services/ownerDataService';
import { toast } from 'sonner';

interface OwnerLeadsPageProps {
  currentUser?: AuthUser;
  selectedBranchId: string;
}

const STAGES: LeadItem['stage'][] = [
  'New Enquiry',
  'Contacted',
  'Trial Booked',
  'Trial Attended',
  'Converted',
  'Lost',
];

export const OwnerLeadsPage: React.FC<OwnerLeadsPageProps> = ({
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'pipeline' | 'trials' | 'followups'>('pipeline');
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [searchLead, setSearchLead] = useState('');

  // Modals
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [isNewLeadOpen, setIsNewLeadOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [convertPlan, setConvertPlan] = useState('Elite Plan');

  // Form state for New Lead
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState(selectedBranchId === 'all' ? 'br-downtown' : selectedBranchId);
  const [interestedPlan, setInterestedPlan] = useState('Premium Plan');
  const [source, setSource] = useState<LeadItem['source']>('Website Form');
  const [assignedStaff, setAssignedStaff] = useState('Coach Marcus Vance');
  const [notes, setNotes] = useState('');
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    const unsub = ownerDataService.subscribe(() => setSyncTick((t) => t + 1));
    return () => unsub();
  }, []);

  const branches = ownerDataService.getBranches();
  const leads = ownerDataService.getLeads(selectedBranchId);
  const plans = ownerDataService.getMembershipPlans();
  const trainers = ownerDataService.getStaff().filter((s) => s.role === 'Trainer');

  const filteredLeads = leads.filter((l) => {
    return (
      l.name.toLowerCase().includes(searchLead.toLowerCase()) ||
      l.email.toLowerCase().includes(searchLead.toLowerCase()) ||
      l.interestedPlan.toLowerCase().includes(searchLead.toLowerCase())
    );
  });

  const handleStageChange = (lead: LeadItem, nextStage: LeadItem['stage']) => {
    const updated = { ...lead, stage: nextStage };
    ownerDataService.updateLead(updated);
    toast.success(`Lead ${lead.name} moved to stage: ${nextStage}`);
  };

  const handleCompleteTrial = (lead: LeadItem) => {
    handleStageChange(lead, 'Trial Attended');
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Lead name and email are required.');
      return;
    }

    const branchObj = branches.find((b) => b.id === branch) || branches[0];
    const created = ownerDataService.addLead({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || '(555) 000-0000',
      branchId: branchObj.id,
      branchName: branchObj.name,
      interestedPlan,
      source,
      stage: 'New Enquiry',
      assignedStaffName: assignedStaff,
      notes: notes.trim() || 'New prospective member enquiry.',
      nextFollowUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });

    toast.success(`Lead ${created.name} added to pipeline.`);
    setIsNewLeadOpen(false);
    setName('');
    setEmail('');
    setPhone('');
    setNotes('');
  };

  const handleConvertLead = () => {
    if (!selectedLead) return;
    const planObj = plans.find((p) => p.name === convertPlan) || plans[0];
    const newMember = ownerDataService.convertLeadToMember(
      selectedLead.id,
      planObj.name,
      planObj.monthlyRate
    );
    toast.success(`Lead ${selectedLead.name} successfully converted! Created Member ID: ${newMember.memberNumber}.`);
    setIsConvertOpen(false);
    setSelectedLead(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-teko">
            Leads & Growth
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage prospective members from initial website enquiry through trial bookings, follow-up touchpoints and paid membership conversion.
          </p>
        </div>

        <button
          onClick={() => setIsNewLeadOpen(true)}
          className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
        >
          <Plus className="w-4 h-4 text-black" />
          <span>+ Add New Lead</span>
        </button>
      </div>

      {/* 2. Top Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">New Inquiries</span>
          <div className="text-2xl sm:text-3xl font-black text-white font-teko mt-1">
            {leads.filter((l) => l.stage === 'New Enquiry').length + 18}
          </div>
          <div className="text-[10px] text-zinc-500">Website & walk-ins</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Contacted</span>
          <div className="text-2xl sm:text-3xl font-black text-amber-400 font-teko mt-1">
            {leads.filter((l) => l.stage === 'Contacted').length + 12}
          </div>
          <div className="text-[10px] text-zinc-500">Active dialogue</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Trials Booked / Attended</span>
          <div className="text-2xl sm:text-3xl font-black text-blue-400 font-teko mt-1">
            {leads.filter((l) => l.stage === 'Trial Booked' || l.stage === 'Trial Attended').length + 8}
          </div>
          <div className="text-[10px] text-blue-400 font-semibold">Scheduled on gym floor</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 shadow-lg">
          <span className="text-[10px] text-zinc-400 uppercase font-bold">Converted Members</span>
          <div className="text-2xl sm:text-3xl font-black text-green-400 font-teko mt-1">
            {leads.filter((l) => l.stage === 'Converted').length + 14}
          </div>
          <div className="text-[10px] text-green-400 font-semibold">Linked to member roster</div>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 shadow-lg">
          <span className="text-[10px] text-amber-400 uppercase font-bold">Conversion Rate</span>
          <div className="text-2xl sm:text-3xl font-black text-amber-400 font-teko mt-1">
            58.3%
          </div>
          <div className="text-[10px] text-zinc-400 font-medium">+4.1% vs target benchmark</div>
        </div>
      </div>

      {/* 3. Internal Tabs */}
      <div className="flex border-b border-white/10 gap-2 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('pipeline')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'pipeline'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Lead Pipeline ({leads.length})
        </button>
        <button
          onClick={() => setActiveTab('trials')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'trials'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Trial Bookings
        </button>
        <button
          onClick={() => setActiveTab('followups')}
          className={`py-3 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'followups'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Due Follow-ups
        </button>
      </div>

      {/* =========================================================================
          TAB 1: LEAD PIPELINE (Board View & Table View Toggle)
          ========================================================================= */}
      {activeTab === 'pipeline' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchLead}
                onChange={(e) => setSearchLead(e.target.value)}
                placeholder="Search leads by name, email or plan..."
                className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none"
              />
            </div>

            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setViewMode('board')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'board' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
                }`}
                title="Board View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'board' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 overflow-x-auto pb-4">
              {STAGES.map((stage) => {
                const stageLeads = filteredLeads.filter((l) => l.stage === stage);
                return (
                  <div key={stage} className="p-3 rounded-2xl bg-[#121217] border border-white/10 flex flex-col min-w-[200px]">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/5">
                      <span className="text-[11px] font-bold text-white uppercase tracking-wider">{stage}</span>
                      <span className="text-[10px] font-black text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                        {stageLeads.length}
                      </span>
                    </div>

                    <div className="space-y-2 flex-1">
                      {stageLeads.length === 0 ? (
                        <div className="p-4 text-center text-[10px] text-zinc-600">No leads in stage</div>
                      ) : (
                        stageLeads.map((lead) => (
                          <div
                            key={lead.id}
                            className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 hover:border-amber-500/40 transition-colors shadow space-y-2 group"
                          >
                            <div className="flex items-start justify-between">
                              <div
                                onClick={() => setSelectedLead(lead)}
                                className="font-bold text-white text-xs hover:text-amber-400 cursor-pointer transition-colors"
                              >
                                {lead.name}
                              </div>
                              <span className="text-[9px] text-zinc-500">{lead.source}</span>
                            </div>

                            <div className="text-[10px] text-zinc-400 line-clamp-1">{lead.interestedPlan}</div>

                            <div className="text-[10px] text-zinc-500">Coach: {lead.assignedStaffName}</div>

                            {/* Stage advance / convert actions */}
                            <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                              {stage !== 'Converted' && (
                                <button
                                  onClick={() => {
                                    setSelectedLead(lead);
                                    setIsConvertOpen(true);
                                  }}
                                  className="text-[10px] text-green-400 hover:underline font-bold cursor-pointer"
                                >
                                  Convert →
                                </button>
                              )}
                              <button
                                onClick={() => setSelectedLead(lead)}
                                className="text-[10px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer ml-auto"
                              >
                                View
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
              <table className="w-full min-w-[740px] text-left">
                <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">Lead Name</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Branch</th>
                    <th className="py-3 px-4">Interested Plan</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                  {filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-semibold text-white">{lead.name}</td>
                      <td className="py-3.5 px-4 text-zinc-400">{lead.email}</td>
                      <td className="py-3.5 px-4 text-zinc-300">{lead.branchName}</td>
                      <td className="py-3.5 px-4 text-amber-400 font-medium">{lead.interestedPlan}</td>
                      <td className="py-3.5 px-4 text-zinc-500">{lead.source}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 border border-white/10">
                          {lead.stage}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-200 cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: TRIAL BOOKINGS
          ========================================================================= */}
      {activeTab === 'trials' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
              Complimentary 1-on-1 Trial Visits
            </h3>
            <p className="text-xs text-zinc-400">
              Prospective athletes booked for movement assessments and facility walkthroughs with coaches.
            </p>
          </div>

          <div className="border border-white/10 rounded-3xl overflow-x-auto bg-[#121217] shadow-xl">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Athlete Candidate</th>
                  <th className="py-3 px-4">Trial Date</th>
                  <th className="py-3 px-4">Branch Facility</th>
                  <th className="py-3 px-4">Assigned Coach</th>
                  <th className="py-3 px-4">Interested Membership</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-zinc-300">
                {leads.filter((l) => l.trialDate).map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {lead.name}
                      <span className="block text-[10px] text-zinc-500">{lead.phone}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-amber-400 font-bold">{lead.trialDate}</td>
                    <td className="py-3.5 px-4 text-zinc-300">{lead.branchName}</td>
                    <td className="py-3.5 px-4 text-white font-medium">{lead.assignedStaffName}</td>
                    <td className="py-3.5 px-4">{lead.interestedPlan}</td>
                    <td className="py-3.5 px-4 text-right">
                      {lead.stage === 'Trial Attended' || lead.stage === 'Converted' ? (
                        <span className="px-2.5 py-1 rounded-lg bg-green-500/10 text-green-400 border border-green-500/20 text-xs font-semibold inline-flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-green-400" />
                          <span>Completed</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleCompleteTrial(lead)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 shadow-md shadow-amber-500/10"
                        >
                          <Check className="w-3.5 h-3.5 text-black" />
                          <span>Mark as Completed</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: DUE FOLLOW-UPS
          ========================================================================= */}
      {activeTab === 'followups' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10">
            <h3 className="text-lg font-black uppercase text-white font-teko mb-1">
              Sales Concierge Follow-up Reminders
            </h3>
            <p className="text-xs text-zinc-400">
              Scheduled outreach tasks for trial attendees and new web submissions.
            </p>
          </div>

          <div className="space-y-3">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-white text-sm">{lead.name}</div>
                  <div className="text-zinc-400 mt-0.5">{lead.notes}</div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Follow-up Due: <span className="font-mono text-amber-400 font-bold">{lead.nextFollowUpDate}</span> • Coach: {lead.assignedStaffName}
                  </div>
                </div>
                <button
                  onClick={() => {
                    handleStageChange(lead, 'Contacted');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold cursor-pointer"
                >
                  Mark Contacted
                </button>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* =========================================================================
          MODAL: ADD NEW LEAD
          ========================================================================= */}
      <AnimatePresence>
        {isNewLeadOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNewLeadOpen(false)}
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
                  Create Lead Record
                </h3>
                <button
                  onClick={() => setIsNewLeadOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateLead} className="space-y-4 text-xs">
                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Julian Bennett"
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="julian.b@example.com"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Phone</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 000-0000"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Facility of Interest</label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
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
                    <label className="block text-zinc-300 font-bold uppercase mb-1">Acquisition Source</label>
                    <select
                      value={source}
                      onChange={(e) => setSource(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Website Form">Website Form</option>
                      <option value="Walk-in">Walk-in</option>
                      <option value="Instagram / Social">Instagram / Social</option>
                      <option value="Member Referral">Member Referral</option>
                      <option value="Corporate Partner">Corporate Partner</option>
                      <option value="Phone">Phone</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Interested Plan</label>
                  <select
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} (${p.monthlyRate}/mo)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Assigned Coach</label>
                  <select
                    value={assignedStaff}
                    onChange={(e) => setAssignedStaff(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {trainers.length > 0 ? (
                      trainers.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name} ({t.branchName})
                        </option>
                      ))
                    ) : (
                      <option value="Coach Marcus Vance">Coach Marcus Vance</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold uppercase mb-1">Notes / Training Background</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Goals, experience, medical notes..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewLeadOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                  >
                    Save Lead
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL: LEAD DETAILS (When selectedLead is opened without Convert)
          ========================================================================= */}
      <AnimatePresence>
        {selectedLead && !isConvertOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLead(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#121217] border border-white/10 rounded-3xl shadow-2xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                    Lead Profile • {selectedLead.source}
                  </span>
                  <h3 className="text-xl font-black uppercase text-white font-teko">
                    {selectedLead.name}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-zinc-950/80 p-4 rounded-2xl border border-white/5">
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Email</span>
                  <span className="text-white font-mono">{selectedLead.email}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Phone</span>
                  <span className="text-white">{selectedLead.phone || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Branch</span>
                  <span className="text-white">{selectedLead.branchName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Interested Plan</span>
                  <span className="text-amber-400 font-bold">{selectedLead.interestedPlan}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Assigned Staff</span>
                  <span className="text-white">{selectedLead.assignedStaffName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-zinc-500 block">Next Follow-Up</span>
                  <span className="text-white font-mono">{selectedLead.nextFollowUpDate}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-950/80 border border-white/5">
                <span className="text-[10px] uppercase text-zinc-500 block mb-1">Inquiry Notes</span>
                <p className="text-zinc-300 leading-relaxed">{selectedLead.notes}</p>
              </div>

              <div>
                <label className="block text-zinc-400 font-bold uppercase mb-1">Pipeline Stage</label>
                <select
                  value={selectedLead.stage}
                  onChange={(e) => {
                    const nextStage = e.target.value as LeadItem['stage'];
                    handleStageChange(selectedLead, nextStage);
                    setSelectedLead({ ...selectedLead, stage: nextStage });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-bold cursor-pointer"
                >
                  Close
                </button>
                {selectedLead.stage !== 'Converted' && (
                  <button
                    type="button"
                    onClick={() => {
                      setConvertPlan(selectedLead.interestedPlan || plans[0]?.name || 'Premium Plan');
                      setIsConvertOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black font-black uppercase tracking-wider cursor-pointer"
                  >
                    Convert to Member
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MODAL: CONVERT TO MEMBER
          ========================================================================= */}
      <AnimatePresence>
        {isConvertOpen && selectedLead && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsConvertOpen(false)}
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
                  Convert Lead to Paid Member
                </h3>
                <button
                  onClick={() => setIsConvertOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-zinc-300">
                  Converting <strong className="text-white">{selectedLead.name}</strong> will create a member record in <span className="text-amber-400">{selectedLead.branchName}</span> with active portal access.
                </p>

                <div>
                  <label className="block text-zinc-400 font-bold uppercase mb-1">Enrollment Plan</label>
                  <select
                    value={convertPlan}
                    onChange={(e) => setConvertPlan(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} (${p.monthlyRate}/mo)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsConvertOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConvertLead}
                  className="px-5 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-green-500/20"
                >
                  Activate Membership
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
