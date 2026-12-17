import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  Plus,
  Flame,
  Shield,
  Eye,
  CheckCircle2,
  X,
  Send,
  Lock,
  Stethoscope,
  Dumbbell,
  Activity,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type {
  TrainerTab,
  AssessmentRecord,
  TrainerClientRecord,
  AssessmentMetricItem,
  ServiceRequest,
} from '../../../types/portal';
import { portalDataService } from '../../../services/portalDataService';
import { toast } from 'sonner';

interface TrainerAssessmentsPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: TrainerTab, param?: string) => void;
  initialClientId?: string;
  openNewAssessmentInitially?: boolean;
}

export const TrainerAssessmentsPage: React.FC<TrainerAssessmentsPageProps> = ({
  currentUser,
  onNavigateTab: _onNavigateTab,
  initialClientId,
  openNewAssessmentInitially = false,
}) => {
  // Navigation Sub-tabs: 'history' | 'requests' | 'protocols'
  const [activeTab, setActiveTab] = useState<'history' | 'requests' | 'protocols'>('history');
  const [requestStatusFilter, setRequestStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const [clients, setClients] = useState<TrainerClientRecord[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId || 'all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedDateRange, setSelectedDateRange] = useState<'all' | '30d' | '90d' | '1y'>('all');

  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(openNewAssessmentInitially);
  const [isSendCheckupModalOpen, setIsSendCheckupModalOpen] = useState(false);
  const [detailModalAssessment, setDetailModalAssessment] = useState<AssessmentRecord | null>(null);
  const [selectedRequestDetails, setSelectedRequestDetails] = useState<ServiceRequest | null>(null);

  // Compute live Previous Benchmark & Cycle Change against earlier records for the same client
  const resolvedDetailMetrics = useMemo(() => {
    if (!detailModalAssessment) return [];

    const canonicalKey = (name: string) => {
      const cleaned = (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const aliases: Record<string, string> = {
        'total body weight': 'body weight',
        'current weight': 'body weight',
        weight: 'body weight',
        'body weight': 'body weight',
        'standing height': 'height',
        height: 'height',
        'sleep quality': 'sleep & recovery',
        'sleep & recovery': 'sleep & recovery',
        'soreness / pain': 'soreness / pain',
        'injury / pain status': 'soreness / pain',
        'primary goal': 'fitness goal',
        'primary fitness goal': 'fitness goal',
        'fitness goal': 'fitness goal',
      };
      return aliases[cleaned] || cleaned;
    };

    const parseNumeric = (raw: string | number | undefined): number | null => {
      if (raw === undefined || raw === null) return null;
      const cleaned = String(raw).trim().replace(/,/g, '');
      const m = cleaned.match(/^[+-]?\d+(?:\.\d+)?/);
      return m ? parseFloat(m[0]) : null;
    };

    const currentIdx = assessments.findIndex((a) => a.id === detailModalAssessment.id);
    const priorRecords = assessments.filter((a, idx) => {
      if (a.id === detailModalAssessment.id) return false;
      if (a.clientId !== detailModalAssessment.clientId) return false;
      // assessments are ordered newest-first; take records strictly older than this one
      if (currentIdx >= 0) return idx > currentIdx;
      return a.date <= detailModalAssessment.date;
    });

    const priorByKey: Record<string, AssessmentMetricItem> = {};
    for (const rec of priorRecords) {
      for (const pm of rec.metrics || []) {
        const key = canonicalKey(pm.name);
        if (key && !priorByKey[key] && pm.value !== undefined && String(pm.value).trim() !== '') {
          priorByKey[key] = pm;
        }
      }
    }

    return detailModalAssessment.metrics.map((m) => {
      if (m.previousValue && m.change) return m;
      const prev = priorByKey[canonicalKey(m.name)];
      if (!prev) return m;

      const prevVal = String(prev.value).trim();
      const currVal = String(m.value).trim();
      const currNum = parseNumeric(currVal);
      const prevNum = parseNumeric(prevVal);

      let change: string;
      if (currNum !== null && prevNum !== null) {
        const diff = currNum - prevNum;
        if (Math.abs(diff) < 1e-9) {
          change = 'No change';
        } else {
          const sign = diff > 0 ? '+' : '-';
          const absVal = Math.abs(diff);
          const numStr =
            Math.abs(absVal - Math.round(absVal)) < 1e-6
              ? String(Math.round(absVal))
              : absVal.toFixed(1).replace(/\.0$/, '');
          const ignoreUnits = new Set([
            '',
            'Recorded',
            'Status',
            'Goal',
            'Level',
            'Quality',
            'Rating',
            'Schedule',
            'Verified',
          ]);
          change = ignoreUnits.has((m.unit || '').trim())
            ? `${sign}${numStr}`
            : `${sign}${numStr} ${m.unit}`;
        }
      } else {
        change = currVal.toLowerCase() === prevVal.toLowerCase() ? 'No change' : 'Updated';
      }

      return {
        ...m,
        previousValue: prevVal,
        change,
      };
    });
  }, [detailModalAssessment, assessments]);

  // Send Weekly Checkup Form fields
  const [sendTargetClientId, setSendTargetClientId] = useState('usr-client-01');
  const [sendCheckupCycle, setSendCheckupCycle] = useState('Weekly Health & Recovery Checkup — Week 4');
  const [customCheckupCycle, setCustomCheckupCycle] = useState('');
  const [sendInstructions, setSendInstructions] = useState(
    'Please submit your weekly body weight, energy rating, sleep quality, and any muscle soreness before Friday.'
  );

  // New assessment form fields
  const [formClientId, setFormClientId] = useState('usr-client-01');
  const [linkedRequestId, setLinkedRequestId] = useState<string | undefined>(undefined);
  const [formType, setFormType] = useState<AssessmentRecord['type']>('Body Composition');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formNextReviewDate, setFormNextReviewDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [formObservations, setFormObservations] = useState('');
  const [formMemberSummary, setFormMemberSummary] = useState('');
  const [formPrivateNotes, setFormPrivateNotes] = useState('');

  // Default metrics depending on chosen type
  const [formMetrics, setFormMetrics] = useState<AssessmentMetricItem[]>([
    { name: 'Total Body Weight', value: '178.5', unit: 'lbs' },
    { name: 'Skeletal Muscle Mass', value: '85.0', unit: 'lbs' },
    { name: 'Body Fat Percentage', value: '12.2', unit: '%' },
    { name: 'Visceral Fat Level', value: '3', unit: 'Index' },
  ]);

  const loadData = () => {
    const clientList = portalDataService.getTrainerClients(currentUser.id);
    setClients(clientList);

    const records = portalDataService.getTrainerAssessments(currentUser.id);
    setAssessments(records);

    const reqs = portalDataService.getServiceRequests();
    setServiceRequests(reqs);
  };

  useEffect(() => {
    loadData();
    const unsub = portalDataService.subscribe(loadData);
    return () => unsub();
  }, [currentUser.id]);

  // Handle Assessment Type Change in creation form
  const handleTypeChange = (type: AssessmentRecord['type']) => {
    setFormType(type);
    if (type === 'Body Composition' || type === 'Body Composition & Basal Metabolic Rate') {
      setFormMetrics([
        { name: 'Total Body Weight', value: '178.0', unit: 'lbs' },
        { name: 'Skeletal Muscle Mass', value: '85.2', unit: 'lbs' },
        { name: 'Body Fat Percentage', value: '12.0', unit: '%' },
        { name: 'Visceral Fat Level', value: '3', unit: 'Index' },
        { name: 'Basal Metabolic Rate', value: '1,890', unit: 'kcal/day' },
      ]);
    } else if (type === 'Strength & 1RM') {
      setFormMetrics([
        { name: 'Barbell Flat Bench Press 1RM', value: '250', unit: 'lbs' },
        { name: 'Barbell Back Squat 1RM', value: '345', unit: 'lbs' },
        { name: 'Hex Bar Deadlift 1RM', value: '425', unit: 'lbs' },
        { name: 'Strict Weighted Pull-Up', value: '+50', unit: 'lbs' },
      ]);
    } else if (type === 'Movement & Mobility' || type === 'Movement & Postural Screening') {
      setFormMetrics([
        { name: 'Diastasis Recti Separation', value: '1.0', unit: 'cm' },
        { name: 'Thoracic Extension Range', value: '48', unit: 'degrees' },
        { name: 'Pelvic Floor Endurance', value: '40', unit: 'seconds' },
        { name: 'Overhead Squat Mobility Score', value: '8.5', unit: '/10' },
      ]);
    } else if (type === 'Cardiorespiratory' || type === 'Cardiovascular & Lactate Threshold') {
      setFormMetrics([
        { name: 'VO2 Max (Estimated)', value: '55.0', unit: 'mL/kg/min' },
        { name: '1000m SkiErg Split', value: '3:40', unit: 'min:sec' },
        { name: 'Heart Rate Recovery (60s)', value: '40', unit: 'bpm drop' },
        { name: 'Lactate Threshold HR', value: '172', unit: 'bpm' },
      ]);
    } else if (type === 'Health Checkup' || type === 'Full Biomechanical Assessment') {
      setFormMetrics([
        { name: 'Resting Blood Pressure', value: '118/76', unit: 'mmHg' },
        { name: 'Resting Heart Rate', value: '56', unit: 'bpm' },
        { name: 'Standing Height', value: '178', unit: 'cm' },
        { name: 'Total Body Weight', value: '178.4', unit: 'lbs' },
        { name: 'Spinal Postural Alignment', value: 'Neutral (Grade 1)', unit: 'Score' },
        { name: 'Functional Movement Screen', value: '18', unit: '/21' },
      ]);
    } else {
      setFormMetrics([
        { name: 'Push-Up Repetitions (60s)', value: '42', unit: 'reps' },
        { name: 'Plank Hold Duration', value: '120', unit: 'seconds' },
        { name: 'Resting Heart Rate', value: '54', unit: 'bpm' },
      ]);
    }
  };

  const handleCreateAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === formClientId);
    if (!client) {
      toast.error('Please select an athlete.');
      return;
    }

    const newRecord = portalDataService.recordAssessment({
      clientId: client.id,
      clientName: client.name,
      clientMemberNumber: client.memberNumber,
      trainerId: currentUser.id,
      trainerName: currentUser.name,
      date: formDate,
      type: formType,
      metrics: formMetrics,
      observations: formObservations.trim() || 'Physical assessment executed according to FitClub protocols.',
      memberVisibleSummary: formMemberSummary.trim() || 'Great effort during this testing block.',
      privateTrainerNotes: formPrivateNotes.trim() || 'Athlete responded well with solid technique.',
      nextReviewDate: formNextReviewDate,
      consentStatus: 'Consented & Verified',
      requestId: linkedRequestId,
    });

    toast.success(`Assessment successfully recorded for ${client.name}!`);
    setLinkedRequestId(undefined);
    setIsModalOpen(false);
    loadData();
    setDetailModalAssessment(newRecord);
  };

  // Launch pre-configured form from protocol card or incoming request
  const handleLaunchProtocolForm = (
    type: AssessmentRecord['type'],
    targetClientId?: string,
    prefilledObservations?: string,
    reqId?: string
  ) => {
    if (targetClientId) {
      setFormClientId(targetClientId);
    }
    setLinkedRequestId(reqId);
    handleTypeChange(type);
    if (prefilledObservations) {
      setFormObservations(prefilledObservations);
    }
    setIsModalOpen(true);
  };

  // Filter incoming health checkups from Client Portal
  const incomingHealthRequests = useMemo(() => {
    return serviceRequests.filter((r) => r.type === 'Health Checkup');
  }, [serviceRequests]);

  const filteredIncomingRequests = useMemo(() => {
    if (requestStatusFilter === 'completed') {
      return incomingHealthRequests.filter((r) => r.status === 'Completed');
    }
    if (requestStatusFilter === 'pending') {
      return incomingHealthRequests.filter((r) => r.status !== 'Completed' && r.status !== 'Declined');
    }
    return incomingHealthRequests;
  }, [incomingHealthRequests, requestStatusFilter]);

  const pendingIncomingCount = useMemo(
    () => incomingHealthRequests.filter((r) => r.status !== 'Completed' && r.status !== 'Declined').length,
    [incomingHealthRequests]
  );

  // Handle Request Status Update
  const handleUpdateReqStatus = (reqId: string, newStatus: ServiceRequest['status']) => {
    const note =
      newStatus === 'Completed'
        ? `Assessment marked completed by ${currentUser.name} on ${new Date().toLocaleDateString()}.`
        : newStatus === 'Scheduled'
          ? `Assessment scheduled by ${currentUser.name} on ${new Date().toLocaleDateString()}.`
          : `Status updated to ${newStatus} by ${currentUser.name} on ${new Date().toLocaleDateString()}.`;
    portalDataService.updateServiceRequestStatus(reqId, newStatus, note);
    toast.success(
      newStatus === 'Completed'
        ? 'Assessment marked as Completed and logged to Assessment History!'
        : `Request status updated to "${newStatus}"`
    );
    loadData();
  };

  // Dynamic Assessment Type Filter options (always includes every recorded type + standard types)
  const availableAssessmentTypes = useMemo(() => {
    const baseTypes = [
      'Weekly Health Checkup',
      'Body Composition',
      'Strength & 1RM',
      'Movement & Mobility',
      'Cardiorespiratory',
      'Health Checkup',
      'Full Biomechanical Assessment',
    ];
    const dynamicTypes = assessments.map((a) => a.type).filter(Boolean);
    return Array.from(new Set([...baseTypes, ...dynamicTypes]));
  }, [assessments]);

  // Filtered Assessments Calculation
  const filteredAssessments = useMemo(() => {
    return assessments.filter((rec) => {
      // Client Filter
      if (selectedClientId !== 'all' && rec.clientId !== selectedClientId) {
        return false;
      }

      // Type Filter
      if (selectedTypeFilter !== 'all' && rec.type !== selectedTypeFilter) {
        return false;
      }

      // Date Range Filter
      if (selectedDateRange !== 'all') {
        const recordDate = new Date(rec.date).getTime();
        const now = Date.now();
        const daysMap = {
          '30d': 30 * 24 * 60 * 60 * 1000,
          '90d': 90 * 24 * 60 * 60 * 1000,
          '1y': 365 * 24 * 60 * 60 * 1000,
        };
        if (now - recordDate > daysMap[selectedDateRange]) {
          return false;
        }
      }

      return true;
    });
  }, [assessments, selectedClientId, selectedTypeFilter, selectedDateRange]);

  // Active Client for Summary Cards
  const activeClient = useMemo(() => {
    if (selectedClientId !== 'all') {
      return clients.find((c) => c.id === selectedClientId) || clients[0];
    }
    return clients[0];
  }, [clients, selectedClientId]);

  // Compute Latest Assessment for the active filter
  const latestAssessment = filteredAssessments[0] || assessments[0];

  const handleSendWeeklyCheckup = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === sendTargetClientId);
    if (!client) {
      toast.error('Please select an athlete.');
      return;
    }
    const resolvedCycle =
      sendCheckupCycle === '__custom__'
        ? customCheckupCycle.trim() || 'Custom Health Checkup'
        : sendCheckupCycle;
    portalDataService.sendWeeklyHealthCheckupRequest(
      client.id,
      client.name,
      client.memberNumber,
      sendInstructions,
      resolvedCycle
    );
    toast.success(`${resolvedCycle} sent to ${client.name}! They can now complete it on their portal.`);
    setIsSendCheckupModalOpen(false);
    loadData();
  };

  const hasFiltersApplied =
    selectedClientId !== 'all' || selectedTypeFilter !== 'all' || selectedDateRange !== 'all';

  const resetFilters = () => {
    setSelectedClientId('all');
    setSelectedTypeFilter('all');
    setSelectedDateRange('all');
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. PAGE HEADER (TITLE FOCUSED AS "ASSESSMENTS")
         ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase text-[#f97316] tracking-wider px-2 py-0.5 rounded bg-[#f97316]/10 border border-[#f97316]/20 font-sans">
              Athlete Evaluation Portal
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white font-teko uppercase tracking-wider mt-1">
            Assessments
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm font-sans font-normal mt-0.5">
            Review incoming health checkups, conduct clinical movement assessments, and track longitudinal physical evaluations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
          <button
            onClick={() => setIsSendCheckupModalOpen(true)}
            className="h-10 px-3.5 sm:px-4 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#f97316]/20 hover:scale-[1.02] transition-all font-sans whitespace-nowrap flex-1 sm:flex-none"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>Send Weekly Checkup Form</span>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="h-10 px-3.5 sm:px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all font-sans whitespace-nowrap flex-1 sm:flex-none"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Assessment</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. PRIMARY NAVIGATION TABS (MATCHING CLIENT PORTAL SYNC)
         ========================================================================= */}
      <div className="flex items-center gap-1.5 sm:gap-2 p-1 bg-[#121217] border border-white/10 rounded-2xl w-full sm:w-fit max-w-full overflow-x-auto no-scrollbar font-sans">
        <button
          onClick={() => setActiveTab('history')}
          className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'history'
              ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Assessment History ({assessments.length})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'requests'
              ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <span>Incoming Health Checkups</span>
          {pendingIncomingCount > 0 && (
            <span
              className={`h-4 min-w-4 px-1.5 inline-flex items-center justify-center rounded-full text-[10px] font-bold leading-none ${activeTab === 'requests' ? 'bg-white text-black' : 'bg-[#f97316] text-white'
                }`}
            >
              {pendingIncomingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('protocols')}
          className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'protocols'
              ? 'bg-[#f97316] text-white shadow-md shadow-[#f97316]/20'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          Assessment Protocols &amp; Forms
        </button>
      </div>

      {/* =========================================================================
          TAB 1: ASSESSMENT HISTORY & TELEMETRY
         ========================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Client Filter & Date Controls */}
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-lg">
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto font-sans">
              {/* Athlete Selector */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-400 shrink-0">Athlete:</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 h-9 text-xs text-white font-medium focus:outline-none focus:border-[#f97316]"
                >
                  <option value="all">All Assigned Athletes ({clients.length})</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.memberNumber})
                    </option>
                  ))}
                </select>
              </div>

              {/* Assessment Type Filter */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-400 shrink-0">Type:</label>
                <select
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 h-9 text-xs text-white font-medium focus:outline-none focus:border-[#f97316]"
                >
                  <option value="all">All Assessment Types</option>
                  {availableAssessmentTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-400 shrink-0">Period:</label>
                <select
                  value={selectedDateRange}
                  onChange={(e) => setSelectedDateRange(e.target.value as any)}
                  className="bg-black/50 border border-white/10 rounded-xl px-3 h-9 text-xs text-white font-medium focus:outline-none focus:border-[#f97316]"
                >
                  <option value="all">All Time</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="1y">Past 12 Months</option>
                </select>
              </div>

              {/* Clear Filters Action */}
              {hasFiltersApplied && (
                <button
                  onClick={resetFilters}
                  className="text-xs text-zinc-400 hover:text-white px-2.5 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear filters</span>
                </button>
              )}
            </div>

            {/* Consent & Count Badge */}
            <div className="flex items-center gap-3 text-xs text-zinc-400 font-sans self-end lg:self-auto">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 text-[11px]">
                <Shield className="w-3.5 h-3.5" />
                <span>Consented Data Access</span>
              </span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-300 font-medium">
                {filteredAssessments.length} Records Found
              </span>
            </div>
          </div>

          {/* 3 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex items-center justify-between shadow-lg">
              <div>
                <span className="text-xs font-medium text-zinc-400 block mb-1">
                  Workouts Completed
                </span>
                <span className="text-3xl font-semibold text-white tracking-tight">
                  {activeClient?.completedWorkoutsCount || 18}
                </span>
                <span className="text-[11px] text-zinc-500 block mt-1">
                  {selectedClientId === 'all'
                    ? `Roster aggregate (${activeClient?.name || 'Alex Morgan'})`
                    : `Logged by ${activeClient?.name}`}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316]">
                <Flame className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex items-center justify-between shadow-lg">
              <div>
                <span className="text-xs font-medium text-zinc-400 block mb-1">
                  Attendance Consistency
                </span>
                <span className="text-3xl font-semibold text-emerald-400 tracking-tight">
                  {activeClient?.attendanceAdherence || 94}%
                </span>
                <span className="text-[11px] text-emerald-500/80 block mt-1">
                  High training compliance
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex items-center justify-between shadow-lg">
              <div>
                <span className="text-xs font-medium text-zinc-400 block mb-1">
                  Last Official Assessment
                </span>
                <span className="text-xl font-semibold text-white tracking-tight">
                  {latestAssessment?.date || 'Oct 20, 2026'}
                </span>
                <span className="text-[11px] text-[#f97316] font-medium block mt-1">
                  {latestAssessment?.type || 'Body Composition'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <ClipboardCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Official Assessment History Table */}
          <div className="bg-[#121217] rounded-3xl p-6 border border-white/10 shadow-xl font-sans">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-xl font-black uppercase text-white font-teko tracking-wide">
                  Official Assessment History
                </h2>
                <p className="text-xs text-zinc-400">
                  Verified physical screenings, strength tests, and biomechanical evaluations.
                </p>
              </div>
              <span className="text-xs text-zinc-400 font-medium">
                {filteredAssessments.length} Completed Reports
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] font-medium text-zinc-400">
                    <th className="py-3.5 pl-4 pr-3 whitespace-nowrap w-32">Assessment Date</th>
                    <th className="py-3.5 px-3 whitespace-nowrap w-44">Client</th>
                    <th className="py-3.5 px-3 whitespace-nowrap w-48">Assessment Type</th>
                    <th className="py-3.5 px-3 whitespace-nowrap w-52">Tested Metrics</th>
                    <th className="py-3.5 px-3">Observations Summary</th>
                    <th className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap w-28">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-sans">
                  {filteredAssessments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-500 text-xs">
                        No assessments match your active filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAssessments.map((record) => (
                      <tr key={record.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-4 pl-4 pr-3 font-medium text-zinc-300 whitespace-nowrap">
                          {record.date}
                        </td>
                        <td className="py-4 px-3">
                          <span className="font-semibold text-white block">{record.clientName}</span>
                          <span className="text-[11px] text-zinc-500">{record.clientMemberNumber}</span>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#f97316]/10 text-[#f97316] border border-[#f97316]/20 inline-block">
                            {record.type}
                          </span>
                        </td>
                        <td className="py-4 px-3 text-zinc-300">
                          <span className="font-medium text-white block">
                            {record.metrics.length} metrics recorded
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            {record.metrics.map((m) => m.name).slice(0, 2).join(', ')}...
                          </span>
                        </td>
                        <td className="py-4 px-3 text-zinc-400 max-w-xs truncate">
                          {record.observations}
                        </td>
                        <td className="py-4 pl-3 pr-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => setDetailModalAssessment(record)}
                            className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-[#f97316] hover:text-white font-medium text-zinc-200 text-xs transition-all cursor-pointer"
                          >
                            View Report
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
          TAB 2: INCOMING CLIENT HEALTH CHECKUPS & REQUESTS (CLIENT PORTAL SYNC)
         ========================================================================= */}
      {activeTab === 'requests' && (
        <div className="space-y-4 font-sans">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-white font-teko uppercase tracking-wide">
                Incoming Client Health Checkups & Assessment Requests
              </h2>
              <p className="text-zinc-400 text-xs">
                These requests are submitted directly by members through the Client Portal's Health & Movement Assessment form.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center p-1 bg-black/50 border border-white/10 rounded-xl">
                {[
                  { id: 'all' as const, label: `All (${incomingHealthRequests.length})` },
                  { id: 'pending' as const, label: `Pending (${pendingIncomingCount})` },
                  {
                    id: 'completed' as const,
                    label: `Completed (${incomingHealthRequests.filter((r) => r.status === 'Completed').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRequestStatusFilter(f.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${requestStatusFilter === f.id
                      ? 'bg-[#f97316] text-black'
                      : 'text-zinc-400 hover:text-white'
                      }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Live Client Portal Sync
              </span>
            </div>
          </div>

          {filteredIncomingRequests.length === 0 ? (
            <div className="bg-[#121217] border border-white/10 rounded-3xl p-12 text-center text-zinc-500 space-y-2">
              <Stethoscope className="w-10 h-10 text-zinc-600 mx-auto" />
              <h3 className="text-white font-bold text-sm">
                {requestStatusFilter === 'completed'
                  ? 'No Completed Assessments Yet'
                  : 'No Pending Assessment Requests'}
              </h3>
              <p className="text-xs">
                When members book health checkups from their portal, they will automatically populate here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredIncomingRequests.map((req) => {
                const clientName = req.details['Client Name'] || 'Alex Morgan';
                const memberNum = req.details['Member Number'] || 'FC-84920';
                const requestedType =
                  req.details['Assessment Type'] || 'Full Biomechanical Assessment';
                const prefDate = req.details['Preferred Date'] || req.details['Scheduled Date'] || 'Upcoming';
                const prefSlot = req.details['Preferred Time Slot'] || req.details['Time Window'] || 'Morning';
                const goal = req.details['Fitness Goal'] || req.details['Primary Fitness Goal'] || 'General Fitness';
                const injury = req.details['Injury / Pain Status'] || req.details['Focus Area'] || 'None reported';
                const isCompleted = req.status === 'Completed';

                return (
                  <div
                    key={req.id}
                    className="p-5 rounded-2xl bg-[#121217] border border-white/10 space-y-4 shadow-lg hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${req.status === 'Scheduled'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : req.status === 'Completed'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                          >
                            {req.status}
                          </span>
                          <span className="text-[11px] text-zinc-500 font-mono">#{req.id}</span>
                        </div>
                        <h3 className="text-base font-bold text-white mt-1">{req.subject}</h3>
                        <p className="text-xs text-[#f97316] font-semibold">
                          {clientName} • <span className="font-mono text-zinc-400">{memberNum}</span>
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/5 text-[#f97316]">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-black/40 p-3 rounded-xl border border-white/5">
                      <div>
                        <span className="text-[10px] text-zinc-500 uppercase font-medium block">
                          Requested Type
                        </span>
                        <span className="text-white font-medium truncate block">
                          {requestedType}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 uppercase font-medium block">
                          Preferred Schedule
                        </span>
                        <span className="text-white font-medium truncate block">
                          {prefDate} • {prefSlot.split(' ')[0]}
                        </span>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-white/5">
                        <span className="text-[10px] text-zinc-500 uppercase font-medium block">
                          Athlete Goal & Health Notes
                        </span>
                        <span className="text-zinc-300 text-[11px] block mt-0.5">
                          Goal: {goal} | Injury/Focus: {injury}
                        </span>
                      </div>
                    </div>

                    {req.staffNotesVisibleToMember && (
                      <p className="text-[11px] text-zinc-400 bg-white/5 p-2 rounded-lg italic">
                        "{req.staffNotesVisibleToMember}"
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-white/10 gap-2 flex-wrap">
                      <button
                        onClick={() => setSelectedRequestDetails(req)}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium cursor-pointer"
                      >
                        View Full Profile
                      </button>

                      <div className="flex items-center gap-2 flex-wrap">
                        {isCompleted ? (
                          <>
                            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Completed</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateReqStatus(req.id, 'Scheduled')}
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white text-xs font-medium cursor-pointer"
                            >
                              Mark Incomplete
                            </button>
                          </>
                        ) : (
                          <>
                            {req.status === 'Submitted' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateReqStatus(req.id, 'Scheduled')}
                                className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-xs font-medium cursor-pointer"
                              >
                                Mark Scheduled
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleUpdateReqStatus(req.id, 'Completed')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Completed</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const matchedClient = clients.find(
                                  (c) =>
                                    c.id === req.userId ||
                                    c.id === req.details['Client ID'] ||
                                    c.name.toLowerCase() === clientName.toLowerCase() ||
                                    c.memberNumber === memberNum
                                );
                                handleLaunchProtocolForm(
                                  requestedType as any,
                                  matchedClient?.id || req.userId || 'usr-client-01',
                                  `Assessment initiated from Client Portal Health Checkup #${req.id}. Health status: ${injury}.`,
                                  req.id
                                );
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Conduct Assessment</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: OFFICIAL ASSESSMENT FORMS & PROTOCOLS (MATCHING CLIENT FORMS)
         ========================================================================= */}
      {activeTab === 'protocols' && (
        <div className="space-y-4 font-sans">
          <div className="p-4 rounded-2xl bg-[#121217] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-white font-teko uppercase tracking-wide">
                Standard Assessment Protocols & Intake Forms
              </h2>
              <p className="text-zinc-400 text-xs">
                These standardized evaluation forms match the exact intake protocols available across the FitClub platform.
              </p>
            </div>
            <span className="text-xs text-zinc-400 font-medium">5 Official Protocols</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Protocol 1: Health Checkup */}
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col justify-between space-y-4 shadow-lg hover:border-white/20 transition-all">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Health Checkup & Biomechanical Screening
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Matches the Client Portal intake. Evaluates resting vitals, blood pressure, spinal posture, active range of motion, and injury clearance.
                </p>
                <div className="text-[11px] text-zinc-500 space-y-1 pt-2 border-t border-white/5">
                  <span className="block font-medium text-zinc-400">Key Metrics Tested:</span>
                  <span>Resting BP, Resting HR, Height, Weight, Postural Alignment, FMS Score.</span>
                </div>
              </div>
              <button
                onClick={() => handleLaunchProtocolForm('Health Checkup')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#f97316] hover:text-white text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Protocol Form</span>
              </button>
            </div>

            {/* Protocol 2: Body Composition */}
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col justify-between space-y-4 shadow-lg hover:border-white/20 transition-all">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316] flex items-center justify-center">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Body Composition & Basal Metabolic Rate
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Dual-frequency bioimpedance assessment measuring lean tissue mass, adipose percentage, visceral score, and caloric expenditure.
                </p>
                <div className="text-[11px] text-zinc-500 space-y-1 pt-2 border-t border-white/5">
                  <span className="block font-medium text-zinc-400">Key Metrics Tested:</span>
                  <span>Total Body Weight, Skeletal Muscle Mass, Body Fat %, Visceral Fat, BMR.</span>
                </div>
              </div>
              <button
                onClick={() => handleLaunchProtocolForm('Body Composition')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#f97316] hover:text-white text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Protocol Form</span>
              </button>
            </div>

            {/* Protocol 3: Movement & Mobility */}
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col justify-between space-y-4 shadow-lg hover:border-white/20 transition-all">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Movement & Postural Mobility Screening
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Functional screening for joint capsules, lumbar-pelvic stabilization, thoracic extension, and diastasis recti tracking.
                </p>
                <div className="text-[11px] text-zinc-500 space-y-1 pt-2 border-t border-white/5">
                  <span className="block font-medium text-zinc-400">Key Metrics Tested:</span>
                  <span>Thoracic Extension, Diastasis Recti, Pelvic Floor Bracing, Single-Leg Stability.</span>
                </div>
              </div>
              <button
                onClick={() => handleLaunchProtocolForm('Movement & Mobility')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#f97316] hover:text-white text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Protocol Form</span>
              </button>
            </div>

            {/* Protocol 4: Strength & 1RM */}
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col justify-between space-y-4 shadow-lg hover:border-white/20 transition-all">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Strength & Compound 1RM Peaking
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Standardized maximum voluntary contraction testing for compound lifts: barbell squat, bench press, deadlift, and pull-up.
                </p>
                <div className="text-[11px] text-zinc-500 space-y-1 pt-2 border-t border-white/5">
                  <span className="block font-medium text-zinc-400">Key Metrics Tested:</span>
                  <span>Bench Press 1RM, Back Squat 1RM, Deadlift 1RM, Weighted Pull-Up.</span>
                </div>
              </div>
              <button
                onClick={() => handleLaunchProtocolForm('Strength & 1RM')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#f97316] hover:text-white text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Protocol Form</span>
              </button>
            </div>

            {/* Protocol 5: Cardiorespiratory */}
            <div className="p-5 rounded-2xl bg-[#121217] border border-white/10 flex flex-col justify-between space-y-4 shadow-lg hover:border-white/20 transition-all">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                  <Flame className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Cardiorespiratory & Lactate Threshold
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Aerobic and anaerobic threshold evaluation, ramp testing, heart rate recovery velocity, and ergometer pacing splits.
                </p>
                <div className="text-[11px] text-zinc-500 space-y-1 pt-2 border-t border-white/5">
                  <span className="block font-medium text-zinc-400">Key Metrics Tested:</span>
                  <span>VO2 Max (Estimated), 1000m SkiErg Split, 60s HR Recovery, Threshold HR.</span>
                </div>
              </div>
              <button
                onClick={() => handleLaunchProtocolForm('Cardiorespiratory')}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-[#f97316] hover:text-white text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Launch Protocol Form</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: RECORD FITNESS ASSESSMENT (FORM MATCHING CLIENT SPECIFICATIONS)
         ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl my-8 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#f97316] tracking-wider font-sans">
                  Clinical & Physical Testing Intake
                </span>
                <h3 className="text-2xl font-black text-white font-teko uppercase tracking-wider mt-0.5">
                  Record Fitness Assessment
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAssessment} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Select Athlete</label>
                  <select
                    value={formClientId}
                    onChange={(e) => setFormClientId(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-[#f97316]"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.memberNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Assessment Protocol Form</label>
                  <select
                    value={formType}
                    onChange={(e) => handleTypeChange(e.target.value as any)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-[#f97316]"
                  >
                    <option value="Body Composition">Body Composition & Basal Metabolic Rate</option>
                    <option value="Health Checkup">Health Checkup & Biomechanical Screening</option>
                    <option value="Strength & 1RM">Strength & 1RM Peaking</option>
                    <option value="Movement & Mobility">Movement & Postural Screening</option>
                    <option value="Cardiorespiratory">Cardiorespiratory & Lactate Threshold</option>
                    <option value="General Fitness">General Fitness Assessment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Assessment Date</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-[#f97316]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">Next Review Target</label>
                  <input
                    type="date"
                    value={formNextReviewDate}
                    onChange={(e) => setFormNextReviewDate(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>

              {/* Dynamic Metrics Section */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Recorded Metric Measurements</span>
                  <span className="text-[10px] text-zinc-500">Edit tested values and units</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {formMetrics.map((metric, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                      <label className="text-[11px] text-zinc-400 font-medium block truncate">
                        {metric.name}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={metric.value}
                          onChange={(e) => {
                            const updated = [...formMetrics];
                            updated[idx].value = e.target.value;
                            setFormMetrics(updated);
                          }}
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-white text-xs font-semibold focus:outline-none focus:border-[#f97316]"
                        />
                        <span className="text-[11px] text-zinc-500 font-medium shrink-0">
                          {metric.unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Observations & Feedback */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">
                    Testing Observations & Biomechanical Notes
                  </label>
                  <textarea
                    rows={2}
                    value={formObservations}
                    onChange={(e) => setFormObservations(e.target.value)}
                    placeholder="Technical cues observed during testing protocol..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-[#f97316]"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-medium">
                    Member-Facing Feedback (Shared in Client Portal)
                  </label>
                  <textarea
                    rows={2}
                    value={formMemberSummary}
                    onChange={(e) => setFormMemberSummary(e.target.value)}
                    placeholder="Encouraging summary for athlete review in Client Portal..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-[#f97316]"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1 font-medium flex items-center justify-between">
                    <span>Private Internal Coach Notes (Confidential)</span>
                    <span className="text-[10px] text-amber-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Hidden from Client
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={formPrivateNotes}
                    onChange={(e) => setFormPrivateNotes(e.target.value)}
                    placeholder="Internal coach notes regarding recovery, fatigue, or programming adjustments..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 font-medium text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#f97316]/20 transition-all cursor-pointer"
                >
                  Save Assessment
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: ASSESSMENT REPORT MODAL
         ========================================================================= */}
      {detailModalAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl my-8 space-y-6"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-white/10">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#f97316] tracking-wider font-sans">
                  Official Assessment Report
                </span>
                <h3 className="text-2xl font-black text-white font-teko uppercase tracking-wider mt-0.5">
                  {detailModalAssessment.clientName} — {detailModalAssessment.type}
                </h3>
                <div className="flex items-center gap-3 text-xs text-zinc-400 mt-1 font-sans">
                  <span>
                    Conducted on: <strong className="text-white">{detailModalAssessment.date}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Evaluator:{' '}
                    <strong className="text-[#f97316]">{detailModalAssessment.trainerName}</strong>
                  </span>
                </div>
              </div>
              <button
                onClick={() => setDetailModalAssessment(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Metrics Breakdown Table */}
            <div className="space-y-3 font-sans text-xs">
              <h4 className="font-semibold text-white">Recorded Testing Telemetry</h4>
              <div className="border border-white/10 rounded-2xl overflow-x-auto bg-black/40">
                <table className="w-full min-w-[460px] text-left">
                  <thead className="bg-white/5 text-[10px] uppercase font-medium text-zinc-400 border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-3">Tested Metric</th>
                      <th className="py-2.5 px-3">Recorded Result</th>
                      <th className="py-2.5 px-3">Previous Benchmark</th>
                      <th className="py-2.5 px-3 text-right">Cycle Change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {resolvedDetailMetrics.map((m, idx) => (
                      <tr key={idx} className="text-zinc-300">
                        <td className="py-2.5 px-3 font-medium text-white">{m.name}</td>
                        <td className="py-2.5 px-3 font-semibold text-white">
                          {m.value} {m.unit}
                        </td>
                        <td className="py-2.5 px-3 text-zinc-400">
                          {m.previousValue ? `${m.previousValue} ${m.unit}` : 'Baseline'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {m.change ? (
                            <span
                              className={`font-semibold ${m.change.startsWith('+')
                                ? 'text-emerald-400'
                                : m.change.startsWith('-')
                                  ? 'text-amber-400'
                                  : m.change === 'No change'
                                    ? 'text-zinc-400'
                                    : 'text-sky-400'
                                }`}
                            >
                              {m.change}
                            </span>
                          ) : (
                            <span className="text-zinc-500">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Observations & Feedback Sections */}
            <div className="space-y-3 font-sans text-xs">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider block">
                  Biomechanical Observations
                </span>
                <p className="text-zinc-200 leading-relaxed font-normal">
                  {detailModalAssessment.observations}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-1">
                <span className="text-[10px] font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Member-Visible Feedback</span>
                </span>
                <p className="text-zinc-200 leading-relaxed font-normal">
                  {detailModalAssessment.memberVisibleSummary}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/20 space-y-1">
                <span className="text-[10px] font-bold uppercase text-amber-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Private Internal Coaching Notes</span>
                </span>
                <p className="text-zinc-200 leading-relaxed font-normal">
                  {detailModalAssessment.privateTrainerNotes}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs font-sans">
              <span className="text-zinc-500">
                Next Review Target:{' '}
                <strong className="text-zinc-300">
                  {detailModalAssessment.nextReviewDate || '30 Days'}
                </strong>
              </span>
              <button
                onClick={() => setDetailModalAssessment(null)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
              >
                Close Report
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: INCOMING CLIENT HEALTH REQUEST DETAILS MODAL
         ========================================================================= */}
      {selectedRequestDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl my-8 space-y-5"
          >
            <div className="flex items-start justify-between pb-3 border-b border-white/10">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-400 tracking-wider font-sans">
                  Client Portal Health Submission
                </span>
                <h3 className="text-2xl font-black text-white font-teko uppercase tracking-wider mt-0.5">
                  {selectedRequestDetails.subject}
                </h3>
                <span className="text-xs text-zinc-400">
                  Request #{selectedRequestDetails.id} • Submitted on {selectedRequestDetails.createdAt}
                </span>
              </div>
              <button
                onClick={() => setSelectedRequestDetails(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 font-sans text-xs">
              <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-2">
                <h4 className="text-white font-semibold mb-2">Member Intake Profile</h4>
                {Object.entries(selectedRequestDetails.details).map(([key, val]) => (
                  <div key={key} className="flex justify-between py-1 border-b border-white/5 text-[11px]">
                    <span className="text-zinc-400">{key}:</span>
                    <span className="text-white font-medium text-right max-w-xs">{val}</span>
                  </div>
                ))}
              </div>

              {selectedRequestDetails.staffNotesVisibleToMember && (
                <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                    Staff Notes Visible to Member
                  </span>
                  <p className="text-zinc-300 text-xs">{selectedRequestDetails.staffNotesVisibleToMember}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/10 text-xs font-sans gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedRequestDetails(null)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                {selectedRequestDetails.status === 'Completed' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const reqId = selectedRequestDetails.id;
                      handleUpdateReqStatus(reqId, 'Scheduled');
                      setSelectedRequestDetails({ ...selectedRequestDetails, status: 'Scheduled' });
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-200 font-bold transition-colors cursor-pointer"
                  >
                    Mark Incomplete
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const reqId = selectedRequestDetails.id;
                        handleUpdateReqStatus(reqId, 'Completed');
                        setSelectedRequestDetails({ ...selectedRequestDetails, status: 'Completed' });
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Completed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const req = selectedRequestDetails;
                        setSelectedRequestDetails(null);
                        const matchedClient =
                          clients.find(
                            (c) =>
                              c.id === req.userId ||
                              c.id === req.details['Client ID'] ||
                              c.memberNumber === req.details['Member Number'] ||
                              c.name === req.details['Client Name']
                          ) || clients[0];
                        handleLaunchProtocolForm(
                          (req.details['Assessment Type'] as any) || 'Health Checkup',
                          matchedClient?.id || req.userId || 'usr-client-01',
                          `Conducted from Health Request #${req.id}. Focus: ${req.details['Focus Area'] || req.details['Injury / Pain Status'] || 'General'}`,
                          req.id
                        );
                      }}
                      className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-bold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Conduct Assessment
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* =========================================================================
          MODAL: SEND WEEKLY HEALTH CHECKUP FORM TO ATHLETE
         ========================================================================= */}
      {isSendCheckupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#121217] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative font-sans my-8"
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#f97316]/10 border border-[#f97316]/30 flex items-center justify-center text-[#f97316] shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white font-teko uppercase tracking-wide">
                    Send Weekly Health Checkup Form
                  </h3>
                  <p className="text-zinc-400 text-xs">
                    Dispatches a weekly health &amp; recovery checkup form to the client portal.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsSendCheckupModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendWeeklyCheckup} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-300 font-semibold mb-1.5">
                  Select Athlete <span className="text-[#f97316]">*</span>
                </label>
                <select
                  value={sendTargetClientId}
                  onChange={(e) => setSendTargetClientId(e.target.value)}
                  className="w-full bg-[#181822] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f97316]"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.memberNumber}) — {c.goal}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-300 font-semibold mb-1.5">
                  Checkup Cycle <span className="text-[#f97316]">*</span>
                </label>
                <select
                  value={sendCheckupCycle}
                  onChange={(e) => setSendCheckupCycle(e.target.value)}
                  className="w-full bg-[#181822] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f97316]"
                >
                  <option value="Weekly Health & Recovery Checkup — Week 1">Weekly Health &amp; Recovery Checkup — Week 1</option>
                  <option value="Weekly Health & Recovery Checkup — Week 2">Weekly Health &amp; Recovery Checkup — Week 2</option>
                  <option value="Weekly Health & Recovery Checkup — Week 3">Weekly Health &amp; Recovery Checkup — Week 3</option>
                  <option value="Weekly Health & Recovery Checkup — Week 4">Weekly Health &amp; Recovery Checkup — Week 4</option>
                  <option value="Weekly Health & Recovery Checkup — Week 5">Weekly Health &amp; Recovery Checkup — Week 5</option>
                  <option value="Weekly Health & Recovery Checkup — Week 6">Weekly Health &amp; Recovery Checkup — Week 6</option>
                  <option value="Weekly Health & Recovery Checkup — Week 7">Weekly Health &amp; Recovery Checkup — Week 7</option>
                  <option value="Weekly Health & Recovery Checkup — Week 8">Weekly Health &amp; Recovery Checkup — Week 8</option>
                  <option value="Bi-Weekly Progress & Readiness Check">Bi-Weekly Progress &amp; Readiness Check</option>
                  <option value="Deload & Joint Recovery Audit">Deload &amp; Joint Recovery Audit</option>
                  <option value="Monthly Biomechanical Check-In">Monthly Biomechanical Check-In</option>
                  <option value="__custom__">Custom Cycle...</option>
                </select>
                {sendCheckupCycle === '__custom__' && (
                  <input
                    type="text"
                    required
                    value={customCheckupCycle}
                    onChange={(e) => setCustomCheckupCycle(e.target.value)}
                    placeholder="Enter custom checkup cycle name..."
                    className="mt-2 w-full bg-[#181822] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316]"
                  />
                )}
              </div>

              <div>
                <label className="block text-zinc-300 font-semibold mb-1.5">
                  Coach Instructions &amp; Focus Area
                </label>
                <textarea
                  rows={3}
                  value={sendInstructions}
                  onChange={(e) => setSendInstructions(e.target.value)}
                  placeholder="e.g. Please log your weekly morning bodyweight, energy rating, sleep quality, and any muscle soreness before Friday."
                  className="w-full bg-[#181822] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#f97316] resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316] text-[11px] leading-relaxed">
                When sent, this form appears immediately in the athlete's portal dashboard. Once filled, their responses and metrics will sync directly to your assessment history.
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsSendCheckupModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-[#f97316]/20 flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Form to Athlete</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
