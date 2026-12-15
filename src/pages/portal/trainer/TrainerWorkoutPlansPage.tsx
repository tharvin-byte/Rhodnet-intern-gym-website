import React, { useState, useEffect } from 'react';
import {
  Dumbbell,
  Plus,
  Search,
  Layers,
  Trash2,
  Edit3,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Archive,
  CheckCircle2,
  Eye,
  Activity,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type {
  TrainerTab,
  TrainerAssignedWorkoutPlan,
  TrainerClientRecord,
} from '../../../types/portal';
import { portalDataService } from '../../../services/portalDataService';
import { WorkoutPlanEditor } from '../../../components/portal/trainer/WorkoutPlanEditor';
import { WorkoutPlanPreview } from '../../../components/portal/trainer/WorkoutPlanPreview';
import { AssignPlanModal } from '../../../components/portal/trainer/AssignPlanModal';
import { toast } from 'sonner';

interface TrainerWorkoutPlansPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: TrainerTab, param?: string) => void;
  openCreateModalInitially?: boolean;
}

export const TrainerWorkoutPlansPage: React.FC<TrainerWorkoutPlansPageProps> = ({
  currentUser,
  onNavigateTab: _onNavigateTab,
  openCreateModalInitially = false,
}) => {
  // Navigation & View Modes
  const [viewMode, setViewMode] = useState<'list' | 'editor' | 'preview'>(
    openCreateModalInitially ? 'editor' : 'list'
  );
  const [activeTab, setActiveTab] = useState<'assigned' | 'templates' | 'drafts'>('assigned');
  const [showArchivedAssigned, setShowArchivedAssigned] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlanDetailTab, setSelectedPlanDetailTab] = useState<
    'overview' | 'split' | 'prescriptions' | 'clients' | 'history'
  >('split');

  // Expanded exercise IDs in detail view
  const [expandedExerciseIds, setExpandedExerciseIds] = useState<Record<string, boolean>>({});

  // Data Store
  const [plans, setPlans] = useState<{
    templates: TrainerAssignedWorkoutPlan[];
    assigned: TrainerAssignedWorkoutPlan[];
    drafts: TrainerAssignedWorkoutPlan[];
  }>({ templates: [], assigned: [], drafts: [] });

  const [selectedPlan, setSelectedPlan] = useState<TrainerAssignedWorkoutPlan | null>(null);
  const [editingPlan, setEditingPlan] = useState<TrainerAssignedWorkoutPlan | null>(null);
  const [previewPlan, setPreviewPlan] = useState<TrainerAssignedWorkoutPlan | null>(null);
  const [clients, setClients] = useState<TrainerClientRecord[]>([]);

  // Assign Modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [planToAssign, setPlanToAssign] = useState<TrainerAssignedWorkoutPlan | null>(null);

  const loadData = () => {
    const fetchedPlans = portalDataService.getTrainerWorkoutPlans(currentUser?.id);
    const fetchedClients = portalDataService.getTrainerClients(currentUser?.id);
    setPlans(fetchedPlans);
    setClients(fetchedClients);

    const activeAssigned = fetchedPlans.assigned.filter((p) => p.status === 'Active');
    const defaultPlan =
      activeAssigned[0] || fetchedPlans.assigned[0] || fetchedPlans.templates[0] || null;

    // Functional update avoids stale closure resetting the user's selected plan on re-hydration
    setSelectedPlan((prev) => {
      if (!prev) return defaultPlan;
      const all = [...fetchedPlans.assigned, ...fetchedPlans.templates, ...fetchedPlans.drafts];
      const found = all.find((p) => p.id === prev.id);
      if (found) return found;
      // If an optimistic temp plan ID was swapped for the server ID, select the newest active plan for that client
      if (prev.clientUserId) {
        const clientActive = activeAssigned.find((p) => p.clientUserId === prev.clientUserId);
        if (clientActive) return clientActive;
      }
      return defaultPlan;
    });
  };

  useEffect(() => {
    loadData();
    const unsub = portalDataService.subscribe(loadData);
    return () => unsub();
  }, [currentUser.id]);

  // Metric computations (focus on live Active assigned programs)
  const activeAssignedPlans = plans.assigned.filter((p) => p.status === 'Active');
  const archivedAssignedPlans = plans.assigned.filter((p) => p.status !== 'Active');
  const totalAssignedPlans = activeAssignedPlans.length;
  const activeClientsCount = new Set(
    activeAssignedPlans.map((p) => p.clientUserId).filter(Boolean)
  ).size;
  const availableTemplatesCount = plans.templates.length;
  const draftPlansCount = plans.drafts.length;

  // Filter plans based on active tab & search query
  const currentList =
    activeTab === 'assigned'
      ? showArchivedAssigned
        ? plans.assigned
        : activeAssignedPlans
      : activeTab === 'templates'
      ? plans.templates
      : plans.drafts;

  const filteredPlans = currentList.filter((p) => {
    const query = searchQuery.toLowerCase();
    const nameMatch = p.name.toLowerCase().includes(query);
    const descMatch = (p.description || '').toLowerCase().includes(query);
    const clientMatch = (p.clientName || '').toLowerCase().includes(query);
    const splitMatch = (p.weeklySplitName || '').toLowerCase().includes(query);
    return nameMatch || descMatch || clientMatch || splitMatch;
  });

  // Handlers for Plan Editor
  const handleOpenCreateNew = () => {
    setEditingPlan(null);
    setViewMode('editor');
  };

  const handleEditPlan = (plan: TrainerAssignedWorkoutPlan) => {
    setEditingPlan(plan);
    setViewMode('editor');
  };

  const handleSaveFromEditor = (plan: TrainerAssignedWorkoutPlan, asDraft: boolean) => {
    const updated: TrainerAssignedWorkoutPlan = {
      ...plan,
      status: asDraft ? 'Draft' : plan.status === 'Draft' ? 'Active' : plan.status,
      trainerId: currentUser?.id || 'tr-marcus',
      trainerName: currentUser?.name || 'Coach Marcus Vance',
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    portalDataService.saveTrainerWorkoutPlan(updated);
    if (asDraft) {
      toast.success('Plan saved as Draft');
      setActiveTab('drafts');
    } else if (updated.clientUserId) {
      toast.success(
        `Workout Plan "${updated.name}" published and assigned to ${updated.clientName}!`
      );
      setActiveTab('assigned');
    } else {
      toast.success('Workout Plan published to My Templates!');
      setActiveTab('templates');
    }
    loadData();
    setSelectedPlan(updated);
    setViewMode('list');
  };

  const handlePreviewFromEditor = (plan: TrainerAssignedWorkoutPlan) => {
    setPreviewPlan(plan);
    setViewMode('preview');
  };

  const handlePublishFromPreview = (plan: TrainerAssignedWorkoutPlan) => {
    const published: TrainerAssignedWorkoutPlan = {
      ...plan,
      status: 'Active',
      trainerId: currentUser?.id || 'tr-marcus',
      trainerName: currentUser?.name || 'Coach Marcus Vance',
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    portalDataService.saveTrainerWorkoutPlan(published);
    if (published.clientUserId) {
      toast.success(
        `Workout Plan "${published.name}" published and assigned to ${published.clientName}!`
      );
      setActiveTab('assigned');
    } else {
      toast.success('Workout Plan published! You can now assign it to athletes.');
      setActiveTab('templates');
    }
    loadData();
    setSelectedPlan(published);
    setViewMode('list');
  };

  // Duplicate plan
  const handleDuplicatePlan = (planId: string) => {
    const copy = portalDataService.duplicateTrainerWorkoutPlan(planId);
    toast.success(`Duplicated plan as "${copy.name}"`);
    loadData();
    setSelectedPlan(copy);
    setActiveTab('drafts');
  };

  // Archive plan
  const handleArchivePlan = (planId: string) => {
    portalDataService.archiveTrainerWorkoutPlan(planId);
    toast.success('Plan archived successfully');
    loadData();
  };

  // Delete draft
  const handleDeleteDraft = (planId: string) => {
    portalDataService.deleteTrainerWorkoutPlan(planId);
    toast.success('Draft plan deleted');
    loadData();
  };

  // Assignment Modal
  const handleOpenAssignModal = (plan: TrainerAssignedWorkoutPlan) => {
    setPlanToAssign(plan);
    setIsAssignModalOpen(true);
  };

  const handleConfirmAssign = (
    clientId: string,
    startDate: string,
    endDate: string,
    _notes?: string
  ) => {
    if (!planToAssign) return;
    try {
      const assigned = portalDataService.assignPlanToClientWithDates(
        planToAssign.id,
        clientId,
        startDate,
        endDate
      );
      toast.success(
        `Successfully assigned "${assigned.name}" to ${assigned.clientName}!`
      );
      setIsAssignModalOpen(false);
      setPlanToAssign(null);
      loadData();
      setSelectedPlan(assigned);
      setActiveTab('assigned');
    } catch (e: any) {
      toast.error(e.message || 'Failed to assign plan');
    }
  };

  const toggleExerciseExpand = (id: string) => {
    setExpandedExerciseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Render Full Workspace Editor
  if (viewMode === 'editor') {
    return (
      <WorkoutPlanEditor
        initialPlan={editingPlan}
        currentUser={currentUser}
        clients={clients}
        onBack={() => setViewMode('list')}
        onPreview={handlePreviewFromEditor}
        onSave={handleSaveFromEditor}
      />
    );
  }

  // Render Full Preview
  if (viewMode === 'preview' && previewPlan) {
    return (
      <WorkoutPlanPreview
        plan={previewPlan}
        onBackToEditor={() => setViewMode('editor')}
        onSaveAsDraft={() => handleSaveFromEditor(previewPlan, true)}
        onPublish={() => handlePublishFromPreview(previewPlan)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & METRIC SUMMARY */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase text-[#f97316] tracking-wider px-2 py-0.5 rounded bg-[#f97316]/10 border border-[#f97316]/20">
              Coaching Architecture
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white font-teko uppercase tracking-wider mt-1">
            WORKOUT PLANS & PRESCRIPTIONS
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm">
            Design personalized training programs, manage exercise prescriptions and track assigned athlete routines.
          </p>
        </div>

        <button
          onClick={handleOpenCreateNew}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#f97316] to-[#ea580c] hover:from-[#ea580c] hover:to-[#c2410c] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-[#f97316]/20 hover:scale-[1.02] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Create Workout Plan</span>
        </button>
      </div>

      {/* 2. SUMMARY METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121217] border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
              Total Assigned Plans
            </p>
            <p className="text-2xl font-black text-white font-teko mt-0.5">
              {totalAssignedPlans}
            </p>
            <span className="text-[10px] text-zinc-500">Live active programs</span>
          </div>
          <div className="p-3 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316]">
            <Dumbbell className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#121217] border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
              Active Clients with Plans
            </p>
            <p className="text-2xl font-black text-white font-teko mt-0.5">
              {activeClientsCount}
            </p>
            <span className="text-[10px] text-emerald-400">Roster adherence tracking</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#121217] border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
              Available Templates
            </p>
            <p className="text-2xl font-black text-white font-teko mt-0.5">
              {availableTemplatesCount}
            </p>
            <span className="text-[10px] text-cyan-400">Reusable split blueprints</span>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#121217] border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <div>
            <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-wider">
              Draft Plans
            </p>
            <p className="text-2xl font-black text-white font-teko mt-0.5">
              {draftPlansCount}
            </p>
            <span className="text-[10px] text-amber-400">Work in progress</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Edit3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. MAIN NAVIGATION TABS & SEARCH */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 p-1 bg-[#121217] border border-white/10 rounded-2xl w-fit">
          <button
            onClick={() => setActiveTab('assigned')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'assigned'
                ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Assigned Plans ({activeAssignedPlans.length})
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            My Templates ({plans.templates.length})
          </button>
          <button
            onClick={() => setActiveTab('drafts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'drafts'
                ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Drafts ({plans.drafts.length})
          </button>
        </div>

        {/* Search Bar + Archived Toggle */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          {activeTab === 'assigned' && archivedAssignedPlans.length > 0 && (
            <button
              type="button"
              onClick={() => setShowArchivedAssigned((prev) => !prev)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                showArchivedAssigned
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#121217] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {showArchivedAssigned
                ? `Hide Archived (${archivedAssignedPlans.length})`
                : `Show Archived (${archivedAssignedPlans.length})`}
            </button>
          )}
          <div className="relative flex-1 md:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#121217] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
            />
          </div>
        </div>
      </div>

      {/* 4. SPLIT LAYOUT: PLAN CARDS (LEFT) & DETAILED VIEW (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Plan Cards */}
        <div className="lg:col-span-5 space-y-4">
          {filteredPlans.length === 0 ? (
            <div className="bg-[#121217] border border-white/10 rounded-3xl p-8 text-center space-y-3">
              <Dumbbell className="w-10 h-10 text-zinc-600 mx-auto" />
              <h3 className="text-white font-bold text-sm">No Plans Found</h3>
              <p className="text-zinc-500 text-xs">
                {searchQuery
                  ? 'No results match your search query.'
                  : activeTab === 'assigned'
                  ? 'No athlete assigned programs yet.'
                  : activeTab === 'templates'
                  ? 'No reusable templates yet. Build one from scratch.'
                  : 'No draft plans currently in progress.'}
              </p>
              <button
                onClick={handleOpenCreateNew}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#f97316]" />
                <span>Create New Plan</span>
              </button>
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const isSelected = selectedPlan?.id === plan.id;
              const trainingDays = plan.days.filter((d) => !d.isRestDay).length;
              const totalExercises = plan.days.reduce(
                (acc, d) => acc + (d.exercises ? d.exercises.length : 0),
                0
              );

              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan)}
                  className={`bg-[#121217] border rounded-2xl p-5 cursor-pointer transition-all space-y-4 hover:border-white/20 ${
                    isSelected
                      ? 'border-[#f97316] ring-1 ring-[#f97316]/50 bg-[#16161c]'
                      : 'border-white/10'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                            plan.status === 'Active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : plan.status === 'Draft'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : plan.status === 'Archived'
                              ? 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          }`}
                        >
                          {plan.status || 'Active'}
                        </span>
                        {plan.weeklySplitName && (
                          <span className="text-[10px] text-zinc-400 font-semibold">
                            {plan.weeklySplitName}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-white font-teko uppercase tracking-wide">
                        {plan.name}
                      </h3>
                      {plan.clientName && plan.clientName !== 'Template Library' && (
                        <p className="text-xs font-semibold text-[#f97316]">
                          Assigned: {plan.clientName}
                        </p>
                      )}
                    </div>

                    <span className="text-[10px] font-mono text-zinc-500 bg-white/5 px-2 py-1 rounded">
                      v{plan.version || 1}
                    </span>
                  </div>

                  {/* Card Description */}
                  {plan.description && (
                    <p className="text-xs text-zinc-400 line-clamp-2">
                      {plan.description}
                    </p>
                  )}

                  {/* Key Metrics Pill Row */}
                  <div className="grid grid-cols-3 gap-2 text-[10px] bg-black/40 p-2.5 rounded-xl border border-white/5 text-zinc-400">
                    <div>
                      <span className="block text-zinc-500 uppercase text-[9px]">Duration</span>
                      <span className="font-bold text-white">{plan.durationWeeks || 8} Wks</span>
                    </div>
                    <div>
                      <span className="block text-zinc-500 uppercase text-[9px]">Training Days</span>
                      <span className="font-bold text-white">{trainingDays} Days</span>
                    </div>
                    <div>
                      <span className="block text-zinc-500 uppercase text-[9px]">Exercises</span>
                      <span className="font-bold text-white">{totalExercises} Exercises</span>
                    </div>
                  </div>

                  {/* Card Meta & Dates */}
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1 border-t border-white/5">
                    <span>
                      {plan.startDate && plan.endDate
                        ? `${plan.startDate} → ${plan.endDate}`
                        : `Updated: ${plan.updatedAt || 'Recent'}`}
                    </span>
                    <span>Coach: {plan.trainerName || 'Coach Marcus'}</span>
                  </div>

                  {/* Actions for this Card */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-2 pt-2 border-t border-white/10 flex-wrap"
                  >
                    <button
                      onClick={() => setSelectedPlan(plan)}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{activeTab === 'templates' ? 'View Template' : 'View Plan'}</span>
                    </button>

                    <button
                      onClick={() => handleEditPlan(plan)}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>{activeTab === 'drafts' ? 'Continue Editing' : 'Edit Plan'}</span>
                    </button>

                    <button
                      onClick={() => handleOpenAssignModal(plan)}
                      className="px-3 py-1.5 rounded-lg bg-[#f97316]/10 hover:bg-[#f97316]/20 text-[#f97316] text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{activeTab === 'assigned' ? 'Assign to Another Client' : 'Assign to Athlete'}</span>
                    </button>

                    <button
                      onClick={() => handleDuplicatePlan(plan.id)}
                      title="Duplicate Plan"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {activeTab === 'drafts' ? (
                      <button
                        onClick={() => handleDeleteDraft(plan.id)}
                        title="Delete Draft"
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleArchivePlan(plan.id)}
                        title="Archive Plan"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Selected Plan Detail Hierarchy */}
        <div className="lg:col-span-7">
          {selectedPlan ? (
            <div className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl sticky top-6">
              {/* Top Detail Header */}
              <div className="space-y-4 border-b border-white/10 pb-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                          selectedPlan.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : selectedPlan.status === 'Draft'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                        }`}
                      >
                        {selectedPlan.status || 'Active'}
                      </span>
                      <span className="text-zinc-500 text-xs">
                        {selectedPlan.weeklySplitName || 'Standard Split'}
                      </span>
                    </div>
                    <h2 className="text-3xl font-black text-white font-teko uppercase tracking-wider">
                      {selectedPlan.name}
                    </h2>
                    {selectedPlan.clientName && selectedPlan.clientName !== 'Template Library' && (
                      <p className="text-sm font-bold text-[#f97316]">
                        Assigned: {selectedPlan.clientName}
                      </p>
                    )}
                  </div>

                  {/* Primary Actions */}
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    <button
                      onClick={() => handleOpenAssignModal(selectedPlan)}
                      className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-md shadow-[#f97316]/20 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Assign Plan</span>
                    </button>
                    <button
                      onClick={() => handleEditPlan(selectedPlan)}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#f97316]" />
                      <span>Edit Plan</span>
                    </button>
                    <button
                      onClick={() => {
                        setPreviewPlan(selectedPlan);
                        setViewMode('preview');
                      }}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>

                {selectedPlan.description && (
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {selectedPlan.description}
                  </p>
                )}

                {/* Compact Detail Metrics Row */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase block">Duration</span>
                    <span className="text-base font-black text-white font-teko">
                      {selectedPlan.durationWeeks || 8} Weeks
                    </span>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase block">Training Days</span>
                    <span className="text-base font-black text-white font-teko">
                      {selectedPlan.days.filter((d) => !d.isRestDay).length} Days/Wk
                    </span>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase block">Rest Days</span>
                    <span className="text-base font-black text-white font-teko">
                      {selectedPlan.days.filter((d) => d.isRestDay).length} Days
                    </span>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase block">Total Exercises</span>
                    <span className="text-base font-black text-white font-teko">
                      {selectedPlan.days.reduce(
                        (acc, d) => acc + (d.exercises ? d.exercises.length : 0),
                        0
                      )}
                    </span>
                  </div>
                  <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center col-span-2 sm:col-span-1">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase block">Assigned Coach</span>
                    <span className="text-xs font-bold text-[#f97316] truncate block mt-1">
                      {selectedPlan.trainerName || 'Coach Marcus'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5 SUBTABS FOR PLAN DETAIL */}
              <div className="flex items-center gap-1 border-b border-white/10 pb-2 overflow-x-auto text-xs font-bold uppercase tracking-wider">
                <button
                  onClick={() => setSelectedPlanDetailTab('split')}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    selectedPlanDetailTab === 'split'
                      ? 'bg-white/10 text-white border-b-2 border-[#f97316]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Weekly Split
                </button>
                <button
                  onClick={() => setSelectedPlanDetailTab('prescriptions')}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    selectedPlanDetailTab === 'prescriptions'
                      ? 'bg-white/10 text-white border-b-2 border-[#f97316]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Exercise Prescriptions
                </button>
                <button
                  onClick={() => setSelectedPlanDetailTab('overview')}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    selectedPlanDetailTab === 'overview'
                      ? 'bg-white/10 text-white border-b-2 border-[#f97316]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Overview & Goals
                </button>
                <button
                  onClick={() => setSelectedPlanDetailTab('clients')}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    selectedPlanDetailTab === 'clients'
                      ? 'bg-white/10 text-white border-b-2 border-[#f97316]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Assigned Athletes
                </button>
                <button
                  onClick={() => setSelectedPlanDetailTab('history')}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    selectedPlanDetailTab === 'history'
                      ? 'bg-white/10 text-white border-b-2 border-[#f97316]'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Progress & Performance
                </button>
              </div>

              {/* SUBTAB CONTENT */}
              <div className="space-y-4">
                {/* SUBTAB 1: WEEKLY SPLIT */}
                {selectedPlanDetailTab === 'split' && (() => {
                  const assignedHistory = selectedPlan.clientUserId
                    ? portalDataService.getClientWorkoutHistory(selectedPlan.clientUserId)
                    : [];
                  const completedDaySet = new Set(
                    assignedHistory
                      .filter(
                        (h) =>
                          h.status === 'Completed' &&
                          typeof h.dayNumber === 'number' &&
                          (!h.planId || h.planId === selectedPlan.id)
                      )
                      .map((h) => h.dayNumber as number)
                  );
                  const nextDayNum = selectedPlan.days.find(
                    (d) => !d.isRestDay && !completedDaySet.has(d.dayNumber)
                  )?.dayNumber;

                  return (
                    <div className="space-y-3">
                      {selectedPlan.days.map((day) => {
                        const isCompleted =
                          Boolean(selectedPlan.clientUserId) &&
                          !day.isRestDay &&
                          completedDaySet.has(day.dayNumber);
                        const isUpNext =
                          Boolean(selectedPlan.clientUserId) &&
                          !day.isRestDay &&
                          !isCompleted &&
                          day.dayNumber === nextDayNum;

                        return (
                          <div
                            key={day.dayNumber}
                            className={`p-4 rounded-2xl border transition-all ${
                              isCompleted
                                ? 'bg-emerald-500/10 border-emerald-500/35'
                                : isUpNext
                                ? 'bg-[#f97316]/10 border-[#f97316]/35'
                                : day.isRestDay
                                ? 'bg-black/30 border-white/5 opacity-80'
                                : 'bg-black/50 border-white/10 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <span
                                  className={`w-8 h-8 rounded-xl border flex items-center justify-center font-teko font-black text-sm ${
                                    isCompleted
                                      ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                                      : 'bg-white/5 border-white/10 text-[#f97316]'
                                  }`}
                                >
                                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : `D${day.dayNumber}`}
                                </span>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] text-zinc-500 uppercase font-bold">
                                      {day.dayOfWeek || `Day ${day.dayNumber}`}
                                    </span>
                                    {isCompleted ? (
                                      <span className="inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-black uppercase">
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                        Completed
                                      </span>
                                    ) : isUpNext ? (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f97316] text-black font-black uppercase">
                                        Up Next
                                      </span>
                                    ) : day.isRestDay ? (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-bold uppercase">
                                        {day.recoveryType || 'Scheduled Rest'}
                                      </span>
                                    ) : (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#f97316]/10 text-[#f97316] font-bold uppercase">
                                        {selectedPlan.clientUserId ? 'Upcoming' : day.category || 'Resistance'}
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="text-white font-black text-sm uppercase">
                                    {day.sessionTitle || (day.isRestDay ? 'Rest & Recovery Day' : 'Workout Session')}
                                  </h4>
                                </div>
                              </div>

                              <div className="text-right text-[11px] text-zinc-400">
                                {day.isRestDay ? (
                                  <span className="text-zinc-500">Systemic Rest</span>
                                ) : (
                                  <span className="font-semibold text-white">
                                    {day.exercises?.length || 0} Exercises • {day.estimatedDuration || '50 Mins'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {day.trainerDayNotes && (
                              <p className="mt-2 text-[11px] text-zinc-400 bg-white/5 p-2 rounded-xl italic border border-white/5">
                                "{day.trainerDayNotes}"
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* SUBTAB 2: EXERCISE PRESCRIPTIONS */}
                {selectedPlanDetailTab === 'prescriptions' && (
                  <div className="space-y-4">
                    {selectedPlan.days
                      .filter((d) => !d.isRestDay)
                      .map((day) => (
                        <div key={day.dayNumber} className="space-y-3">
                          <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <h4 className="text-sm font-black text-white font-teko uppercase tracking-wider flex items-center gap-2">
                              <span className="text-[#f97316]">DAY {day.dayNumber}</span> —{' '}
                              {day.sessionTitle}
                            </h4>
                            <span className="text-[10px] text-zinc-400">
                              {day.exercises?.length || 0} prescribed movements
                            </span>
                          </div>

                          <div className="space-y-2">
                            {day.exercises?.map((ex, exIdx) => {
                              const isExpanded = !!expandedExerciseIds[ex.id || `${day.dayNumber}-${exIdx}`];
                              return (
                                <div
                                  key={ex.id || exIdx}
                                  className="bg-black/50 border border-white/10 rounded-2xl p-4 space-y-3"
                                >
                                  <div
                                    onClick={() =>
                                      toggleExerciseExpand(ex.id || `${day.dayNumber}-${exIdx}`)
                                    }
                                    className="flex items-center justify-between cursor-pointer"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="text-xs font-mono text-zinc-500 font-bold">
                                        #{exIdx + 1}
                                      </span>
                                      <div>
                                        <h5 className="text-white font-bold text-xs">
                                          {ex.name}
                                        </h5>
                                        <span className="text-[10px] text-zinc-400">
                                          Target: {ex.targetMuscle} • {ex.equipment || 'Gym Equipment'}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10px] font-bold text-[#f97316] bg-[#f97316]/10 px-2 py-0.5 rounded">
                                        {ex.prescribedSets?.length || ex.sets || 3} Sets
                                      </span>
                                      {isExpanded ? (
                                        <ChevronUp className="w-4 h-4 text-zinc-400" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4 text-zinc-400" />
                                      )}
                                    </div>
                                  </div>

                                  {/* Expandable Biomechanics & Set Breakdown Table */}
                                  {isExpanded && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      className="space-y-3 pt-3 border-t border-white/10 text-xs"
                                    >
                                      {ex.instructions && (
                                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-[11px] text-zinc-300">
                                          <strong className="text-white block mb-0.5">Execution Cues:</strong>
                                          {ex.instructions}
                                        </div>
                                      )}

                                      {/* Set Table */}
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left text-[11px]">
                                          <thead className="text-[10px] uppercase text-zinc-500 border-b border-white/10">
                                            <tr>
                                              <th className="pb-1">Set</th>
                                              <th className="pb-1">Target Reps</th>
                                              <th className="pb-1">Target Load</th>
                                              <th className="pb-1">Rest Interval</th>
                                              <th className="pb-1">Tempo / RIR</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-white/5">
                                            {ex.prescribedSets?.map((set, sIdx) => (
                                              <tr key={sIdx} className="text-zinc-300">
                                                <td className="py-1.5 font-mono text-zinc-400">
                                                  Set {set.setNumber || sIdx + 1}
                                                </td>
                                                <td className="py-1.5 font-bold text-white">
                                                  {set.prescribedReps || set.targetReps || '8-10'}
                                                </td>
                                                <td className="py-1.5 text-emerald-400 font-semibold">
                                                  {set.prescribedWeight ||
                                                    (set.targetWeightLbs ? `${set.targetWeightLbs} lbs` : 'Bodyweight')}
                                                </td>
                                                <td className="py-1.5 text-zinc-400">
                                                  {set.restSeconds || ex.restSeconds || 90}s
                                                </td>
                                                <td className="py-1.5 text-zinc-400">
                                                  {set.tempo || ex.tempo || '2-0-2'}
                                                  {set.rir ? ` • RIR ${set.rir}` : ''}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </motion.div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* SUBTAB 3: OVERVIEW & GOALS */}
                {selectedPlanDetailTab === 'overview' && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-4">
                        <span className="text-[10px] text-zinc-500 uppercase font-bold block mb-1">
                          Primary Fitness Goal
                        </span>
                        <p className="text-white font-bold text-sm">
                          {selectedPlan.fitnessGoal || 'Strength & Hypertrophy'}
                        </p>
                      </div>
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-4">
                        <span className="text-[10px] text-zinc-500 uppercase font-bold block mb-1">
                          Program Difficulty
                        </span>
                        <p className="text-white font-bold text-sm">
                          {selectedPlan.difficulty || 'Intermediate'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-2">
                      <span className="text-[10px] text-zinc-500 uppercase font-bold block">
                        Coaching Objective & Periodization
                      </span>
                      <p className="text-zinc-300 leading-relaxed text-xs">
                        {selectedPlan.coachingObjective ||
                          'Progressive overload architecture prioritizing compound movement integrity and hypertrophy accessories.'}
                      </p>
                    </div>

                    {/* Program Phases */}
                    {selectedPlan.phases && selectedPlan.phases.length > 0 && (
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-3">
                        <span className="text-[10px] text-zinc-500 uppercase font-bold block">
                          Periodization Progression Phases
                        </span>
                        <div className="space-y-2">
                          {selectedPlan.phases.map((ph, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between"
                            >
                              <div>
                                <span className="text-white font-bold text-xs">{ph.name}</span>
                                <p className="text-zinc-400 text-[11px]">{ph.focus}</p>
                              </div>
                              <span className="text-[10px] font-mono text-[#f97316] font-bold">
                                Wks {ph.startWeek}–{ph.endWeek}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* SUBTAB 4: ASSIGNED ATHLETES */}
                {selectedPlanDetailTab === 'clients' && (
                  <div className="space-y-3 text-xs">
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-white font-bold text-xs uppercase">
                          Currently Assigned Athletes
                        </h4>
                        <button
                          onClick={() => handleOpenAssignModal(selectedPlan)}
                          className="px-3 py-1.5 rounded-xl bg-[#f97316] text-white font-bold text-[10px] uppercase cursor-pointer"
                        >
                          + Assign Athlete
                        </button>
                      </div>

                      {selectedPlan.clientName && selectedPlan.clientName !== 'Template Library' ? (
                        <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#f97316]/20 text-[#f97316] flex items-center justify-center font-bold">
                              {selectedPlan.clientName[0]}
                            </div>
                            <div>
                              <p className="text-white font-bold text-xs">
                                {selectedPlan.clientName}
                              </p>
                              <span className="text-[10px] text-zinc-400">
                                Member #{selectedPlan.clientMemberNumber || 'FC-84920'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-emerald-400 font-bold text-[10px] block">
                              Active Routine
                            </span>
                            <span className="text-zinc-500 text-[9px]">
                              {selectedPlan.startDate} to {selectedPlan.endDate}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-zinc-500 text-xs py-4 text-center">
                          This plan is currently a reusable blueprint and is not actively assigned to an individual athlete.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* SUBTAB 5: PROGRESS & PERFORMANCE (LIVE SQLITE SYNC) */}
                {selectedPlanDetailTab === 'history' && (() => {
                  const clientHistory = selectedPlan.clientUserId
                    ? portalDataService.getClientWorkoutHistory(selectedPlan.clientUserId)
                    : [];
                  const planLogs = clientHistory.filter(
                    (h) => !h.planId || h.planId === selectedPlan.id
                  );
                  const completedDaySet = new Set(
                    planLogs
                      .filter((h) => h.status === 'Completed' && typeof h.dayNumber === 'number')
                      .map((h) => h.dayNumber as number)
                  );
                  const nextPendingDay = selectedPlan.days.find(
                    (d) => !d.isRestDay && !completedDaySet.has(d.dayNumber)
                  );

                  return (
                    <div className="space-y-4 text-xs">
                      <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-white font-bold text-xs uppercase flex items-center gap-1.5">
                            <Activity className="w-4 h-4 text-emerald-400" />
                            <span>Athlete Performance &amp; Completion Logs</span>
                          </h4>
                          <span className="text-[10px] text-emerald-400 font-semibold">
                            Live Client Sync
                          </span>
                        </div>

                        {!selectedPlan.clientUserId ? (
                          <p className="text-zinc-500 text-xs py-6 text-center">
                            Assign this blueprint to an athlete to track live session completions and volume tonnage here.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {planLogs.length === 0 ? (
                              <p className="text-zinc-500 text-xs py-4 text-center">
                                {selectedPlan.clientName} has not logged a completed session on this plan yet.
                              </p>
                            ) : (
                              planLogs.map((log) => (
                                <div
                                  key={log.id}
                                  className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-3"
                                >
                                  <div>
                                    <div className="flex items-center gap-2">
                                      {log.dayNumber && (
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                                          Day {log.dayNumber}
                                        </span>
                                      )}
                                      <span className="text-white font-bold text-xs">
                                        {log.name}
                                      </span>
                                    </div>
                                    <p className="text-zinc-400 text-[10px] mt-0.5">
                                      {log.date} • {log.duration} • {log.tonnage}
                                      {log.memberNotes ? ` • "${log.memberNotes}"` : ''}
                                    </p>
                                  </div>
                                  <span className="text-emerald-400 font-bold text-[10px] flex items-center gap-1 shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Completed</span>
                                  </span>
                                </div>
                              ))
                            )}

                            {nextPendingDay && (
                              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                                <div>
                                  <span className="text-white font-bold text-xs">
                                    Day {nextPendingDay.dayNumber}: {nextPendingDay.sessionTitle}
                                  </span>
                                  <p className="text-zinc-400 text-[10px]">
                                    Next in rotation • {nextPendingDay.exercises?.length || 0} prescribed exercises ({nextPendingDay.estimatedDuration})
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded bg-[#f97316]/15 border border-[#f97316]/30 text-[#f97316] font-bold text-[10px] shrink-0">
                                  Up Next
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="bg-[#121217] border border-white/10 rounded-3xl p-12 text-center text-zinc-500 space-y-3">
              <Dumbbell className="w-12 h-12 text-zinc-600 mx-auto" />
              <h3 className="text-white font-bold text-sm">Select a Workout Plan</h3>
              <p className="text-xs">
                Choose a plan from the list on the left to view detailed split breakdowns, exercise prescriptions, and athlete assignments.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ASSIGN PLAN MODAL */}
      {isAssignModalOpen && planToAssign && (
        <AssignPlanModal
          isOpen={isAssignModalOpen}
          onClose={() => {
            setIsAssignModalOpen(false);
            setPlanToAssign(null);
          }}
          plan={planToAssign}
          clients={clients}
          onConfirmAssign={handleConfirmAssign}
        />
      )}
    </div>
  );
};
